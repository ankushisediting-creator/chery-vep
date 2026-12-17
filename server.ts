import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { SEED_PROJECTS, SEED_SETTINGS } from './src/content/studio.ts';
import { extractDriveFileId, isSafeHttpUrl } from './src/lib/drive.ts';
import {
  PROJECT_CATEGORIES,
  type Project,
  type ProjectCategory,
  type SiteSettings,
} from './src/types/portfolio.ts';

const PORT = 3000;
const ADMIN_EMAIL = 'ankushisediting@gmail.com';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

interface StoreData {
  projects: Project[];
  settings: SiteSettings;
}

interface AdminCredentialFile {
  email: string;
  salt: string;
  passwordHash: string;
}

interface FailedAttemptState {
  count: number;
  lockedUntil: number;
}

const failedAttempts = new Map<string, FailedAttemptState>();
const revokedTokens = new Set<string>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): StoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreData = {
      projects: SEED_PROJECTS,
      settings: SEED_SETTINGS,
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : SEED_PROJECTS,
      settings: parsed.settings
        ? {
            ...SEED_SETTINGS,
            ...parsed.settings,
            stats: { ...SEED_SETTINGS.stats, ...parsed.settings.stats },
            socialLinks: {
              ...SEED_SETTINGS.socialLinks,
              ...parsed.settings.socialLinks,
            },
          }
        : SEED_SETTINGS,
    };
  } catch {
    return { projects: SEED_PROJECTS, settings: SEED_SETTINGS };
  }
}

function writeStore(data: StoreData): void {
  ensureDataDir();
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function readAdminFile(): AdminCredentialFile | null {
  if (!fs.existsSync(ADMIN_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(raw) as AdminCredentialFile;
    if (parsed.email && parsed.salt && parsed.passwordHash) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const DEFAULT_ADMIN_SALT = 'cherryhazee_studio_salt_v1';
const DEFAULT_ADMIN_SCRYPT_HASH =
  '67a82afbc294d6db3457c51d0dc6c2ce78e87805b3e6ebafa24cfe383d803832f48b3bc966d5f03344e93cbe27b5d899b4457ed77d2023a90b1d4dcebd6e79fa';

function needsAdminSetup(): boolean {
  return false;
}

function verifyAdminPassword(password: string): boolean {
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPassword.length > 0) {
    return timingSafeEqualString(password, envPassword);
  }
  const adminFile = readAdminFile();
  if (adminFile) {
    const computed = hashPassword(password, adminFile.salt);
    return timingSafeEqualString(computed, adminFile.passwordHash);
  }
  const computedDefault = hashPassword(password, DEFAULT_ADMIN_SALT);
  return timingSafeEqualString(computedDefault, DEFAULT_ADMIN_SCRYPT_HASH);
}

function createSessionToken(email: string): string {
  const payload = {
    email,
    jti: crypto.randomUUID(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('hex');
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token: string): { email: string; jti: string } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('hex');
  if (!timingSafeEqualString(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { email: string; jti: string; exp: number };
    if (
      payload.email !== ADMIN_EMAIL ||
      typeof payload.exp !== 'number' ||
      Date.now() > payload.exp
    ) {
      return null;
    }
    return { email: payload.email, jti: payload.jti };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'local';
}

function getCooldownRemaining(key: string): number {
  const state = failedAttempts.get(key);
  if (!state) return 0;
  if (state.lockedUntil > Date.now()) {
    return Math.ceil((state.lockedUntil - Date.now()) / 1000);
  }
  if (state.lockedUntil > 0 && state.lockedUntil <= Date.now()) {
    failedAttempts.delete(key);
  }
  return 0;
}

function recordFailedAttempt(key: string): number {
  const current = failedAttempts.get(key) || { count: 0, lockedUntil: 0 };
  const nextCount = current.count + 1;
  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    const lockedUntil = Date.now() + COOLDOWN_MS;
    failedAttempts.set(key, { count: nextCount, lockedUntil });
    return Math.ceil(COOLDOWN_MS / 1000);
  }
  failedAttempts.set(key, { count: nextCount, lockedUntil: 0 });
  return 0;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Unauthorized. Please sign in.' });
    return;
  }
  next();
}

function sanitizeCategory(value: unknown): ProjectCategory {
  if (
    typeof value === 'string' &&
    PROJECT_CATEGORIES.includes(value as ProjectCategory)
  ) {
    return value as ProjectCategory;
  }
  return 'Commercial';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Initialize store on boot
  readStore();

  // Public API routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/projects', (_req, res) => {
    const store = readStore();
    const published = store.projects
      .filter((p) => p.is_published)
      .sort((a, b) => a.sort_order - b.sort_order);
    res.json(published);
  });

  app.get('/api/settings', (_req, res) => {
    const store = readStore();
    res.json(store.settings);
  });

  // Auth routes
  app.get('/api/auth/status', (req, res) => {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    const cooldown = getCooldownRemaining(getClientKey(req));
    res.json({
      authenticated: Boolean(verified),
      needsSetup: needsAdminSetup(),
      adminEmail: ADMIN_EMAIL,
      cooldownRemainingSeconds: cooldown,
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    if (!needsAdminSetup()) {
      res.status(403).json({ error: 'Admin password is already configured.' });
      return;
    }
    const { email, password } = req.body as { email?: string; password?: string };
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (normalizedEmail !== ADMIN_EMAIL) {
      res.status(403).json({ error: `Only ${ADMIN_EMAIL} is permitted.` });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res
        .status(400)
        .json({ error: 'Choose a password of at least 8 characters.' });
      return;
    }
    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    fs.writeFileSync(
      ADMIN_FILE,
      JSON.stringify({ email: ADMIN_EMAIL, salt, passwordHash }, null, 2),
      'utf8'
    );
    const token = createSessionToken(ADMIN_EMAIL);
    res.status(201).json({ token, adminEmail: ADMIN_EMAIL });
  });

  app.post('/api/auth/login', (req, res) => {
    const key = getClientKey(req);
    const activeCooldown = getCooldownRemaining(key);
    if (activeCooldown > 0) {
      res.status(429).json({
        error: `Too many failed attempts. Try again in ${activeCooldown}s.`,
        cooldownRemainingSeconds: activeCooldown,
      });
      return;
    }

    const { email, password } = req.body as { email?: string; password?: string };
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (
      normalizedEmail !== ADMIN_EMAIL ||
      typeof password !== 'string' ||
      !verifyAdminPassword(password)
    ) {
      const lockSeconds = recordFailedAttempt(key);
      if (lockSeconds > 0) {
        res.status(429).json({
          error: `Too many failed attempts. Locked for 5 minutes.`,
          cooldownRemainingSeconds: lockSeconds,
        });
        return;
      }
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    failedAttempts.delete(key);
    const token = createSessionToken(ADMIN_EMAIL);
    res.json({ token, adminEmail: ADMIN_EMAIL });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      revokedTokens.add(token);
    }
    res.json({ ok: true });
  });

  // Protected Admin Project CRUD
  app.get('/api/admin/projects', requireAdmin, (_req, res) => {
    const store = readStore();
    const sorted = [...store.projects].sort((a, b) => a.sort_order - b.sort_order);
    res.json(sorted);
  });

  app.post('/api/admin/projects', requireAdmin, (req, res) => {
    const body = req.body as Partial<Project>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const subtitle = typeof body.subtitle === 'string' ? body.subtitle.trim() : '';
    const duration = typeof body.duration === 'string' ? body.duration.trim() : '0:30';
    const clientName =
      typeof body.client_name === 'string' ? body.client_name.trim() : '';
    const driveUrl = typeof body.drive_url === 'string' ? body.drive_url.trim() : '';
    const fileId =
      extractDriveFileId(driveUrl) ||
      (typeof body.drive_file_id === 'string'
        ? extractDriveFileId(body.drive_file_id)
        : '');

    if (!title) {
      res.status(400).json({ error: 'Project title is required.' });
      return;
    }
    if (driveUrl && !fileId) {
      res.status(400).json({ error: 'Invalid Google Drive URL.' });
      return;
    }
    const thumbUrl =
      typeof body.thumbnail_url === 'string' ? body.thumbnail_url.trim() : '';
    if (thumbUrl && !isSafeHttpUrl(thumbUrl)) {
      res.status(400).json({ error: 'Thumbnail URL must use http or https.' });
      return;
    }

    const store = readStore();
    const maxOrder = store.projects.reduce(
      (max, p) => Math.max(max, p.sort_order),
      -1
    );

    const newProject: Project = {
      id: crypto.randomUUID(),
      title,
      subtitle: subtitle || 'Video Edit · Color Grade',
      category: sanitizeCategory(body.category),
      duration: duration || '0:30',
      drive_url: driveUrl,
      drive_file_id: fileId,
      thumbnail_url: thumbUrl,
      client_name: clientName || 'Studio Client',
      client_logo_url:
        typeof body.client_logo_url === 'string' &&
        isSafeHttpUrl(body.client_logo_url.trim())
          ? body.client_logo_url.trim()
          : '',
      is_featured: Boolean(body.is_featured),
      is_published: body.is_published !== false,
      sort_order: maxOrder + 1,
      created_at: new Date().toISOString(),
    };

    store.projects.push(newProject);
    writeStore(store);
    res.status(201).json(newProject);
  });

  app.patch('/api/admin/projects/reorder', requireAdmin, (req, res) => {
    const { orderedIds } = req.body as { orderedIds?: string[] };
    if (!Array.isArray(orderedIds)) {
      res.status(400).json({ error: 'orderedIds array is required.' });
      return;
    }
    const store = readStore();
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));

    store.projects = store.projects
      .map((p) => ({
        ...p,
        sort_order: orderMap.has(p.id)
          ? (orderMap.get(p.id) as number)
          : p.sort_order + orderedIds.length,
      }))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((p, idx) => ({ ...p, sort_order: idx }));

    writeStore(store);
    res.json(store.projects);
  });

  app.patch('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const body = req.body as Partial<Project>;
    const store = readStore();
    const index = store.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const existing = store.projects[index];
    const nextDriveUrl =
      typeof body.drive_url === 'string'
        ? body.drive_url.trim()
        : existing.drive_url;
    let nextFileId = existing.drive_file_id;
    if (typeof body.drive_url === 'string') {
      if (nextDriveUrl === '') {
        nextFileId = '';
      } else {
        const extracted = extractDriveFileId(nextDriveUrl);
        if (!extracted) {
          res.status(400).json({ error: 'Invalid Google Drive URL.' });
          return;
        }
        nextFileId = extracted;
      }
    }

    const nextThumb =
      typeof body.thumbnail_url === 'string'
        ? body.thumbnail_url.trim()
        : existing.thumbnail_url;
    if (nextThumb && !isSafeHttpUrl(nextThumb)) {
      res.status(400).json({ error: 'Thumbnail URL must use http or https.' });
      return;
    }

    const updated: Project = {
      ...existing,
      title:
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim()
          : existing.title,
      subtitle:
        typeof body.subtitle === 'string'
          ? body.subtitle.trim()
          : existing.subtitle,
      category:
        body.category !== undefined
          ? sanitizeCategory(body.category)
          : existing.category,
      duration:
        typeof body.duration === 'string' && body.duration.trim()
          ? body.duration.trim()
          : existing.duration,
      drive_url: nextDriveUrl,
      drive_file_id: nextFileId,
      thumbnail_url: nextThumb,
      client_name:
        typeof body.client_name === 'string'
          ? body.client_name.trim()
          : existing.client_name,
      is_featured:
        typeof body.is_featured === 'boolean'
          ? body.is_featured
          : existing.is_featured,
      is_published:
        typeof body.is_published === 'boolean'
          ? body.is_published
          : existing.is_published,
    };

    store.projects[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const filtered = store.projects.filter((p) => p.id !== id);
    if (filtered.length === store.projects.length) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    store.projects = filtered
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((p, idx) => ({ ...p, sort_order: idx }));
    writeStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = req.body as Partial<SiteSettings>;
    const store = readStore();
    const showreelDriveUrl =
      typeof body.showreelDriveUrl === 'string'
        ? body.showreelDriveUrl.trim()
        : store.settings.showreelDriveUrl;

    if (showreelDriveUrl && !extractDriveFileId(showreelDriveUrl)) {
      res.status(400).json({ error: 'Invalid Showreel Google Drive link.' });
      return;
    }

    const nextSettings: SiteSettings = {
      stats: {
        views: body.stats?.views?.trim() || store.settings.stats.views,
        retention:
          body.stats?.retention?.trim() || store.settings.stats.retention,
        projects: body.stats?.projects?.trim() || store.settings.stats.projects,
        deliveryTime:
          body.stats?.deliveryTime?.trim() || store.settings.stats.deliveryTime,
      },
      showreelDriveUrl,
      contactEmail:
        typeof body.contactEmail === 'string' && body.contactEmail.trim()
          ? body.contactEmail.trim()
          : store.settings.contactEmail,
      socialLinks: {
        instagram: isSafeHttpUrl(body.socialLinks?.instagram)
          ? body.socialLinks!.instagram
          : store.settings.socialLinks.instagram,
        youtube: isSafeHttpUrl(body.socialLinks?.youtube)
          ? body.socialLinks!.youtube
          : store.settings.socialLinks.youtube,
        twitter: isSafeHttpUrl(body.socialLinks?.twitter)
          ? body.socialLinks!.twitter
          : store.settings.socialLinks.twitter,
        linkedin: isSafeHttpUrl(body.socialLinks?.linkedin)
          ? body.socialLinks!.linkedin
          : store.settings.socialLinks.linkedin,
      },
    };

    store.settings = nextSettings;
    writeStore(store);
    res.json(nextSettings);
  });

  // Vite dev middleware vs static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cherryhazee server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
