import type { Project, ProjectStatus } from "@/lib/projectLocale";

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** A shipped or shipping build (internal MVP, live) counts as a product; the rest are studio concepts. */
export function kindOf(status: ProjectStatus): "product" | "concept" {
  return status === "concept" ? "concept" : "product";
}

/** The spotlight goes to a live project first, then an MVP, then simply the first in order. */
export function pickFeatured(projects: Project[]) {
  return (
    projects.find((p) => p.status === "live") ??
    projects.find((p) => p.status === "mvp") ??
    projects[0] ??
    null
  );
}

/** "2025 – 2026" or "2026" from the projects' years. */
export function yearSpan(projects: Project[]) {
  const years = projects
    .map((p) => Number.parseInt(p.year, 10))
    .filter((y) => Number.isFinite(y));
  if (!years.length) return "";
  const lo = Math.min(...years);
  const hi = Math.max(...years);
  return lo === hi ? String(lo) : `${lo} – ${hi}`;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeOutCubic = (v: number) => 1 - Math.pow(1 - v, 3);
