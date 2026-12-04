import Link from "@/components/LocaleLink";

/** Splits "a → b → c. Next: d" into stations plus the trailing note. */
function parseProcess(text: string) {
  const parts = text
    .split(/\s*→\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return { steps: [] as string[], note: text.trim() };
  const last = parts.pop() as string;
  const m = last.match(/^(.*?\S)[.!?]\s+([\s\S]+)$/);
  if (m) return { steps: [...parts, m[1]], note: m[2].trim() };
  return { steps: [...parts, last.replace(/[.!?]$/, "")], note: "" };
}

/** Process as a line of stations, then a colophon (stack) and the project's own call to action. */
export default function PdProcess({
  num,
  label,
  process,
  techNum,
  techLabel,
  tech,
  cta,
  ctaText,
  ctaHref,
}: {
  num: string;
  label: string;
  process: string;
  techNum: string;
  techLabel: string;
  tech: string[];
  cta: string;
  ctaText: string;
  ctaHref: string;
}) {
  const { steps, note } = parseProcess(process);

  return (
    <section className="pd-proc" data-theme="light">
      <div className="cine-wrap">
        {process ? (
          <div className="pd-proc__block">
            <p className="cine-label mono">
              <span className="cine-label__num">{num}</span> {label}
            </p>
            {steps.length ? (
              <ol className="pd-steps" style={{ ["--n" as string]: steps.length }}>
                {steps.map((step, i) => (
                  <li key={step} className="pd-steps__item" data-reveal style={{ ["--i" as string]: i }}>
                    <span className="pd-steps__rule" aria-hidden="true" />
                    <span className="pd-steps__n mono">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pd-steps__text">{step}</span>
                  </li>
                ))}
              </ol>
            ) : null}
            {note ? (
              <p className="pd-proc__note" data-reveal>
                {note}
              </p>
            ) : null}
          </div>
        ) : null}

        {tech.length ? (
          <div className="pd-colo" data-reveal>
            <p className="cine-label mono">
              <span className="cine-label__num">{techNum}</span> {techLabel}
            </p>
            <ul className="pd-colo__list">
              {tech.map((item, i) => (
                <li key={item}>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {cta ? (
          <div className="pd-ask" data-reveal>
            <p className="pd-ask__text">{cta}</p>
            <Link href={ctaHref} className="cine-btn">
              <span className="cine-btn__txt">
                <span>{ctaText}</span>
                <span aria-hidden="true">{ctaText}</span>
              </span>
              <span className="cine-btn__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
