"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { scrollToTarget } from "@/lib/cine/scroll";

/**
 * Page transition: an ink dome rises from the bottom (curved leading edge, like the
 * crescent), the route changes underneath, then the dome leaves through the top.
 */
const COVER_MS = 720;

export default function Curtain() {
  const router = useRouter();
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const pending = useRef(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname.startsWith("/admin")) return;
      if (url.pathname === window.location.pathname) return; // same page: anchors handled elsewhere
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const el = ref.current;
      if (reduce || !el) return;
      e.preventDefault();
      if (pending.current) return;
      pending.current = true;
      el.dataset.state = "cover";
      window.setTimeout(() => {
        router.push(url.pathname + url.search + url.hash);
      }, COVER_MS);
    };
    // capture phase: runs before next/link so the dome can play first
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !pending.current) return;
    pending.current = false;
    scrollToTarget(0, true);
    requestAnimationFrame(() => {
      el.dataset.state = "reveal";
      window.setTimeout(() => {
        if (el.dataset.state === "reveal") el.dataset.state = "";
      }, COVER_MS + 80);
    });
  }, [pathname]);

  return (
    <div className="cine-curtain" ref={ref} aria-hidden="true">
      <span className="cine-curtain__mark">G—WOLF</span>
    </div>
  );
}
