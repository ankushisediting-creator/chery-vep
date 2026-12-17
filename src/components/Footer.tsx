import { useRef } from 'react';
import { ArrowUp, Lock } from 'lucide-react';
import type { SiteSettings } from '../types/portfolio';
import { LogoWordmark } from './ui/StudioPrimitives';

interface FooterProps {
  settings: SiteSettings;
  onNavigateAdmin: () => void;
}

export function Footer({ settings, onNavigateAdmin }: FooterProps) {
  const clickCountRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);

  const handleCopyrightSymbolClick = () => {
    clickCountRef.current += 1;
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
    }
    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      onNavigateAdmin();
      return;
    }
    resetTimerRef.current = window.setTimeout(() => {
      clickCountRef.current = 0;
    }, 2500);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#3A506B]/40 bg-[#0B132B] pt-12 pb-10">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <LogoWordmark />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/62">
              Post-production and editorial studio cutting commercials, social
              reels, and creator documentaries that hold attention.
            </p>
          </div>

          <a
            href={`mailto:${settings.contactEmail}`}
            className="inline-block text-sm font-medium text-[#5BC0BE] transition-opacity hover:opacity-80"
          >
            {settings.contactEmail}
          </a>
        </div>

        {/* Bottom Bar with Admin Panel Button */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#3A506B]/35 pt-6">
          <p className="text-xs text-white/40">
            <span
              onClick={handleCopyrightSymbolClick}
              className="cursor-default select-none"
            >
              ©
            </span>{' '}
            Cherryhazee 2026
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#3A506B]/60 bg-[#1C2541]/80 px-4 py-2 text-xs font-semibold text-white/85 transition-colors hover:border-[#5BC0BE] hover:text-[#5BC0BE]"
            >
              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Admin Panel</span>
            </button>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3A506B]/60 bg-[#1C2541]/70 text-white/80 transition-colors hover:border-[#5BC0BE] hover:text-[#5BC0BE]"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
