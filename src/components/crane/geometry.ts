/**
 * The inside of the crane, in phone pixels. One facet is a triangle that hangs from the crease
 * (y0) down to the apex; the closed facets are wedges of a fan that share that apex.
 */
export type Geo = {
  W: number;
  H: number;
  /** The crease: the top edge of the open facet, and the foot of the lid. */
  y0: number;
  /** Height of the open facet, crease to apex. */
  ht: number;
  /** How far the facet's top edge runs past each side of the screen. */
  e: number;
  /** Half the angle of the open facet at the apex, degrees. */
  theta: number;
  /** Where the action tip starts (from the crease) and how wide it is there. */
  tipT: number;
  tipW: number;
  /** A facet with more content than fits opens wider: straight sides down to here. */
  roomyT: number;
};

export function measure(W: number, H: number): Geo {
  const short = H < 740;
  const y0 = short ? 138 : 168;
  const ht = H - 66 - y0;
  const e = W * (short ? 0.5 : 0.36);
  const tipW = Math.min(184, W * 0.48);
  return {
    W,
    H,
    y0,
    ht,
    e,
    theta: (Math.atan((W / 2 + e) / ht) * 180) / Math.PI,
    tipT: ht * (1 - tipW / (W + 2 * e)),
    tipW,
    roomyT: ht - 104,
  };
}

/** Width of the open facet t pixels below the crease, never wider than the screen. */
export const widthAt = (g: Geo, t: number) => Math.min(g.W, (g.W + 2 * g.e) * (1 - t / g.ht));

/** The CSS variables the stylesheet reads (globals.css, "Facet geometry"). */
export function geoVars(g: Geo): Record<string, string> {
  return {
    "--y0": `${g.y0}px`,
    "--ht": `${g.ht.toFixed(1)}px`,
    "--e": `${g.e.toFixed(1)}px`,
    "--tip-t": `${g.tipT.toFixed(1)}px`,
    "--tip-w": `${g.tipW.toFixed(1)}px`,
    "--roomy-t": `${g.roomyT.toFixed(1)}px`,
  };
}

const SLIVER = 9;

export type Span = {
  /** Nominal angles, degrees from straight up, clockwise positive. */
  a0: number;
  a1: number;
  /** Painted angles: the outermost wedges run on under the composer. */
  p0: number;
  p1: number;
  kind: "open" | "big" | "sliver" | "even";
  side: -1 | 0 | 1;
};

/** Where each of the n wedges sits: open in the middle, the folded ones stacked left, the coming ones right. */
export function spans(n: number, open: number | null, theta: number): Span[] {
  if (open === null) {
    const w = 180 / n;
    return Array.from({ length: n }, (_, j) => {
      const a0 = -90 + j * w;
      const a1 = a0 + w;
      return { a0, a1, p0: j === 0 ? -180 : a0, p1: j === n - 1 ? 180 : a1, kind: "even", side: a0 + a1 < -1 ? -1 : a0 + a1 > 1 ? 1 : 0 };
    });
  }
  return Array.from({ length: n }, (_, j) => {
    if (j === open) return { a0: -theta, a1: theta, p0: -theta, p1: theta, kind: "open", side: 0 };
    const left = j < open;
    const count = left ? open : n - 1 - open;
    const d = Math.abs(j - open);
    const big = 90 - theta - SLIVER * (count - 1);
    const near = d === 1 ? theta : theta + big + SLIVER * (d - 2);
    const far = d === 1 ? theta + big : near + SLIVER;
    const last = d === count;
    return left
      ? { a0: -far, a1: -near, p0: last ? -180 : -far, p1: -near, kind: d === 1 ? "big" : "sliver", side: -1 }
      : { a0: near, a1: far, p0: near, p1: last ? 180 : far, kind: d === 1 ? "big" : "sliver", side: 1 };
  });
}

/** A wedge from the apex out past the screen, as a clip-path (always four points, so it can animate). */
export function wedgePath(g: Geo, a0: number, a1: number) {
  const R = 2.2 * Math.max(g.W, g.H);
  const at = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    return `${(g.W / 2 + R * Math.sin(r)).toFixed(1)}px ${(g.ht - R * Math.cos(r)).toFixed(1)}px`;
  };
  return `polygon(${(g.W / 2).toFixed(1)}px ${g.ht.toFixed(1)}px, ${at(a0)}, ${at((a0 + a1) / 2)}, ${at(a1)})`;
}

/** Height (from the crease) where the ray at this angle crosses the column x pixels in from its side. */
export function rayY(g: Geo, deg: number, inset: number) {
  const a = Math.min(90, Math.abs(deg));
  const run = g.W / 2 - inset;
  return a >= 89.9 ? g.ht : g.ht - run / Math.tan((a * Math.PI) / 180);
}
