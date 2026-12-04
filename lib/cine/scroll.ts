"use client";

import { useEffect, type RefObject } from "react";
import type Lenis from "lenis";

/**
 * One RAF loop for the whole site. Lenis drives smooth scrolling; every registered
 * listener is called once per frame while scroll or viewport changes.
 */
type Listener = (vh: number) => void;

const listeners = new Set<Listener>();
let lenisRef: Lenis | null = null;
let dirty = true;

export function setLenis(l: Lenis | null) {
  lenisRef = l;
}

export function getLenis() {
  return lenisRef;
}

export function markDirty() {
  dirty = true;
}

export function runListeners() {
  if (!dirty) return;
  dirty = false;
  const vh = window.innerHeight;
  listeners.forEach((fn) => fn(vh));
}

export function scrollToTarget(target: string | HTMLElement | number, immediate = false) {
  if (lenisRef) {
    lenisRef.scrollTo(target, { immediate, duration: 1.6 });
    return;
  }
  // no Lenis means reduced motion (or no JS smoothing): jump instead of gliding
  const still = immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = still ? "auto" : "smooth";
  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior });
    return;
  }
  const el = typeof target === "string" ? document.querySelector(target) : target;
  el?.scrollIntoView({ behavior });
}

/** Register a per-frame scroll listener (only fires when something moved). */
export function useScrollFrame(fn: Listener, deps: unknown[] = []) {
  useEffect(() => {
    listeners.add(fn);
    dirty = true;
    return () => {
      listeners.delete(fn);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Progress of an element travelling through the viewport.
 * mode "pin": 0 when the element top hits the viewport top, 1 when its bottom hits the viewport bottom.
 * mode "pass": 0 when top enters from below, 1 when bottom leaves at the top.
 * mode "enter": 0 when top enters from below, 1 when top reaches the viewport top.
 */
export function progressOf(el: Element, vh: number, mode: "pin" | "pass" | "enter") {
  const r = el.getBoundingClientRect();
  let p = 0;
  if (mode === "pin") p = -r.top / Math.max(1, r.height - vh);
  else if (mode === "pass") p = (vh - r.top) / (r.height + vh);
  else p = (vh - r.top) / vh;
  return Math.min(1, Math.max(0, p));
}

/** Writes progress into a CSS variable on the element (and optional callback). */
export function useProgressVar(
  ref: RefObject<HTMLElement | null>,
  mode: "pin" | "pass" | "enter",
  name = "--p",
  onProgress?: (p: number) => void,
) {
  useScrollFrame((vh) => {
    const el = ref.current;
    if (!el) return;
    const p = progressOf(el, vh, mode);
    el.style.setProperty(name, p.toFixed(4));
    onProgress?.(p);
  });
}
