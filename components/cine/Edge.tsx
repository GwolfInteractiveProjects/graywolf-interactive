"use client";

import { useRef } from "react";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";

export type EdgeShape = "dome" | "shard";

/**
 * The edge between black and white sections: the next section's colour rises up into the
 * previous one and flattens as it reaches the top.
 * - dome: one soft crescent
 * - shard: three layers of folded, uneven facets, like broken slate
 */
export default function Edge({ tone, shape = "dome" }: { tone: "ink" | "paper"; shape?: EdgeShape }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollFrame((vh) => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const p = progressOf(host, vh, "enter");
    el.style.setProperty("--k", (1 - p).toFixed(4));
  });
  return (
    <div className={`cine-edge cine-edge--${tone} cine-edge--${shape}`} ref={ref} aria-hidden="true">
      {shape === "shard" ? <Shards /> : null}
    </div>
  );
}

type Pt = [number, number];
// ridgelines in a 1000x200 box; deliberately uneven in spacing and height
const RIDGES: Pt[][] = [
  // back
  [[0, 46], [88, 6], [236, 92], [286, 30], [452, 104], [548, 0], [604, 52], [742, 24], [836, 96], [902, 18], [1000, 64]],
  // mid
  [[0, 92], [150, 40], [204, 120], [338, 58], [406, 140], [470, 84], [640, 150], [700, 66], [866, 132], [940, 70], [1000, 108]],
  // front
  [[0, 150], [62, 118], [196, 176], [262, 112], [372, 160], [520, 124], [572, 186], [690, 132], [786, 172], [918, 120], [1000, 168]],
];

/**
 * One layer: its outline plus one facet per run of the ridge, lit or shaded by its slope.
 * Each layer is its own <svg> so the browser can scale it on the compositor while
 * scrolling instead of repainting the drawing every frame.
 */
function Layer({ ridge, name }: { ridge: Pt[]; name: string }) {
  const outline = `0,200 ${ridge.map((p) => p.join(",")).join(" ")} 1000,200`;
  return (
    <svg className={`edge-shard edge-shard__layer edge-shard__layer--${name}`} viewBox="0 0 1000 200" preserveAspectRatio="none">
      <polygon points={outline} />
      {ridge.slice(1).map((b, i) => {
        const a = ridge[i];
        const up = b[1] < a[1];
        return (
          <polygon
            key={i}
            className={up ? "edge-shard__lit" : "edge-shard__shade"}
            points={`${a[0]},${a[1]} ${b[0]},${b[1]} ${b[0]},200 ${a[0]},200`}
          />
        );
      })}
    </svg>
  );
}

function Shards() {
  return (
    <>
      <Layer ridge={RIDGES[0]} name="back" />
      <Layer ridge={RIDGES[1]} name="mid" />
      <Layer ridge={RIDGES[2]} name="front" />
    </>
  );
}
