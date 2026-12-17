export type ProjectCategory =
  | 'Commercial'
  | 'Short-form'
  | 'Long-form'
  | 'Social'
  | 'Podcast';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Commercial',
  'Short-form',
  'Long-form',
  'Social',
  'Podcast',
];

export interface Project {
  id: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  duration: string;
  drive_url: string;
  drive_file_id: string;
  thumbnail_url?: string;
  client_name: string;
  client_logo_url?: string;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  created_at: string;
}

export type ProjectInput = Omit<Project, 'id' | 'created_at' | 'sort_order'> & {
  sort_order?: number;
};

export interface HeroStats {
  views: string;
  retention: string;
  projects: string;
  deliveryTime: string;
}

export interface SocialLinks {
  instagram: string;
  youtube: string;
  twitter: string;
  linkedin: string;
}

export interface SiteSettings {
  stats: HeroStats;
  showreelDriveUrl: string;
  contactEmail: string;
  socialLinks: SocialLinks;
}

export interface AdminAuthStatus {
  authenticated: boolean;
  needsSetup: boolean;
  adminEmail: string;
  cooldownRemainingSeconds?: number;
}
