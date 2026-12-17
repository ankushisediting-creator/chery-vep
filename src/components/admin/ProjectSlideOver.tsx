import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Film,
  Info,
  Save,
  X,
} from 'lucide-react';
import {
  extractDriveFileId,
  getDriveEmbedUrl,
  isVerticalCategory,
} from '../../lib/drive';
import {
  PROJECT_CATEGORIES,
  type Project,
  type ProjectCategory,
  type ProjectInput,
} from '../../types/portfolio';
import { ProjectCard } from '../Projects';

interface ProjectSlideOverProps {
  open: boolean;
  editingProject: Project | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: ProjectInput) => Promise<void>;
}

export function ProjectSlideOver({
  open,
  editingProject,
  saving,
  onClose,
  onSubmit,
}: ProjectSlideOverProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Commercial');
  const [duration, setDuration] = useState('0:30');
  const [clientName, setClientName] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [showPlayerPreview, setShowPlayerPreview] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingProject) {
      setTitle(editingProject.title);
      setSubtitle(editingProject.subtitle);
      setCategory(editingProject.category);
      setDuration(editingProject.duration);
      setClientName(editingProject.client_name);
      setDriveUrl(editingProject.drive_url || '');
      setThumbnailUrl(editingProject.thumbnail_url || '');
      setIsPublished(editingProject.is_published);
      setIsFeatured(editingProject.is_featured);
    } else {
      setTitle('');
      setSubtitle('Brand Commercial · Color Grade');
      setCategory('Commercial');
      setDuration('0:30');
      setClientName('');
      setDriveUrl('');
      setThumbnailUrl('');
      setIsPublished(true);
      setIsFeatured(false);
    }
    setShowPlayerPreview(false);
    setFormError(null);
  }, [open, editingProject]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const extractedFileId = extractDriveFileId(driveUrl);
  const hasDriveInput = driveUrl.trim().length > 0;
  const isDriveValid = !hasDriveInput || extractedFileId.length >= 10;

  const previewProject: Project = {
    id: editingProject?.id || 'preview',
    title: title.trim() || 'Untitled Project',
    subtitle: subtitle.trim() || 'Video Edit · Color Grade',
    category,
    duration: duration.trim() || '0:30',
    drive_url: driveUrl.trim(),
    drive_file_id: extractedFileId,
    thumbnail_url: thumbnailUrl.trim(),
    client_name: clientName.trim() || 'Client',
    is_featured: isFeatured,
    is_published: isPublished,
    sort_order: 0,
    created_at: new Date().toISOString(),
  };

  const handleSave = async (publishOverride?: boolean) => {
    setFormError(null);
    if (!title.trim()) {
      setFormError('Project title is required.');
      return;
    }
    if (hasDriveInput && !extractedFileId) {
      setFormError('Enter a valid Google Drive file link or leave it blank.');
      return;
    }

    const finalPublished =
      typeof publishOverride === 'boolean' ? publishOverride : isPublished;

    await onSubmit({
      title: title.trim(),
      subtitle: subtitle.trim() || 'Video Edit · Color Grade',
      category,
      duration: duration.trim() || '0:30',
      client_name: clientName.trim() || 'Studio Client',
      drive_url: driveUrl.trim(),
      drive_file_id: extractedFileId,
      thumbnail_url: thumbnailUrl.trim(),
      is_published: finalPublished,
      is_featured: isFeatured,
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#0B132B]/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-4xl flex-col border-l border-[#3A506B]/60 bg-[#0B132B] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#3A506B]/45 px-6 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {editingProject ? 'Edit project' : 'Add project'}
                </h2>
                <p className="text-xs text-white/55">
                  Configure Google Drive playback and preview the live card.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close editor"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3A506B]/60 bg-[#1C2541]/70 text-white/80 transition-colors hover:border-[#5BC0BE] hover:text-[#5BC0BE]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="grid flex-1 gap-8 overflow-y-auto p-6 lg:grid-cols-12">
              {/* Form Column */}
              <div className="space-y-5 lg:col-span-7">
                {formError && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/75">
                    Project Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Nova — Global Campaign"
                    className="w-full rounded-xl border border-[#3A506B]/60 bg-[#1C2541]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/75">
                    Subtitle / Skills Line
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Brand Commercial · Color Grade"
                    className="w-full rounded-xl border border-[#3A506B]/60 bg-[#1C2541]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-white/75">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as ProjectCategory)
                      }
                      className="w-full rounded-xl border border-[#3A506B]/60 bg-[#1C2541] px-3 py-2.5 text-sm text-white focus:border-[#5BC0BE] focus:outline-none"
                    >
                      {PROJECT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-white/75">
                      Duration
                    </label>
                    <input
                      type="text"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="0:45"
                      className="w-full rounded-xl border border-[#3A506B]/60 bg-[#1C2541]/70 px-4 py-2.5 text-sm tabular-nums text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-white/75">
                      Client Name
                    </label>
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Apex Athletics"
                      className="w-full rounded-xl border border-[#3A506B]/60 bg-[#1C2541]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Google Drive Link */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="text-xs font-medium text-white/75">
                      Google Drive Video Link
                    </label>
                    {hasDriveInput && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          isDriveValid ? 'text-[#5BC0BE]' : 'text-red-300'
                        }`}
                      >
                        {isDriveValid ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Valid link ({extractedFileId.slice(0, 8)}…)</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Could not extract Drive file ID</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <input
                    type="url"
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/FILE_ID/view"
                    className={`w-full rounded-xl border bg-[#1C2541]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none ${
                      hasDriveInput && !isDriveValid
                        ? 'border-red-400/60 focus:border-red-400'
                        : 'border-[#3A506B]/60 focus:border-[#5BC0BE]'
                    }`}
                  />
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#3A506B]/40 bg-[#1C2541]/45 px-3 py-2.5 text-xs leading-relaxed text-white/62">
                    <Info
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5BC0BE]"
                      strokeWidth={1.5}
                    />
                    <span>
                      Set the file&apos;s sharing to &ldquo;Anyone with the link
                      can view&rdquo; or the video will not play on the site.
                    </span>
                  </div>
                </div>

                {/* Optional Thumbnail Override */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/75">
                    Custom Thumbnail URL (optional — falls back to Drive thumbnail)
                  </label>
                  <input
                    type="text"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="https://... or /src/assets/images/..."
                    className="w-full rounded-xl border border-[#3A506B]/60 bg-[#1C2541]/70 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#5BC0BE] focus:outline-none"
                  />
                </div>

                {/* Published & Featured Toggles */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#3A506B]/45 bg-[#1C2541]/55 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-white">Published</p>
                      <p className="text-xs text-white/50">
                        Visible on public portfolio
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                      className="h-4 w-4 accent-[#5BC0BE]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#3A506B]/45 bg-[#1C2541]/55 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-white">Featured</p>
                      <p className="text-xs text-white/50">
                        Highlight in studio list
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#5BC0BE]"
                    />
                  </label>
                </div>
              </div>

              {/* Live Preview Column */}
              <div className="space-y-5 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5BC0BE]">
                    Live Card Preview
                  </span>
                  {extractedFileId && (
                    <button
                      type="button"
                      onClick={() => setShowPlayerPreview((p) => !p)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3A506B]/60 bg-[#1C2541] px-3 py-1 text-xs font-medium text-white/80 hover:border-[#5BC0BE] hover:text-[#5BC0BE]"
                    >
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>
                        {showPlayerPreview ? 'Show card' : 'Test Drive player'}
                      </span>
                    </button>
                  )}
                </div>

                {showPlayerPreview && extractedFileId ? (
                  <div
                    className={`overflow-hidden rounded-[22px] border border-[#3A506B]/60 bg-[#1C2541] ${
                      isVerticalCategory(category)
                        ? 'mx-auto max-w-[260px] aspect-[9/16]'
                        : 'aspect-video'
                    }`}
                  >
                    <iframe
                      src={getDriveEmbedUrl(extractedFileId)}
                      title="Drive Player Preview"
                      allow="autoplay; fullscreen"
                      loading="lazy"
                      className="h-full w-full border-0"
                    />
                  </div>
                ) : (
                  <ProjectCard
                    project={previewProject}
                    onSelect={() => {
                      if (extractedFileId) setShowPlayerPreview(true);
                    }}
                  />
                )}

                {!extractedFileId && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#3A506B]/35 bg-[#1C2541]/40 px-4 py-3 text-xs text-white/55">
                    <Film className="h-4 w-4 shrink-0 text-[#5BC0BE]" strokeWidth={1.5} />
                    <span>
                      Paste a Google Drive link to enable embedded player preview.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#3A506B]/45 bg-[#0B132B] px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-full border border-[#3A506B]/60 px-5 py-2.5 text-sm font-medium text-white/80 transition-colors hover:border-white/40 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={saving}
                className="rounded-full border border-[#3A506B]/80 bg-[#1C2541] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#5BC0BE]/60 disabled:opacity-50"
              >
                Save as draft
              </button>
              <button
                type="button"
                onClick={() => handleSave(true)}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-[#5BC0BE] px-6 py-2.5 text-sm font-semibold text-[#0B132B] transition-colors hover:bg-[#6fd0ce] disabled:opacity-50"
              >
                <Save className="h-4 w-4" strokeWidth={1.75} />
                <span>{saving ? 'Saving…' : 'Save & publish'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
