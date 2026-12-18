import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { SEED_PROJECTS, SEED_SETTINGS } from '../content/studio';
import { extractDriveFileId, isSafeHttpUrl } from '../lib/drive';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  PROJECT_CATEGORIES,
  type Project,
  type ProjectCategory,
  type ProjectInput,
  type SiteSettings,
} from '../types/portfolio';

export interface FirebaseAuthState {
  authReady: boolean;
  user: User | null;
  isAuthorizedAdmin: boolean;
}

const VALID_CATEGORY_SET = new Set<ProjectCategory>(PROJECT_CATEGORIES);

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const str = typeof val === 'string' ? val.trim() : '';
  const resolved = str || fallback;
  return resolved.slice(0, maxLen);
}

function clampOptionalString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeCategory(val: unknown): ProjectCategory {
  if (typeof val === 'string' && VALID_CATEGORY_SET.has(val as ProjectCategory)) {
    return val as ProjectCategory;
  }
  return 'Commercial';
}

function sanitizeSortOrder(val: unknown, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? Math.trunc(val) : fallback;
  return Math.max(0, Math.min(10000, num));
}

function buildProjectPayload(
  input: ProjectInput,
  sortOrder: number,
  createdAt: string
) {
  const driveUrl = clampOptionalString(input.drive_url, 500);
  const extractedId =
    extractDriveFileId(driveUrl) ||
    extractDriveFileId(clampOptionalString(input.drive_file_id, 128));
  const rawThumb = clampOptionalString(input.thumbnail_url, 500);
  const safeThumb = rawThumb && isSafeHttpUrl(rawThumb) ? rawThumb : '';

  return {
    title: clampString(input.title, 'Untitled Project', 120),
    subtitle: clampOptionalString(input.subtitle || 'Video Edit · Color Grade', 180),
    category: sanitizeCategory(input.category),
    duration: clampString(input.duration, '0:30', 20),
    drive_url: driveUrl,
    drive_file_id: extractedId.slice(0, 128),
    thumbnail_url: safeThumb,
    client_name: clampString(input.client_name, 'Studio Client', 100),
    client_logo_url: clampOptionalString(input.client_logo_url, 500),
    is_featured: Boolean(input.is_featured),
    is_published: input.is_published !== false,
    sort_order: sanitizeSortOrder(sortOrder, 0),
    created_at: clampString(createdAt, new Date().toISOString(), 64),
  };
}

function docToProject(id: string, data: Record<string, unknown>): Project {
  return {
    id,
    title: clampString(data.title, 'Untitled Project', 120),
    subtitle: clampOptionalString(data.subtitle, 180),
    category: sanitizeCategory(data.category),
    duration: clampString(data.duration, '0:30', 20),
    drive_url: clampOptionalString(data.drive_url, 500),
    drive_file_id: clampOptionalString(data.drive_file_id, 128),
    thumbnail_url: clampOptionalString(data.thumbnail_url, 500),
    client_name: clampString(data.client_name, 'Studio Client', 100),
    client_logo_url: clampOptionalString(data.client_logo_url, 500),
    is_featured: Boolean(data.is_featured),
    is_published: Boolean(data.is_published),
    sort_order: sanitizeSortOrder(data.sort_order, 0),
    created_at: clampString(data.created_at, new Date().toISOString(), 64),
  };
}

function settingsToFirestore(settings: SiteSettings) {
  return {
    views: clampString(settings.stats.views, SEED_SETTINGS.stats.views, 30),
    retention: clampString(settings.stats.retention, SEED_SETTINGS.stats.retention, 30),
    projects: clampString(settings.stats.projects, SEED_SETTINGS.stats.projects, 30),
    deliveryTime: clampString(
      settings.stats.deliveryTime,
      SEED_SETTINGS.stats.deliveryTime,
      30
    ),
    showreelDriveUrl: clampOptionalString(settings.showreelDriveUrl, 500),
    contactEmail: clampString(settings.contactEmail, ADMIN_EMAIL, 120),
    instagram: clampOptionalString(settings.socialLinks.instagram, 300),
    youtube: clampOptionalString(settings.socialLinks.youtube, 300),
    twitter: clampOptionalString(settings.socialLinks.twitter, 300),
    linkedin: clampOptionalString(settings.socialLinks.linkedin, 300),
  };
}

function firestoreToSettings(data: Record<string, unknown>): SiteSettings {
  return {
    stats: {
      views: clampString(data.views, SEED_SETTINGS.stats.views, 30),
      retention: clampString(data.retention, SEED_SETTINGS.stats.retention, 30),
      projects: clampString(data.projects, SEED_SETTINGS.stats.projects, 30),
      deliveryTime: clampString(
        data.deliveryTime,
        SEED_SETTINGS.stats.deliveryTime,
        30
      ),
    },
    showreelDriveUrl: clampOptionalString(data.showreelDriveUrl, 500),
    contactEmail: clampString(data.contactEmail, SEED_SETTINGS.contactEmail, 120),
    socialLinks: {
      instagram: clampOptionalString(data.instagram, 300),
      youtube: clampOptionalString(data.youtube, 300),
      twitter: clampOptionalString(data.twitter, 300),
      linkedin: clampOptionalString(data.linkedin, 300),
    },
  };
}

export function isUserAuthorizedAdmin(user: User | null): boolean {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    (user.email || '').toLowerCase() === ADMIN_EMAIL
  );
}

export function subscribeAdminAuth(
  onChange: (state: FirebaseAuthState) => void
): Unsubscribe {
  return onAuthStateChanged(auth, (user) => {
    onChange({
      authReady: true,
      user,
      isAuthorizedAdmin: isUserAuthorizedAdmin(user),
    });
  });
}

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  if (!isUserAuthorizedAdmin(user)) {
    const signedInEmail = user.email || 'unknown account';
    await signOut(auth);
    throw new Error(
      `Signed in as ${signedInEmail}, which is not authorized. Please sign in with ${ADMIN_EMAIL}.`
    );
  }
  return user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export function subscribePublishedProjects(
  onData: (projects: Project[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'projects';
  const liveQuery = query(
    collection(db, path),
    where('is_published', '==', true),
    limit(50)
  );
  return onSnapshot(
    liveQuery,
    (snapshot) => {
      if (snapshot.empty) {
        onData([...SEED_PROJECTS]);
        return;
      }
      const list = snapshot.docs
        .map((d) => docToProject(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sort_order - b.sort_order);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error
            ? wrapped
            : new Error('Unable to load portfolio projects.')
        );
      }
    }
  );
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'site_settings/global';
  const ref = doc(db, 'site_settings', 'global');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(SEED_SETTINGS);
        return;
      }
      onData(firestoreToSettings(snapshot.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError) {
          onError(
            wrapped instanceof Error
              ? wrapped
              : new Error('Unable to load studio settings.')
          );
        }
      }
    }
  );
}

export function subscribeAllProjectsAdmin(
  onData: (projects: Project[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'projects';
  const liveQuery = query(collection(db, path), limit(50));
  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => docToProject(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sort_order - b.sort_order);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error
            ? wrapped
            : new Error('Unable to load admin projects.')
        );
      }
    }
  );
}

export async function createProjectAdmin(
  input: ProjectInput,
  nextSortOrder: number
): Promise<Project> {
  const id = `proj-${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const path = `projects/${id}`;
  const createdAt = new Date().toISOString();
  const payload = buildProjectPayload(input, nextSortOrder, createdAt);

  try {
    await setDoc(doc(db, 'projects', id), payload);
    return { id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedStarterProjectsAdmin(): Promise<void> {
  const path = 'projects';
  try {
    const batch = writeBatch(db);
    for (const seed of SEED_PROJECTS) {
      const payload = buildProjectPayload(
        {
          title: seed.title,
          subtitle: seed.subtitle,
          category: seed.category,
          duration: seed.duration,
          drive_url: seed.drive_url,
          drive_file_id: seed.drive_file_id,
          thumbnail_url: seed.thumbnail_url,
          client_name: seed.client_name,
          client_logo_url: seed.client_logo_url,
          is_featured: seed.is_featured,
          is_published: seed.is_published,
        },
        seed.sort_order,
        seed.created_at
      );
      batch.set(doc(db, 'projects', seed.id), payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateProjectAdmin(
  existing: Project,
  patch: Partial<ProjectInput>
): Promise<Project> {
  const path = `projects/${existing.id}`;
  const mergedInput: ProjectInput = {
    title: patch.title ?? existing.title,
    subtitle: patch.subtitle ?? existing.subtitle,
    category: patch.category ?? existing.category,
    duration: patch.duration ?? existing.duration,
    drive_url: patch.drive_url ?? existing.drive_url,
    drive_file_id:
      typeof patch.drive_url === 'string'
        ? extractDriveFileId(patch.drive_url)
        : (patch.drive_file_id ?? existing.drive_file_id),
    thumbnail_url: patch.thumbnail_url ?? existing.thumbnail_url,
    client_name: patch.client_name ?? existing.client_name,
    client_logo_url: patch.client_logo_url ?? existing.client_logo_url,
    is_featured: patch.is_featured ?? existing.is_featured,
    is_published: patch.is_published ?? existing.is_published,
    sort_order: patch.sort_order ?? existing.sort_order,
  };

  const fullPayload = buildProjectPayload(
    mergedInput,
    mergedInput.sort_order ?? existing.sort_order,
    existing.created_at
  );
  // Exclude immutable created_at from updateDoc payload so affectedKeys matches firestore.rules
  const { created_at: _immutable, ...mutableFields } = fullPayload;

  try {
    await updateDoc(doc(db, 'projects', existing.id), mutableFields);
    return { id: existing.id, ...fullPayload };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectAdmin(id: string): Promise<void> {
  const path = `projects/${id}`;
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reorderProjectsAdmin(
  orderedProjects: Project[]
): Promise<void> {
  const path = 'projects';
  try {
    const batch = writeBatch(db);
    orderedProjects.forEach((project, idx) => {
      batch.update(doc(db, 'projects', project.id), {
        sort_order: sanitizeSortOrder(idx, idx),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateSiteSettingsAdmin(
  settings: SiteSettings
): Promise<SiteSettings> {
  const path = 'site_settings/global';
  const payload = settingsToFirestore(settings);
  try {
    await setDoc(doc(db, 'site_settings', 'global'), payload);
    return firestoreToSettings(payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
