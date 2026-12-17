import { useRef } from 'react';
import { ArrowUp } from 'lucide-react';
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

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 92;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#3A506B]/40 bg-[#0B132B] pt-16 pb-10">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Brand & Email */}
          <div className="lg:col-span-4">
            <LogoWordmark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/62">
              Post-production and editorial studio cutting commercials, social
              reels, and creator documentaries that hold attention.
            </p>
            <a
              href={`mailto:${settings.contactEmail}`}
              className="mt-5 inline-block text-sm font-medium text-[#5BC0BE] transition-opacity hover:opacity-80"
            >
              {settings.contactEmail}
            </a>
          </div>

          {/* 3 Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
                Work
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/62">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('work')}
                    className="transition-colors hover:text-white"
                  >
                    Selected Projects
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('about')}
                    className="transition-colors hover:text-white"
                  >
                    Studio Reel
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
                Company
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/62">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('about')}
                    className="transition-colors hover:text-white"
                  >
                    About Studio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('faq')}
                    className="transition-colors hover:text-white"
                  >
                    FAQ
                  </button>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="transition-colors hover:text-white"
                  >
                    Contact
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
                Social
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/62">
                <li>
                  <a
                    href={settings.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    Instagram
                  </a>
                </li>
                <li>
                  <a
                    href={settings.socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    YouTube
                  </a>
                </li>
                <li>
                  <a
                    href={settings.socialLinks.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    X / Twitter
                  </a>
                </li>
                <li>
                  <a
                    href={settings.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    LinkedIn
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-14 flex items-center justify-between border-t border-[#3A506B]/35 pt-7">
          <p className="text-xs text-white/40">
            <span
              onClick={handleCopyrightSymbolClick}
              className="cursor-default select-none"
            >
              ©
            </span>{' '}
            Cherryhazee 2026
          </p>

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
    </footer>
  );
}
