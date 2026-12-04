import type { ServiceIconName } from "@/components/ServiceIcon";
import type { ServicePageDef } from "@/lib/services";

/** Service order used for numbering and the "next service" link. */
export const ORDER = ["saas", "mobil-uygulama", "mobil-oyun", "web-gelistirme"];

export type SpecFigure = { value: number; decimals: number };

type SpecDef = {
  /** the drawing on the hero sheet */
  icon: ServiceIconName;
  /** four key figures; units and labels live in i18n under serviceDetail.<topic>.figN */
  figures: SpecFigure[];
  /** typical length of each process phase, in weeks */
  phaseWeeks: string[];
};

export const SPEC: Record<ServicePageDef["topic"], SpecDef> = {
  saas: {
    icon: "platform",
    figures: [
      { value: 12, decimals: 0 },
      { value: 3, decimals: 0 },
      { value: 99.9, decimals: 1 },
      { value: 30, decimals: 0 },
    ],
    phaseWeeks: ["1–2", "6–9", "2–3"],
  },
  mobile: {
    icon: "consumer",
    figures: [
      { value: 14, decimals: 0 },
      { value: 2, decimals: 0 },
      { value: 99.5, decimals: 1 },
      { value: 30, decimals: 0 },
    ],
    phaseWeeks: ["2", "8–11", "2–3"],
  },
  game: {
    icon: "casual",
    figures: [
      { value: 3, decimals: 0 },
      { value: 60, decimals: 0 },
      { value: 2, decimals: 0 },
      { value: 8, decimals: 0 },
    ],
    phaseWeeks: ["2–3", "6–10", "2–4"],
  },
  web: {
    icon: "webapp",
    figures: [
      { value: 8, decimals: 0 },
      { value: 90, decimals: 0 },
      { value: 3, decimals: 0 },
      { value: 30, decimals: 0 },
    ],
    phaseWeeks: ["1–2", "4–6", "1–2"],
  },
};

export const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Packs a title into short lines for wide display type: words stay whole, hyphenated
 * compounds may break after a hyphen. Returns the lines and the longest line length,
 * which the stylesheet uses to fit the type to its column.
 */
export function packLines(text: string) {
  const parts: { s: string; glue: boolean }[] = [];
  text
    .split(/\s+/)
    .filter(Boolean)
    .forEach((w) => w.split(/(?<=-)/).forEach((s, i) => parts.push({ s, glue: i > 0 })));
  const max = Math.max(10, ...parts.map((p) => p.s.length));
  const lines: string[] = [];
  let cur = "";
  parts.forEach((p) => {
    if (!cur) {
      cur = p.s;
      return;
    }
    const cand = cur + (p.glue ? "" : " ") + p.s;
    if (cand.length <= max) cur = cand;
    else {
      lines.push(cur);
      cur = p.s;
    }
  });
  if (cur) lines.push(cur);
  return { lines, len: Math.max(...lines.map((l) => l.length)) };
}
