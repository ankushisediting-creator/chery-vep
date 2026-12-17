import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { FAQS } from '../content/studio';
import { ActionPillButton, RevealSection, STUDIO_EASE } from './ui/StudioPrimitives';

export function FAQ({ contactEmail }: { contactEmail: string }) {
  const [openId, setOpenId] = useState<string | null>(FAQS[0]?.id ?? null);
  const shouldReduceMotion = useReducedMotion();

  const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(
    'Question About Editing — Cherryhazee'
  )}`;

  return (
    <section id="faq" className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column */}
          <RevealSection className="lg:col-span-5">
            <div className="mb-4 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#5BC0BE]">
              <span className="h-[1px] w-5 bg-[#5BC0BE]" aria-hidden="true" />
              <span>FAQ</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl text-balance">
              Your questions <span className="text-[#5BC0BE]">our answers</span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/62">
              Everything you need to know about turnaround windows, revisions,
              supported deliverables, and audio licensing.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <ActionPillButton label="Contact us" href={mailtoHref} size="md" />
            </div>
          </RevealSection>

          {/* Right Column: Single-Open Accordion */}
          <RevealSection delay={0.1} className="lg:col-span-7">
            <div className="divide-y divide-[#3A506B]/45 border-y border-[#3A506B]/45">
              {FAQS.map((item) => {
                const isOpen = openId === item.id;
                return (
                  <div key={item.id} className="py-1">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-white"
                    >
                      <span className="font-display text-lg font-bold text-white sm:text-xl">
                        {item.question}
                      </span>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                          isOpen
                            ? 'border-[#5BC0BE] bg-[#5BC0BE] text-[#0B132B]'
                            : 'border-[#3A506B]/60 bg-[#1C2541]/70 text-[#5BC0BE]'
                        }`}
                      >
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.22,
                            ease: STUDIO_EASE,
                          }}
                          className="inline-flex"
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.75} />
                        </motion.span>
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`faq-panel-${item.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.28,
                            ease: STUDIO_EASE,
                          }}
                          className="overflow-hidden"
                        >
                          <p className="pb-6 pr-10 text-sm leading-relaxed text-white/62 sm:text-base">
                            {item.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </RevealSection>
        </div>
      </div>
    </section>
  );
}
