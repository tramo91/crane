/* Third still of each direction: every facet closed, the crane re-formed and sent into the event. */
import React from "react";

import { K } from "./Down";
import { Crane, type CranePalette, Fibres, Grain, H, P, W } from "./parts";
import { A, C } from "./themes";

export const craneA: CranePalette = { wingFar: "#c9bfa9", wingA: "#faf7ee", wingB: "#e2dac8", tailA: "#d5ccb8", tailB: "#f0eadc", neck: "#f0eadc", head: "#c9381f", bodyA: "#e2dac8", bodyB: "#c5baa3", stroke: "#1b1915", sw: 0.9 };
export const craneB: CranePalette = { wingFar: K.indigoD, wingA: K.teal, wingB: K.tealD, tailA: K.saffronD, tailB: K.saffron, neck: K.paper, head: K.coral, bodyA: K.indigo, bodyB: K.indigoD, stroke: "none" };
export const craneC: CranePalette = { wingFar: "#141833", wingA: "#2a3160", wingB: "#1d2347", tailA: "#191e3d", tailB: "#262d58", neck: "#262d58", head: "#f0703a", bodyA: "#20264b", bodyB: "#161a36", stroke: "#c9ab6c", sw: 0.9 };

function Lantern({ fill, rib, cap, band, onBand, font }: { fill: string; rib: string; cap: string; band: string; onBand: string; font: string }) {
  const ys = [-48, -36, -24, -12, 0, 12, 24, 36, 48];
  return (
    <g>
      <line x1={0} y1={-260} x2={0} y2={-74} stroke={rib} strokeWidth="1" />
      <ellipse rx={52} ry={62} fill={fill} stroke={rib} strokeWidth="1.1" />
      <clipPath id={`lan-${font.length}-${fill.slice(1)}`}><ellipse rx={52} ry={62} /></clipPath>
      <g clipPath={`url(#lan-${font.length}-${fill.slice(1)})`}>
        <rect x={-60} y={-13} width={120} height={26} fill={band} />
        {ys.map((y) => {
          const w = 52 * Math.sqrt(1 - (y / 62) ** 2);
          return <path key={y} d={`M${-w} ${y} Q0 ${y + 7} ${w} ${y}`} fill="none" stroke={rib} strokeWidth="0.7" opacity="0.7" />;
        })}
      </g>
      <text y={4.5} textAnchor="middle" fontFamily={font} fontSize="12" fontWeight="700" fill={onBand} style={{ letterSpacing: "0.3em" }}>LUMEN</text>
      <rect x={-22} y={-74} width={44} height={12} fill={cap} />
      <rect x={-17} y={62} width={34} height={9} fill={cap} />
      <line x1={0} y1={71} x2={0} y2={98} stroke={rib} strokeWidth="1" />
      <polygon points="-4,98 4,98 0,112" fill={band} />
    </g>
  );
}

function Trail({ color, dash = "2 7" }: { color: string; dash?: string }) {
  return <path d="M-30 760 C10 690 30 640 62 590" fill="none" stroke={color} strokeWidth="1.4" strokeDasharray={dash} strokeLinecap="round" />;
}

export function FinalA() {
  const t = A;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block", fontFamily: t.sans, fontVariantNumeric: "lining-nums" }}>
      <defs><Grain id="FA-g" rgb={t.grain} k={t.grainK} /><Grain id="FA-m" rgb={t.grain} k={t.grainK * 0.9} freq={0.012} seed={11} /></defs>
      <rect width={W} height={H} fill="#efe8d9" />
      <rect width={W} height={H} filter="url(#FA-m)" opacity="0.5" />
      {/* the creases the wish left on the sheet */}
      <g stroke={t.ink} strokeWidth="0.6" opacity="0.22" fill="none">
        <polygon points="195,150 420,430 195,710 -30,430" strokeDasharray="9 4 1.5 4" />
        <line x1={195} y1={150} x2={195} y2={710} strokeDasharray="7 4" /><line x1={-30} y1={430} x2={420} y2={430} strokeDasharray="7 4" />
        <line x1={195} y1={150} x2={84} y2={568} strokeDasharray="7 4" /><line x1={195} y1={150} x2={306} y2={568} strokeDasharray="7 4" />
      </g>
      <rect width={W} height={H} filter="url(#FA-g)" opacity="0.55" style={{ mixBlendMode: "multiply" }} />
      <Fibres seed={5} n={110} color={t.fibreA} opacity={0.32} /><Fibres seed={9} n={70} color={t.fibreB} opacity={0.5} len={20} />
      <g transform="translate(278,226)"><Lantern fill="#f8f4ea" rib={t.ink} cap={t.ink} band={t.accent} onBand="#f8f4ea" font={t.sans} /></g>
      <Trail color={t.ink} dash="7 5" />
      <g transform="translate(8,372) rotate(-20 130 75) scale(1.22)">
        <g transform="translate(5,9)" opacity="0.14"><Crane p={{ ...craneA, wingFar: "#000", wingA: "#000", wingB: "#000", tailA: "#000", tailB: "#000", neck: "#000", head: "#000", bodyA: "#000", bodyB: "#000", stroke: "none" }} /></g>
        <Crane p={craneA} />
      </g>
      <text x={28} y={42} fontFamily={t.serif} fontSize="19" fontWeight="600" fill={t.ink}>Crane</text>
      <g transform="translate(86,27)"><rect width="17" height="17" fill={t.accent} rx="1.5" /><polygon points="3.5,12 8.5,4 10.5,9 14,6.5 10,13" fill={t.onAccent} /></g>
      <text x={28} y={652} fontSize="9.5" fontWeight="700" fill={t.soft} style={{ letterSpacing: "0.2em" }}>FOLDED AND SENT</text>
      <text x={28} y={694} fontFamily={t.serif} fontSize="31" fontWeight="600" fill={t.ink}>Three seats, row 6.</text>
      <text x={28} y={722} fontSize="13" fontWeight="500" fill={t.soft}>Lower ring C · Festival Lumen · Sat 14 June</text>
      <line x1={28} y1={746} x2={362} y2={746} stroke={t.ink} strokeWidth="0.7" opacity="0.5" />
      <text x={28} y={776} fontSize="12" fontWeight="500" fill={t.ink}>From your turn to your seats</text>
      <text x={362} y={780} textAnchor="end" fontFamily={t.serif} fontSize="24" fontWeight="600" fill={t.ink}>9 s</text>
      <g transform="translate(296,548) rotate(-8)"><rect width="56" height="56" rx="3" fill="none" stroke={t.accent} strokeWidth="2.2" /><text x={28} y={25} textAnchor="middle" fontSize="9" fontWeight="700" fill={t.accent} style={{ letterSpacing: "0.14em" }}>HELD</text><text x={28} y={44} textAnchor="middle" fontFamily={t.serif} fontSize="17" fontWeight="700" fill={t.accent}>8:00</text></g>
    </svg>
  );
}

export function FinalC() {
  const t = C;
  const rays = Array.from({ length: 28 }, (_, i) => i * (360 / 28));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block", fontFamily: t.sans, fontVariantNumeric: "lining-nums" }}>
      <defs><Grain id="FC-g" rgb={t.grain} k={t.grainK} /><Grain id="FC-m" rgb={t.grain} k={t.grainK * 0.9} freq={0.012} seed={11} /></defs>
      <rect width={W} height={H} fill="#141833" />
      
      <rect width={W} height={H} filter="url(#FC-m)" opacity="0.5" />
      <g stroke={t.line} strokeWidth="0.6" opacity="0.4" fill="none" strokeDasharray="1 5" strokeLinecap="round">
        <polygon points="195,150 420,430 195,710 -30,430" /><line x1={195} y1={150} x2={195} y2={710} /><line x1={-30} y1={430} x2={420} y2={430} />
      </g>
      <rect width={W} height={H} filter="url(#FC-g)" opacity="0.55" style={{ mixBlendMode: "screen" }} />
      <g transform="translate(278,226)">
        {rays.map((a) => <line key={a} x1={0} y1={-84} x2={0} y2={a % 2 > 1 ? -112 : -100} transform={`rotate(${a}) scale(1 1.12)`} stroke={t.line} strokeWidth="0.8" opacity="0.7" />)}
        <Lantern fill={t.accent} rib="#10132a" cap={t.line} band="#10132a" onBand={t.line} font={t.sans} />
      </g>
      <line x1={278} y1={-40} x2={278} y2={152} stroke={t.line} strokeWidth="1" />
      <Trail color={t.line} dash="0.1 7" />
      <g transform="translate(8,372) rotate(-20 130 75) scale(1.22)"><Crane p={craneC} /></g>
      <text x={28} y={42} fontFamily={t.serif} fontSize="19" fontWeight="600" fill={t.headInk}>Crane</text>
      <text x={28} y={652} fontSize="9.5" fontWeight="700" fill={t.line} style={{ letterSpacing: "0.2em" }}>FOLDED AND SENT</text>
      <text x={28} y={694} fontFamily={t.serif} fontSize="34" fontWeight="600" fill={t.ink}>Three seats, row 6.</text>
      <text x={28} y={722} fontSize="13" fontWeight="400" fill={t.soft}>Lower ring C · Festival Lumen · Sat 14 June</text>
      <line x1={28} y1={746} x2={362} y2={746} stroke={t.line} strokeWidth="0.7" opacity="0.6" />
      <text x={28} y={776} fontSize="12" fontWeight="400" fill={t.ink}>From your turn to your seats</text>
      <text x={362} y={781} textAnchor="end" fontFamily={t.serif} fontSize="32" fontWeight="600" fill={t.accent}>9 s</text>
    </svg>
  );
}

export function FinalB() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block", fontFamily: K.sans }}>
      <defs><Grain id="FB-g" rgb={[0.1, 0.1, 0.12]} k={0.9} freq={1.1} /></defs>
      <rect width={W} height={H} fill={K.indigo} />
      <polygon points={P([[0, 844], [0, 470], [390, 610], [390, 844]])} fill={K.indigoD} />
      {/* the event: a ticket with a slot the crane posts itself into */}
      <g transform="rotate(7 250 200)">
        <polygon points={P([[118, 112], [372, 112], [372, 292], [118, 292]])} fill="#000" opacity="0.3" transform="translate(6,8)" />
        <path d="M118 112 H372 V186 a14 14 0 0 0 0 28 V292 H118 V214 a14 14 0 0 0 0 -28 Z" fill={K.paper} />
        <rect x={118} y={112} width={254} height={46} fill={K.saffron} />
        <text x={136} y={142} fontSize="15" fontWeight="800" fill={K.ink} style={{ letterSpacing: "0.02em" }}>FESTIVAL LUMEN</text>
        <text x={136} y={184} fontSize="11" fontWeight="600" fill={K.soft}>Arena Dorsale · Sat 14 June</text>
        <text x={136} y={214} fontSize="24" fontWeight="800" fill={K.ink} style={{ letterSpacing: "-0.01em" }}>Lower ring C</text>
        <text x={136} y={236} fontSize="12" fontWeight="600" fill={K.ink}>Row 6 · seats 14, 15, 16</text>
        <rect x={150} y={262} width={190} height={9} rx={4.5} fill={K.ink} />
        <line x1={300} y1={166} x2={300} y2={250} stroke={K.ink} strokeWidth="1" strokeDasharray="2 4" opacity="0.5" />
        <text x={336} y={214} textAnchor="middle" fontSize="26" fontWeight="800" fill={K.coral}>×3</text>
      </g>
      <path d="M-30 760 C10 690 30 640 62 590" fill="none" stroke={K.paper} strokeWidth="2" strokeDasharray="1 9" strokeLinecap="round" />
      <g transform="translate(10,360) rotate(-24 130 75) scale(1.22)">
        <g transform="translate(8,12)" opacity="0.3"><Crane p={{ ...craneB, wingFar: "#000", wingA: "#000", wingB: "#000", tailA: "#000", tailB: "#000", neck: "#000", head: "#000", bodyA: "#000", bodyB: "#000" }} /></g>
        <Crane p={{ ...craneB, bodyA: K.coral, bodyB: K.coralD, head: K.paper, neck: K.paper }} />
      </g>
      <rect width={W} height={H} filter="url(#FB-g)" opacity="0.28" style={{ mixBlendMode: "multiply" }} />
      <text x={24} y={44} fontSize="20" fontWeight="800" fill={K.paper}>Crane</text>
      <text x={24} y={690} fontSize="38" fontWeight="800" fill={K.paper} style={{ letterSpacing: "-0.02em" }}>Folded. Sent.</text>
      <text x={24} y={718} fontSize="14" fontWeight="500" fill={K.paper} opacity="0.85">Three seats held for 8:00, €267 in all.</text>
      <rect x={24} y={744} width={342} height={52} fill={K.saffron} />
      <text x={40} y={776} fontSize="13" fontWeight="600" fill={K.ink}>From your turn to your seats</text>
      <text x={350} y={779} textAnchor="end" fontSize="22" fontWeight="800" fill={K.ink}>9 s</text>
    </svg>
  );
}
