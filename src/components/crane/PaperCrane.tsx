"use client";

import { useEffect, useRef } from "react";

/**
 * The paper crane: a small 3D mesh drawn as flat-shaded SVG polygons.
 * It is the only folded-paper object in the interface. No WebGL: 26 triangles,
 * rotated and lit in plain JS, back-to-front sorted.
 */

type P3 = [number, number, number];

// x = towards the head, y = up, z = towards the near wing.
const SPINE: Record<string, P3> = {
  C: [0, 0.27, 0],
  F: [0.46, -0.02, 0],
  R: [-0.46, -0.02, 0],
  K: [0, -0.3, 0],
  NA: [0.3, 0.08, 0],
  NB: [0.45, -0.14, 0],
  NT: [1.0, 0.9, 0],
  BK: [1.38, 0.65, 0],
  TA: [-0.3, 0.08, 0],
  TB: [-0.45, -0.14, 0],
  TT: [-1.12, 1.02, 0],
};

const flank = (s: number): Record<string, P3> => ({
  S: [0, -0.04, s * 0.17],
  NS: [0.4, -0.02, s * 0.05],
  HJ: [0.95, 0.7, s * 0.04],
  TS: [-0.4, -0.02, s * 0.05],
  WC: [0, 0.25, s * 0.02],
  WF: [0.42, 0, s * 0.1],
  WR: [-0.42, 0, s * 0.1],
  WM: [-0.02, 0.5, s * 0.56],
  WT: [0.1, 0.56, s * 1.3],
});

const TRIANGLES = [
  "F C S", "C R S", "F S K", "S R K", // body
  "NA NT NS", "NS NT NB", "NT BK HJ", // neck and head
  "TA TT TS", "TS TT TB", // tail
  "WC WF WM", "WF WT WM", "WC WM WR", "WM WT WR", // wing
];

const FACES: P3[][] = [1, -1].flatMap((s) => {
  const p = { ...SPINE, ...flank(s) };
  return TRIANGLES.map((t) => t.split(" ").map((k) => p[k]));
});

// Paper tones from shadow to highlight; one light, up and to the left.
const TONES: [number, number[]][] = [
  [0, [158, 44, 82]],
  [0.42, [226, 92, 130]],
  [0.78, [255, 163, 185]],
  [1, [255, 222, 229]],
];
const LIGHT: P3 = [-0.45, 0.75, 0.5];
const LIGHT_LEN = Math.hypot(...LIGHT);

function tone(t: number) {
  const x = Math.min(1, Math.max(0, t));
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

function fold(yaw: number, pitch: number, lift = 0) {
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
  const paper = FACES.map((face) => {
    const [a, b, c] = face.map(([x, y, z]) => turn([x, y + lift, z]));
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = (Math.hypot(n[0], n[1], n[2]) || 1) * (n[2] < 0 ? -1 : 1); // paper has two sides
    const lit = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / (len * LIGHT_LEN));
    return { depth: a[2] + b[2] + c[2], fill: tone(0.1 + 0.84 * lit), points: [a, b, c].map(at).join(" ") };
  }).sort((p, q) => p.depth - q.depth);
  return { paper, shadow: FACES.map((face) => face.map(cast).map(at).join(" ")) };
}

const REST = { yaw: 0.42, pitch: 0.3 };
const RESTING = fold(REST.yaw, REST.pitch);

export function PaperCrane({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  // Slow idle turn and hover: the facets catch the light as it moves.
  useEffect(() => {
    const svg = ref.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const shadow = Array.from(svg.querySelectorAll("[data-shadow] polygon"));
    const paper = Array.from(svg.querySelectorAll("[data-paper] polygon"));
    let raf = 0;
    let last = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 32) return;
      last = t;
      const s = t / 1000;
      const next = fold(
        REST.yaw + 0.17 * Math.sin(s * 0.55),
        REST.pitch + 0.04 * Math.sin(s * 0.8 + 1),
        0.045 * Math.sin(s * 1.15),
      );
      next.shadow.forEach((points, i) => shadow[i].setAttribute("points", points));
      next.paper.forEach((f, i) => {
        const el = paper[i];
        el.setAttribute("points", f.points);
        el.setAttribute("fill", f.fill);
        el.setAttribute("stroke", f.fill);
      });
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <svg ref={ref} className={className} viewBox="-150 -116 300 200" role="img" aria-label="Paper crane">
      <g data-shadow fill="var(--crane-shadow, #000)" stroke="var(--crane-shadow, #000)" strokeWidth={0.6}>
        {RESTING.shadow.map((points, i) => (
          <polygon key={i} points={points} />
        ))}
      </g>
      <g data-paper strokeWidth={0.6} strokeLinejoin="round">
        {RESTING.paper.map((f, i) => (
          <polygon key={i} points={f.points} fill={f.fill} stroke={f.fill} />
        ))}
      </g>
    </svg>
  );
}
