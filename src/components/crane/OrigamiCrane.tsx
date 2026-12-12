"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The paper crane, in real (tiny) 3D.
 *
 * One mesh of 18 triangles and 19 vertices. Each of the six stages is just a
 * different position for the same vertices, so going from one stage to the next
 * is a straight vertex blend: the sheet really refolds. Every frame the mesh is
 * turned, projected with a little perspective, depth sorted and flat shaded
 * against one fixed light (top left, like the rest of the diorama), then
 * written into 18 SVG polygons. No WebGL, no library.
 *
 * Stages: 0 flat sheet · 1 folded in half · 2 square base · 3 bird base ·
 * 4 neck and tail up · 5 finished crane, wings open.
 */

export type CraneStage = 0 | 1 | 2 | 3 | 4 | 5;
export type CraneTone = "paper" | "rose";

type V3 = readonly [number, number, number];

/* Vertex order. x = towards the head, y = up, z = towards the left wing. */
const F = 0, R = 1, B = 2, K = 3, SL = 4, SR = 5, WL = 6, WR = 7, KN = 8, T = 9, NL = 10, NR = 11,
  KT = 12, U = 13, TL = 14, TR = 15, H = 16, HL = 17, HR = 18;

const FACES: readonly (readonly [number, number, number])[] = [
  [F, B, WL], [B, R, WL], [F, B, WR], [B, R, WR], // wings
  [F, B, SL], [B, R, SL], [F, SL, K], [SL, R, K], // body, left
  [F, B, SR], [B, R, SR], [F, SR, K], [SR, R, K], // body, right
  [KN, T, NL], [KN, T, NR], // neck
  [KT, U, TL], [KT, U, TR], // tail
  [T, H, HL], [T, H, HR], // head
];

/** Mirrors a left-side point to the right side. */
const m = (p: V3): V3 => [p[0], p[1], -p[2]];

function shape(v: {
  f: V3; r: V3; b: V3; k: V3; s: V3; w: V3; kn: V3; t: V3; n: V3; kt: V3; u: V3; tl: V3; h: V3; hl: V3;
}): V3[] {
  return [v.f, v.r, v.b, v.k, v.s, m(v.s), v.w, m(v.w), v.kn, v.t, v.n, m(v.n), v.kt, v.u, v.tl, m(v.tl), v.h, v.hl, m(v.hl)];
}

const SHAPES: readonly V3[][] = [
  // 0 · flat square sheet lying on the table, the two diagonals barely creased
  shape({
    f: [1, 0, 0], r: [-1, 0, 0], b: [0, 0.14, 0], k: [0, 0.14, 0], s: [0, 0.14, 0], w: [0, 0, 1],
    kn: [0, 0.14, 0], t: [1, 0, 0], n: [1, 0, 0], kt: [0, 0.14, 0], u: [-1, 0, 0], tl: [-1, 0, 0],
    h: [1, 0, 0], hl: [1, 0, 0],
  }),
  // 1 · folded in half: two leaves standing up like a barely open book
  shape({
    f: [1, -0.45, 0], r: [-1, -0.45, 0], b: [0, -0.45, 0], k: [0, -0.45, 0], s: [0, -0.45, 0], w: [0, 0.6, 0.2],
    kn: [0, -0.45, 0], t: [1, -0.45, 0], n: [0.8, -0.45, 0], kt: [0, -0.45, 0], u: [-1, -0.45, 0], tl: [-0.8, -0.45, 0],
    h: [1, -0.45, 0], hl: [1, -0.45, 0],
  }),
  // 2 · square base: the two side corners fold down, a compact diamond
  shape({
    f: [0.66, 0, 0], r: [-0.66, 0, 0], b: [0, 0.03, 0], k: [0, -0.08, 0], s: [0, -0.02, 0.04], w: [0, 0.78, 0.2],
    kn: [0.02, -0.02, 0], t: [0.07, -0.78, 0], n: [0.66, 0, 0.1], kt: [-0.02, -0.02, 0], u: [-0.07, -0.78, 0], tl: [-0.66, 0, 0.1],
    h: [0.07, -0.78, 0], hl: [0.07, -0.76, 0],
  }),
  // 3 · bird base: petal folds make it a long, narrow kite with two legs
  shape({
    f: [0.3, 0, 0], r: [-0.3, 0, 0], b: [0, 0.06, 0], k: [0, -0.14, 0], s: [0, -0.04, 0.07], w: [0, 1.04, 0.15],
    kn: [0.03, -0.03, 0], t: [0.09, -1.04, 0], n: [0.3, 0, 0.08], kt: [-0.03, -0.03, 0], u: [-0.09, -1.04, 0], tl: [-0.3, 0, 0.08],
    h: [0.09, -1.04, 0], hl: [0.09, -1.0, 0],
  }),
  // 4 · neck and tail swing up, wings still closed above the back
  shape({
    f: [0.3, -0.24, 0], r: [-0.3, -0.24, 0], b: [0, -0.04, 0], k: [0, -0.62, 0], s: [0, -0.32, 0.17], w: [0, 0.86, 0.13],
    kn: [0.04, -0.6, 0], t: [0.78, 0.42, 0], n: [0.2, -0.04, 0.09], kt: [-0.04, -0.6, 0], u: [-0.88, 0.5, 0], tl: [-0.2, -0.04, 0.09],
    h: [0.78, 0.42, 0], hl: [0.7, 0.3, 0.04],
  }),
  // 5 · the crane: head folded down, wings open
  shape({
    f: [0.3, -0.1, 0], r: [-0.3, -0.1, 0], b: [0, 0.12, 0], k: [0, -0.48, 0], s: [0, -0.18, 0.17], w: [-0.12, 0.8, 0.74],
    kn: [0.04, -0.46, 0], t: [0.86, 0.62, 0], n: [0.2, 0.1, 0.09], kt: [-0.04, -0.46, 0], u: [-0.96, 0.7, 0], tl: [-0.2, 0.1, 0.09],
    h: [1.22, 0.28, 0], hl: [0.7, 0.4, 0.07],
  }),
];

/** Camera per stage: yaw and pitch in degrees, then zoom. The sheet is seen from above, the crane from the side. */
const CAMERA: readonly (readonly [number, number, number])[] = [
  [-38, 56, 0.86],
  [-34, 14, 0.9],
  [-36, 12, 1.02],
  [-34, 10, 0.84],
  [-26, 14, 0.86],
  [-20, 16, 0.76],
];

const N = 19 * 3;
const STATE_LEN = N + 3;

function stageState(stage: number): Float32Array {
  const s = new Float32Array(STATE_LEN);
  const verts = SHAPES[stage];
  for (let i = 0; i < 19; i++) {
    s[i * 3] = verts[i][0];
    s[i * 3 + 1] = verts[i][1];
    s[i * 3 + 2] = verts[i][2];
  }
  s[N] = CAMERA[stage][0];
  s[N + 1] = CAMERA[stage][1];
  s[N + 2] = CAMERA[stage][2];
  return s;
}

type Rgb = readonly [number, number, number];
/** Three tones per palette: shadow, mid, light. */
const TONES: Record<CraneTone, readonly [Rgb, Rgb, Rgb]> = {
  paper: [[206, 92, 128], [250, 178, 196], [255, 255, 252]],
  rose: [[168, 40, 82], [226, 96, 130], [255, 190, 203]],
};

/** Outline ink per paper. */
const INK: Record<CraneTone, string> = { paper: "#8a3b5c", rose: "#7a1f43" };

/** The one light of the whole diorama: top left, a little towards the viewer. */
const LIGHT: V3 = (() => {
  const l = [-0.45, 0.62, 0.64];
  const len = Math.hypot(l[0], l[1], l[2]);
  return [l[0] / len, l[1] / len, l[2] / len] as const;
})();

type Facet = { points: string; fill: string };

function colour(tone: CraneTone, t: number): string {
  const [lo, mid, hi] = TONES[tone];
  const k = Math.max(0, Math.min(1, t));
  const a = k < 0.5 ? lo : mid;
  const b = k < 0.5 ? mid : hi;
  const u = k < 0.5 ? k * 2 : (k - 0.5) * 2;
  const c = (i: number) => Math.round(a[i] + (b[i] - a[i]) * u);
  return `rgb(${c(0)},${c(1)},${c(2)})`;
}

const DEG = Math.PI / 180;
const VIEW = 100; // half the viewBox

/** Turns, projects, sorts and shades one frame. Pure, so the server draws the same first frame. */
function project(state: Float32Array, sway: number, tone: CraneTone): Facet[] {
  const yaw = (state[N] + sway) * DEG;
  const pitch = state[N + 1] * DEG;
  const zoom = state[N + 2];
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

  const vx = new Array<number>(19), vy = new Array<number>(19), vz = new Array<number>(19);
  for (let i = 0; i < 19; i++) {
    const x = state[i * 3], y = state[i * 3 + 1], z = state[i * 3 + 2];
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    vx[i] = x1;
    vy[i] = y * cp - z1 * sp;
    vz[i] = y * sp + z1 * cp;
  }

  const out: { depth: number; facet: Facet }[] = [];
  for (const [a, b, c] of FACES) {
    const ux = vx[b] - vx[a], uy = vy[b] - vy[a], uz = vz[b] - vz[a];
    const wx = vx[c] - vx[a], wy = vy[c] - vy[a], wz = vz[c] - vz[a];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 0.004) continue; // a face still folded away to nothing
    if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } // paper has two sides
    const lit = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / len;
    const pts: string[] = [];
    for (const i of [a, b, c]) {
      const k = (4.6 / (4.6 - vz[i])) * zoom * 98;
      pts.push(`${(vx[i] * k).toFixed(1)},${(-vy[i] * k).toFixed(1)}`);
    }
    out.push({
      depth: (vz[a] + vz[b] + vz[c]) / 3,
      facet: { points: pts.join(" "), fill: colour(tone, 0.14 + lit * 0.88) },
    });
  }
  out.sort((p, q) => p.depth - q.depth);
  return out.map((o) => o.facet);
}

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export type OrigamiCraneProps = {
  stage: CraneStage;
  /** Width and height in px. */
  size?: number;
  /** "paper" is white paper with pink shadows (default), "rose" is deep pink paper. */
  tone?: CraneTone;
  /** No idle turning and no morph: a paper crane that just hangs there. Used for the scenery. */
  still?: boolean;
  /** Extra turn in degrees, to show scenery cranes from different sides. */
  turn?: number;
  className?: string;
};

export function OrigamiCrane({ stage, size = 120, tone = "paper", still = false, turn = 0, className }: OrigamiCraneProps) {
  const svg = useRef<SVGSVGElement>(null);
  // First frame, drawn on the server too. After that the loop owns the polygons.
  const [first] = useState(() => project(stageState(stage), turn, tone));
  const anim = useRef<{ cur: Float32Array; from: Float32Array; to: Float32Array; t0: number } | null>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const polys = Array.from(el.querySelectorAll<SVGPolygonElement>("polygon"));
    const draw = (state: Float32Array, sway: number) => {
      const facets = project(state, sway + turn, tone);
      for (let i = 0; i < polys.length; i++) {
        const f = facets[i];
        polys[i].setAttribute("points", f ? f.points : "");
        if (f) polys[i].setAttribute("fill", f.fill);
      }
    };

    const target = stageState(stage);
    const calm = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !anim.current) {
      anim.current = { cur: target, from: target, to: target, t0: -1e9 };
    } else {
      anim.current = { cur: anim.current.cur, from: Float32Array.from(anim.current.cur), to: target, t0: performance.now() };
    }
    if (calm) {
      draw(target, 0);
      return;
    }

    let raf = 0;
    const tick = (now: number) => {
      const a = anim.current;
      if (a) {
        const k = Math.min(1, (now - a.t0) / 560);
        if (k < 1) {
          const e = ease(k);
          const cur = new Float32Array(STATE_LEN);
          // A small lift in the middle of the fold, so the paper leaves the table while it turns.
          const lift = Math.sin(k * Math.PI) * 0.08;
          for (let i = 0; i < STATE_LEN; i++) cur[i] = a.from[i] + (a.to[i] - a.from[i]) * e;
          for (let i = 0; i < 19; i++) cur[i * 3 + 1] += lift;
          a.cur = cur;
        } else {
          a.cur = a.to;
        }
        draw(a.cur, Math.sin(now / 1900) * 11);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, tone, still, turn]);

  return (
    <svg
      ref={svg}
      className={["origami-crane", still ? "origami-crane--still" : "", className].filter(Boolean).join(" ")}
      width={size}
      height={size}
      viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`}
      role="img"
      aria-label={stage === 5 ? "A finished paper crane" : `Paper crane, fold ${stage} of 5`}
      data-stage={stage}
    >
      <polygon className="origami-crane__shadow" points="-36,88 -8,82 34,83 54,88 22,94 -18,93" />
      {/* every facet is outlined in the ink of the set, like the rest of the papercraft */}
      <g className="origami-crane__paper" stroke={INK[tone]} strokeWidth="1.6" strokeLinejoin="round">
        {FACES.map((_, i) => {
          const f = first[i];
          return <polygon key={i} points={f ? f.points : ""} fill={f?.fill} suppressHydrationWarning />;
        })}
      </g>
    </svg>
  );
}
