"use client";

import { useId, type ReactNode } from "react";

import { OrigamiCrane, type CraneStage } from "./OrigamiCrane";

/**
 * The papercraft set around the phone: an isometric paper model standing on a
 * pale pink cutting mat. Every piece is cut paper: flat faces in two or three
 * tones, one ink outline, a visible edge of thickness, hard shadows on the mat.
 *
 * Right of the phone: the queue kiosk of Festival Lumen (wavy seigaiha roof,
 * hanging name banner, lanterns, cherry blossom) and the queue. Left: a slice
 * of Arena Dorsale as a paper model, and the wish crane on its stack of sheets.
 *
 * Projection: x runs down-right, y down-left, z up, 30° axes. Light comes from
 * the top left everywhere: tops are lightest, faces towards +y are lit, faces
 * towards +x are in shade, shadows fall to the right. On a phone only a band
 * with the kiosk and the crane stays.
 */

type P3 = readonly [number, number, number];
type P2 = readonly [number, number];

const C30 = Math.cos(Math.PI / 6);
const r1 = (n: number) => Math.round(n * 10) / 10;
const INK = "#8a3b5c";
const SHADOW = "#eba3b6";

/** An isometric ruler: `u` screen px for one unit. */
function isoKit(u: number) {
  const pt = ([x, y, z]: P3): P2 => [r1((x - y) * C30 * u), r1(((x + y) * 0.5 - z) * u)];
  const dir = ([x, y, z]: P3): P2 => [(x - y) * C30, (x + y) * 0.5 - z];
  return {
    u,
    pt,
    pts: (...p: P3[]) => p.map((q) => pt(q).join(",")).join(" "),
    /** A matrix that lays local 2D drawing (px) onto a plane: origin, the direction of local x, of local y. */
    plane: (o: P3, ux: P3, vy: P3) => {
      const [ox, oy] = pt(o), a = dir(ux), b = dir(vy);
      return `matrix(${a[0].toFixed(4)} ${a[1].toFixed(4)} ${b[0].toFixed(4)} ${b[1].toFixed(4)} ${ox} ${oy})`;
    },
  };
}
type Kit = ReturnType<typeof isoKit>;

/** The one light. Returns 0 (lit), 1 (mid) or 2 (shade) for a face normal. */
const LIGHT: P3 = [-0.4, 0.5, 0.77];
function tone(n: P3): 0 | 1 | 2 {
  const d = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / Math.hypot(n[0], n[1], n[2]);
  return d > 0.58 ? 0 : d > 0.12 ? 1 : 2;
}

/** A paper box: top, the lit face (+y) and the shaded face (+x). fill = [top, lit, shade]. */
function Box({ k, at, size, fill }: { k: Kit; at: P3; size: P3; fill: readonly [string, string, string] }) {
  const [x, y, z] = at, [w, d, h] = size;
  return (
    <>
      <polygon points={k.pts([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h])} fill={fill[1]} />
      <polygon points={k.pts([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h])} fill={fill[2]} />
      <polygon points={k.pts([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])} fill={fill[0]} />
    </>
  );
}

/** Seigaiha, the wave pattern: rows of concentric arcs, each row half a step across. */
function Seigaiha({ id, r, bg, line, sw = 1.4 }: { id: string; r: number; bg: string; line: string; sw?: number }) {
  const at: P2[] = [[r, -r / 2], [0, 0], [2 * r, 0], [r, r / 2], [0, r], [2 * r, r], [r, 1.5 * r]];
  return (
    <pattern id={id} width={2 * r} height={r} patternUnits="userSpaceOnUse">
      <rect width={2 * r} height={r} fill={bg} stroke="none" />
      {at.map(([cx, cy], i) => (
        <g key={i} stroke={line} strokeWidth={sw}>
          <circle cx={cx} cy={cy} r={r - sw / 2} fill={bg} />
          <circle cx={cx} cy={cy} r={r * 0.66} fill="none" />
          <circle cx={cx} cy={cy} r={r * 0.33} fill="none" />
        </g>
      ))}
    </pattern>
  );
}

/** A cherry blossom cut from paper: five petals, each with its notch. */
function Blossom({ x, y, r, turn = 0, fill = "#fff7f6" }: { x: number; y: number; r: number; turn?: number; fill?: string }) {
  const p: string[] = [];
  for (let i = 0; i < 5; i++) {
    const a = ((turn + i * 72 - 90) * Math.PI) / 180;
    const q = (da: number, k: number) => `${r1(x + Math.cos(a + (da * Math.PI) / 180) * r * k)},${r1(y + Math.sin(a + (da * Math.PI) / 180) * r * k)}`;
    p.push(q(-36, 0.32), q(-22, 0.92), q(0, 0.7), q(22, 0.92));
  }
  return (
    <g>
      <polygon points={p.join(" ")} fill={fill} />
      <polygon points={`${x},${r1(y - r * 0.2)} ${r1(x + r * 0.2)},${y} ${x},${r1(y + r * 0.2)} ${r1(x - r * 0.2)},${y}`} fill="#ea839c" stroke="none" />
    </g>
  );
}

/** A scalloped paper cloud of blossom: a ring of bumps around a centre, never a perfect circle. */
function bloomPath(cx: number, cy: number, rx: number, ry: number, lobes: number, turn = 0): string {
  let d = "";
  for (let i = 0; i <= lobes; i++) {
    const a = ((turn + (i * 360) / lobes) * Math.PI) / 180;
    const wob = 1 + ((i * 7) % 3) * 0.05;
    const x = r1(cx + Math.cos(a) * rx * wob), y = r1(cy + Math.sin(a) * ry * wob);
    if (i === 0) d += `M${x} ${y}`;
    else {
      const m = ((turn + ((i - 0.5) * 360) / lobes) * Math.PI) / 180;
      d += `Q${r1(cx + Math.cos(m) * rx * 1.32)} ${r1(cy + Math.sin(m) * ry * 1.32)} ${x} ${y}`;
    }
  }
  return d + "Z";
}

function Sakura({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const blooms: [number, number, number, number, number, string, string][] = [
    [-30, -92, 30, 24, 7, "#f5a5b6", "#e98ba2"],
    [26, -104, 34, 27, 8, "#fbc4cd", "#f0a2b4"],
    [-4, -128, 30, 24, 7, "#ffdde0", "#f5b6c3"],
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <polygon points="-16,6 30,-2 74,-22 34,-26" fill={SHADOW} stroke="none" />
      {/* trunk: a folded strip, lit on the left */}
      <polygon points="-7,2 -4,-48 -24,-78 -17,-82 0,-60 2,-90 9,-90 8,-54 26,-84 33,-80 12,-44 9,2" fill="#c98a9c" />
      <polygon points="2,2 2,-90 9,-90 8,-54 26,-84 33,-80 12,-44 9,2" fill="#b0708a" stroke="none" />
      {blooms.map(([cx, cy, rx, ry, n, a, b], i) => (
        <g key={i} className="dio-sway" style={{ animationDelay: `${-i * 1.3}s` }}>
          <path d={bloomPath(cx + 3, cy + 4, rx, ry, n, i * 17)} fill={b} />
          <path d={bloomPath(cx, cy, rx, ry, n, i * 17)} fill={a} />
        </g>
      ))}
      <Blossom x={-34} y={-94} r={10} turn={8} />
      <Blossom x={30} y={-110} r={11} turn={-14} />
      <Blossom x={-2} y={-132} r={9} turn={20} />
      <Blossom x={10} y={-92} r={7} turn={-6} fill="#ffe9ec" />
    </g>
  );
}

/** A paper lantern on its cord: a folded barrel, warm inside. x, y is where it hangs from. */
function Lantern({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  const p = (...q: P2[]) => q.map(([a, b]) => `${r1(x + a * s)},${r1(y + b * s)}`).join(" ");
  return (
    <g className="dio-swing" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px ${y}px` }}>
      <polyline points={p([0, 0], [0, 9])} fill="none" />
      <polygon points={p([-7, 12], [7, 12], [12.5, 21], [12.5, 34], [7, 43], [-7, 43], [-12.5, 34], [-12.5, 21])} fill="#ffe7cf" />
      <polygon className="dio-glow" style={{ animationDelay: `${delay}s` }} points={p([-7, 12], [2, 12], [2, 43], [-7, 43], [-12.5, 34], [-12.5, 21])} fill="#fffaea" stroke="none" />
      <polygon points={p([3, 12], [7, 12], [12.5, 21], [12.5, 34], [7, 43], [3, 43])} fill="#ffcfa8" stroke="none" />
      <polyline points={p([-12.5, 21], [12.5, 21])} fill="none" strokeWidth="1.1" />
      <polyline points={p([-12.5, 34], [12.5, 34])} fill="none" strokeWidth="1.1" />
      <polygon points={p([-7, 12], [7, 12], [12.5, 21], [12.5, 34], [7, 43], [-7, 43], [-12.5, 34], [-12.5, 21])} fill="none" />
      <polygon points={p([-6, 8], [6, 8], [7, 12.5], [-7, 12.5])} fill="#c5718c" />
      <polygon points={p([-7, 42.5], [7, 42.5], [5, 47], [-5, 47])} fill="#c5718c" />
      <polyline points={p([0, 47], [0, 54])} fill="none" />
    </g>
  );
}

const PEOPLE: readonly (readonly [string, string])[] = [
  ["#fffaf5", "#f3d3d3"],
  ["#ffd9c2", "#f0b99d"],
  ["#e7d8f5", "#c4a9e0"],
  ["#cfeedd", "#9fd3bb"],
  ["#fbc4cd", "#ef9db0"],
];

/** One of the queue: a folded cone and a folded bead for a head. No face, on purpose. */
function Person({ k, at, h = 1, c, flag, delay = 0 }: { k: Kit; at: P2; h?: number; c: number; flag?: boolean; delay?: number }) {
  const [x, y] = at;
  const [sx, sy] = k.pt([x, y, 0]);
  const [body, side] = PEOPLE[c % PEOPLE.length];
  const H = h * k.u * 1.02, w = 0.31 * k.u * h, hr = 0.2 * k.u * h;
  const hy = sy - H - hr * 0.55;
  const q = (...p: P2[]) => p.map(([a, b]) => `${r1(sx + a)},${r1(b)}`).join(" ");
  return (
    <g>
      <polygon points={k.pts([x - 0.3, y + 0.26, 0], [x + 0.28, y + 0.3, 0], [x + 1.15, y - 0.12, 0], [x + 0.3, y - 0.3, 0])} fill={SHADOW} stroke="none" />
      <g className="dio-bob" style={{ animationDelay: `${delay}s` }}>
        {flag ? (
          <>
            <polyline points={q([w * 0.9, sy - H * 0.5], [w * 1.25, sy - H * 1.55])} fill="none" />
            <polygon points={q([w * 1.25, sy - H * 1.55], [w * 2.5, sy - H * 1.4], [w * 1.17, sy - H * 1.22])} fill="#fffaf5" />
          </>
        ) : null}
        <polygon points={q([0, sy - H], [-w, sy - w * 0.12], [w * 0.12, sy + w * 0.42], [w, sy - w * 0.3])} fill={body} />
        <polygon points={q([0, sy - H], [w * 0.12, sy + w * 0.42], [w, sy - w * 0.3])} fill={side} stroke="none" />
        <polyline points={q([0, sy - H], [w * 0.12, sy + w * 0.42])} fill="none" strokeWidth="1.1" />
        <polygon points={q([-hr * 0.2, hy - hr], [hr * 0.75, hy - hr * 0.7], [hr * 1.02, hy + hr * 0.15], [hr * 0.3, hy + hr], [-hr * 0.8, hy + hr * 0.66], [-hr, hy - hr * 0.3])} fill={body} />
        <polygon points={q([-hr * 0.2, hy - hr], [hr * 0.75, hy - hr * 0.7], [hr * 1.02, hy + hr * 0.15], [hr * 0.3, hy + hr], [hr * 0.05, hy])} fill={side} stroke="none" />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ the kiosk */

const KW = 5, KD = 3.6, ZB = 0.25, ZC = 1.3, ZE = 4.85, ZR = 6.5, OX = 0.5, OY = 0.6;
const RUN = KD / 2 + OY, RISE = ZR - ZE, SLOPE = Math.hypot(RUN, RISE);

/** The wavy eave: the roof sheet in its own plane, ridge at the top. */
function roofPath(w: number, h: number): string {
  const n = 12, step = w / n;
  let d = `M0 0H${r1(w)}V${r1(h)}`;
  for (let i = 0; i < n; i++) d += `q${r1(-step / 2)} ${i % 2 ? -13 : 13} ${r1(-step)} 0`;
  return d + "Z";
}

function Kiosk({ uid, withQueue = true }: { uid: string; withQueue?: boolean }) {
  const k = isoKit(40);
  const U = k.u;
  const roofW = (KW + 2 * OX) * U, roofH = SLOPE * U;
  const roofV: P3 = [0, RUN / SLOPE, -RISE / SLOPE];
  const wave = `${uid}w`, waveSoft = `${uid}s`, waveBand = `${uid}b`;
  const zAt = (y: number) => ZR - (RISE * Math.abs(y - KD / 2)) / RUN;
  const front = KD + OY; // the eave line, where things hang from

  const queue: { at: P2; h?: number; c: number; flag?: boolean }[] = [
    { at: [2.3, KD + 1.35], c: 0 },
    { at: [2.35, KD + 2.2], c: 2 },
    { at: [3.1, KD + 2.9], c: 1, flag: true },
    { at: [3.95, KD + 2.95], c: 3 },
    { at: [4.6, KD + 2.8], c: 4, h: 0.68 },
    { at: [5.4, KD + 2.95], c: 0 },
    { at: [6.25, KD + 2.9], c: 2 },
    { at: [7.1, KD + 2.95], c: 1 },
    { at: [7.95, KD + 2.9], c: 3, flag: true },
    { at: [8.8, KD + 2.95], c: 4 },
  ];
  const posts: P2[] = [[1.5, KD + 3.6], [4.3, KD + 3.6], [7.1, KD + 3.6], [9.9, KD + 3.6]];

  return (
    <g stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <Seigaiha id={wave} r={20} bg="#e9819b" line="#ffe6e4" sw={1.8} />
        <Seigaiha id={waveSoft} r={11} bg="#f7b3c1" line="#fde0e2" sw={1.1} />
        <Seigaiha id={waveBand} r={9} bg="#cfeedd" line="#6fb596" sw={1.1} />
      </defs>

      {/* shadow on the mat */}
      <polygon
        points={k.pts([-0.45, KD + 0.45, 0], [KW + 0.45, KD + 0.45, 0], [KW + 3.3, KD - 0.5, 0], [KW + 3.3, -1.5, 0], [2.4, -1.5, 0], [-0.45, -0.45, 0])}
        fill={SHADOW}
        stroke="none"
      />

      {/* the banner on its pole, behind the roof */}
      <g className="dio-pop" style={{ animationDelay: "420ms" }}>
        <Box k={k} at={[-1.05, 0.3, 0]} size={[0.5, 0.5, 0.2]} fill={["#fff6f0", "#ffdde0", "#f7b3c1"]} />
        <Box k={k} at={[-0.88, 0.47, 0.2]} size={[0.14, 0.14, 8.4]} fill={["#fff6f0", "#fff6f0", "#e9b5c0"]} />
        <g transform={k.plane([-0.74, 0.54, 8.45], [1, 0, 0], [0, 0, -1])}>
          <g className="dio-flag">
            <path d="M0 4 H44 V112 L22 100 L0 112Z" transform="translate(3 4)" fill="#d7758f" />
            <path d="M0 0 H44 V112 L22 100 L0 112Z" fill="#fff6f0" />
            <path d="M0 0 H44 V26 H0Z" fill={`url(#${waveBand})`} />
            <path d="M22 38 L34 56 L22 74 L10 56Z" fill="#ea839c" />
            <path d="M22 38 L34 56 L22 74Z" fill="#d9607f" stroke="none" />
            <path d="M10 86 H34" fill="none" strokeWidth="1.4" />
          </g>
        </g>
      </g>

      {/* base plate with its glue tabs */}
      <g className="dio-pop">
        {[0.5, 3.3].map((x) => (
          <g key={x}>
            <polygon points={k.pts([x, KD + 0.45, 0], [x + 1, KD + 0.45, 0], [x + 0.82, KD + 0.86, 0], [x + 0.18, KD + 0.86, 0])} fill="#fffaf5" />
          </g>
        ))}
        <polygon points={k.pts([KW + 0.45, 1.1, 0], [KW + 0.45, 2.1, 0], [KW + 0.86, 1.92, 0], [KW + 0.86, 1.28, 0])} fill="#ffe9e4" />
        <Box k={k} at={[-0.45, -0.45, 0]} size={[KW + 0.9, KD + 0.9, ZB]} fill={["#fff6f0", "#ffdde0", "#f7b3c1"]} />
      </g>

      <g className="dio-pop" style={{ animationDelay: "120ms" }}>
        {/* inside: floor, back wall, far wall */}
        <polygon points={k.pts([0, 0, ZB], [KW, 0, ZB], [KW, KD, ZB], [0, KD, ZB])} fill="#f5a5b6" />
        <polygon points={k.pts([0, 0, ZB], [KW, 0, ZB], [KW, 0, ZE], [0, 0, ZE])} fill="#cf6686" />
        <polygon points={k.pts([0, 0, ZB], [0, KD, ZB], [0, KD, ZE], [0, 0, ZE])} fill="#b94e73" />
        {/* a shelf of ticket rolls on the back wall */}
        <polygon points={k.pts([0.7, 0, 2.0], [4.3, 0, 2.0], [4.3, 0.35, 2.0], [0.7, 0.35, 2.0])} fill="#ffdde0" />
        {[1.1, 1.9, 2.7, 3.5].map((x, i) => (
          <Box key={x} k={k} at={[x, 0.05, 2.0]} size={[0.42, 0.25, 0.4]} fill={i % 2 ? ["#fff6f0", "#fff6f0", "#f3d3d3"] : ["#cfeedd", "#cfeedd", "#9fd3bb"]} />
        ))}
        {/* whoever tears the tickets */}
        <g transform={`translate(0 ${-0.8 * U})`}>
          <Person k={k} at={[2.7, 3.1]} h={1.1} c={3} />
        </g>

        {/* the wall towards the light's far side, with the gable */}
        <polygon points={k.pts([KW, 0, ZB], [KW, KD, ZB], [KW, KD, zAt(KD)], [KW, KD / 2, ZR], [KW, 0, zAt(0)])} fill="#f29ab0" />
        <g transform={k.plane([KW, KD, ZB + 1.0], [0, -1, 0], [0, 0, -1])}>
          <rect x="0" y="0" width={KD * U} height={1.0 * U} fill={`url(#${waveSoft})`} />
        </g>
        {/* the shade under the overhang */}
        <polygon
          points={k.pts([KW, 0, zAt(0)], [KW, KD / 2, ZR], [KW, KD, zAt(KD)], [KW, KD, zAt(KD) - 0.55], [KW, KD / 2, ZR - 0.55], [KW, 0, zAt(0) - 0.55])}
          fill="#e07f9a"
          stroke="none"
        />
        {/* the programme, pinned up */}
        <g transform={k.plane([KW, KD - 0.75, 4.0], [0, -1, 0], [0, 0, -1])}>
          <path d="M3 4 H82 V48 H3Z" fill="#d7758f" stroke="none" />
          <path d="M0 0 H80 V40 L72 46 H0Z" fill="#fffaf5" />
          <path d="M9 10 H44 M9 19 H62 M9 27 H54 M9 35 H38" fill="none" strokeWidth="1.5" stroke="#d98aa2" />
          <path d="M66 9 L73 16 L66 23 L59 16Z" fill="#ea839c" strokeWidth="1.3" />
        </g>

        {/* the counter */}
        <polygon points={k.pts([0, KD, ZB], [KW, KD, ZB], [KW, KD, ZC], [0, KD, ZC])} fill="#ffd3d9" />
        <g transform={k.plane([0, KD, ZC], [1, 0, 0], [0, 0, -1])} fill="none" strokeWidth="1.3" stroke="#e58aa3">
          <path d="M50 6 V44 M100 6 V44 M150 6 V44" />
        </g>
        <Box k={k} at={[-0.2, KD - 0.4, ZC]} size={[KW + 0.4, 0.95, 0.14]} fill={["#fffaf5", "#ffe6e2", "#f7b3c1"]} />
        {/* a roll of tickets and the stamp */}
        <Box k={k} at={[0.7, KD - 0.05, ZC + 0.14]} size={[0.55, 0.4, 0.3]} fill={["#fffaf5", "#fff0ea", "#f3d3d3"]} />
        <polygon points={k.pts([1.25, KD + 0.1, ZC + 0.15], [2.0, KD + 0.1, ZC + 0.15], [2.0, KD + 0.32, ZC + 0.15], [1.25, KD + 0.32, ZC + 0.15])} fill="#fff6f0" strokeWidth="1.4" />
        <Box k={k} at={[4.0, KD + 0.02, ZC + 0.14]} size={[0.3, 0.3, 0.42]} fill={["#e7d8f5", "#d9c4ec", "#b598d8"]} />

        {/* posts and the beam */}
        <Box k={k} at={[-0.05, KD - 0.3, ZB]} size={[0.3, 0.3, ZC - ZB]} fill={["#fff6f0", "#fff0ea", "#f0b9c4"]} />
        <Box k={k} at={[-0.05, KD - 0.3, ZC + 0.14]} size={[0.3, 0.3, ZE - ZC - 0.14]} fill={["#fff6f0", "#fff0ea", "#f0b9c4"]} />
        <Box k={k} at={[KW - 0.25, KD - 0.3, ZC + 0.14]} size={[0.3, 0.3, ZE - ZC - 0.14]} fill={["#fff6f0", "#fff0ea", "#f0b9c4"]} />
        <Box k={k} at={[-0.15, KD - 0.32, ZE - 0.38]} size={[KW + 0.3, 0.36, 0.38]} fill={["#fff6f0", "#ffe9e4", "#f0b9c4"]} />
      </g>

      {/* the roof: one folded sheet, waves cut into the eave */}
      <g className="dio-pop" style={{ animationDelay: "260ms" }}>
        <g transform={k.plane([-OX, KD / 2, ZR - 0.13], [1, 0, 0], roofV)}>
          <path d={roofPath(roofW, roofH)} fill="#b94e73" />
        </g>
        <g transform={k.plane([-OX, KD / 2, ZR], [1, 0, 0], roofV)}>
          <path d={roofPath(roofW, roofH)} fill={`url(#${wave})`} />
          <path d={`M0 ${r1(roofH * 0.5)} H${r1(roofW)}`} fill="none" strokeWidth="1.2" stroke="#d9607f" strokeDasharray="7 6" />
        </g>
        {/* the bargeboard at the gable */}
        <polygon
          points={k.pts([KW + OX, front, ZE], [KW + OX, KD / 2, ZR], [KW + OX, -OY, ZE], [KW + OX, -OY, ZE - 0.3], [KW + OX, KD / 2, ZR - 0.36], [KW + OX, front, ZE - 0.3])}
          fill="#ffd9cf"
        />
        <Box k={k} at={[-OX - 0.12, KD / 2 - 0.15, ZR - 0.04]} size={[KW + 2 * OX + 0.24, 0.3, 0.2]} fill={["#fffaf5", "#ffe9e4", "#f0b9c4"]} />
        {/* two pennants on the ridge */}
        {[0.6, 4.0].map((x, i) => {
          const [fx, fy] = k.pt([x, KD / 2, ZR + 0.16]);
          return (
            <g key={x}>
              <polyline points={`${fx},${fy} ${fx},${fy - 34}`} fill="none" />
              <polygon className="dio-flag" style={{ animationDelay: `${-i * 0.9}s` }} points={`${fx},${fy - 34} ${fx + 24},${fy - 27} ${fx},${fy - 19}`} fill={i ? "#e7d8f5" : "#cfeedd"} />
            </g>
          );
        })}
      </g>

      {/* the name, hanging from the eave */}
      <g className="dio-pop" style={{ animationDelay: "380ms" }}>
        <g transform={k.plane([0.35, front, ZE - 0.12], [1, 0, 0], [0, 0, -1])}>
          <path d="M10 -6 V4 M162 -6 V4" fill="none" />
          <g className="dio-sway" style={{ transformOrigin: "86px 0px" }}>
            <path d="M3 6 H175 V44 L166 50 H3Z" fill="#c95b7c" stroke="none" />
            <path d="M0 2 H172 V38 L163 44 H0Z" fill="#fffaf5" />
            <path d="M0 33 H172 V38 L163 44 H0Z" fill={`url(#${waveBand})`} strokeWidth="1.4" />
            <text x="86" y="25" textAnchor="middle" fontSize="19.5" fontWeight="800" stroke="none" fill="#45243a" style={{ fontFamily: "var(--mincho)", letterSpacing: "0.02em" }}>
              Festival Lumen
            </text>
          </g>
        </g>
        <Lantern x={k.pt([-OX + 0.12, front, ZE])[0]} y={k.pt([-OX + 0.12, front, ZE])[1] + 4} s={1.1} delay={-0.6} />
        <Lantern x={k.pt([KW + OX - 0.12, front, ZE])[0]} y={k.pt([KW + OX - 0.12, front, ZE])[1] + 4} s={1.1} delay={-2.1} />
        <Lantern x={k.pt([KW + OX, 0.2, zAt(0.2) - 0.3])[0]} y={k.pt([KW + OX, 0.2, zAt(0.2) - 0.3])[1]} s={0.9} delay={-3.4} />
      </g>

      {/* cherry blossom by the wall */}
      <g className="dio-pop" style={{ animationDelay: "520ms" }}>
        <Sakura x={k.pt([KW + 1.3, 0.7, 0])[0]} y={k.pt([KW + 1.3, 0.7, 0])[1]} s={1.08} />
      </g>

      {withQueue ? (
        <g className="dio-pop" style={{ animationDelay: "600ms" }}>
          {queue.map((p, i) => (
            <Person key={i} k={k} at={p.at} h={p.h} c={p.c} flag={p.flag} delay={-i * 0.47} />
          ))}
          {/* the rope that keeps the line a line */}
          {posts.map(([x, y], i) => {
            const [ax, ay] = k.pt([x, y, 0.62]);
            const next = posts[i + 1];
            const b = next ? k.pt([next[0], next[1], 0.62]) : null;
            return (
              <g key={x}>
                <polygon points={k.pts([x - 0.2, y + 0.2, 0], [x + 0.2, y + 0.2, 0], [x + 0.9, y - 0.1, 0], [x + 0.2, y - 0.2, 0])} fill={SHADOW} stroke="none" />
                {b ? <path d={`M${ax} ${ay} Q${r1((ax + b[0]) / 2)} ${r1((ay + b[1]) / 2 + 13)} ${b[0]} ${b[1]}`} fill="none" stroke="#c95b7c" strokeWidth="2.2" /> : null}
                <Box k={k} at={[x - 0.16, y - 0.16, 0]} size={[0.32, 0.32, 0.1]} fill={["#fff6f0", "#ffdde0", "#f7b3c1"]} />
                <Box k={k} at={[x - 0.06, y - 0.06, 0.1]} size={[0.12, 0.12, 0.6]} fill={["#fff6f0", "#fff6f0", "#f0b9c4"]} />
              </g>
            );
          })}
        </g>
      ) : null}
    </g>
  );
}

/* ------------------------------------------------------------------ the arena */

function ArenaModel() {
  const k = isoKit(31);
  const A0 = 105, SEG = 24, N = 10;
  const R0 = 1.75, R1 = 2.95, R3 = 4.25, Z0 = 0.4, Z1 = 1.2, Z2 = 1.5, Z3 = 2.6;
  const rad = (a: number) => (a * Math.PI) / 180;
  const p = (r: number, a: number, z: number): P3 => [r * Math.cos(rad(a)), r * Math.sin(rad(a)), z];
  const SEATS = [["#fff0ee", "#ffd3d9", "#f7b3c1"], ["#ffe3e6", "#fbc4cd", "#f2a2b5"]] as const;
  const WALL = ["#ffd9cf", "#fbc4cd", "#ee93a9"] as const;
  const RISER = ["#fff6f0", "#ffe9e4", "#f0b0bf"] as const;

  const segs = Array.from({ length: N }, (_, i) => {
    const a0 = A0 + i * SEG, a1 = a0 + SEG, am = a0 + SEG / 2;
    const c = Math.cos(rad(am)), s = Math.sin(rad(am));
    return { i, a0, a1, c, s, depth: c + s };
  }).sort((a, b) => a.depth - b.depth);

  const ring = (r: number, z: number, n = 20) => Array.from({ length: n }, (_, i) => p(r, (i * 360) / n + 9, z));
  const stage: P3 = [1.25, 1.25, 0];

  return (
    <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      <polygon points={k.pts(...ring(4.9, 0).map(([x, y, z]): P3 => [x + 1.5, y - 0.5, z]))} fill={SHADOW} stroke="none" />
      <g className="dio-pop">
        <polygon points={k.pts(...ring(4.85, -0.22))} fill="#f2a2b5" />
        <polygon points={k.pts(...ring(4.85, 0))} fill="#fff6f0" />
        {/* the floor, two blocks of standing room */}
        <polygon points={k.pts(...ring(R0 + 0.02, 0, 15))} fill="#ffe6d8" />
        <polygon points={k.pts([-0.9, -0.9, 0], [0.5, -0.9, 0], [0.5, 0.5, 0], [-0.9, 0.5, 0])} fill="#ffd9c2" strokeWidth="1.3" />
      </g>

      <g className="dio-pop" style={{ animationDelay: "160ms" }}>
        {segs.map(({ i, a0, a1, c, s }) => {
          const sector = SEATS[Math.floor(i / 2) % 2];
          const outside = c + s > 0.03, inside = -(c + s) > 0.03;
          const rake = (ra: number, rb: number, za: number, zb: number, key: string) => {
            const rise = zb - za, run = rb - ra;
            return <polygon key={key} points={k.pts(p(ra, a0, za), p(ra, a1, za), p(rb, a1, zb), p(rb, a0, zb))} fill={sector[tone([-c * rise, -s * rise, run])]} />;
          };
          const row = (ra: number, rb: number, za: number, zb: number, key: string) => (
            <polyline key={key} points={k.pts(p((ra + rb) / 2, a0, (za + zb) / 2), p((ra + rb) / 2, a1, (za + zb) / 2))} fill="none" strokeWidth="1" stroke="#e58aa3" />
          );
          const upper = [rake(R1, R3, Z2, Z3, "u"), row(R1, R3, Z2, Z3, "ur")];
          const lower = [rake(R0, R1, Z0, Z1, "l"), row(R0, R1, Z0, Z1, "lr")];
          const mid = inside ? <polygon key="m" points={k.pts(p(R1, a0, Z1), p(R1, a1, Z1), p(R1, a1, Z2), p(R1, a0, Z2))} fill={RISER[tone([-c, -s, 0])]} /> : null;
          const inner = inside ? <polygon key="i" points={k.pts(p(R0, a0, 0), p(R0, a1, 0), p(R0, a1, Z0), p(R0, a0, Z0))} fill={RISER[tone([-c, -s, 0])]} /> : null;
          const outer = outside ? <polygon key="o" points={k.pts(p(R3, a0, 0), p(R3, a1, 0), p(R3, a1, Z3), p(R3, a0, Z3))} fill={WALL[tone([c, s, 0])]} /> : null;
          const arch = outside ? (
            <polygon
              key="a"
              points={k.pts(p(R3, a0 + 7, 0), p(R3, a0 + 7, 1.0), p(R3, a0 + 12, 1.35), p(R3, a0 + 17, 1.0), p(R3, a0 + 17, 0))}
              fill="#d46f8d"
              strokeWidth="1.4"
            />
          ) : null;
          const cap = (a: number, n: P3) => (
            <polygon key="c" points={k.pts(p(R0, a, 0), p(R0, a, Z0), p(R1, a, Z1), p(R1, a, Z2), p(R3, a, Z3), p(R3, a, 0))} fill={["#fffaf5", "#ffe9e4", "#f7c3cd"][tone(n)]} />
          );
          const [fx, fy] = k.pt(p(R3, a0 + SEG / 2, Z3));
          return (
            <g key={i}>
              {outside ? [lower, upper, outer, arch] : [upper, mid, lower, inner]}
              {i === 0 ? cap(a0, [Math.cos(rad(a0 - 90)), Math.sin(rad(a0 - 90)), 0]) : null}
              {i === N - 1 ? cap(a1, [Math.cos(rad(a1 + 90)), Math.sin(rad(a1 + 90)), 0]) : null}
              {i % 2 === 1 && !outside ? (
                <g>
                  <polyline points={`${fx},${fy} ${fx},${fy - 26}`} fill="none" strokeWidth="1.5" />
                  <polygon className="dio-flag" style={{ animationDelay: `${-i * 0.6}s` }} points={`${fx},${fy - 26} ${fx + 17},${fy - 21} ${fx},${fy - 15}`} fill={["#cfeedd", "#fffaf5", "#e7d8f5", "#ffd9c2"][Math.floor(i / 2) % 4]} strokeWidth="1.5" />
                </g>
              ) : null}
            </g>
          );
        })}
      </g>

      {/* the model's name plate, lying on the mat */}
      <g transform={k.plane([-0.9, 5.5, 0], [1, 0, 0], [0, 1, 0])}>
        <path d="M4 5 H128 V31 H4Z" fill={SHADOW} stroke="none" />
        <path d="M0 0 H118 L126 13 L118 26 H0Z" fill="#fffaf5" />
        <text x="58" y="18" textAnchor="middle" fontSize="13.5" fontWeight="800" stroke="none" fill="#45243a" style={{ fontFamily: "var(--mincho)", letterSpacing: "0.04em" }}>
          Arena Dorsale
        </text>
      </g>

      {/* the stage, in the mouth of the horseshoe */}
      <g className="dio-pop" style={{ animationDelay: "300ms" }}>
        <Box k={k} at={stage} size={[1.7, 1.7, 0.4]} fill={["#5b3350", "#45243a", "#2c1525"]} />
        <Box k={k} at={[1.2, 2.82, 0]} size={[0.14, 0.14, 1.9]} fill={["#fff6f0", "#fff6f0", "#f0b9c4"]} />
        <Box k={k} at={[2.82, 1.2, 0]} size={[0.14, 0.14, 1.9]} fill={["#fff6f0", "#fff6f0", "#f0b9c4"]} />
        <polygon points={k.pts([1.27, 2.89, 1.9], [2.89, 1.27, 1.9], [2.89, 1.27, 2.25], [1.27, 2.89, 2.25])} fill="#fff6f0" />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ small things on the mat */

/** The stack of origami squares the wish is folded from. Drawn under the wish crane. */
function PaperStack() {
  const k = isoKit(30);
  const sheet = (turn: number, z: number, half = 2.25) => {
    const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const q = (x: number, y: number): P3 => [x * c - y * s, x * s + y * c, z];
    return [q(-half, -half), q(half, -half), q(half, half), q(-half, half)];
  };
  const layers: [number, number, string][] = [
    [-9, 0, "#e7d8f5"], [6, 0.07, "#fbc4cd"], [-3, 0.14, "#cfeedd"], [10, 0.21, "#ffd9c2"], [0, 0.3, "#fffaf5"],
  ];
  const top = sheet(0, 0.3);
  return (
    <svg className="diorama__stack" viewBox="-140 -84 290 168" aria-hidden>
      <g stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <polygon points={k.pts(...sheet(4, 0, 2.4).map(([x, y, z]): P3 => [x + 0.75, y - 0.2, z]))} fill={SHADOW} stroke="none" />
        {layers.map(([t, z, fill], i) => (
          <polygon key={i} points={k.pts(...sheet(t, z))} fill={fill} />
        ))}
        <polygon points={k.pts([-0.5, 0.35, 0.3], [0.5, 0.75, 0.3], [1.6, 0.1, 0.3], [0.55, -0.35, 0.3])} fill="#f6d3d7" stroke="none" />
        {/* the creases of a crane, waiting */}
        <g fill="none" strokeWidth="1.2" stroke="#e58aa3" strokeDasharray="5 5">
          <polyline points={k.pts(top[0], top[2])} />
          <polyline points={k.pts(top[1], top[3])} />
          <polyline points={k.pts([0, -2.25, 0.3], [0, 2.25, 0.3])} />
          <polyline points={k.pts([-2.25, 0, 0.3], [2.25, 0, 0.3])} />
        </g>
      </g>
    </svg>
  );
}

/** A small finished crane standing in the scene, with its shadow on the mat. */
function SceneCrane({ x, y, size, turn, tone: t, lift = 0, delay = 0 }: { x: number; y: number; size: number; turn: number; tone: "paper" | "rose"; lift?: number; delay?: number }) {
  const w = size * 0.3;
  return (
    <g transform={`translate(${x} ${y})`}>
      <polygon points={`${-w},${lift + size * 0.36} ${w * 0.2},${lift + size * 0.3} ${w * 1.3},${lift + size * 0.37} ${w * 0.1},${lift + size * 0.44}`} fill={SHADOW} />
      <g className={lift ? "dio-hover" : undefined} style={{ animationDelay: `${delay}s` }}>
        <g transform={`translate(${-size / 2} ${-size / 2})`}>
          <OrigamiCrane stage={5} size={size} still turn={turn} tone={t} />
        </g>
      </g>
    </g>
  );
}

/** Loose petals and offcuts: what is left on a mat after cutting. */
function Scraps() {
  const petal = (x: number, y: number, r: number, fill: string) => (
    <polygon key={`${x}-${y}`} points={`${x},${y - 5} ${x + 6},${y - 1} ${x + 3},${y + 5} ${x - 4},${y + 3}`} transform={`rotate(${r} ${x} ${y})`} fill={fill} strokeWidth="1.4" />
  );
  return (
    <g stroke={INK} strokeLinejoin="round">
      {petal(1345, 352, 20, "#fff7f6")}
      {petal(1392, 470, -30, "#fbc4cd")}
      {petal(1010, 716, 50, "#fff7f6")}
      {petal(455, 470, -12, "#fbc4cd")}
      {petal(74, 520, 40, "#fff7f6")}
      {petal(120, 110, 15, "#fbc4cd")}
      {petal(980, 150, -40, "#fff7f6")}
    </g>
  );
}

export function Diorama({ children, craneStage }: { children: ReactNode; craneStage: number }) {
  const stage = Math.max(0, Math.min(5, Math.round(craneStage))) as CraneStage;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <main className="stage diorama">
      <div className="diorama__scene" aria-hidden>
        <div className="diorama__mat" />
        <svg className="diorama__art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid meet">
          <Scraps />
          <g transform="translate(262 300)">
            <ArenaModel />
          </g>
          <SceneCrane x={118} y={585} size={128} turn={0} tone="paper" />
          
          <g transform="translate(1112 470)">
            <Kiosk uid={`${uid}a`} />
          </g>
          <SceneCrane x={990} y={170} size={108} turn={180} tone="paper" lift={30} delay={-0.4} />
        </svg>
        {/* on a phone: just the kiosk, cropped by the screen below it */}
        <svg className="diorama__band" viewBox="0 0 390 230" preserveAspectRatio="xMaxYMin meet">
          <g transform="translate(272 108) scale(0.46)">
            <Kiosk uid={`${uid}b`} withQueue={false} />
          </g>
        </svg>
      </div>

      {/* the wish itself: one more fold for every answer */}
      <div className="diorama__perch" data-stage={stage}>
        <PaperStack />
        <OrigamiCrane stage={stage} size={230} turn={180} tone="rose" />
        <p className="diorama__tag">
          <span className="diorama__tag-title">{stage === 5 ? "Your wish is folded" : "Your wish"}</span>
          <span className="pips" aria-label={`Fold ${stage} of 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <i key={i} className="pip" data-on={i <= stage || undefined} />
            ))}
          </span>
        </p>
      </div>

      {children}
    </main>
  );
}
