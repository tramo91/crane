/* Apex-up facet: the arena is a fan that fills the triangle. Used by directions A (ink) and C (foil). */
import React from "react";

import { arc, Fibres, Figure, Grain, H, P, pol, sector, W } from "./parts";

export type UpTheme = {
  id: string;
  mirror: boolean;
  style: "ink" | "foil";
  bg: string;
  pleats: string[];
  pleatInk: string;
  headInk: string;
  flap: string;
  flapInk: string;
  flapSoft: string;
  inside: string;
  ink: string;
  soft: string;
  line: string;
  accent: string;
  onAccent: string;
  stage: string;
  onStage: string;
  btn: string;
  onBtn: string;
  edgeLight: string;
  edgeDark: string;
  shadow: number;
  grain: [number, number, number];
  grainK: number;
  fibreA: string;
  fibreB: string;
  serif: string;
  sans: string;
};

const AP = [195, 74], BL = [-90, 772], BR = [480, 772];
const RAYS = [14, 27, 40, 53, 67.79];
const ray = (deg: number, r: number) => [AP[0] + r * Math.cos((deg * Math.PI) / 180), AP[1] + r * Math.sin((deg * Math.PI) / 180)];

export function UpScene({ t, step }: { t: UpTheme; step: 1 | 2 }) {
  const id = (s: string) => `${t.id}${step}-${s}`;
  const X = (x: number) => (t.mirror ? W - x : x);
  const start = t.mirror ? "end" : "start";
  const end = t.mirror ? "start" : "end";
  const foil = t.style === "foil";
  const tri = P([AP, BL, BR]);
  const labels = step === 1 ? ["2  People", "3  Budget", "4  Plan B", "5  Seats"] : ["3  Budget", "4  Plan B", "5  Seats", "1  Lower ring C"];
  const title = step === 1 ? ["Where", "would you", "like to be?"] : ["Who is", "coming", "with you?"];
  const lw = foil ? 0.9 : 1.1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block", fontFamily: t.sans, fontVariantNumeric: "lining-nums" }}>
      <defs>
        <Grain id={id("grain")} rgb={t.grain} k={t.grainK} />
        <Grain id={id("mottle")} rgb={t.grain} k={t.grainK * 0.9} freq={0.012} seed={11} />
        <clipPath id={id("tri")}><polygon points={tri} /></clipPath>
        <filter id={id("blur")} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
        <filter id={id("blur2")} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5" /></filter>
        <filter id={id("wob")}><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="1.6" /></filter>
        <pattern id={id("hatch")} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="5" stroke={t.line} strokeWidth={foil ? 0.6 : 0.7} opacity={foil ? 0.55 : 0.5} /></pattern>
      </defs>

      {/* ---------- the paper around the open facet ---------- */}
      <rect width={W} height={H} fill={t.bg} />
      <g transform={t.mirror ? `translate(${W},0) scale(-1,1)` : undefined}>
        {/* pleated facets still folded, fanning from the apex */}
        {RAYS.slice(0, 4).map((d, i) => (
          <polygon key={i} points={P([AP, ray(d, 900), ray(RAYS[i + 1], 900)])} fill={t.pleats[i]} />
        ))}
        {RAYS.slice(0, 4).map((d, i) => (
          <g key={i}>
            <line x1={AP[0]} y1={AP[1]} x2={ray(d, 900)[0]} y2={ray(d, 900)[1]} stroke="#000" strokeWidth="5" opacity={t.shadow * 0.5} filter={`url(#${id("blur2")})`} transform="translate(-1,3)" />
            <line x1={AP[0]} y1={AP[1]} x2={ray(d, 900)[0]} y2={ray(d, 900)[1]} stroke={t.edgeLight} strokeWidth="1.2" />
            <line x1={AP[0]} y1={AP[1]} x2={ray(d, 900)[0]} y2={ray(d, 900)[1]} stroke={t.edgeDark} strokeWidth="0.6" transform="translate(0,1.1)" />
          </g>
        ))}
        {/* crease marks on the pleats: valley dashes */}
        {[20.5, 33.5, 46.5].map((d, i) => (
          <line key={i} x1={ray(d, 150)[0]} y1={ray(d, 150)[1]} x2={ray(d, 900)[0]} y2={ray(d, 900)[1]} stroke={t.line} strokeWidth="0.6" strokeDasharray={foil ? "1 5" : "7 4"} opacity={foil ? 0.5 : 0.28} strokeLinecap="round" />
        ))}
        {/* the lid of this facet, folded back: we see the other side of the paper */}
        <polygon points={P([AP, [-140, 30], [-140, 772], BL])} fill="#000" opacity={t.shadow} filter={`url(#${id("blur")})`} transform="translate(2,-5)" />
        <polygon points={P([AP, [-140, 30], [-140, 772], BL])} fill={t.flap} />
        <line x1={AP[0]} y1={AP[1]} x2={-140} y2={30} stroke={t.edgeLight} strokeWidth="1.2" />
        {/* base strip under the facet */}
        <polygon points={P([[-10, 772], [400, 772], [400, 850], [-10, 850]])} fill={t.pleats[1]} />
        <polygon points={P([[-10, 772], [150, 772], [-10, 850]])} fill={t.pleats[3]} />
        <polygon points={P([[400, 772], [230, 772], [330, 850], [400, 850]])} fill={t.pleats[0]} />
      </g>
      <rect width={W} height={H} filter={`url(#${id("mottle")})`} opacity="0.5" />

      {/* ---------- inside the facet ---------- */}
      <polygon points={tri} fill={t.inside} />
      <g clipPath={`url(#${id("tri")})`}>
        <g transform={t.mirror ? `translate(${W},0) scale(-1,1)` : undefined}>
          {/* shadow of the thick pleat stack, and a thin one at the hinge */}
          <polygon points={P([AP, BR, [BR[0] - 30, BR[1]], [AP[0], AP[1] + 44]])} fill="#000" opacity={t.shadow * 1.5} filter={`url(#${id("blur")})`} />
          <polygon points={P([AP, BL, [BL[0] + 9, BL[1]], [AP[0], AP[1] + 14]])} fill="#000" opacity={t.shadow * 1.2} filter={`url(#${id("blur2")})`} />
          <polygon points={P([[-90, 772], [480, 772], [480, 764], [-90, 764]])} fill="#000" opacity={t.shadow} filter={`url(#${id("blur2")})`} />
        </g>
        {step === 1 ? <Arena t={t} id={id} /> : <People t={t} />}
      </g>
      <rect width={W} height={H} filter={`url(#${id("grain")})`} opacity="0.55" style={{ mixBlendMode: foil ? "screen" : "multiply" }} />
      <Fibres seed={5} n={foil ? 40 : 110} color={t.fibreA} opacity={foil ? 0.2 : 0.32} />
      <Fibres seed={9} n={foil ? 20 : 70} color={t.fibreB} opacity={foil ? 0.12 : 0.5} len={20} />

      {/* paper thickness: stacked edges where the facets hinge */}
      <g transform={t.mirror ? `translate(${W},0) scale(-1,1)` : undefined}>
        {[0, 2.4, 4.8, 7.2].map((o, i) => (
          <line key={i} x1={AP[0] + o} y1={AP[1] - o * 0.2} x2={BR[0] + o} y2={BR[1]} stroke={i % 2 ? t.edgeDark : t.edgeLight} strokeWidth={i % 2 ? 0.7 : 1.5} />
        ))}
        <line x1={AP[0]} y1={AP[1]} x2={BL[0]} y2={BL[1]} stroke={t.edgeLight} strokeWidth="1.6" />
        <line x1={AP[0] - 2} y1={AP[1]} x2={BL[0] - 2} y2={BL[1]} stroke={t.edgeDark} strokeWidth="0.6" strokeDasharray={foil ? undefined : "9 4 1.5 4"} />
        <line x1={-10} y1={772} x2={400} y2={772} stroke={t.edgeLight} strokeWidth="1.6" />
        <line x1={-10} y1={774.4} x2={400} y2={774.4} stroke={t.edgeDark} strokeWidth="0.7" />
        <line x1={-10} y1={776.6} x2={400} y2={776.6} stroke={t.edgeLight} strokeWidth="1.2" />
      </g>

      {/* ---------- words on the paper ---------- */}
      <text x={28} y={42} fontFamily={t.serif} fontSize="19" fontWeight="600" fill={t.headInk} style={{ letterSpacing: "0.01em" }}>Crane</text>
      {!foil && <g transform="translate(86,27)"><rect width="17" height="17" fill={t.accent} rx="1.5" /><polygon points="3.5,12 8.5,4 10.5,9 14,6.5 10,13" fill={t.onAccent} /></g>}
      <text x={362} y={36} textAnchor="end" fontFamily={t.serif} fontSize="15" fontWeight="600" fill={t.headInk}>No. 4,812</text>
      <text x={362} y={50} textAnchor="end" fontSize="9.5" fontWeight="500" fill={t.headInk} opacity={0.75} style={{ letterSpacing: "0.12em" }}>IN LINE · ABOUT 14 MIN</text>

      <text x={X(28)} y={98} textAnchor={start} fontSize="9.5" fontWeight="700" fill={t.flapSoft} style={{ letterSpacing: "0.2em" }}>FOLD {step} OF 5</text>
      {title.map((s, i) => (
        <text key={i} x={X(28)} y={128 + i * 28} textAnchor={start} fontFamily={t.serif} fontSize="22.5" fontWeight="600" fill={t.flapInk}>{s}</text>
      ))}
      {(step === 1 ? ["Tap a sector.", "I'll aim for it", "at your turn."] : ["Tap a figure", "to add it."]).map((s, i) => (
        <text key={i} x={X(28)} y={222 + i * 15} textAnchor={start} fontSize="11" fontWeight="500" fill={t.flapSoft}>{s}</text>
      ))}

      {labels.map((s, i) => {
        const m = [60.4, 46.5, 33.5, 20.5][i];
        const r = [205, 128, 104, 96][i];
        const [x, y] = ray(m, r);
        const done = s.startsWith("1");
        return (
          <g key={i} transform={`translate(${X(x)},${y + 3}) rotate(${t.mirror ? -m : m})`}>
            {done && <circle cx={t.mirror ? 6 : -6} cy={-3.5} r="3.2" fill={t.accent} />}
            <text textAnchor={end === "end" ? "start" : "end"} fontSize={i === 0 ? 11 : 9.5} fontWeight={i === 0 ? 700 : 500} fill={t.pleatInk} opacity={i === 0 ? 1 : 0.72} style={{ letterSpacing: "0.14em" }}>{s.toUpperCase()}</text>
          </g>
        );
      })}
      <text x={195} y={812} textAnchor="middle" fontSize="9.5" fontWeight="500" fill={t.pleatInk} opacity="0.7" style={{ letterSpacing: "0.14em" }}>FESTIVAL LUMEN · ARENA DORSALE · SAT 14 JUNE</text>
      <rect x={135} y={829} width={120} height={4} rx={2} fill={t.pleatInk} opacity="0.35" />

      {/* caption and the one action, inside the facet */}
      {step === 1 ? (
        <g>
          <text x={28} y={574} fontSize="9.5" fontWeight="700" fill={t.soft} style={{ letterSpacing: "0.2em" }}>YOU WOULD LIKE</text>
          <text x={28} y={608} fontFamily={t.serif} fontSize="31" fontWeight="600" fill={t.ink}>Lower ring C</text>
          <text x={28} y={630} fontSize="12" fontWeight="500" fill={t.soft}>Head-on to the stage, under cover. Tribuna Gold.</text>
          <text x={362} y={574} textAnchor="end" fontSize="9.5" fontWeight="700" fill={t.soft} style={{ letterSpacing: "0.2em" }}>EACH</text>
          <text x={362} y={608} textAnchor="end" fontFamily={t.serif} fontSize="31" fontWeight="600" fill={t.ink}>€89</text>
        </g>
      ) : (
        <g>
          <text x={28} y={574} fontSize="9.5" fontWeight="700" fill={t.soft} style={{ letterSpacing: "0.2em" }}>YOUR PARTY</text>
          <text x={28} y={608} fontFamily={t.serif} fontSize="31" fontWeight="600" fill={t.ink}>Three of us</text>
          <text x={28} y={630} fontSize="12" fontWeight="500" fill={t.soft}>Seats side by side, one of them a child.</text>
          <text x={362} y={574} textAnchor="end" fontSize="9.5" fontWeight="700" fill={t.soft} style={{ letterSpacing: "0.2em" }}>UP TO 6</text>
          <text x={362} y={608} textAnchor="end" fontFamily={t.serif} fontSize="31" fontWeight="600" fill={t.ink}>3</text>
        </g>
      )}
      <line x1={28} y1={652} x2={362} y2={652} stroke={t.line} strokeWidth="0.7" opacity="0.5" />
      <text x={28} y={673} fontSize="11" fontWeight="500" fill={t.soft}>{step === 1 ? "38 seats left there right now." : "Someone walks slowly? Tell me and I'll stay near an exit."}</text>
      <rect x={28} y={690} width={334} height={56} fill={t.btn} rx={foil ? 0 : 1} />
      <text x={50} y={725} fontFamily={t.serif} fontSize="19" fontWeight="600" fill={t.onBtn}>Fold this in</text>
      <g transform="translate(318,718)" fill="none" stroke={t.onBtn} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 8 q10 -18 22 -6" />
        <path d="M16 -4 l6.5 6 l-9 2.5" />
      </g>
    </svg>
  );

  function Arena({ t, id }: { t: UpTheme; id: (s: string) => string }) {
    const cx = AP[0], cy = AP[1];
    const A = 18.4, n = 5, wdt = (2 * A) / n, gap = 0.32;
    const low: [number, number] = [262, 360], up: [number, number] = [372, 458];
    const sel = 2;
    const rows = (r0: number, r1: number, k: number) => Array.from({ length: k }, (_, i) => r0 + ((i + 1) * (r1 - r0)) / (k + 1));
    const [sx, sy] = pol(cx, cy, 311, 0);
    return (
      <g>
        <g filter={foil ? undefined : `url(#${id("wob")})`}>
          {/* stage */}
          <path d={sector(cx, cy, 58, 100, -15, 15)} fill={t.stage} stroke={foil ? t.line : "none"} strokeWidth={lw} />
          {/* floor A and B: standing, hatched */}
          <path d={sector(cx, cy, 114, 176, -16.2, 16.2)} fill={`url(#${id("hatch")})`} stroke={t.line} strokeWidth={lw} />
          <path d={sector(cx, cy, 184, 244, -16.9, 16.9)} fill={`url(#${id("hatch")})`} stroke={t.line} strokeWidth={lw} />
          {/* rings */}
          {[low, up].map((ring, ri) =>
            Array.from({ length: n }, (_, i) => {
              const a0 = -A + i * wdt + gap, a1 = -A + (i + 1) * wdt - gap;
              const on = ri === 0 && i === sel;
              return (
                <g key={`${ri}-${i}`}>
                  <path d={sector(cx, cy, ring[0], ring[1], a0, a1)} fill={on ? t.accent : "none"} stroke={on ? t.accent : t.line} strokeWidth={lw} />
                  {!on && rows(ring[0], ring[1], ri === 0 ? 6 : 5).map((r, k) => (
                    <path key={k} d={arc(cx, cy, r, a0 + 0.5, a1 - 0.5)} fill="none" stroke={t.line} strokeWidth={foil ? 1.5 : 0.5} strokeDasharray={foil ? "0.1 5.2" : undefined} strokeLinecap="round" opacity={foil ? 0.75 : 0.3} />
                  ))}
                </g>
              );
            }),
          )}
          {/* sightline from the chosen sector to the stage */}
          <line x1={cx} y1={cy + 104} x2={sx} y2={sy - 62} stroke={t.accent} strokeWidth="1.2" strokeDasharray="2 5" strokeLinecap="round" />
        </g>
        <text x={cx} y={cy + 86} textAnchor="middle" fontSize="7.5" fontWeight="700" fill={t.onStage} style={{ letterSpacing: "0.2em" }}>STAGE</text>
        {[["FLOOR A", 150], ["FLOOR B", 219]].map(([s, r]) => (
          <g key={s as string}>
            <rect x={cx - 30} y={cy + (r as number) - 10} width={60} height={15} fill={t.inside} />
            <text x={cx} y={cy + (r as number) + 1} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={t.ink} style={{ letterSpacing: "0.18em" }}>{s}</text>
          </g>
        ))}
        {[low, up].map((ring, ri) =>
          "ABCDEFGHIJ".slice(ri * 5, ri * 5 + 5).split("").map((ch, i) => {
            const [x, y] = pol(cx, cy, (ring[0] + ring[1]) / 2, -A + (i + 0.5) * wdt);
            const on = ri === 0 && i === sel;
            return (
              <g key={ch}>
                {!on && <circle cx={x} cy={y} r={11} fill={t.inside} />}
                <text x={x} y={y + 6} textAnchor="middle" fontFamily={t.serif} fontSize={on ? 24 : 16} fontWeight="600" fill={on ? t.onAccent : ri === 0 ? t.ink : t.soft}>{ch}</text>
              </g>
            );
          }),
        )}
      </g>
    );
  }

  function People({ t }: { t: UpTheme }) {
    const rows = [[195], [153, 237], [111, 195, 279]];
    const ys = [196, 318, 440];
    let k = 0;
    return (
      <g>
        {rows.map((xs, ri) =>
          xs.map((x) => {
            const i = k++;
            const filled = i < 3;
            const child = i === 2;
            const y = ys[ri];
            return (
              <g key={i}>
                <line x1={x - 26} y1={y + 43} x2={x + 26} y2={y + 43} stroke={t.line} strokeWidth="0.7" opacity="0.6" />
                {filled ? (
                  <Figure transform={`translate(${x},${y + (child ? 8 : -4)})`} s={child ? 0.95 : 1.22} a={i === 0 ? t.accent : foil ? "#e9dcc0" : t.ink} b={i === 0 ? (foil ? "#c9532a" : "#a52c18") : foil ? "#c8b78f" : "#46413a"} head={i === 0 ? t.accent : foil ? "#e9dcc0" : t.ink} stroke={foil ? t.inside : t.inside} sw={0.8} />
                ) : (
                  <Figure transform={`translate(${x},${y - 4})`} s={1.22} ghost stroke={t.line} dash={foil ? "1 4" : "5 3"} sw={foil ? 1.1 : 0.9} />
                )}
                <text x={x} y={y + 58} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={filled ? t.ink : t.soft} style={{ letterSpacing: "0.18em" }}>{["YOU", "ADULT", "CHILD", "ADD", "", ""][i]}</text>
                {i === 3 && <g stroke={t.accent} strokeWidth="1.6" strokeLinecap="round"><line x1={x - 6} y1={y + 8} x2={x + 6} y2={y + 8} /><line x1={x} y1={y + 2} x2={x} y2={y + 14} /></g>}
              </g>
            );
          }),
        )}
      </g>
    );
  }
}
