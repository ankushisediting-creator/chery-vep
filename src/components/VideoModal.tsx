import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Film, X } from 'lucide-react';
import {
  getDriveEmbedUrl,
  isSafeHttpUrl,
  isVerticalCategory,
  resolveProjectThumbnail,
} from '../lib/drive';
import type { ProjectCategory } from '../types/portfolio';

export interface VideoModalData {
  title: string;
  subtitle: string;
  category?: ProjectCategory;
  duration?: string;
  clientName?: string;
  driveFileId?: string;
  driveUrl?: string;
  thumbnailUrl?: string;
}

interface VideoModalProps {
  video: VideoModalData | null;
  onClose: () => void;
}

export function VideoModal({ video, onClose }: VideoModalProps) {
  useEffect(() => {
    if (!video) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [video, onClose]);

  const isVertical = video?.category
    ? isVerticalCategory(video.category)
    : false;
  const embedUrl = video?.driveFileId ? getDriveEmbedUrl(video.driveFileId) : '';
  const fallbackThumb = video
    ? resolveProjectThumbnail({
        thumbnail_url: video.thumbnailUrl,
        drive_file_id: video.driveFileId,
      })
    : '';

  return (
    <AnimatePresence>
      {video && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={video.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B132B]/90 p-4 backdrop-blur-md sm:p-8"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full overflow-hidden rounded-[24px] border border-[#3A506B]/60 bg-[#1C2541] shadow-[0_32px_80px_rgba(0,0,0,0.65)] ${
              isVertical ? 'max-w-[440px]' : 'max-w-4xl'
            }`}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-[#3A506B]/40 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#5BC0BE]">
                  {video.category && <span>{video.category}</span>}
                  {video.category && video.duration && (
                    <span aria-hidden="true">·</span>
                  )}
                  {video.duration && (
                    <span className="tabular-nums">{video.duration}</span>
                  )}
                  {video.clientName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-white/62">{video.clientName}</span>
                    </>
                  )}
                </div>
                <h3 className="truncate font-display text-lg font-bold text-white sm:text-xl">
                  {video.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {video.driveUrl && isSafeHttpUrl(video.driveUrl) && (
                  <a
                    href={video.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open source file on Google Drive"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3A506B]/60 bg-[#0B132B]/60 text-white/75 transition-colors hover:border-[#5BC0BE]/50 hover:text-[#5BC0BE]"
                  >
                    <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close player"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3A506B]/60 bg-[#0B132B]/60 text-white transition-colors hover:border-[#5BC0BE]/50 hover:text-[#5BC0BE]"
                >
                  <X className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Player Frame — Mounts Drive iframe strictly while modal is open */}
            <div
              className={`relative w-full bg-[#0B132B] ${
                isVertical ? 'aspect-[9/16]' : 'aspect-video'
              }`}
            >
              {embedUrl ? (
                <iframe
                  key={embedUrl}
                  src={embedUrl}
                  title={video.title}
                  allow="autoplay; fullscreen"
                  loading="lazy"
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-8 text-center">
                  {fallbackThumb && (
                    <img
                      src={fallbackThumb}
                      alt={video.title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover opacity-35"
                    />
                  )}
                  <div className="relative z-10 max-w-md rounded-2xl border border-[#3A506B]/60 bg-[#0B132B]/85 p-6 backdrop-blur-md">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#5BC0BE]/15 text-[#5BC0BE]">
                      <Film className="h-6 w-6" strokeWidth={1.5} />
                    </div>
                    <p className="font-display text-lg font-bold text-white">
                      {video.title}
                    </p>
                    <p className="mt-1 text-sm text-white/62">{video.subtitle}</p>
                    <p className="mt-3 text-xs leading-relaxed text-white/45">
                      Attach a Google Drive video link in the studio admin panel
                      to stream the full cut directly inside this player.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
