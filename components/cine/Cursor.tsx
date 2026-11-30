"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";

/**
 * Split-light cursor: a dot, plus a ring that separates into teal (left) and red (right)
 * with pointer velocity. Grows on links, becomes a "View" disc on [data-cursor="view"].
 */
export default function Cursor() {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(fine && !reduce);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    if (!root) return;
    document.documentElement.classList.add("has-cursor");

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: pos.x, y: pos.y };
    let vx = 0;
    let raf = 0;
    let state = "";
    let shown = false;

    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!shown) {
        shown = true;
        ring.x = pos.x;
        ring.y = pos.y;
        root.classList.add("is-on");
      }
      const el = e.target as HTMLElement | null;
      const view = el?.closest?.("[data-cursor='view']");
      const link = el?.closest?.("a, button, [role='button'], input, textarea, select, label");
      const next = view ? "view" : link ? "link" : "";
      if (next !== state) {
        state = next;
        root.dataset.state = state;
      }
    };
    const onLeave = () => {
      shown = false;
      root.classList.remove("is-on");
    };
    const onDown = () => root.classList.add("is-down");
    const onUp = () => root.classList.remove("is-down");

    const loop = () => {
      const dx = pos.x - ring.x;
      const dy = pos.y - ring.y;
      ring.x += dx * 0.16;
      ring.y += dy * 0.16;
      vx += (dx * 0.12 - vx) * 0.2;
      const split = Math.max(-10, Math.min(10, vx));
      root.style.setProperty("--x", `${pos.x}px`);
      root.style.setProperty("--y", `${pos.y}px`);
      root.style.setProperty("--rx", `${ring.x}px`);
      root.style.setProperty("--ry", `${ring.y}px`);
      root.style.setProperty("--split", `${Math.abs(split).toFixed(2)}px`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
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
    <div className="cine-cursor" ref={rootRef} aria-hidden="true">
      <span className="cine-cursor__ring cine-cursor__ring--teal" />
      <span className="cine-cursor__ring cine-cursor__ring--ember" />
      <span className="cine-cursor__disc">
        <span>{t("cine.view")}</span>
      </span>
      <span className="cine-cursor__dot" />
    </div>
  );
}
