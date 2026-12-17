import type { ProjectCategory } from '../types/portfolio';

const DRIVE_PATTERNS: RegExp[] = [
  /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/,
  /drive\.google\.com\/open\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,})/,
  /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,})/,
  /drive\.google\.com\/thumbnail\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,})/,
  /[?&]id=([a-zA-Z0-9_-]{10,})/,
];

export function extractDriveFileId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  // Allow pasting a raw Google Drive file ID directly if valid format
  if (/^[a-zA-Z0-9_-]{20,64}$/.test(trimmed)) {
    return trimmed;
  }

  for (const pattern of DRIVE_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return '';
}

export function isValidDriveUrl(url: string): boolean {
  if (!url.trim()) return false;
  return extractDriveFileId(url).length >= 10;
}

export function getDriveEmbedUrl(fileId: string): string {
  if (!fileId) return '';
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
}

export function getDriveThumbnailUrl(fileId: string): string {
  if (!fileId) return '';
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1000`;
}

export function isVerticalCategory(category: ProjectCategory): boolean {
  return category === 'Short-form' || category === 'Social';
}

export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resolveProjectThumbnail(project: {
  thumbnail_url?: string;
  drive_file_id?: string;
}): string {
  if (project.thumbnail_url && isSafeHttpUrl(project.thumbnail_url)) {
    return project.thumbnail_url;
  }
  if (project.drive_file_id) {
    return getDriveThumbnailUrl(project.drive_file_id);
  }
  return '';
}
