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
      else if (href.startsWith("/") && href.includes("#")) {
        // "/#iletisim" or "/en#iletisim" while already on that page
        const at = new URL(href, window.location.href);
        if (at.pathname.replace(/\/$/, "") === window.location.pathname.replace(/\/$/, "") && !at.search) hash = at.hash;
      }
      if (!hash || hash === "#") return;
      const target = document.querySelector(hash);
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target as HTMLElement);
      history.replaceState(null, "", hash);
    };
    // capture phase: runs before next/link's own handler, so hash links get the smooth scroll
    document.addEventListener("click", onClick, true);
    // no native drag ghost for pictures or for links wrapping them (Firefox ignores the CSS)
    const onDragStart = (e: DragEvent) => {
      const el = e.target as Element | null;
      if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement || el?.closest?.("a")) e.preventDefault();
    };
    document.addEventListener("dragstart", onDragStart);
    // no "save image as": the right-click menu is withheld on pictures, video and the WebGL
    // stages, and anywhere on the hero (its wolf is a canvas over a photo). Text and plain links
    // keep the browser menu.
    const onContext = (e: MouseEvent) => {
      const el = e.target as Element | null;
      if (!el) return;
      const media =
        el instanceof HTMLImageElement ||
        el instanceof HTMLVideoElement ||
        el instanceof HTMLCanvasElement ||
        el instanceof SVGImageElement ||
        el.closest?.("picture, .cine-hero, [data-protect]");
      if (media) e.preventDefault();
    };
    document.addEventListener("contextmenu", onContext);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("contextmenu", onContext);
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
