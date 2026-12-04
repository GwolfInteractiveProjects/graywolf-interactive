"use client";
/* eslint-disable @next/next/no-img-element -- images are unoptimized site-wide (next.config); the brand mark is a small framed plate */

import { Fragment, type MouseEvent } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { scrollToTarget } from "@/lib/cine/scroll";

/** Founding year shown in the hero caption. One place to change it. */
export const ABOUT_FOUNDED = "2024";

type Tok = { kind: "txt" | "key" | "nar" | "mark"; text: string };

const TOKEN = /\{(key|nar|mark):([^}]+)\}/g;

function parseLine(line: string): Tok[] {
  const out: Tok[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ kind: "txt", text: line.slice(last, at) });
    out.push({ kind: m[1] as Tok["kind"], text: m[2] });
    last = at + m[0].length;
  }
  if (last < line.length) out.push({ kind: "txt", text: line.slice(last) });
  return out;
}

export const ABOUT_TOC = [
  { id: "ab2-stance", key: "about.ch.stance" },
  { id: "ab2-principles", key: "about.ch.principles" },
  { id: "ab2-facts", key: "about.ch.facts" },
  { id: "ab2-purpose", key: "about.ch.purpose" },
  { id: "ab2-focus", key: "about.ch.focus" },
  { id: "ab2-end", key: "about.ch.colophon" },
] as const;

const DISCIPLINES = ["about.focus.mobile", "about.focus.saas", "about.focus.game", "about.focus.web"] as const;

/** Cover page of the studio book: a mixed-cut typographic statement on paper. */
export default function AboutHero() {
  const { t } = useI18n();
  const lines = t("about.hero.statement").split("|").map(parseLine);
  const plain = lines.map((l) => l.map((tok) => tok.text).join("")).join(" ");

  const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    scrollToTarget(el);
  };

  return (
    <section className="ab2-hero" data-theme="light">
      <span className="ab2-crop ab2-crop--tl" aria-hidden="true" />
      <span className="ab2-crop ab2-crop--tr" aria-hidden="true" />
      <span className="ab2-crop ab2-crop--bl" aria-hidden="true" />
      <span className="ab2-crop ab2-crop--br" aria-hidden="true" />

      <div className="cine-wrap ab2-hero__wrap">
        <div className="ab2-hero__run mono">
          <span>
            {t("about.eyebrow")} <i aria-hidden="true">/</i> {t("about.title")}
          </span>
          <span>
            {t("about.book")} <i aria-hidden="true">·</i> {t("about.edition")}
          </span>
        </div>

        <h1 className="ab2-st" aria-label={plain}>
          {lines.map((toks, li) => (
            <span className="ab2-st__ln" key={li} aria-hidden="true">
              <span className="ab2-st__in" style={{ transitionDelay: `${120 + li * 110}ms` }}>
                {toks.map((tok, ti) => {
                  if (tok.kind === "txt") return <Fragment key={ti}>{tok.text}</Fragment>;
                  if (tok.kind === "key")
                    return (
                      <span className="ab2-st__key" key={ti}>
                        {tok.text}
                      </span>
                    );
                  if (tok.kind === "nar")
                    return (
                      <span className="ab2-st__nar" key={ti}>
                        {tok.text}
                      </span>
                    );
                  return (
                    <span className="ab2-st__mark" key={ti} title={tok.text}>
                      <img src="/cine/gwolf-g-white.webp" alt="" width={640} height={689} decoding="async" />
                    </span>
                  );
                })}
              </span>
            </span>
          ))}
        </h1>

        <div className="ab2-hero__foot">
          <p className="mono ab2-hero__cap">
            <span>
              {t("about.hero.est")} {ABOUT_FOUNDED}
            </span>
            <span>{t("about.hero.where")}</span>
            <span>{DISCIPLINES.map((k) => t(k)).join(" · ")}</span>
          </p>
          <p className="ab2-hero__lead">{t("about.lead")}</p>
          <nav className="ab2-toc" aria-label={t("about.book")}>
            <ol>
              {ABOUT_TOC.map((c, i) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} onClick={(e) => jump(e, c.id)}>
                    <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                    <span className="ab2-toc__t">{t(c.key)}</span>
                    <span className="ab2-toc__dots" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </section>
  );
}
