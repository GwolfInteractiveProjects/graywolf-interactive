"use client";

import { useEffect, useRef, type ReactNode } from "react";
import SiteHeader from "@/components/cine/SiteHeader";
import SiteFooter from "@/components/cine/SiteFooter";
import HashScroll from "@/components/HashScroll";
import { useI18n } from "@/components/providers/I18nProvider";

/**
 * Inner-page frame: header, footer, entrance reveal (split titles rise once the page
 * is mounted) and scroll reveals for every [data-reveal] block.
 */
export default function PageShell({
  children,
  titleKey,
  descKey,
  title,
  desc,
}: {
  children: ReactNode;
  titleKey?: string;
  descKey?: string;
  title?: string;
  desc?: string;
}) {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (ref.current) ref.current.dataset.intro = "done";
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const next = title || (titleKey ? t(titleKey) : "");
    if (next) document.title = next;
    const d = desc || (descKey ? t(descKey) : "");
    const meta = document.querySelector('meta[name="description"]');
    if (meta && d) meta.setAttribute("content", d);
  }, [t, lang, title, titleKey, desc, descKey]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [lang]);

  return (
    <div className="cine cine-page" data-intro="pending" ref={ref}>
      <SiteHeader />
      <HashScroll />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
