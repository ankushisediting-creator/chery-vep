import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  SEED_PROJECTS,
  SEED_SETTINGS,
  SHOWREEL_FALLBACK_THUMBNAIL,
} from './content/studio';
import { extractDriveFileId } from './lib/drive';
import {
  subscribePublishedProjects,
  subscribeSiteSettings,
} from './services/projects';
import type { Project, SiteSettings } from './types/portfolio';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { VideoModal, type VideoModalData } from './components/VideoModal';

const Projects = lazy(() =>
  import('./components/Projects').then((m) => ({ default: m.Projects }))
);
const Testimonials = lazy(() =>
  import('./components/Testimonials').then((m) => ({ default: m.Testimonials }))
);
const FAQ = lazy(() =>
  import('./components/FAQ').then((m) => ({ default: m.FAQ }))
);
const CTA = lazy(() =>
  import('./components/CTA').then((m) => ({ default: m.CTA }))
);
const Footer = lazy(() =>
  import('./components/Footer').then((m) => ({ default: m.Footer }))
);
const AdminPage = lazy(() =>
  import('./components/admin/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function SectionFallback() {
  return (
    <div className="mx-auto max-w-[1100px] px-5 py-12 sm:px-8">
      <div className="h-40 animate-pulse rounded-[20px] bg-[#1C2541]/40" />
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [projects, setProjects] = useState<Project[]>(SEED_PROJECTS);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(SEED_SETTINGS);
  const [activeVideo, setActiveVideo] = useState<VideoModalData | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname === to) return;
    window.history.pushState({}, '', to);
    setPathname(to);
    window.scrollTo({ top: 0 });
  }, []);

  // Listen to browser back/forward
  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Secret keyboard shortcut Ctrl+Shift+A to open /cherry-admin
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigate('/cherry-admin');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  // Live Firestore subscriptions for published projects and studio settings
  useEffect(() => {
    setLoadingProjects(true);
    setProjectsError(null);

    const unsubProjects = subscribePublishedProjects(
      (list) => {
        setProjects(list);
        setLoadingProjects(false);
      },
      (err) => {
        let friendly = 'Unable to load portfolio projects.';
        if (err instanceof Error && err.message) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            if (parsed?.error) friendly = parsed.error;
          } catch {
            friendly = err.message;
          }
        }
        setProjectsError(friendly);
        setLoadingProjects(false);
      }
    );

    const unsubSettings = subscribeSiteSettings((nextSettings) => {
      setSettings(nextSettings);
    });

    return () => {
      unsubProjects();
      unsubSettings();
    };
  }, [retryCounter]);

  const handleRetry = useCallback(() => {
    setRetryCounter((c) => c + 1);
  }, []);

  const isAdminRoute =
    pathname === '/cherry-admin' || pathname === '/cherry-admin/';

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#0B132B]">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#3A506B] border-t-[#5BC0BE]" />
          </div>
        }
      >
        <AdminPage
          settings={settings}
          onSettingsUpdated={(next) => setSettings(next)}
          onExitAdmin={() => navigate('/')}
        />
      </Suspense>
    );
  }

  const showreelFileId = extractDriveFileId(settings.showreelDriveUrl);

  const openShowreel = () => {
    setActiveVideo({
      title: 'Cherryhazee — Studio Showreel',
      subtitle: 'Commercial · Short-form · Documentary',
      category: 'Commercial',
      duration: '1:20',
      clientName: 'Cherryhazee',
      driveFileId: showreelFileId,
      driveUrl: settings.showreelDriveUrl,
      thumbnailUrl: SHOWREEL_FALLBACK_THUMBNAIL,
    });
  };

  const openProjectModal = (project: Project) => {
    setActiveVideo({
      title: project.title,
      subtitle: project.subtitle,
      category: project.category,
      duration: project.duration,
      clientName: project.client_name,
      driveFileId: project.drive_file_id,
      driveUrl: project.drive_url,
      thumbnailUrl: project.thumbnail_url,
    });
  };

  return (
    <div className="relative min-h-screen bg-[#0B132B] text-white">
      {/* Subtle 2.5% Fixed Film-Grain Noise Overlay */}
      <div
        aria-hidden="true"
        className="film-grain pointer-events-none fixed inset-0 z-30"
      />

      <Navbar contactEmail={settings.contactEmail} />

      <main>
        <Hero settings={settings} onWatchShowreel={openShowreel} />

        <Suspense fallback={<SectionFallback />}>
          <Projects
            projects={projects}
            loading={loadingProjects}
            error={projectsError}
            onRetry={handleRetry}
            onSelectProject={openProjectModal}
          />
          <Testimonials stats={settings.stats} />
          <FAQ contactEmail={settings.contactEmail} />
          <CTA contactEmail={settings.contactEmail} />
        </Suspense>
      </main>

      <Suspense fallback={null}>
        <Footer
          settings={settings}
          onNavigateAdmin={() => navigate('/cherry-admin')}
        />
      </Suspense>

      <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
    </div>
  );
}
