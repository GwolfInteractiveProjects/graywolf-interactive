"use client";

/**
 * Claw cuts: text and cards a tear passes through are split along the tear's line.
 * The piece on the gravity side is cloned, clipped to its half and falls away; the
 * original keeps the other half (clip-path) and, a moment later, grows back from the
 * cut so the page is whole again.
 */

type P = { x: number; y: number };

const SELECTOR = [
  "h1",
  "h2",
  "h3",
  "h4",
  "p",
  "blockquote",
  ".svc-row",
  ".pj-card",
  ".ab-mv__card",
  ".dt-how__item",
  ".dt-gallery__item",
  ".pl-card.is-on",
  ".cine-emblem",
  ".cine-footer__brand",
  ".cine-footer__col",
  // the front project on the cylinder: each strip of it is cut on its own
  ".pj-card.is-active .pj-strip__front",
  "[data-slice]",
].join(",");
const STRIP = ".pj-strip__front";
const EXCLUDE =
  ".cine-header, .cine-menu, .cine-cursor, .cine-claw, .cine-gate, .cine-hero__loader, .cine-curtain, [data-noslice]";
/** polygons reach this far past the box so glyph overhang and shadows survive the cut */
const BLEED = 48;
const MAX_CUTS = 6;
/** strips of a curved project card count apart: one card is a dozen of them */
const MAX_STRIPS = 14;
const FALL_MS = 1250;
/** how long the cut stays open after the piece has fallen */
const HOLD_MS = 4000;
const HEAL_MS = 1600;

const sub = (a: P, b: P) => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: P, b: P) => a.x * b.x + a.y * b.y;

/** Sutherland–Hodgman: the part of `poly` where (p - a)·n <= off. */
function halfPlane(poly: P[], a: P, n: P, off = 0): P[] {
  const out: P[] = [];
  const d = (p: P) => dot(sub(p, a), n) - off;
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const dc = d(cur);
    const dp = d(prev);
    if (dc <= 0) {
      if (dp > 0) out.push(lerpAt(prev, cur, dp, dc));
      out.push(cur);
    } else if (dp <= 0) out.push(lerpAt(prev, cur, dp, dc));
  }
  return out;
}

function lerpAt(p: P, q: P, dp: number, dq: number): P {
  const k = dp / (dp - dq);
  return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
}

function area(poly: P[]) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

function centroid(poly: P[]): P {
  const c = poly.reduce((m, p) => ({ x: m.x + p.x, y: m.y + p.y }), { x: 0, y: 0 });
  return { x: c.x / poly.length, y: c.y / poly.length };
}

const toClip = (poly: P[]) => `polygon(${poly.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(", ")})`;

function eligible(el: HTMLElement, vw: number, vh: number) {
  if (el.closest(EXCLUDE) || el.dataset.slicing) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 24 || r.height < 12) return false;
  if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return false;
  if (r.width * r.height > vw * vh * 0.85) return false;
  const cs = getComputedStyle(el);
  if (cs.visibility === "hidden" || Number(cs.opacity) < 0.1 || cs.display === "inline") return false;
  if (cs.clipPath !== "none" || (cs.maskImage && cs.maskImage !== "none")) return false;
  return true;
}

/**
 * Cut whatever the tear at `path` (viewport coords, in drawing order) passes through.
 * `openMs` is how long the tear takes to draw, so each cut lands as the claw reaches it.
 */
export function sliceAlong(path: P[], openMs: number) {
  if (path.length < 2 || typeof document === "undefined") return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dir = sub(path[path.length - 1], path[0]);

  type Hit = { el: HTMLElement; a: P; b: P; at: number };
  const hits: Hit[] = [];
  for (const node of document.querySelectorAll<HTMLElement>(SELECTOR)) {
    if (!eligible(node, vw, vh)) continue;
    const r = node.getBoundingClientRect();
    let first = -1;
    let last = -1;
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) {
        if (first < 0) first = i;
        last = i;
      }
    }
    if (first < 0 || last - first < 1) continue;
    hits.push({ el: node, a: path[first], b: path[last], at: first / (path.length - 1) });
  }
  // a card that is cut takes its own text with it: keep only the outermost elements
  const set = new Set(hits.map((h) => h.el));
  const top = hits.filter((h) => {
    for (let p = h.el.parentElement; p; p = p.parentElement) if (set.has(p)) return false;
    return true;
  });
  const ordered = top.sort((x, y) => x.at - y.at);
  const strips = ordered.filter((h) => h.el.matches(STRIP)).slice(0, MAX_STRIPS);
  const rest = ordered.filter((h) => !h.el.matches(STRIP)).slice(0, MAX_CUTS);
  [...rest, ...strips].forEach((h) => {
      h.el.dataset.slicing = "1";
      window.setTimeout(() => cut(h.el, h.a, h.b, dir), h.at * openMs);
    });
}

function cut(el: HTMLElement, pa: P, pb: P, dir: P) {
  if (!el.isConnected) {
    delete el.dataset.slicing;
    return;
  }
  const r = el.getBoundingClientRect();
  // work in the element's own pixels: a strip on the cylinder is foreshortened on screen
  const w = el.offsetWidth || r.width;
  const h = el.offsetHeight || r.height;
  const kx = w / Math.max(1, r.width);
  const ky = h / Math.max(1, r.height);
  const toLocal = (q: P) => ({ x: (q.x - r.left) * kx, y: (q.y - r.top) * ky });
  const a = toLocal(pa);
  let u = sub(toLocal(pb), a);
  const len = Math.hypot(u.x, u.y) || 1;
  u = { x: u.x / len, y: u.y / len };
  // normal of the cut line; flipped below so it points at the falling side
  let n = { x: -u.y, y: u.x };

  const box: P[] = [
    { x: -BLEED, y: -BLEED },
    { x: w + BLEED, y: -BLEED },
    { x: w + BLEED, y: h + BLEED },
    { x: -BLEED, y: h + BLEED },
  ];
  let keep = halfPlane(box, a, n);
  let fall = halfPlane(box, a, { x: -n.x, y: -n.y });
  const total = (w + BLEED * 2) * (h + BLEED * 2);
  if (keep.length < 3 || fall.length < 3 || Math.min(area(keep), area(fall)) < total * 0.07) {
    delete el.dataset.slicing;
    return;
  }

  // the falling piece: the lower one for a flat cut, the one the swipe pushed for a steep cut
  const ck = centroid(keep);
  const cf = centroid(fall);
  const steep = Math.abs(u.y) > 0.77;
  const fallIsKeep = steep ? (dir.x >= 0 ? ck.x > cf.x : ck.x < cf.x) : ck.y > cf.y;
  if (fallIsKeep) {
    [keep, fall] = [fall, keep];
    n = { x: -n.x, y: -n.y };
  }
  const fc = centroid(fall);

  // clone sits on top of the original, in the same parent so all its styles still apply
  const clone = el.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((c) => c.removeAttribute("id"));
  delete clone.dataset.slicing;
  clone.setAttribute("aria-hidden", "true");
  clone.inert = true;
  Object.assign(clone.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    margin: "0",
    width: `${w}px`,
    height: `${h}px`,
    boxSizing: "border-box",
    transform: "none",
    transition: "none",
    pointerEvents: "none",
    zIndex: "60",
    clipPath: toClip(fall),
    transformOrigin: `${fc.x}px ${fc.y}px`,
    willChange: "transform, opacity",
  });
  el.after(clone);
  if (el.matches(STRIP)) {
    // a strip face already fills its strip: the copy lands exactly on it in 3D
    clone.style.inset = "0";
  } else {
    const cr = clone.getBoundingClientRect();
    clone.style.left = `${r.left - cr.left}px`;
    clone.style.top = `${r.top - cr.top}px`;
  }

  const prevClip = el.style.clipPath;
  el.style.clipPath = toClip(keep);

  // shove along the cut in the swipe's direction, then drop and tumble
  const along = dot(u, dir) >= 0 ? 1 : -1;
  const slide = { x: u.x * along * 14 + n.x * 6, y: u.y * along * 14 + n.y * 6 };
  const spin = (n.x >= 0 ? 1 : -1) * (10 + Math.random() * 22);
  const drop = window.innerHeight * 0.75 + Math.random() * 160;
  const drift = slide.x * 4 + (Math.random() - 0.5) * 60;
  clone.animate(
    [
      { transform: "translate(0px, 0px) rotate(0deg)", opacity: 1, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      {
        offset: 0.14,
        transform: `translate(${slide.x}px, ${slide.y}px) rotate(${spin * 0.08}deg)`,
        opacity: 1,
        easing: "cubic-bezier(0.55, 0, 1, 0.45)",
      },
      { offset: 0.72, opacity: 1 },
      { transform: `translate(${drift}px, ${drop}px) rotate(${spin}deg)`, opacity: 0 },
    ],
    { duration: FALL_MS, fill: "forwards" },
  ).onfinish = () => clone.remove();

  // grow back: slide the cut line out across the missing side
  const reach = Math.max(...box.map((p) => dot(sub(p, a), n))) + 2;
  window.setTimeout(() => {
    const t0 = performance.now();
    const step = (now: number) => {
      if (!el.isConnected) return;
      const k = Math.min(1, (now - t0) / HEAL_MS);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      if (k < 1) {
        el.style.clipPath = toClip(halfPlane(box, a, n, reach * e));
        requestAnimationFrame(step);
      } else {
        el.style.clipPath = prevClip;
        delete el.dataset.slicing;
      }
    };
    requestAnimationFrame(step);
  }, HOLD_MS + FALL_MS * 0.4);
}
