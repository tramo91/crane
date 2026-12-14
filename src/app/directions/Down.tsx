/* Direction B: apex-down facet cut from a set of coloured origami papers; the arena is the app's horseshoe. */
import React from "react";

import { Figure, Grain, H, P, sector, W } from "./parts";

export const K = {
  teal: "#0d5957", tealD: "#094645", tealL: "#15706c",
  saffron: "#ecae2d", saffronD: "#d4961a",
  indigo: "#282d6c", indigoD: "#1d2155",
  coral: "#e4512b", coralD: "#bf3d1c",
  paper: "#f5f0e3", paperD: "#e3dccb", inside: "#fcfaf3",
  ink: "#152238", soft: "#5a6472",
  sans: "var(--f-brico), sans-serif",
};

const TL = [-64, 158], TR = [454, 158], AX = [195, 806];
const hw = (y: number) => (259 * (806 - y)) / 648;

export function DownScene({ step }: { step: 1 | 2 }) {
  const id = (s: string) => `B${step}-${s}`;
  const s1 = step === 1;
  const top = s1 ? K.teal : K.saffron, topD = s1 ? K.tealD : K.saffronD, topL = s1 ? K.tealL : "#f3bf4d";
  const onTop = s1 ? K.paper : K.ink;
  const left = s1 ? [K.saffron, K.saffronD, K.ink] : [K.teal, K.tealD, K.paper];
  const right = [K.indigo, K.indigoD, K.paper];
  const tri = P([TL, TR, AX]);
  const title = s1 ? ["Where would you", "like to be?"] : ["Who's coming", "with you?"];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block", fontFamily: K.sans }}>
      <defs>
        <Grain id={id("grain")} rgb={[0.1, 0.1, 0.12]} k={0.9} freq={1.1} />
        <clipPath id={id("tri")}><polygon points={tri} /></clipPath>
        <pattern id={id("dots")} width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill={K.ink} opacity="0.35" /></pattern>
      </defs>
      {/* the sheet we are inside, colour side out */}
      <rect width={W} height={H} fill={top} />
      <polygon points={P([[0, 0], [150, 0], [0, 150]])} fill={topD} />
      <polygon points={P([[390, 0], [262, 0], [390, 96]])} fill={topL} />
      <line x1={150} y1={0} x2={0} y2={150} stroke={onTop} strokeWidth="0.6" opacity="0.25" />

      {/* folded facets waiting in the corners */}
      <polygon points={P([TL, AX, [195, 860], [-64, 860]])} fill={left[0]} />
      <polygon points={P([[-64, 520], AX, [195, 860], [-64, 860]])} fill={left[1]} />
      <polygon points={P([TR, AX, [195, 860], [454, 860]])} fill={right[0]} />
      <polygon points={P([[454, 470], AX, [195, 860], [454, 860]])} fill={right[1]} />
      <polygon points={P([[390, 760], [390, 850], [318, 850]])} fill={K.coral} />
      <polygon points={P([[0, 778], [0, 850], [52, 850]])} fill={s1 ? K.tealL : K.coral} />
      {/* white reverse showing where the corners are folded over */}
      <polygon points={P([TL, AX, [-94, 158]])} fill="#000" opacity="0.22" transform="translate(-4,3)" />
      <polygon points={P([TL, AX, [-94, 158]])} fill={K.paper} />
      <polygon points={P([TR, AX, [478, 158]])} fill="#000" opacity="0.3" transform="translate(4,3)" />
      <polygon points={P([TR, AX, [478, 158]])} fill={K.paperD} />

      {/* the lid, folded up: paper white inside */}
      <polygon points={P([TL, TR, [212, 34]])} fill="#000" opacity="0.28" transform="translate(0,-5)" />
      <polygon points={P([TL, TR, [212, 34]])} fill={K.paper} />
      <polygon points={P([TL, [195, 158], [212, 34]])} fill={K.paperD} opacity="0.45" />

      {/* inside the facet */}
      <polygon points={tri} fill={K.inside} />
      <g clipPath={`url(#${id("tri")})`}>
        <polygon points={P([[-64, 158], [454, 158], [454, 166], [-64, 166]])} fill={K.ink} opacity="0.13" />
        <polygon points={P([TR, AX, [AX[0] - 7, AX[1]], [TR[0] - 7, TR[1]]])} fill={K.ink} opacity="0.1" />
        {s1 ? <Arena /> : <People />}
      </g>
      <line x1={0} y1={158} x2={390} y2={158} stroke="#fff" strokeWidth="1.6" />
      <line x1={0} y1={160.2} x2={390} y2={160.2} stroke={K.ink} strokeWidth="0.6" opacity="0.4" />
      <rect width={W} height={H} filter={`url(#${id("grain")})`} opacity="0.28" style={{ mixBlendMode: "multiply" }} />

      {/* the one action: the tip of the facet, ready to fold up */}
      <polygon points={P([[117, 612], [273, 612], AX])} fill={K.ink} opacity="0.2" transform="translate(0,-4)" />
      <polygon points={P([[117, 612], [273, 612], [209.5, 770], [180.5, 770]])} fill={K.coral} />
      <polygon points={P([[180.5, 770], [209.5, 770], AX])} fill={left[1]} />
      <polygon points={P([[195, 770], [209.5, 770], AX])} fill={right[1]} />
      <polygon points={P([[180.5, 770], [209.5, 770], [195, 734]])} fill="#000" opacity="0.25" transform="translate(0,-3)" />
      <polygon points={P([[180.5, 770], [209.5, 770], [195, 734]])} fill={K.paper} />
      <text x={195} y={652} textAnchor="middle" fontSize="18" fontWeight="700" fill={K.paper}>Fold it in</text>
      <g fill="none" stroke={K.paper} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M195 670 v32 M186 694 l9 9 l9 -9" /></g>

      {/* words */}
      <text x={24} y={44} fontSize="20" fontWeight="800" fill={onTop} style={{ letterSpacing: "-0.01em" }}>Crane</text>
      <text x={366} y={38} textAnchor="end" fontSize="15" fontWeight="700" fill={onTop}>No. 4,812</text>
      <text x={366} y={53} textAnchor="end" fontSize="10.5" fontWeight="500" fill={onTop} opacity="0.85">in line · about 14 min</text>
      <text x={204} y={80} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={K.coral} style={{ letterSpacing: "0.16em" }}>FOLD {step} OF 5</text>
      {title.map((s, i) => (
        <text key={i} x={202} y={109 + i * 28} textAnchor="middle" fontSize="25" fontWeight="700" fill={K.ink} style={{ letterSpacing: "-0.015em" }}>{s}</text>
      ))}
      <text x={22} y={742} fontSize="34" fontWeight="800" fill={left[2]}>{s1 ? "2" : "1"}</text>
      <text x={22} y={762} fontSize="12" fontWeight="600" fill={left[2]}>{s1 ? "People" : "Lower ring C"}</text>
      {!s1 && <text x={22} y={778} fontSize="10.5" fontWeight="500" fill={left[2]} opacity="0.8">folded in</text>}
      <text x={368} y={742} textAnchor="end" fontSize="34" fontWeight="800" fill={right[2]}>3</text>
      <text x={368} y={762} textAnchor="end" fontSize="12" fontWeight="600" fill={right[2]}>Budget</text>
      <rect x={135} y={829} width={120} height={4} rx={2} fill={K.paper} opacity="0.5" />

      {s1 ? (
        <g>
          <text x={195} y={532} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={K.soft} style={{ letterSpacing: "0.16em" }}>YOU&apos;D LIKE</text>
          <text x={195} y={560} textAnchor="middle" fontSize="26" fontWeight="700" fill={K.ink} style={{ letterSpacing: "-0.015em" }}>Lower ring C</text>
          <text x={195} y={580} textAnchor="middle" fontSize="11.5" fontWeight="500" fill={K.soft}>Head-on, covered · €89 each</text>
        </g>
      ) : (
        <g>
          <text x={195} y={520} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={K.soft} style={{ letterSpacing: "0.16em" }}>YOUR PARTY</text>
          <text x={195} y={550} textAnchor="middle" fontSize="26" fontWeight="700" fill={K.ink} style={{ letterSpacing: "-0.015em" }}>Three of us</text>
          <text x={195} y={571} textAnchor="middle" fontSize="11.5" fontWeight="500" fill={K.soft}>2 adults, 1 child · side by side</text>
        </g>
      )}
    </svg>
  );

  function Arena() {
    const cx = 195, cy = 322, wdt = 46, gap = 1.3;
    const low: [number, number] = [84, 126], up: [number, number] = [132, 172];
    const mid = (r: [number, number], i: number) => {
      const a = ((-115 + (i + 0.5) * wdt) * Math.PI) / 180, rr = (r[0] + r[1]) / 2;
      return [cx + rr * Math.sin(a), cy + rr * Math.cos(a)];
    };
    return (
      <g>
        <rect x={137} y={194} width={116} height={34} fill={K.indigo} />
        <text x={195} y={215.5} textAnchor="middle" fontSize="10" fontWeight="700" fill={K.paper} style={{ letterSpacing: "0.2em" }}>STAGE</text>
        <rect x={123} y={242} width={144} height={54} fill="#f7e6b8" />
        <rect x={123} y={242} width={144} height={54} fill={`url(#${id("dots")})`} />
        <path d="M123 301 H267 V322 A72 72 0 0 1 123 322 Z" fill="#f7e6b8" />
        <path d="M123 301 H267 V322 A72 72 0 0 1 123 322 Z" fill={`url(#${id("dots")})`} />
        <text x={195} y={274} textAnchor="middle" fontSize="12" fontWeight="700" fill={K.ink}>Floor A</text>
        <text x={195} y={346} textAnchor="middle" fontSize="12" fontWeight="700" fill={K.ink}>Floor B</text>
        {[low, up].map((ring, ri) =>
          "ABCDEFGHIJ".slice(ri * 5, ri * 5 + 5).split("").map((ch, i) => {
            const a0 = -115 + i * wdt + gap / (ri + 1), a1 = -115 + (i + 1) * wdt - gap / (ri + 1);
            const on = ri === 0 && i === 2;
            const [x, y] = mid(ring, i);
            return (
              <g key={ch}>
                {on && <path d={sector(cx, cy, ring[0] - 3, ring[1] + 5, a0 - 1, a1 + 1)} fill={K.ink} opacity="0.25" transform="translate(0,5)" />}
                <path d={on ? sector(cx, cy, ring[0] - 3, ring[1] + 5, a0 - 1, a1 + 1) : sector(cx, cy, ring[0], ring[1], a0, a1)} fill={on ? K.coral : ri === 0 ? "#a9d0c5" : "#cfe4db"} />
                <text x={x} y={y + (on ? 8 : 5.5)} textAnchor="middle" fontSize={on ? 24 : 15} fontWeight={on ? 800 : 700} fill={on ? K.paper : K.teal}>{ch}</text>
              </g>
            );
          }),
        )}
      </g>
    );
  }

  function People() {
    const slots = [[105, 262], [195, 262], [285, 262], [150, 398], [240, 398]];
    const fills = [[K.coral, K.coralD], [K.teal, K.tealD], [K.indigo, K.indigoD]];
    return (
      <g>
        {slots.map(([x, y], i) => (
          <g key={i}>
            <polygon points={P([[x - 30, y + 50], [x + 30, y + 50], [x + 24, y + 56], [x - 24, y + 56]])} fill={K.paperD} />
            {i < 3 ? (
              <g>
                <Figure transform={`translate(${x + 3},${y + (i === 2 ? 13 : 0) + 3})`} s={i === 2 ? 0.92 : 1.25} a="#000" b="#000" head="#000" stroke="none" opacity="0.18" />
                <Figure transform={`translate(${x},${y + (i === 2 ? 13 : 0)})`} s={i === 2 ? 0.92 : 1.25} a={fills[i][0]} b={fills[i][1]} head={fills[i][0]} stroke={K.inside} sw={1} />
              </g>
            ) : (
              <Figure transform={`translate(${x},${y})`} s={1.25} ghost stroke={K.teal} dash="4 3" sw={1.1} />
            )}
            <text x={x} y={y + 74} textAnchor="middle" fontSize="11" fontWeight="700" fill={i < 3 ? K.ink : K.soft}>{["You", "Adult", "Child", "Add", ""][i]}</text>
            {i === 3 && <g stroke={K.coral} strokeWidth="2.2" strokeLinecap="round"><line x1={x - 7} y1={y + 14} x2={x + 7} y2={y + 14} /><line x1={x} y1={y + 7} x2={x} y2={y + 21} /></g>}
          </g>
        ))}
      </g>
    );
  }
}
