import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { Quote } from 'lucide-react';
import { TESTIMONIALS } from '../content/studio';
import type { HeroStats } from '../types/portfolio';
import {
  RevealItem,
  RevealSection,
  RevealStagger,
  SectionHeader,
} from './ui/StudioPrimitives';

function AnimatedMetric({ value, label }: { value: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView || shouldReduceMotion) {
      setDisplay(value);
      return;
    }

    const match = value.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!match) {
      setDisplay(value);
      return;
    }

    const targetNum = parseFloat(match[1]);
    const suffix = match[2] || '';
    const isDecimal = match[1].includes('.');
    const duration = 950;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = targetNum * eased;
      const formatted = isDecimal
        ? current.toFixed(1)
        : Math.round(current).toString();
      setDisplay(`${formatted}${suffix}`);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, shouldReduceMotion]);

  return (
    <div
      ref={ref}
      className="rounded-[18px] border border-[#3A506B]/40 bg-[#1C2541]/45 px-5 py-5 text-center sm:text-left"
    >
      <p className="font-display text-3xl font-extrabold tracking-tight tabular-nums text-white sm:text-4xl">
        <span className="text-[#5BC0BE]">{display}</span>
      </p>
      <p className="mt-1.5 text-xs text-white/62 sm:text-sm">{label}</p>
    </div>
  );
}

export function Testimonials({ stats }: { stats: HeroStats }) {
  const metrics = [
    { value: stats.views, label: 'Total views generated' },
    { value: stats.retention, label: 'Average audience retention' },
    { value: stats.projects, label: 'Projects shipped on schedule' },
    { value: stats.deliveryTime, label: 'Average first-draft delivery' },
  ];

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
        <RevealSection>
          <SectionHeader
            eyebrow="RESULTS"
            titleLead="Trusted by teams"
            titleAccent="that ship"
            description="What brand leads and channel producers experience after moving their post-production to Cherryhazee."
          />
        </RevealSection>

        {/* Three Testimonial Cards */}
        <RevealStagger className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <RevealItem key={item.id}>
              <article className="flex h-full flex-col justify-between rounded-[22px] border border-[#3A506B]/45 bg-[#1C2541]/70 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#5BC0BE]/40 sm:p-7">
                <div>
                  <Quote
                    className="mb-5 h-6 w-6 text-[#5BC0BE]/80"
                    strokeWidth={1.5}
                  />
                  <p className="text-base leading-relaxed text-white/90">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-8 border-t border-[#3A506B]/35 pt-4">
                  <p className="font-display text-base font-bold text-white">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-white/62">
                    {item.role} · <span className="text-[#5BC0BE]">{item.company}</span>
                  </p>
                </div>
              </article>
            </RevealItem>
          ))}
        </RevealStagger>

        {/* 4 Animated Count-Up Metrics */}
        <RevealSection delay={0.1} className="mt-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {metrics.map((metric) => (
              <AnimatedMetric
                key={metric.label}
                value={metric.value}
                label={metric.label}
              />
            ))}
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
