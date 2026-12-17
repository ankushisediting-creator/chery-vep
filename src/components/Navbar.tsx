import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { ActionPillButton, LogoWordmark } from './ui/StudioPrimitives';

interface NavItem {
  id: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'faq', label: 'FAQ' },
];

export function Navbar({ contactEmail }: { contactEmail: string }) {
  const [activeId, setActiveId] = useState<string>('about');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastScrollY = useRef(0);
  const shouldReduceMotion = useReducedMotion();

  const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(
    'Project Inquiry — Cherryhazee'
  )}`;

  // Scroll spy via IntersectionObserver
  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.id)
    ).filter(Boolean) as HTMLElement[];

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-28% 0px -48% 0px',
        threshold: [0.1, 0.3, 0.6],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  // Scroll shrink + hide on scroll down / show on scroll up
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);

      if (mobileOpen) {
        setHidden(false);
        lastScrollY.current = y;
        return;
      }

      if (y > 140 && y > lastScrollY.current + 6) {
        setHidden(true);
      } else if (y < lastScrollY.current - 6 || y <= 80) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mobileOpen]);

  // Lock body scroll when mobile dropdown is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    setActiveId(id);
    const el = document.getElementById(id);
    if (!el) return;
    const navOffset = 92;
    const top = el.getBoundingClientRect().top + window.scrollY - navOffset;
    window.scrollTo({
      top,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  const pillTargetId = hoveredId ?? activeId;

  return (
    <header
      className={`fixed top-5 left-0 right-0 z-40 px-3 transition-transform duration-300 ease-out ${
        hidden ? '-translate-y-28' : 'translate-y-0'
      }`}
    >
      <div
        className={`mx-auto transition-all duration-300 ease-out ${
          scrolled ? 'max-w-[880px]' : 'max-w-[960px]'
        }`}
      >
        <nav
          aria-label="Primary navigation"
          style={{
            backgroundColor: scrolled
              ? 'rgba(28, 37, 65, 0.62)'
              : 'rgba(28, 37, 65, 0.45)',
            backdropFilter: scrolled
              ? 'blur(26px) saturate(175%)'
              : 'blur(20px) saturate(160%)',
            WebkitBackdropFilter: scrolled
              ? 'blur(26px) saturate(175%)'
              : 'blur(20px) saturate(160%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.08), 0 10px 40px rgba(0,0,0,0.35)',
          }}
          className={`flex items-center justify-between gap-4 rounded-full border border-white/[0.08] transition-all duration-300 ${
            scrolled ? 'px-4 py-2 sm:px-5' : 'px-4 py-2.5 sm:px-6'
          }`}
        >
          {/* Left: Brand Wordmark */}
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('about');
            }}
            className="rounded-full focus-visible:outline-[#5BC0BE] shrink-0"
          >
            <LogoWordmark className="text-lg sm:text-xl" />
          </a>

          {/* Center: Sliding Pill Links (Desktop) */}
          <div
            className="hidden md:flex items-center gap-1"
            onMouseLeave={() => setHoveredId(null)}
          >
            {NAV_ITEMS.map((item) => {
              const isHighlighted = pillTargetId === item.id;
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(item.id)}
                  onClick={() => scrollToSection(item.id)}
                  className={`relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {isHighlighted && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{
                        type: 'tween',
                        duration: shouldReduceMotion ? 0 : 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute inset-0 -z-10 rounded-full border border-white/10 bg-white/[0.09]"
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right: Primary CTA (Desktop) + Hamburger (Mobile) */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:block">
              <ActionPillButton label="Get started" href={mailtoHref} size="sm" />
            </div>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white transition-colors hover:bg-white/[0.12] md:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" strokeWidth={1.5} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile Glass Dropdown Panel */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              style={{
                backgroundColor: 'rgba(28, 37, 65, 0.88)',
                backdropFilter: 'blur(24px) saturate(160%)',
                WebkitBackdropFilter: 'blur(24px) saturate(160%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 60px rgba(0,0,0,0.55)',
              }}
              className="mt-3 overflow-hidden rounded-[24px] border border-white/[0.09] p-5 md:hidden"
            >
              <div className="flex flex-col gap-1">
                {NAV_ITEMS.map((item, idx) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04, duration: 0.2 }}
                    onClick={() => scrollToSection(item.id)}
                    className={`flex min-h-[48px] items-center justify-between rounded-xl px-4 text-left font-display text-xl font-bold transition-colors ${
                      activeId === item.id
                        ? 'bg-white/[0.08] text-[#5BC0BE]'
                        : 'text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </motion.button>
                ))}
              </div>
              <div className="mt-5 border-t border-[#3A506B]/40 pt-5">
                <ActionPillButton
                  label="Get started"
                  href={mailtoHref}
                  size="md"
                  className="w-full justify-between"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
