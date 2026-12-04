"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { scrollToTarget } from "@/lib/cine/scroll";
import { useI18n } from "@/components/providers/I18nProvider";
import { splitLocale } from "@/lib/i18n/locale";

/**
 * Page transition. One ink panel rises from below (its domed top flattening as it lands), the
 * destination's name rolls up in the middle while a hairline measures the route loading, and
 * once the new page is there the type rolls away and the same panel carries on out through the
 * top. It only ever travels upward; an interrupted run is reset below the screen first.
 */
const COVER_MS = 800;
/** the destination name stays readable at least this long once it has landed */
const HOLD_MS = 420;
const OUT_MS = 380;
/** fallback only: the reveal normally ends on the front sheet's transitionend */
const LEAVE_MS = 2400;

const SECTIONS: { path: string; key: string; no: string }[] = [
  { path: "/hizmetler", key: "nav.services", no: "01" },
  { path: "/projeler", key: "nav.projects", no: "02" },
  { path: "/biz-kimiz", key: "nav.about", no: "03" },
];

/** "mobil-uygulama" → "Mobil Uygulama" for the sub line under a section name */
function prettySlug(slug: string) {
  return decodeURIComponent(slug)
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1))
    .join(" ");
}

type Dest = { no: string; title: string; sub: string };

export default function Curtain() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const coveredAt = useRef(0);
  const timers = useRef<number[]>([]);
  const [dest, setDest] = useState<Dest>({ no: "00", title: "", sub: "" });
  const tRef = useRef(t);
  tRef.current = t;

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => {
    const resolve = (path: string, a: HTMLAnchorElement): Dest => {
      const tr = tRef.current;
      if (path === "/") return { no: "00", title: tr("nav.home"), sub: "G-Wolf Interactive" };
      const sec = SECTIONS.find((s) => path === s.path || path.startsWith(s.path + "/"));
      if (!sec) {
        const own = (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 32);
        return { no: "—", title: own || "G-Wolf", sub: "" };
      }
      const rest = path.slice(sec.path.length).replace(/^\/+|\/+$/g, "");
      return { no: sec.no, title: tr(sec.key), sub: rest ? prettySlug(rest.split("/")[0]) : "" };
    };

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
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setDest(resolve(splitLocale(url.pathname).path, a));
      // still leaving from a previous run: put the panel back below the screen without
      // animating (state "" has no transition), so it never slides back down from the top
      if (el.dataset.state === "reveal") {
        el.dataset.state = "";
        void el.offsetHeight;
      }
      el.dataset.state = "cover";
      // warm the route while the sheets rise
      router.prefetch(url.pathname + url.search);
      later(() => {
        coveredAt.current = performance.now();
        router.push(url.pathname + url.search + url.hash);
        // a route that never commits (hung fetch, flaky network) would leave the cover up and
        // swallow every later click: fall back to a plain page load
        later(() => {
          if (pending.current) window.location.assign(url.href);
        }, 8000);
      }, COVER_MS);
    };
    // capture phase: runs before next/link so the sheets can play first
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !pending.current) return;
    pending.current = false;
    // land on the anchor the link asked for (e.g. /#iletisim), otherwise at the top
    const hash = window.location.hash;
    const anchor = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    scrollToTarget(0, true);
    if (anchor) requestAnimationFrame(() => scrollToTarget(anchor, true));
    const wait = Math.max(0, HOLD_MS - (performance.now() - coveredAt.current));
    later(() => {
      // the hairline completes and the type rolls away…
      el.dataset.state = "loaded";
      later(() => {
        // …then the sheets leave through the top, ink first
        el.dataset.state = "reveal";
        // hide only once the sheets have really left: a busy page can start the transition
        // late, and a fixed timer would then cut it off halfway
        const front = el.querySelector<HTMLElement>(".cc-sheet");
        let ended = false;
        const end = () => {
          if (ended) return;
          ended = true;
          front?.removeEventListener("transitionend", onEnd);
          if (el.dataset.state === "reveal") el.dataset.state = "";
        };
        const onEnd = (e: TransitionEvent) => {
          if (e.target === front && e.propertyName === "transform") end();
        };
        front?.addEventListener("transitionend", onEnd);
        later(end, LEAVE_MS);
      }, OUT_MS);
    }, wait);
  }, [pathname]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return (
    <div className="cine-curtain" ref={ref} aria-hidden="true">
      <div className="cc-sheet" />
      <div className="cc-body">
        <div className="cc-top mono">
          <span className="cc-roll">
            <span>G-Wolf Interactive</span>
          </span>
          <span className="cc-roll">
            <span>{dest.no} / 03</span>
          </span>
        </div>
        <div className="cc-center">
          <span className="cc-title">
            <span>{dest.title}</span>
          </span>
          {dest.sub ? (
            <span className="cc-sub mono cc-roll">
              <span>{dest.sub}</span>
            </span>
          ) : null}
        </div>
        <div className="cc-foot">
          <span className="cc-line">
            <i />
          </span>
        </div>
      </div>
    </div>
  );
}
