import { SEED_PROJECTS, SEED_SETTINGS } from '../content/studio';
import type {
  AdminAuthStatus,
  Project,
  ProjectInput,
  SiteSettings,
} from '../types/portfolio';

let authTokenMemory: string | null = null;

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

async function parseJson<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Studio API endpoint is unavailable in static hosting mode.');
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
  try {
    const res = await fetch('/api/projects');
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return SEED_PROJECTS;
    }
    return await parseJson<Project[]>(res);
  } catch {
    return SEED_PROJECTS;
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch('/api/settings');
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return SEED_SETTINGS;
    }
    return await parseJson<SiteSettings>(res);
  } catch {
    return SEED_SETTINGS;
  }
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await fetch('/api/auth/status', {
    headers: authHeaders(),
  });
  return parseJson<AdminAuthStatus>(res);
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
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseJson<{ token: string; adminEmail: string }>(res);
  setAdminToken(data.token);
  return data;
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: authHeaders(),
  }).catch(() => {});
  setAdminToken(null);
}

export async function fetchAllProjectsAdmin(): Promise<Project[]> {
  const res = await fetch('/api/admin/projects', {
    headers: authHeaders(),
  });
  return parseJson<Project[]>(res);
}

export async function createProjectAdmin(input: ProjectInput): Promise<Project> {
  const res = await fetch('/api/admin/projects', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return parseJson<Project>(res);
}

export async function updateProjectAdmin(
  id: string,
  patch: Partial<ProjectInput>
): Promise<Project> {
  const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(patch),
  });
  return parseJson<Project>(res);
}

export async function deleteProjectAdmin(id: string): Promise<void> {
  const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function reorderProjectsAdmin(orderedIds: string[]): Promise<Project[]> {
  const res = await fetch('/api/admin/projects/reorder', {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ orderedIds }),
  });
  return parseJson<Project[]>(res);
}

export async function updateSiteSettingsAdmin(
  settings: SiteSettings
): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(settings),
  });
  return parseJson<SiteSettings>(res);
}
