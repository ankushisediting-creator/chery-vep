import { ActionPillButton, RevealSection } from './ui/StudioPrimitives';

export function CTA({ contactEmail }: { contactEmail: string }) {
  const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(
    'New Project Brief — Cherryhazee'
  )}`;

  return (
    <section className="relative overflow-hidden py-14 sm:py-20">
      {/* Subtle Radial Teal Glow behind CTA only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center"
      >
        <div
          className="h-[360px] w-[420px] rounded-full blur-3xl sm:h-[420px] sm:w-[520px]"
          style={{
            background:
              'radial-gradient(circle, rgba(91,192,190,0.10) 0%, rgba(91,192,190,0.03) 48%, transparent 74%)',
          }}
        />
      </div>

      <div className="mx-auto max-w-[920px] px-5 sm:px-8">
        <RevealSection className="mx-auto max-w-2xl text-center">
          <div className="mb-4 inline-flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#5BC0BE]">
            <span className="h-[1px] w-5 bg-[#5BC0BE]" aria-hidden="true" />
            <span>START A PROJECT</span>
          </div>

          <h2 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl text-balance">
            Ready to make your footage{' '}
            <span className="text-[#5BC0BE]">perform</span>?
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/62 sm:text-base">
            Send over your raw clips or campaign brief and get your first cut
            moving with Cherryhazee.
          </p>

          <div className="mt-7 flex justify-center">
            <ActionPillButton label="Get started" href={mailtoHref} size="lg" />
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
