import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Film,
  FolderKanban,
  GripVertical,
  LogOut,
  Pencil,
  Plus,
  Settings,
  Star,
  Trash2,
} from 'lucide-react';
import {
  extractDriveFileId,
  resolveProjectThumbnail,
} from '../../lib/drive';
import {
  createProjectAdmin,
  deleteProjectAdmin,
  fetchAdminAuthStatus,
  fetchAllProjectsAdmin,
  loginAdmin,
  logoutAdmin,
  reorderProjectsAdmin,
  setupAdminPassword,
  updateProjectAdmin,
  updateSiteSettingsAdmin,
} from '../../services/projects';
import type {
  AdminAuthStatus,
  Project,
  ProjectInput,
  SiteSettings,
} from '../../types/portfolio';
import { LogoWordmark } from '../ui/StudioPrimitives';
import { ProjectSlideOver } from './ProjectSlideOver';

interface AdminPageProps {
  settings: SiteSettings;
  onSettingsUpdated: (next: SiteSettings) => void;
  onProjectsUpdated: () => void;
  onExitAdmin: () => void;
}

type AdminTab = 'projects' | 'settings';

export function AdminPage({
  settings,
  onSettingsUpdated,
  onProjectsUpdated,
  onExitAdmin,
}: AdminPageProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('ankushisediting@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const [slideOverOpen, setSlideOverOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  }, []);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  // Set noindex, nofollow meta tag while on /cherry-admin
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const loadAdminProjects = useCallback(async () => {
    setLoadingProjects(true);
    setProjectsError(null);
    try {
      const list = await fetchAllProjectsAdmin();
      setProjects(list);
    } catch (err) {
      setProjectsError(
        err instanceof Error ? err.message : 'Unable to load projects.'
      );
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setAuthLoading(true);
      try {
        const status = await fetchAdminAuthStatus();
        if (!active) return;
        setAuthStatus(status);
        setEmail(status.adminEmail);
        if (status.cooldownRemainingSeconds) {
          setCooldownSeconds(status.cooldownRemainingSeconds);
        }
        if (status.authenticated) {
          await loadAdminProjects();
        }
      } catch {
        if (active) {
          setAuthError('Could not connect to studio server.');
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAdminProjects]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cooldownSeconds > 0) return;

    setAuthError(null);
    setSubmittingAuth(true);

    try {
      if (authStatus?.needsSetup) {
        if (password.length < 8) {
          setAuthError('Password must be at least 8 characters.');
          setSubmittingAuth(false);
          return;
        }
        if (password !== confirmPassword) {
          setAuthError('Passwords do not match.');
          setSubmittingAuth(false);
          return;
        }
        await setupAdminPassword(email, password);
      } else {
        await loginAdmin(email, password);
      }

      setPassword('');
      setConfirmPassword('');
      setAuthStatus({
        authenticated: true,
        needsSetup: false,
        adminEmail: email,
      });
      await loadAdminProjects();
    } catch (err) {
      const typed = err as Error & { cooldownRemainingSeconds?: number };
      setAuthError(typed.message || 'Authentication failed.');
      if (typed.cooldownRemainingSeconds) {
        setCooldownSeconds(typed.cooldownRemainingSeconds);
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSignOut = async () => {
    await logoutAdmin();
    setAuthStatus((prev) =>
      prev ? { ...prev, authenticated: false } : null
    );
    setProjects([]);
  };

  const handleSaveProject = async (input: ProjectInput) => {
    setSavingProject(true);
    try {
      if (editingProject) {
        const updated = await updateProjectAdmin(editingProject.id, input);
        setProjects((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
        showToast('success', 'Project updated.');
      } else {
        const created = await createProjectAdmin(input);
        setProjects((prev) => [...prev, created]);
        showToast('success', 'Project added.');
      }
      setSlideOverOpen(false);
      setEditingProject(null);
      onProjectsUpdated();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save project.'
      );
    } finally {
      setSavingProject(false);
    }
  };

  const handleToggleField = async (
    project: Project,
    field: 'is_published' | 'is_featured'
  ) => {
    const previous = projects;
    const nextValue = !project[field];

    // Optimistic UI update
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, [field]: nextValue } : p))
    );

    try {
      await updateProjectAdmin(project.id, { [field]: nextValue });
      onProjectsUpdated();
      showToast(
        'success',
        field === 'is_published'
          ? nextValue
            ? 'Project published.'
            : 'Moved to drafts.'
          : nextValue
            ? 'Marked as featured.'
            : 'Removed from featured.'
      );
    } catch (err) {
      // Rollback on error
      setProjects(previous);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Update failed. Reverted.'
      );
    }
  };

  const commitReorder = async (nextList: Project[], previousList: Project[]) => {
    setProjects(nextList);
    try {
      const updated = await reorderProjectsAdmin(nextList.map((p) => p.id));
      setProjects(updated);
      onProjectsUpdated();
      showToast('success', 'Order saved.');
    } catch (err) {
      setProjects(previousList);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Reorder failed. Reverted.'
      );
    }
  };

  const handleDropOnRow = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const previous = [...projects];
    const fromIdx = previous.findIndex((p) => p.id === draggedId);
    const toIdx = previous.findIndex((p) => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedId(null);
      return;
    }
    const next = [...previous];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDraggedId(null);
    await commitReorder(next, previous);
  };

  const handleMoveByOffset = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const previous = [...projects];
    const next = [...previous];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await commitReorder(next, previous);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const targetId = deleteTarget.id;
    try {
      await deleteProjectAdmin(targetId);
      setProjects((prev) => prev.filter((p) => p.id !== targetId));
      setDeleteTarget(null);
      onProjectsUpdated();
      showToast('success', 'Project deleted.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Delete failed.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const saved = await updateSiteSettingsAdmin(settingsDraft);
      onSettingsUpdated(saved);
      showToast('success', 'Studio settings saved.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const showreelValid =
    !settingsDraft.showreelDriveUrl.trim() ||
    extractDriveFileId(settingsDraft.showreelDriveUrl).length >= 10;

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B132B] px-5">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#3A506B] border-t-[#5BC0BE]" />
      </div>
    );
  }

  // Unauthenticated View — Login / First-Run Setup Glass Card
  if (!authStatus?.authenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#0B132B] px-5 py-16">
        <div className="w-full max-w-md rounded-[24px] border border-white/10 bg-[#1C2541]/65 p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-9">
          <div className="mb-8 flex items-center justify-between">
            <LogoWordmark />
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 transition-colors hover:text-[#5BC0BE]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Site</span>
            </button>
          </div>

          <h1 className="font-display text-2xl font-extrabold text-white">
            {authStatus?.needsSetup ? 'Set studio password' : 'Studio sign in'}
          </h1>
          <p className="mt-1.5 text-sm text-white/62">
            {authStatus?.needsSetup
              ? 'Create your admin password to unlock portfolio management.'
              : 'Sign in with your Cherryhazee administrator credentials.'}
          </p>

          {cooldownSeconds > 0 && (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span className="tabular-nums">
                Too many failed attempts. Try again in {cooldownSeconds}s.
              </span>
            </div>
          )}

          {authError && cooldownSeconds === 0 && (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/75">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/75">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  authStatus?.needsSetup
                    ? 'Minimum 8 characters'
                    : 'Enter password'
                }
                className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
              />
            </div>

            {authStatus?.needsSetup && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/75">
                  Confirm password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submittingAuth || cooldownSeconds > 0}
              className="mt-2 w-full rounded-full bg-[#5BC0BE] px-6 py-3 text-sm font-semibold text-[#0B132B] transition-colors hover:bg-[#6fd0ce] disabled:opacity-50"
            >
              {submittingAuth
                ? 'Verifying…'
                : authStatus?.needsSetup
                  ? 'Claim admin access'
                  : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard
  return (
    <div className="min-h-screen bg-[#0B132B] text-white">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur-md ${
            toast.type === 'success'
              ? 'border-[#5BC0BE]/50 bg-[#1C2541]/95 text-[#5BC0BE]'
              : 'border-red-400/50 bg-[#1C2541]/95 text-red-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <AlertCircle className="h-4 w-4" strokeWidth={1.75} />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="flex flex-col justify-between border-b border-[#3A506B]/45 bg-[#1C2541]/45 p-5 lg:w-64 lg:border-r lg:border-b-0 lg:p-6">
          <div>
            <div className="flex items-center justify-between lg:block">
              <LogoWordmark />
              <button
                type="button"
                onClick={onExitAdmin}
                className="inline-flex items-center gap-1.5 text-xs text-white/60 hover:text-[#5BC0BE] lg:mt-4"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Back to portfolio</span>
              </button>
            </div>

            <nav className="mt-6 flex gap-2 lg:mt-8 lg:flex-col">
              <button
                type="button"
                onClick={() => setActiveTab('projects')}
                className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === 'projects'
                    ? 'bg-[#5BC0BE]/15 text-[#5BC0BE]'
                    : 'text-white/70 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <FolderKanban className="h-4 w-4" strokeWidth={1.5} />
                <span>Projects</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === 'settings'
                    ? 'bg-[#5BC0BE]/15 text-[#5BC0BE]'
                    : 'text-white/70 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Settings className="h-4 w-4" strokeWidth={1.5} />
                <span>Settings</span>
              </button>
            </nav>
          </div>

          <div className="mt-6 border-t border-[#3A506B]/40 pt-5 hidden lg:block">
            <p className="truncate text-xs text-white/45">
              {authStatus.adminEmail}
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-[#3A506B]/50 px-3.5 py-2 text-xs font-medium text-white/75 transition-colors hover:border-[#5BC0BE]/50 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Main Panel */}
        <main className="flex-1 p-5 sm:p-8 lg:p-10">
          {activeTab === 'projects' ? (
            <div className="mx-auto max-w-5xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                    Portfolio Projects
                  </h1>
                  <p className="mt-1 text-sm text-white/60">
                    Drag rows to reorder display order, toggle visibility, or
                    attach Google Drive links.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3A506B]/60 px-4 py-2 text-xs font-medium text-white/75 lg:hidden"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Sign out</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setSlideOverOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-[#5BC0BE] px-5 py-2.5 text-sm font-semibold text-[#0B132B] transition-colors hover:bg-[#6fd0ce]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                    <span>Add project</span>
                  </button>
                </div>
              </div>

              {loadingProjects ? (
                <div className="mt-8 space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 animate-pulse rounded-2xl border border-[#3A506B]/35 bg-[#1C2541]/55"
                    />
                  ))}
                </div>
              ) : projectsError ? (
                <div className="mt-8 rounded-2xl border border-red-400/40 bg-red-500/10 p-6 text-center">
                  <p className="text-sm text-red-200">{projectsError}</p>
                  <button
                    type="button"
                    onClick={loadAdminProjects}
                    className="mt-3 rounded-full bg-[#5BC0BE] px-4 py-2 text-xs font-semibold text-[#0B132B]"
                  >
                    Retry
                  </button>
                </div>
              ) : projects.length === 0 ? (
                <div className="mt-8 flex flex-col items-center justify-center rounded-[22px] border border-[#3A506B]/45 bg-[#1C2541]/50 px-6 py-16 text-center">
                  <Film className="mb-3 h-8 w-8 text-[#5BC0BE]" strokeWidth={1.5} />
                  <p className="font-display text-lg font-bold text-white">
                    No projects yet. Add your first one
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setSlideOverOpen(true);
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#5BC0BE] px-5 py-2.5 text-sm font-semibold text-[#0B132B]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                    <span>Add project</span>
                  </button>
                </div>
              ) : (
                <div className="mt-8 space-y-3">
                  {projects.map((project, index) => {
                    const thumb = resolveProjectThumbnail(project);
                    return (
                      <div
                        key={project.id}
                        draggable
                        onDragStart={() => setDraggedId(project.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOnRow(project.id)}
                        className={`flex flex-col gap-4 rounded-2xl border bg-[#1C2541]/65 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                          draggedId === project.id
                            ? 'border-[#5BC0BE] opacity-60'
                            : 'border-[#3A506B]/45 hover:border-[#3A506B]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            title="Drag to reorder"
                            className="cursor-grab text-white/40 hover:text-white active:cursor-grabbing"
                          >
                            <GripVertical className="h-4 w-4" strokeWidth={1.5} />
                          </span>

                          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-[#3A506B]/50 bg-[#0B132B]">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={project.title}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#5BC0BE]">
                                <Film className="h-4 w-4" strokeWidth={1.5} />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-display text-base font-bold text-white">
                              {project.title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-white/55">
                              <span className="text-[#5BC0BE]">
                                {project.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {project.duration}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">
                                {project.client_name}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                          {/* Accessible Reorder Arrows */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              aria-label="Move up"
                              onClick={() => handleMoveByOffset(index, -1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3A506B]/45 text-white/60 hover:text-white disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              disabled={index === projects.length - 1}
                              aria-label="Move down"
                              onClick={() => handleMoveByOffset(index, 1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3A506B]/45 text-white/60 hover:text-white disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                          </div>

                          {/* Published Toggle */}
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleField(project, 'is_published')
                            }
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                              project.is_published
                                ? 'bg-[#5BC0BE]/20 text-[#5BC0BE] border border-[#5BC0BE]/40'
                                : 'bg-[#0B132B]/70 text-white/50 border border-[#3A506B]/50'
                            }`}
                          >
                            {project.is_published ? 'Published' : 'Draft'}
                          </button>

                          {/* Featured Star */}
                          <button
                            type="button"
                            aria-label={
                              project.is_featured
                                ? 'Remove featured status'
                                : 'Mark as featured'
                            }
                            onClick={() =>
                              handleToggleField(project, 'is_featured')
                            }
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                              project.is_featured
                                ? 'border-[#5BC0BE]/50 bg-[#5BC0BE]/15 text-[#5BC0BE]'
                                : 'border-[#3A506B]/50 bg-[#0B132B]/60 text-white/40 hover:text-white'
                            }`}
                          >
                            <Star
                              className={`h-4 w-4 ${
                                project.is_featured ? 'fill-[#5BC0BE]' : ''
                              }`}
                              strokeWidth={1.5}
                            />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            aria-label={`Edit ${project.title}`}
                            onClick={() => {
                              setEditingProject(project);
                              setSlideOverOpen(true);
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3A506B]/50 bg-[#0B132B]/60 text-white/75 transition-colors hover:border-[#5BC0BE]/60 hover:text-[#5BC0BE]"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.5} />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            aria-label={`Delete ${project.title}`}
                            onClick={() => setDeleteTarget(project)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3A506B]/50 bg-[#0B132B]/60 text-white/70 transition-colors hover:border-red-400/50 hover:text-red-300"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Settings View */
            <div className="mx-auto max-w-3xl">
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Studio Settings
              </h1>
              <p className="mt-1 text-sm text-white/60">
                Update hero stats, showreel Google Drive link, contact email,
                and social profiles.
              </p>

              <form onSubmit={handleSaveSettings} className="mt-8 space-y-6">
                <div className="rounded-[22px] border border-[#3A506B]/45 bg-[#1C2541]/60 p-6">
                  <h2 className="font-display text-lg font-bold text-white">
                    Hero &amp; Results Metrics
                  </h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs text-white/70">
                        Views Generated
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.stats.views}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            stats: { ...s.stats, views: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-white/70">
                        Avg. Retention
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.stats.retention}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            stats: { ...s.stats, retention: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-white/70">
                        Projects Done
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.stats.projects}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            stats: { ...s.stats, projects: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-white/70">
                        Avg. Delivery Time
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.stats.deliveryTime}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            stats: { ...s.stats, deliveryTime: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] border border-[#3A506B]/45 bg-[#1C2541]/60 p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-white">
                    Showreel &amp; Contact
                  </h2>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs text-white/70">
                        Showreel Google Drive Link
                      </label>
                      {settingsDraft.showreelDriveUrl.trim() && (
                        <span
                          className={`text-xs font-medium ${
                            showreelValid ? 'text-[#5BC0BE]' : 'text-red-300'
                          }`}
                        >
                          {showreelValid ? 'Valid link' : 'Invalid Drive link'}
                        </span>
                      )}
                    </div>
                    <input
                      type="url"
                      value={settingsDraft.showreelDriveUrl}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({
                          ...s,
                          showreelDriveUrl: e.target.value,
                        }))
                      }
                      placeholder="https://drive.google.com/file/d/FILE_ID/view"
                      className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs text-white/70">
                      Studio Contact Email (used for mailto CTAs)
                    </label>
                    <input
                      type="email"
                      required
                      value={settingsDraft.contactEmail}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({
                          ...s,
                          contactEmail: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="rounded-[22px] border border-[#3A506B]/45 bg-[#1C2541]/60 p-6">
                  <h2 className="font-display text-lg font-bold text-white">
                    Social Links
                  </h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {(['instagram', 'youtube', 'twitter', 'linkedin'] as const).map(
                      (key) => (
                        <div key={key}>
                          <label className="mb-1.5 block text-xs capitalize text-white/70">
                            {key}
                          </label>
                          <input
                            type="url"
                            value={settingsDraft.socialLinks[key]}
                            onChange={(e) =>
                              setSettingsDraft((s) => ({
                                ...s,
                                socialLinks: {
                                  ...s.socialLinks,
                                  [key]: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-[#3A506B]/60 bg-[#0B132B]/70 px-4 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
                          />
                        </div>
                      )
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings || !showreelValid}
                    className="rounded-full bg-[#5BC0BE] px-7 py-3 text-sm font-semibold text-[#0B132B] transition-colors hover:bg-[#6fd0ce] disabled:opacity-50"
                  >
                    {savingSettings ? 'Saving…' : 'Save settings'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Slide-over Project Editor */}
      <ProjectSlideOver
        open={slideOverOpen}
        editingProject={editingProject}
        saving={savingProject}
        onClose={() => {
          setSlideOverOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleSaveProject}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B132B]/80 p-4 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] border border-[#3A506B]/60 bg-[#1C2541] p-6 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-white">
              Delete project?
            </h3>
            <p className="mt-2 text-sm text-white/62">
              This will permanently remove{' '}
              <span className="font-semibold text-white">
                {deleteTarget.title}
              </span>{' '}
              from your Cherryhazee portfolio.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-full border border-[#3A506B]/60 px-4 py-2 text-sm font-medium text-white/80 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-full bg-red-500/90 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
