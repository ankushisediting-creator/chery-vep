import { motion, useReducedMotion } from 'framer-motion';
import { Play, Star } from 'lucide-react';
import type { SiteSettings } from '../types/portfolio';
import { ActionPillButton, STUDIO_EASE } from './ui/StudioPrimitives';

interface HeroProps {
  settings: SiteSettings;
  onWatchShowreel: () => void;
}

export function Hero({ settings, onWatchShowreel }: HeroProps) {
  const shouldReduceMotion = useReducedMotion();

  const mailtoHref = `mailto:${settings.contactEmail}?subject=${encodeURIComponent(
    'Start a Video Project — Cherryhazee'
  )}`;

  return (
    <section
      id="about"
      className="relative overflow-hidden pt-28 pb-14 sm:pt-32 sm:pb-16"
    >
      {/* Subtle Radial Teal Glow behind Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-12 left-1/2 -z-10 -translate-x-1/2"
      >
        <div
          className="h-[340px] w-[340px] rounded-full blur-3xl sm:h-[420px] sm:w-[420px]"
          style={{
            background:
              'radial-gradient(circle, rgba(91,192,190,0.09) 0%, rgba(91,192,190,0.02) 48%, transparent 72%)',
          }}
        />
      </div>

      <div className="mx-auto max-w-[920px] px-5 sm:px-8">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: STUDIO_EASE }}
          className="flex flex-col items-start text-left sm:items-center sm:text-center"
        >
          {/* Studio Badges */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#5BC0BE] px-3 py-1 text-xs font-semibold tracking-tight text-[#0B132B] whitespace-nowrap">
              Top Tier
            </span>
            <span className="inline-flex items-center rounded-full border border-[#3A506B]/60 bg-[#1C2541]/80 px-3 py-1 text-xs font-medium text-white/80 whitespace-nowrap">
              7+ Years of Expertise
            </span>
          </div>

          <h1 className="font-display text-[clamp(38px,9.5vw,68px)] font-extrabold leading-[1.04] tracking-[-0.03em] text-white text-balance">
            We Edit <span className="text-[#5BC0BE]">Frames</span>
            <br />
            That Convert
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/62 sm:mt-5 sm:text-base">
            We transform raw footage into scroll-stopping content that grows
            your audience and drives real results.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4 sm:mt-8 sm:justify-center sm:gap-5">
            <ActionPillButton
              label="Get started"
              href={mailtoHref}
              size="md"
            />

            <button
              type="button"
              onClick={onWatchShowreel}
              className="group inline-flex min-h-[44px] items-center gap-2.5 text-sm font-semibold text-white/90 transition-colors hover:text-[#5BC0BE] whitespace-nowrap shrink-0"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#3A506B]/60 bg-[#1C2541]/80 text-[#5BC0BE] transition-all duration-200 group-hover:scale-105 group-hover:border-[#5BC0BE]/50">
                <Play
                  className="h-3.5 w-3.5 translate-x-[1px] fill-current"
                  strokeWidth={1.5}
                />
              </span>
              <span>Watch showreel</span>
            </button>
          </div>

          {/* Ratings Row (clean, no company names) */}
          <div className="mt-10 flex items-center gap-3 border-t border-[#3A506B]/35 pt-6 sm:justify-center">
            <div
              className="flex items-center gap-1 text-[#5BC0BE]"
              aria-label="5 out of 5 stars"
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className="h-4 w-4 fill-[#5BC0BE]"
                  strokeWidth={1.5}
                />
              ))}
            </div>
            <span className="text-xs font-medium text-white/80 tabular-nums whitespace-nowrap sm:text-sm">
              Rated Excellence <span className="text-white">5/5</span>
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
