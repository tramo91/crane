/* Dev-only art-direction mockups: shared drawing helpers (pure SVG, no client code). */
import React from "react";

export const W = 390;
export const H = 844;

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const f = (n: number) => n.toFixed(1);
export const P = (pts: number[][]) => pts.map((p) => `${f(p[0])},${f(p[1])}`).join(" ");

/** Polar point: angle in degrees from straight down, positive to the right. */
export const pol = (cx: number, cy: number, r: number, a: number): [number, number] => [
  cx + r * Math.sin((a * Math.PI) / 180),
  cy + r * Math.cos((a * Math.PI) / 180),
];
export function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => pol(cx, cy, r, a).map(f).join(" ");
  const big = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${p(r1, a0)} A${r1} ${r1} 0 ${big} 0 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${big} 1 ${p(r0, a0)}Z`;
}
export function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => pol(cx, cy, r, a).map(f).join(" ");
  const big = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${p(a0)} A${r} ${r} 0 ${big} 0 ${p(a1)}`;
}

/** Paper grain: monochrome noise in the given colour. */
export function Grain({ id, rgb, k = 1.5, freq = 0.85, seed = 7 }: { id: string; rgb: [number, number, number]; k?: number; freq?: number; seed?: number }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={seed} />
      <feColorMatrix type="matrix" values={`0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  ${k} 0 0 0 ${-k * 0.42}`} />
    </filter>
  );
}

/** Loose paper fibres, as in washi. */
export function Fibres({ seed = 1, n = 80, color, opacity = 0.3, len = 30, w = W, h = H }: { seed?: number; n?: number; color: string; opacity?: number; len?: number; w?: number; h?: number }) {
  const r = rng(seed);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI * 2, l = len * (0.4 + r());
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    const bx = dx / 2 + (r() - 0.5) * l * 0.7, by = dy / 2 + (r() - 0.5) * l * 0.7;
    out.push(<path key={i} d={`M${f(x)} ${f(y)} q${f(bx)} ${f(by)} ${f(dx)} ${f(dy)}`} strokeWidth={0.35 + r() * 0.6} opacity={0.4 + r() * 0.6} />);
  }
  return (
    <g fill="none" stroke={color} opacity={opacity} strokeLinecap="round">
      {out}
    </g>
  );
}

export type CranePalette = {
  wingFar: string; wingA: string; wingB: string; tailA: string; tailB: string;
  neck: string; head: string; bodyA: string; bodyB: string; stroke: string; sw?: number;
};
/** Side-view origami crane, about 240 x 170, beak to the right. */
export function Crane({ p, ...rest }: { p: CranePalette } & React.SVGProps<SVGGElement>) {
  const sw = p.sw ?? 0.8;
  return (
    <g stroke={p.stroke} strokeWidth={sw} strokeLinejoin="round" {...rest}>
      {/* far wing */}
      <polygon points="120,110 172,108 190,10" fill={p.wingFar} />
      {/* tail */}
      <polygon points="94,113 106,110 16,28" fill={p.tailA} />
      <polygon points="106,110 120,108 16,28" fill={p.tailB} />
      {/* neck and head */}
      <polygon points="150,109 160,112 216,24" fill={p.neck} />
      <polygon points="160,112 168,110 216,24" fill={p.bodyB} />
      <polygon points="216,24 248,50 211,40" fill={p.head} />
      {/* body */}
      <polygon points="94,113 168,110 130,150" fill={p.bodyA} />
      <polygon points="130,150 168,110 142,111" fill={p.bodyB} />
      {/* near wing */}
      <polygon points="100,113 136,112 116,0" fill={p.wingA} />
      <polygon points="136,112 166,110 116,0" fill={p.wingB} />
    </g>
  );
}

/** A small folded paper person, centred on (0,0), about 44 x 78. */
export function Figure({ a, b, head, stroke, sw = 0.9, ghost, dash = "3 3", s = 1, ...rest }: { a?: string; b?: string; head?: string; stroke: string; sw?: number; ghost?: boolean; dash?: string; s?: number } & React.SVGProps<SVGGElement>) {
  if (ghost)
    return (
      <g {...rest}>
        <g transform={`scale(${s})`} fill="none" stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round">
          <polygon points="0,-39 9,-28 0,-17 -9,-28" />
          <polygon points="-7,-13 7,-13 21,38 -21,38" />
        </g>
      </g>
    );
  return (
    <g {...rest}>
      <g transform={`scale(${s})`} stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
        <polygon points="0,-39 9,-28 0,-17 -9,-28" fill={head} />
        <polygon points="-7,-13 7,-13 21,38 -21,38" fill={a} />
        <polygon points="7,-13 21,38 3,38 -2,4" fill={b} />
        <polyline points="-7,-13 -2,4 3,38" fill="none" />
      </g>
    </g>
  );
}

/** Phone bezel around a 390 x 844 screen, scaled. */
export function Phone({ scale = 1, bezel = "#16140f", children }: { scale?: number; bezel?: string; children: React.ReactNode }) {
  const b = 9;
  return (
    <div style={{ width: (W + b * 2) * scale, height: (H + b * 2) * scale, flex: "none" }}>
      <div style={{ width: W + b * 2, height: H + b * 2, transform: `scale(${scale})`, transformOrigin: "0 0", background: bezel, borderRadius: 54, padding: b, boxSizing: "border-box", boxShadow: "0 30px 50px -28px rgba(20,16,8,.55), 0 2px 0 rgba(255,255,255,.08) inset" }}>
        <div style={{ width: W, height: H, borderRadius: 45, overflow: "hidden", position: "relative" }}>{children}</div>
      </div>
    </div>
  );
}
