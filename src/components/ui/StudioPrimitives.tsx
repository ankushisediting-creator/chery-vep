import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

export const STUDIO_EASE = [0.22, 1, 0.36, 1] as const;

export function RevealSection({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.6, delay, ease: STUDIO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealStagger({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.08,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 24 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.6, ease: STUDIO_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function LogoWordmark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 ${className}`}
    >
      <span
        aria-hidden="true"
        className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#5BC0BE]/15 border border-[#5BC0BE]/30"
      >
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 fill-[#5BC0BE]">
          <path d="M3 2.2L10 6L3 9.8V2.2Z" />
        </svg>
      </span>
      <span>
        Cherry<span className="text-[#5BC0BE]">hazee</span>
      </span>
    </span>
  );
}

export function SectionHeader({
  eyebrow,
  titleLead,
  titleAccent,
  description,
  centered = false,
}: {
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  description?: string;
  centered?: boolean;
}) {
  if (centered) {
    return (
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-4 inline-flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#5BC0BE]">
          <span className="h-[1px] w-5 bg-[#5BC0BE]" aria-hidden="true" />
          <span>{eyebrow}</span>
        </div>
        <h2 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl text-balance">
          {titleLead} <span className="text-[#5BC0BE]">{titleAccent}</span>
        </h2>
        {description && (
          <p className="mt-4 text-base leading-relaxed text-white/62">
            {description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <div className="mb-4 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#5BC0BE]">
          <span className="h-[1px] w-5 bg-[#5BC0BE]" aria-hidden="true" />
          <span>{eyebrow}</span>
        </div>
        <h2 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl text-balance">
          {titleLead} <span className="text-[#5BC0BE]">{titleAccent}</span>
        </h2>
      </div>
      {description && (
        <p className="max-w-md text-sm leading-relaxed text-white/62 lg:text-right sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

interface ActionPillButtonProps {
  label: string;
  href?: string;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function ActionPillButton({
  label,
  href,
  onClick,
  size = 'md',
  className = '',
}: ActionPillButtonProps) {
  const paddingClass =
    size === 'sm'
      ? 'pl-4 pr-1.5 py-1.5 text-xs gap-2.5'
      : size === 'lg'
        ? 'pl-6 pr-2 py-2 text-base gap-3.5'
        : 'pl-5 pr-1.5 py-1.5 text-sm gap-3';

  const bubbleClass =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';

  const content = (
    <>
      <span className="font-semibold tracking-tight whitespace-nowrap shrink-0">
        {label}
      </span>
      <span
        className={`inline-flex ${bubbleClass} items-center justify-center rounded-full bg-[#0B132B] text-[#5BC0BE] transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:rotate-45`}
      >
        <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
      </span>
    </>
  );

  const baseClass = `group inline-flex items-center rounded-full bg-[#5BC0BE] text-[#0B132B] transition-colors duration-200 hover:bg-[#6fd0ce] active:scale-[0.99] whitespace-nowrap shrink-0 ${paddingClass} ${className}`;

  if (href) {
    return (
      <a href={href} className={baseClass}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={baseClass}>
      {content}
    </button>
  );
}
