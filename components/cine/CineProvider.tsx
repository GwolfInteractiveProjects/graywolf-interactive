"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { markDirty, runListeners, scrollToTarget, setLenis } from "@/lib/cine/scroll";
import Cursor from "@/components/cine/Cursor";
import Curtain from "@/components/cine/Curtain";
import { initSound } from "@/lib/cine/sound";

export default function CineProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    initSound();
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduce
      ? null
      : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.1, anchors: false });
    setLenis(lenis);
    lenis?.on("scroll", markDirty);

    const onNative = () => markDirty();
    window.addEventListener("scroll", onNative, { passive: true });
    window.addEventListener("resize", onNative);

    let raf = 0;
    const tick = (time: number) => {
      lenis?.raf(time);
      runListeners();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // in-page anchors go through the smooth scroller
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      let hash = "";
      if (href.startsWith("#")) hash = href;
      else if (href.startsWith("/#") && window.location.pathname === "/") hash = href.slice(1);
      if (!hash || hash === "#") return;
      const target = document.querySelector(hash);
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target as HTMLElement);
      history.replaceState(null, "", hash);
    };
    // capture phase: runs before next/link's own handler, so hash links get the smooth scroll
    document.addEventListener("click", onClick, true);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", onNative);
      window.removeEventListener("resize", onNative);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);

  return (
    <>
      {children}
      <Cursor />
      <Curtain />
    </>
  );
}
