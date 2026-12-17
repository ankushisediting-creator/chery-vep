import { SEED_PROJECTS, SEED_SETTINGS } from '../content/studio';
import { extractDriveFileId, isSafeHttpUrl } from '../lib/drive';
import type {
  AdminAuthStatus,
  Project,
  ProjectInput,
  SiteSettings,
} from '../types/portfolio';

const ADMIN_EMAIL = 'ankushisediting@gmail.com';
const STATIC_ADMIN_SHA256 =
  'fc68190462e2efa6579be33ff71b81c57a6a64b356d6d8a6fa19cbd59e983bbf';
const LS_PROJECTS_KEY = 'cherryhazee_projects_v1';
const LS_SETTINGS_KEY = 'cherryhazee_settings_v1';

let authTokenMemory: string | null = null;
let staticModeDetected = false;
let staticAuthenticated = false;
let staticFailedCount = 0;
let staticLockedUntil = 0;

export function setAdminToken(token: string | null): void {
  authTokenMemory = token;
}

export function getAdminToken(): string | null {
  return authTokenMemory;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  if (authTokenMemory) {
    headers['Authorization'] = `Bearer ${authTokenMemory}`;
  }
  return headers;
}

function isJsonResponse(res: Response): boolean {
  const contentType = res.headers.get('content-type') || '';
  return contentType.includes('application/json');
}

function readLocalProjects(): Project[] {
  try {
    const raw = window.localStorage.getItem(LS_PROJECTS_KEY);
    if (!raw) return [...SEED_PROJECTS];
    const parsed = JSON.parse(raw) as Project[];
    return Array.isArray(parsed) ? parsed : [...SEED_PROJECTS];
  } catch {
    return [...SEED_PROJECTS];
  }
}

function writeLocalProjects(projects: Project[]): void {
  try {
    window.localStorage.setItem(LS_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalSettings(): SiteSettings {
  try {
    const raw = window.localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return SEED_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    return {
      ...SEED_SETTINGS,
      ...parsed,
      stats: { ...SEED_SETTINGS.stats, ...parsed.stats },
      socialLinks: { ...SEED_SETTINGS.socialLinks, ...parsed.socialLinks },
    };
  } catch {
    return SEED_SETTINGS;
  }
}

function writeLocalSettings(settings: SiteSettings): void {
  try {
    window.localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!isJsonResponse(res)) {
    staticModeDetected = true;
    throw new Error('STATIC_MODE');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`;
    const err = new Error(message) as Error & {
      status?: number;
      cooldownRemainingSeconds?: number;
    };
    err.status = res.status;
    if (typeof data?.cooldownRemainingSeconds === 'number') {
      err.cooldownRemainingSeconds = data.cooldownRemainingSeconds;
    }
    throw err;
  }
  return data as T;
}

export async function fetchPublishedProjects(): Promise<Project[]> {
  if (staticModeDetected) {
    return readLocalProjects()
      .filter((p) => p.is_published)
      .sort((a, b) => a.sort_order - b.sort_order);
  }
  try {
    const res = await fetch('/api/projects');
    if (!isJsonResponse(res)) {
      staticModeDetected = true;
      return readLocalProjects()
        .filter((p) => p.is_published)
        .sort((a, b) => a.sort_order - b.sort_order);
    }
    return await parseJson<Project[]>(res);
  } catch {
    return readLocalProjects()
      .filter((p) => p.is_published)
      .sort((a, b) => a.sort_order - b.sort_order);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (staticModeDetected) {
    return readLocalSettings();
  }
  try {
    const res = await fetch('/api/settings');
    if (!isJsonResponse(res)) {
      staticModeDetected = true;
      return readLocalSettings();
    }
    return await parseJson<SiteSettings>(res);
  } catch {
    return readLocalSettings();
  }
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  if (!staticModeDetected) {
    try {
      const res = await fetch('/api/auth/status', {
        headers: authHeaders(),
      });
      if (isJsonResponse(res)) {
        return await parseJson<AdminAuthStatus>(res);
      }
      staticModeDetected = true;
    } catch {
      staticModeDetected = true;
    }
  }

  const cooldown =
    staticLockedUntil > Date.now()
      ? Math.ceil((staticLockedUntil - Date.now()) / 1000)
      : 0;
  return {
    authenticated: staticAuthenticated,
    needsSetup: false,
    adminEmail: ADMIN_EMAIL,
    cooldownRemainingSeconds: cooldown,
  };
}

export async function setupAdminPassword(
  email: string,
  password: string
): Promise<{ token: string; adminEmail: string }> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseJson<{ token: string; adminEmail: string }>(res);
  setAdminToken(data.token);
  return data;
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ token: string; adminEmail: string }> {
  if (!staticModeDetected) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (isJsonResponse(res)) {
      const data = await parseJson<{ token: string; adminEmail: string }>(res);
      setAdminToken(data.token);
      return data;
    }
    staticModeDetected = true;
  }

  // Static Vercel fallback verification
  if (staticLockedUntil > Date.now()) {
    const remaining = Math.ceil((staticLockedUntil - Date.now()) / 1000);
    const err = new Error(
      `Too many failed attempts. Try again in ${remaining}s.`
    ) as Error & { cooldownRemainingSeconds?: number };
    err.cooldownRemainingSeconds = remaining;
    throw err;
  }

  const digest = await sha256Hex(password);
  if (
    email.trim().toLowerCase() !== ADMIN_EMAIL ||
    digest !== STATIC_ADMIN_SHA256
  ) {
    staticFailedCount += 1;
    if (staticFailedCount >= 5) {
      staticLockedUntil = Date.now() + 5 * 60 * 1000;
      const err = new Error(
        'Too many failed attempts. Locked for 5 minutes.'
      ) as Error & { cooldownRemainingSeconds?: number };
      err.cooldownRemainingSeconds = 300;
      throw err;
    }
    throw new Error('Invalid email or password.');
  }

  staticFailedCount = 0;
  staticAuthenticated = true;
  const token = 'static-session';
  setAdminToken(token);
  return { token, adminEmail: ADMIN_EMAIL };
}

export async function logoutAdmin(): Promise<void> {
  if (!staticModeDetected) {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: authHeaders(),
    }).catch(() => {});
  }
  staticAuthenticated = false;
  setAdminToken(null);
}

export async function fetchAllProjectsAdmin(): Promise<Project[]> {
  if (!staticModeDetected) {
    const res = await fetch('/api/admin/projects', {
      headers: authHeaders(),
    });
    if (isJsonResponse(res)) {
      return parseJson<Project[]>(res);
    }
    staticModeDetected = true;
  }
  return readLocalProjects().sort((a, b) => a.sort_order - b.sort_order);
}

export async function createProjectAdmin(input: ProjectInput): Promise<Project> {
  if (!staticModeDetected) {
    const res = await fetch('/api/admin/projects', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(input),
    });
    if (isJsonResponse(res)) {
      return parseJson<Project>(res);
    }
    staticModeDetected = true;
  }

  const existing = readLocalProjects();
  const maxOrder = existing.reduce((max, p) => Math.max(max, p.sort_order), -1);
  const fileId =
    extractDriveFileId(input.drive_url) ||
    extractDriveFileId(input.drive_file_id || '');
  const created: Project = {
    id: crypto.randomUUID(),
    title: input.title,
    subtitle: input.subtitle || 'Video Edit · Color Grade',
    category: input.category,
    duration: input.duration || '0:30',
    drive_url: input.drive_url || '',
    drive_file_id: fileId,
    thumbnail_url:
      input.thumbnail_url && isSafeHttpUrl(input.thumbnail_url)
        ? input.thumbnail_url
        : '',
    client_name: input.client_name || 'Studio Client',
    client_logo_url: '',
    is_featured: Boolean(input.is_featured),
    is_published: input.is_published !== false,
    sort_order: maxOrder + 1,
    created_at: new Date().toISOString(),
  };
  writeLocalProjects([...existing, created]);
  return created;
}

export async function updateProjectAdmin(
  id: string,
  patch: Partial<ProjectInput>
): Promise<Project> {
  if (!staticModeDetected) {
    const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(patch),
    });
    if (isJsonResponse(res)) {
      return parseJson<Project>(res);
    }
    staticModeDetected = true;
  }

  const existing = readLocalProjects();
  const idx = existing.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Project not found.');
  const prev = existing[idx];
  const nextDriveUrl =
    typeof patch.drive_url === 'string' ? patch.drive_url : prev.drive_url;
  const updated: Project = {
    ...prev,
    ...patch,
    drive_url: nextDriveUrl,
    drive_file_id:
      typeof patch.drive_url === 'string'
        ? extractDriveFileId(nextDriveUrl)
        : prev.drive_file_id,
  };
  existing[idx] = updated;
  writeLocalProjects(existing);
  return updated;
}

export async function deleteProjectAdmin(id: string): Promise<void> {
  if (!staticModeDetected) {
    const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (isJsonResponse(res)) {
      await parseJson<{ ok: boolean }>(res);
      return;
    }
    staticModeDetected = true;
  }

  const next = readLocalProjects()
    .filter((p) => p.id !== id)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p, idx) => ({ ...p, sort_order: idx }));
  writeLocalProjects(next);
}

export async function reorderProjectsAdmin(orderedIds: string[]): Promise<Project[]> {
  if (!staticModeDetected) {
    const res = await fetch('/api/admin/projects/reorder', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ orderedIds }),
    });
    if (isJsonResponse(res)) {
      return parseJson<Project[]>(res);
    }
    staticModeDetected = true;
  }

  const orderMap = new Map<string, number>();
  orderedIds.forEach((id, idx) => orderMap.set(id, idx));
  const next = readLocalProjects()
    .map((p) => ({
      ...p,
      sort_order: orderMap.has(p.id)
        ? (orderMap.get(p.id) as number)
        : p.sort_order + orderedIds.length,
    }))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p, idx) => ({ ...p, sort_order: idx }));
  writeLocalProjects(next);
  return next;
}

export async function updateSiteSettingsAdmin(
  settings: SiteSettings
): Promise<SiteSettings> {
  if (!staticModeDetected) {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(settings),
    });
    if (isJsonResponse(res)) {
      return parseJson<SiteSettings>(res);
    }
    staticModeDetected = true;
  }

  writeLocalSettings(settings);
  return settings;
}
