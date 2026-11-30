"use client";

import { useEffect } from "react";
import { scrollToTarget } from "@/lib/cine/scroll";

function scrollToHash(immediate = false) {
  const id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
  if (!id) return;
  const el = document.getElementById(id);
  if (!el) return;
  scrollToTarget(el, immediate);
}

export default function HashScroll() {
  useEffect(() => {
    const first = window.setTimeout(() => scrollToHash(true), 60);
    const retry = window.setTimeout(() => scrollToHash(true), 400);
    const onHash = () => scrollToHash();
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(retry);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    };
  }, []);

  return null;
}
