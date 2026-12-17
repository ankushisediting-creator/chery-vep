import { useState } from 'react';
import { motion } from 'framer-motion';
import { Film, Play, RotateCcw } from 'lucide-react';
import { resolveProjectThumbnail } from '../lib/drive';
import type { Project } from '../types/portfolio';
import { RevealSection, SectionHeader, STUDIO_EASE } from './ui/StudioPrimitives';

interface ProjectCardProps {
  project: Project;
  onSelect?: (project: Project) => void;
}

export function ProjectCard({ project, onSelect }: ProjectCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const thumbSrc = resolveProjectThumbnail(project);
  const initials = project.client_name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: STUDIO_EASE }}
      className="group relative min-h-[220px] overflow-hidden rounded-[20px] border border-[#3A506B]/45 bg-[#1C2541]/70 transition-all duration-300 hover:-translate-y-1 hover:border-[#5BC0BE]/40 sm:min-h-[240px]"
    >
      <button
        type="button"
        onClick={() => onSelect?.(project)}
        className="relative flex h-full w-full flex-col justify-between text-left focus-visible:outline-none"
      >
        {/* Thumbnail / Fallback */}
        <div className="absolute inset-0 bg-[#0B132B]">
          {thumbSrc && !imgFailed ? (
            <>
              {!imgLoaded && (
                <div className="absolute inset-0 animate-pulse bg-[#1C2541]" />
              )}
              <img
                src={thumbSrc}
                alt={`${project.title} — ${project.client_name}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover brightness-[0.88] contrast-[1.05] saturate-[0.88] transition-transform duration-500 ease-out group-hover:scale-105"
              />
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1C2541] to-[#0B132B] p-5 text-center">
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-[#3A506B]/60 bg-[#0B132B]/70 text-[#5BC0BE]">
                <Film className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <p className="font-display text-sm font-bold text-white">
                {project.title}
              </p>
            </div>
          )}

          {/* Editorial Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B132B]/95 via-[#0B132B]/30 to-[#0B132B]/45"
          />
        </div>

        {/* Top Row: Duration */}
        <div className="relative z-10 flex w-full items-center justify-end p-4">
          <span className="inline-flex items-center rounded-full border border-white/10 bg-[#0B132B]/65 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white/80 backdrop-blur-md">
            {project.duration}
          </span>
        </div>

        {/* Center Glass Play Button */}
        <div className="pointer-events-none relative z-10 flex items-center justify-center py-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#1C2541]/55 text-white backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-[#5BC0BE]/70 group-hover:bg-[#5BC0BE]/20">
            <Play
              className="h-4 w-4 translate-x-[1px] fill-current text-[#5BC0BE]"
              strokeWidth={1.5}
            />
          </span>
        </div>

        {/* Bottom Panel */}
        <div className="relative z-10 flex w-full items-end justify-between gap-3 p-4 pt-2 sm:p-5">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold tracking-tight text-white sm:text-lg">
              {project.title}
            </h3>
            <p className="mt-0.5 truncate text-xs text-white/62">
              {project.subtitle}
            </p>
          </div>

          <div
            title={project.client_name}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#3A506B]/70 bg-[#1C2541]/90 font-display text-[11px] font-bold text-[#5BC0BE]"
          >
            {project.client_logo_url ? (
              <img
                src={project.client_logo_url}
                alt={project.client_name}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              initials || 'CH'
            )}
          </div>
        </div>
      </button>
    </motion.article>
  );
}

interface ProjectsProps {
  projects: Project[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectProject: (project: Project) => void;
}

export function Projects({
  projects,
  loading,
  error,
  onRetry,
  onSelectProject,
}: ProjectsProps) {
  return (
    <section id="work" className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
        <RevealSection>
          <SectionHeader
            eyebrow="PROJECTS"
            titleLead="Creative work that"
            titleAccent="delivers"
            description="Selected edits cut for retention, clarity, and conversion."
          />
        </RevealSection>

        {/* Content States */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="min-h-[220px] animate-pulse rounded-[20px] border border-[#3A506B]/30 bg-[#1C2541]/60"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-[20px] border border-[#3A506B]/45 bg-[#1C2541]/60 px-6 py-12 text-center">
            <p className="text-sm text-white/80">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#5BC0BE]/50 bg-[#5BC0BE]/15 px-5 py-2 text-xs font-semibold text-[#5BC0BE] transition-colors hover:bg-[#5BC0BE]/25"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Retry loading</span>
            </button>
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-8 rounded-[20px] border border-[#3A506B]/45 bg-[#1C2541]/50 px-6 py-12 text-center">
            <p className="font-display text-lg font-bold text-white">
              No projects published yet
            </p>
            <p className="mt-1.5 text-xs text-white/62">
              Check back soon for new studio cuts.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onSelect={onSelectProject}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
