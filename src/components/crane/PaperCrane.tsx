"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The paper crane: a small 3D mesh drawn as flat-shaded SVG polygons.
 * It is the only folded-paper object in the interface. No WebGL: 26 triangles,
 * rotated and lit in plain JS, back-to-front sorted.
 *
 * stage 0..5 is how far the wish is folded: the crane starts with its wings held
 * up together and its neck straight; the first answer folds the head, every answer
 * after that pulls the wings further down until it is in full flight.
 */

export type P3 = [number, number, number];

const mix = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const TRIANGLES = [
  "F C S", "C R S", "F S K", "S R K", // body
  "NA NT NS", "NS NT NB", "NT BK HJ", // neck and head
  "TA TT TS", "TS TT TB", // tail
  "WC WF WM", "WF WT WM", "WC WM WR", "WM WT WR", // wing
].map((t) => t.split(" "));

/** The mesh at fold k (0 = just started, 1 = finished). x = towards the head, y = up, z = towards the near wing. */
export function mesh(k: number, wing?: number): P3[][] {
  const head = clamp01(k * 5); // the head folds with the first answer
  // wing (optional) overrides how far the wings are down: 0 = up together, 1 = flight, a little past 1 = downstroke
  const open = wing ?? 0.3 + 0.7 * clamp01(k); // the wings come down a little with every answer
  const spine: Record<string, P3> = {
    C: [0, 0.27, 0],
    F: [0.46, -0.02, 0],
    R: [-0.46, -0.02, 0],
    K: [0, -0.3, 0],
    NA: [0.3, 0.08, 0],
    NB: [0.45, -0.14, 0],
    NT: [1.0, 0.9, 0],
    BK: mix([1.25, 1.2, 0], [1.38, 0.65, 0], head),
    TA: [-0.3, 0.08, 0],
    TB: [-0.45, -0.14, 0],
    TT: [-1.12, 1.02, 0],
  };
  return [1, -1].flatMap((s) => {
    const p: Record<string, P3> = {
      ...spine,
      S: [0, -0.04, s * 0.17],
      NS: [0.4, -0.02, s * 0.05],
      HJ: mix([1.0, 0.9, s * 0.02], [0.95, 0.7, s * 0.04], head),
      TS: [-0.4, -0.02, s * 0.05],
      WC: [0, 0.25, s * 0.02],
      WF: [0.42, 0, s * 0.1],
      WR: [-0.42, 0, s * 0.1],
      // Closed: both wings stand up side by side. Open: a shallow V seen from above (REST.pitch), so the far wing never turns edge-on.
      WM: mix([-0.02, 0.74, s * 0.13], [-0.02, 0.46, s * 0.56], open),
      WT: mix([0.04, 1.2, s * 0.22], [0.1, 0.56, s * 1.28], open),
    };
    return TRIANGLES.map((t) => t.map((key) => p[key]));
  });
}

// Paper tones from shadow to highlight; one light, up and to the left.
const TONES: [number, number[]][] = [
  [0, [158, 44, 82]],
  [0.42, [226, 92, 130]],
  [0.78, [255, 163, 185]],
  [1, [255, 222, 229]],
];
const LIGHT: P3 = [-0.45, 0.75, 0.5];
const LIGHT_LEN = Math.hypot(...LIGHT);

export function tone(t: number) {
  const x = clamp01(t);
  for (let i = 1; i < TONES.length; i++) {
    const [t0, c0] = TONES[i - 1];
    const [t1, c1] = TONES[i];
    if (x <= t1) {
      const k = (x - t0) / (t1 - t0);
      return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * k)).join(",")})`;
    }
  }
  return "";
}

const SCALE = 100;
const GROUND = -0.5; // height of the surface the shadow falls on
const SUN: P3 = [-0.3, 1, 0.3]; // direction the shadow is cast from

function fold(faces: P3[][], yaw: number, pitch: number, lift = 0) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const turn = ([x, y, z]: P3): P3 => {
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  };
  const at = (q: P3) => `${(q[0] * SCALE).toFixed(1)},${(-q[1] * SCALE).toFixed(1)}`;
  const cast = ([x, y, z]: P3): P3 => {
    const k = (y + lift - GROUND) / SUN[1];
    return turn([x - SUN[0] * k, GROUND, z - SUN[2] * k]);
  };
  const paper = faces
    .map((face) => {
      const [a, b, c] = face.map(([x, y, z]) => turn([x, y + lift, z]));
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = (Math.hypot(n[0], n[1], n[2]) || 1) * (n[2] < 0 ? -1 : 1); // paper has two sides
      const lit = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / (len * LIGHT_LEN));
      return { depth: a[2] + b[2] + c[2], fill: tone(0.1 + 0.84 * lit), points: [a, b, c].map(at).join(" ") };
    })
    .sort((p, q) => p.depth - q.depth);
  return { paper, shadow: faces.map((face) => face.map(cast).map(at).join(" ")) };
}

export const REST = { yaw: 0.46, pitch: 0.56 };

/** The same projection as fold(), unsorted and in mesh units, for FoldCrane which draws the faces itself. */
export function shade(faces: P3[][], yaw: number, pitch: number) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const turn = ([x, y, z]: P3): P3 => {
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  };
  return faces.map((face) => {
    const [a, b, c] = face.map(turn);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = (Math.hypot(n[0], n[1], n[2]) || 1) * (n[2] < 0 ? -1 : 1);
    const lit = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / (len * LIGHT_LEN));
    const shadow = face.map(([x, y, z]) => {
      const k = (y - GROUND) / SUN[1];
      return turn([x - SUN[0] * k, GROUND, z - SUN[2] * k]);
    });
    return { pts: [a, b, c], depth: a[2] + b[2] + c[2], lit: 0.1 + 0.84 * lit, shadow };
  });
}

type Folded = ReturnType<typeof fold>;

function paint(svg: SVGSVGElement, next: Folded) {
  const shadow = svg.querySelectorAll("[data-shadow] polygon");
  const paper = svg.querySelectorAll("[data-paper] polygon");
  next.shadow.forEach((points, i) => shadow[i]?.setAttribute("points", points));
  next.paper.forEach((f, i) => {
    const el = paper[i];
    if (!el) return;
    el.setAttribute("points", f.points);
    el.setAttribute("fill", f.fill);
    el.setAttribute("stroke", f.fill);
  });
}

export function PaperCrane({ className, stage = 5 }: { className?: string; stage?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const target = clamp01(stage / 5);
  const targetRef = useRef(target);
  const shown = useRef(target);
  // Drawn once by React; after that the polygons are moved by hand, so a new stage never jumps.
  const [first] = useState(() => fold(mesh(target), REST.yaw, REST.pitch));

  useEffect(() => {
    targetRef.current = target;
    const svg = ref.current;
    if (svg && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = target;
      paint(svg, fold(mesh(target), REST.yaw, REST.pitch));
    }
  }, [target]);

  // Slow idle turn and hover: the facets catch the light as it moves. A new fold eases in with a turn.
  useEffect(() => {
    const svg = ref.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 32) return;
      last = t;
      const s = t / 1000;
      const gap = targetRef.current - shown.current;
      shown.current = Math.abs(gap) < 0.002 ? targetRef.current : shown.current + gap * 0.09;
      const folding = Math.min(1, Math.abs(gap) * 5);
      paint(
        svg,
        fold(
          mesh(shown.current),
          REST.yaw + 0.15 * Math.sin(s * 0.55) + 0.5 * folding,
          REST.pitch + 0.04 * Math.sin(s * 0.8 + 1),
          0.045 * Math.sin(s * 1.15) + 0.12 * folding,
        ),
      );
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <svg ref={ref} className={className} viewBox="-150 -128 300 212" role="img" aria-label="Paper crane">
      <g data-shadow fill="var(--crane-shadow, #000)" stroke="var(--crane-shadow, #000)" strokeWidth={0.6}>
        {first.shadow.map((points, i) => (
          <polygon key={i} points={points} />
        ))}
      </g>
      <g data-paper strokeWidth={0.6} strokeLinejoin="round">
        {first.paper.map((f, i) => (
          <polygon key={i} points={f.points} fill={f.fill} stroke={f.fill} />
        ))}
      </g>
    </svg>
  );
}
