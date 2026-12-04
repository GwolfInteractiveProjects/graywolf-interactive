"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import ClawTrail from "@/components/cine/ClawTrail";

const TARGETS = "a, button, [role='button'], input, textarea, select, label, [data-cursor]";
/** larger than this, a target is a "card": the ring stays free and only the brackets lock on */
const CARD_W = 420;
const CARD_H = 220;
const RING = 34;

type Box = { x: number; y: number; w: number; h: number; r: number };

function lerpBox(b: Box, t: Box, k: number) {
  b.x += (t.x - b.x) * k;
  b.y += (t.y - b.y) * k;
  b.w += (t.w - b.w) * k;
  b.h += (t.h - b.h) * k;
  b.r += (t.r - b.r) * k;
}

/**
 * Cursor: a dot and a ring that stretches with speed. On buttons and links the ring
 * wraps the element's own shape; on any target (cards included) four split-light
 * brackets lock onto its corners. [data-cursor="view"] shows the "View" lens: a glass
 * disc with the label orbiting it and an arrow at its core.
 * Movement leaves claw marks behind it (ClawTrail).
 */
export default function Cursor() {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const cornerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(fine && !reduce);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    const ring = ringRef.current;
    if (!root || !ring) return;
    document.documentElement.classList.add("has-cursor");

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const follow = { x: pos.x, y: pos.y };
    const vel = { x: 0, y: 0 };
    const box: Box = { x: pos.x - RING / 2, y: pos.y - RING / 2, w: RING, h: RING, r: RING / 2 };
    const frame: Box = { ...box };
    let lock = 0;
    let target: HTMLElement | null = null;
    let targetRadius = 0;
    let raf = 0;
    let state = "";
    let shown = false;
    let down = false;
    let ink = "";
    let tick = 0;
    let probedAt = window.scrollY;

    // ink follows the section under the pointer: dark on light sections, light on dark ones
    const probeInk = (el: Element | null) => {
      const theme = (el?.closest?.("[data-theme]") as HTMLElement | null)?.dataset.theme;
      const next = theme === "light" ? "dark" : "light";
      if (next !== ink) {
        ink = next;
        root.dataset.ink = ink;
      }
    };

    // what is under the pointer decides the ring, the brackets and the "view" lens
    const retarget = (el: Element | null) => {
      probeInk(el);
      const hit = (el?.closest?.(TARGETS) as HTMLElement | null) ?? null;
      if (hit !== target) {
        target = hit;
        targetRadius = hit ? parseFloat(getComputedStyle(hit).borderTopLeftRadius) || 0 : 0;
      }
      const view = el?.closest?.("[data-cursor='view']");
      const next = view ? "view" : hit ? "link" : "";
      if (next !== state) {
        state = next;
        root.dataset.state = state;
      }
    };

    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!shown) {
        shown = true;
        follow.x = pos.x;
        follow.y = pos.y;
        root.classList.add("is-on");
      }
      retarget(e.target as Element | null);
    };
    const onLeave = () => {
      shown = false;
      target = null;
      root.classList.remove("is-on");
    };
    const onDown = () => {
      down = true;
      root.classList.add("is-down");
    };
    const onUp = () => {
      down = false;
      root.classList.remove("is-down");
    };

    const loop = () => {
      // scrolling moves sections and cards under a still pointer: look again every few frames
      if (shown && ++tick % 6 === 0 && window.scrollY !== probedAt) {
        probedAt = window.scrollY;
        retarget(document.elementFromPoint(pos.x, pos.y));
      }
      const fx = pos.x - follow.x;
      const fy = pos.y - follow.y;
      follow.x += fx * 0.2;
      follow.y += fy * 0.2;
      vel.x += (fx - vel.x) * 0.25;
      vel.y += (fy - vel.y) * 0.25;

      // the target may have scrolled, moved or left the page
      if (target && !target.isConnected) target = null;
      const rect = target?.getBoundingClientRect();
      const card = !!rect && (rect.width > CARD_W || rect.height > CARD_H);
      const press = down ? 0.92 : 1;

      // ring: wrap a button/link, otherwise a circle trailing the pointer
      let goal: Box;
      if (rect && !card) {
        const pad = 6;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        // slight magnetic lean towards the pointer
        const mx = Math.max(-6, Math.min(6, (pos.x - cx) * 0.1));
        const my = Math.max(-4, Math.min(4, (pos.y - cy) * 0.14));
        const w = (rect.width + pad * 2) * press;
        const h = (rect.height + pad * 2) * press;
        goal = {
          x: cx - w / 2 + mx,
          y: cy - h / 2 + my,
          w,
          h,
          r: Math.min(targetRadius + pad, h / 2),
        };
      } else {
        const s = RING * press;
        goal = { x: follow.x - s / 2, y: follow.y - s / 2, w: s, h: s, r: s / 2 };
      }
      lerpBox(box, goal, rect && !card ? 0.22 : 0.3);

      // stretch along the motion while free
      const speed = Math.hypot(vel.x, vel.y);
      const free = !rect || card;
      const stretch = free ? Math.min(0.55, speed * 0.018) : 0;
      const angle = Math.atan2(vel.y, vel.x);
      ring.style.width = `${box.w}px`;
      ring.style.height = `${box.h}px`;
      ring.style.borderRadius = `${box.r}px`;
      ring.style.transform =
        `translate3d(${box.x}px, ${box.y}px, 0) rotate(${angle}rad) ` +
        `scale(${1 + stretch}, ${1 - stretch * 0.45}) rotate(${-angle}rad)`;

      // brackets: lock onto any target's corners, cards included
      lock += ((rect ? 1 : 0) - lock) * 0.16;
      const fpad = card ? 4 : 12;
      const fgoal: Box = rect
        ? { x: rect.left - fpad, y: rect.top - fpad, w: rect.width + fpad * 2, h: rect.height + fpad * 2, r: 0 }
        : { x: box.x - 10, y: box.y - 10, w: box.w + 20, h: box.h + 20, r: 0 };
      lerpBox(frame, fgoal, rect ? 0.24 : 0.35);
      const spread = (1 - lock) * 14;
      const corners = [
        [frame.x - spread, frame.y - spread],
        [frame.x + frame.w + spread, frame.y - spread],
        [frame.x + frame.w + spread, frame.y + frame.h + spread],
        [frame.x - spread, frame.y + frame.h + spread],
      ];
      cornerRefs.current.forEach((c, i) => {
        if (!c) return;
        c.style.transform = `translate3d(${corners[i][0]}px, ${corners[i][1]}px, 0)`;
        c.style.opacity = lock.toFixed(3);
      });

      root.style.setProperty("--x", `${pos.x}px`);
      root.style.setProperty("--y", `${pos.y}px`);
      root.style.setProperty("--rx", `${follow.x}px`);
      root.style.setProperty("--ry", `${follow.y}px`);

      // everything has caught up with a still pointer: sleep until it moves, presses or the page
      // scrolls, so an idle page leaves the main thread alone
      const settled =
        Math.abs(fx) + Math.abs(fy) + speed < 0.05 &&
        Math.abs(goal.x - box.x) + Math.abs(goal.y - box.y) + Math.abs(goal.w - box.w) + Math.abs(goal.h - box.h) < 0.1 &&
        Math.abs(fgoal.x - frame.x) + Math.abs(fgoal.y - frame.y) + Math.abs(fgoal.w - frame.w) + Math.abs(fgoal.h - frame.h) < 0.1 &&
        Math.abs((rect ? 1 : 0) - lock) < 0.002 &&
        window.scrollY === probedAt;
      quiet = settled ? quiet + 1 : 0;
      raf = quiet > 3 ? 0 : requestAnimationFrame(loop);
    };
    let quiet = 0;
    const wake = () => {
      quiet = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    for (const ev of ["pointermove", "pointerdown", "pointerup", "scroll"] as const) {
      window.addEventListener(ev, wake, { passive: true });
    }
    document.addEventListener("pointerleave", wake);
    return () => {
      for (const ev of ["pointermove", "pointerdown", "pointerup", "scroll"] as const) {
        window.removeEventListener(ev, wake);
      }
      document.removeEventListener("pointerleave", wake);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <ClawTrail />
      <div className="cine-cursor" ref={rootRef} aria-hidden="true">
        <span className="cine-cursor__ring" ref={ringRef} />
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`cine-cursor__corner cine-cursor__corner--${i}`}
            ref={(el) => {
              cornerRefs.current[i] = el;
            }}
          />
        ))}
        <span className="cine-cursor__disc">
          <span className="cine-cursor__halo" />
          <svg className="cine-cursor__orbit" viewBox="0 0 120 120">
            <defs>
              <path id="cine-orbit-path" d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
            </defs>
            <text>
              <textPath href="#cine-orbit-path" textLength="278" lengthAdjust="spacing">
                {`${t("cine.view")} ✦ ${t("cine.view")} ✦ ${t("cine.view")} ✦ `}
              </textPath>
            </text>
          </svg>
          <span className="cine-cursor__core">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 17 17 7M9 7h8v8" />
            </svg>
          </span>
        </span>
        <span className="cine-cursor__dot" />
      </div>
    </>
  );
}
