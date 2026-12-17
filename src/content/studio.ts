import type { Project, SiteSettings } from '../types/portfolio';

export const SHOWREEL_FALLBACK_THUMBNAIL =
  '/src/assets/images/hero_phone_campaign_1797515246142.jpg';

export const SEED_SETTINGS: SiteSettings = {
  stats: {
    views: '50M+',
    retention: '85%',
    projects: '800+',
    deliveryTime: '24hr',
  },
  showreelDriveUrl: '',
  contactEmail: 'ankushisediting@gmail.com',
  socialLinks: {
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
    twitter: 'https://x.com',
    linkedin: 'https://linkedin.com',
  },
};

export const SEED_PROJECTS: Project[] = [
  {
    id: 'seed-nova-campaign',
    title: 'Nova — Global Campaign',
    subtitle: 'Brand Commercial · Color Grade',
    category: 'Commercial',
    duration: '0:45',
    drive_url: '',
    drive_file_id: '',
    thumbnail_url: '/src/assets/images/project_nova_campaign_1797515246275.jpg',
    client_name: 'Nova Studio',
    client_logo_url: '',
    is_featured: true,
    is_published: true,
    sort_order: 0,
    created_at: '2026-01-12T10:00:00.000Z',
  },
  {
    id: 'seed-pulse-reels',
    title: 'Pulse — Social Reels',
    subtitle: 'Motion Graphics',
    category: 'Short-form',
    duration: '0:28',
    drive_url: '',
    drive_file_id: '',
    thumbnail_url: '/src/assets/images/project_pulse_reels_1797515243274.jpg',
    client_name: 'Pulse Audio',
    client_logo_url: '',
    is_featured: false,
    is_published: true,
    sort_order: 1,
    created_at: '2026-01-18T10:00:00.000Z',
  },
  {
    id: 'seed-orbit-doc',
    title: 'Orbit — YouTube Doc',
    subtitle: 'Edit + Color Grade',
    category: 'Long-form',
    duration: '14:20',
    drive_url: '',
    drive_file_id: '',
    thumbnail_url: '/src/assets/images/project_orbit_doc_1797515247503.jpg',
    client_name: 'Orbit Media',
    client_logo_url: '',
    is_featured: true,
    is_published: true,
    sort_order: 2,
    created_at: '2026-02-02T10:00:00.000Z',
  },
  {
    id: 'seed-apex-ad',
    title: 'Apex — Product Ad',
    subtitle: 'Sound Design · VFX',
    category: 'Commercial',
    duration: '0:30',
    drive_url: '',
    drive_file_id: '',
    thumbnail_url: '/src/assets/images/project_apex_ad_1797515247496.jpg',
    client_name: 'Apex Athletics',
    client_logo_url: '',
    is_featured: false,
    is_published: true,
    sort_order: 3,
    created_at: '2026-02-14T10:00:00.000Z',
  },
  {
    id: 'seed-luma-event',
    title: 'Luma — Event Film',
    subtitle: 'Trailer · Motion',
    category: 'Social',
    duration: '1:15',
    drive_url: '',
    drive_file_id: '',
    thumbnail_url: '/src/assets/images/project_luma_event_1797515247697.jpg',
    client_name: 'Luma Summit',
    client_logo_url: '',
    is_featured: false,
    is_published: true,
    sort_order: 4,
    created_at: '2026-03-01T10:00:00.000Z',
  },
];

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  company: string;
  quote: string;
}

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 't1',
    name: 'Marcus Vance',
    role: 'Head of Brand',
    company: 'Apex Athletics',
    quote:
      'Our product launch cut held 82% average view duration across paid social and cut our CPA by nearly a third in two weeks.',
  },
  {
    id: 't2',
    name: 'Elena Rostova',
    role: 'Executive Producer',
    company: 'Orbit Media',
    quote:
      'Cherryhazee turned 90 gigabytes of unscripted documentary footage into a tight 14-minute episode on our first round of notes.',
  },
  {
    id: 't3',
    name: 'Devon Brooks',
    role: 'Founder',
    company: 'Pulse Audio',
    quote:
      'Consistent 24-hour turnarounds, sharp sound design, and zero hand-holding. They understand pacing better than any agency we have hired.',
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    id: 'turnaround',
    question: 'How long does it take to edit a video?',
    answer:
      'Most short-form videos are delivered within 24–48 hours, while long-form documentaries and commercial cuts typically take 3–4 days depending on footage volume.',
  },
  {
    id: 'revisions',
    question: 'Can I request revisions after delivery?',
    answer:
      'Yes. Every project includes structured frame-accurate revision rounds until the pacing, color grade, captions, and sound mix feel completely dialed in.',
  },
  {
    id: 'platforms',
    question: 'Which platforms do you support?',
    answer:
      'YouTube, TikTok, Instagram Reels, and LinkedIn. We deliver native 16:9, 9:16 vertical, and 4:5 paid-social aspect ratios from the same edit.',
  },
  {
    id: 'music',
    question: 'Do you provide music and sound effects?',
    answer:
      'Yes, a library of fully licensed, royalty-free music and custom SFX stems so every video is broadcast-ready and copyright-safe across all channels.',
  },
];
