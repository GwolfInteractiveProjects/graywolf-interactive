"use client";

import { useRef } from "react";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";

/**
 * The crescent edge between black and white sections: a dome of the next section's
 * colour bulges up into the previous one and flattens as it reaches the top.
 */
export default function Edge({ tone }: { tone: "ink" | "paper" }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollFrame((vh) => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const p = progressOf(host, vh, "enter");
    el.style.setProperty("--k", (1 - p).toFixed(4));
  });
  return <div className={`cine-edge cine-edge--${tone}`} ref={ref} aria-hidden="true" />;
}
