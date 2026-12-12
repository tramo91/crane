"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { OrigamiCrane, type CraneStage } from "./OrigamiCrane";

/**
 * The paper stage set around the phone: a shadow box of cut paper layers.
 * Back to front: sky with a pleated fan sun, lilac mountains and cloud bands,
 * the arena with its stage lights, hills with the queue of paper people,
 * front hills, cranes hanging on threads, two paper frames.
 * Light comes from the top left everywhere. On a phone only a band at the top stays.
 */

type Pt = readonly [number, number];
const pts = (...p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(" ");

/** Low-poly ridge: every peak gets a lit face (left) and a shaded face (right), folded along a line that leans right. */
function Ridge({ line, base, light, dark, fold }: { line: Pt[]; base: number; light: string; dark: string; fold: string }) {
  const faces: ReactNode[] = [];
  for (let i = 1; i < line.length - 1; i += 2) {
    const l = line[i - 1], p = line[i], r = line[i + 1];
    const foot: Pt = [p[0] + (r[0] - p[0]) * 0.42, base];
    const knee: Pt = [p[0] + (r[0] - p[0]) * 0.2, p[1] + (base - p[1]) * 0.45];
    faces.push(
      <polygon key={`l${i}`} points={pts(l, p, knee, foot, [l[0], base])} fill={light} stroke={light} strokeWidth="1" />,
      <polygon key={`d${i}`} points={pts(p, r, [r[0], base], foot, knee)} fill={dark} stroke={dark} strokeWidth="1" />,
      <polygon key={`f${i}`} points={pts(p, knee, [p[0] - (p[0] - l[0]) * 0.25, p[1] + (base - p[1]) * 0.5])} fill={fold} />,
    );
  }
  return <g>{faces}</g>;
}

/** A folded paper tree: a cone in two tones on a tiny trunk. */
function Tree({ x, y, h, a, b }: { x: number; y: number; h: number; a: string; b: string }) {
  const w = h * 0.36;
  return (
    <g>
      <rect x={x - 1.5} y={y - 4} width="3" height={h * 0.2 + 4} fill="#c98a9c" />
      <polygon points={pts([x, y - h], [x - w, y], [x + w * 0.15, y])} fill={a} />
      <polygon points={pts([x, y - h], [x + w * 0.15, y], [x + w, y])} fill={b} />
    </g>
  );
}

/** One person of the queue: a little folded cone with a head. */
function Person({ x, y, s, c }: { x: number; y: number; s: number; c: number }) {
  const body = ["#fff8f3", "#ffd9c2", "#d9c4ec", "#bfe5d3"][c % 4];
  const side = ["#f3d3d3", "#f0b99d", "#bda3da", "#93cdb4"][c % 4];
  return (
    <g>
      <ellipse cx={x + s * 0.5} cy={y} rx={s * 0.7} ry={s * 0.16} fill="rgba(160,60,95,.22)" />
      <polygon points={pts([x, y - s * 1.5], [x - s * 0.5, y], [x + s * 0.1, y])} fill={body} />
      <polygon points={pts([x, y - s * 1.5], [x + s * 0.1, y], [x + s * 0.55, y])} fill={side} />
      <circle cx={x} cy={y - s * 1.75} r={s * 0.3} fill={body} />
    </g>
  );
}

/** Japanese-style cloud: stacked paper bands. */
function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="40" y="0" width="150" height="26" rx="13" fill="#fffaf6" />
      <rect x="0" y="20" width="250" height="28" rx="14" fill="#fff3ee" />
      <rect x="70" y="42" width="130" height="22" rx="11" fill="#ffe8e4" />
    </g>
  );
}

const ARENA = { cx: 268, cy: 508, rx: 214, ry: 44, ground: 648 };

function Arena() {
  const { cx, cy, rx, ry, ground } = ARENA;
  const n = 18;
  const wall: ReactNode[] = [];
  const edge = (i: number): Pt => {
    const x = cx - rx + (2 * rx * i) / n;
    const k = Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
    return [Math.round(x), Math.round(cy + ry * k)];
  };
  for (let i = 0; i < n; i++) {
    const a = edge(i), b = edge(i + 1);
    const sag = (p: Pt) => Math.round(ground + (p[1] - cy) * 0.5);
    // Pleats: one face towards the light, one away, getting darker to the right.
    const lit = i % 2 === 0;
    const t = i / (n - 1);
    const fill = lit ? `rgb(${255 - t * 14},${214 - t * 40},${222 - t * 36})` : `rgb(${244 - t * 22},${168 - t * 40},${186 - t * 34})`;
    wall.push(<polygon key={i} points={pts(a, b, [b[0], sag(b)], [a[0], sag(a)])} fill={fill} stroke={fill} strokeWidth="1" />);
    if (i > 2 && i < n - 3 && i % 2 === 1) {
      const mx = (a[0] + b[0]) / 2, my = sag(a);
      wall.push(<path key={`g${i}`} d={`M${mx - 6} ${my} v-20 a6 6 0 0 1 12 0 v20 z`} fill="#c95f80" opacity=".55" />);
    }
  }
  return (
    <g>
      {/* stage lights, cut from vellum */}
      <polygon points={pts([cx - 96, cy], [cx - 300, 170], [cx - 222, 150])} fill="#fff" opacity=".38" />
      <polygon points={pts([cx - 24, cy], [cx - 40, 96], [cx + 36, 92])} fill="#fffbe9" opacity=".5" />
      <polygon points={pts([cx + 86, cy], [cx + 214, 148], [cx + 290, 172])} fill="#fff" opacity=".34" />
      {/* inside of the bowl */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#d9708f" />
      <ellipse cx={cx} cy={cy + 8} rx={rx - 26} ry={ry - 12} fill="#ea8fa8" />
      <ellipse cx={cx} cy={cy + 14} rx={rx - 70} ry={ry - 24} fill="#ffd9c2" />
      {wall}
      {/* rim catching the light */}
      <path d={`M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}`} fill="none" stroke="#fff4f1" strokeWidth="5" strokeLinecap="round" />
      {/* pennants */}
      {[-150, -60, 40, 130].map((dx, i) => (
        <g key={dx} transform={`translate(${cx + dx} ${cy - Math.sqrt(1 - (dx / rx) ** 2) * ry})`}>
          <rect x="-1" y="-40" width="2" height="40" fill="#b85576" />
          <polygon points="1,-40 24,-33 1,-26" fill={["#bfe5d3", "#fff8f3", "#d9c4ec", "#ffd9c2"][i]} />
        </g>
      ))}
    </g>
  );
}

/** A crane on a thread, hanging from the top frame. */
function Hanging({ x, drop, size, turn, tone, delay }: { x: string; drop: number; size: number; turn: number; tone: "paper" | "rose"; delay: number }) {
  return (
    <div className="diorama__hang" style={{ left: x, height: drop, animationDelay: `${delay}s` }}>
      <OrigamiCrane stage={5} size={size} still turn={turn} tone={tone} />
    </div>
  );
}

const FRAME = (inset: number, r: number) =>
  `M0 0H1440V900H0Z M${inset + r} ${inset * 0.8} H${1440 - inset - r} Q${1440 - inset} ${inset * 0.8} ${1440 - inset} ${inset * 0.8 + r} V${900 - inset * 0.7 - r * 0.4} Q${1440 - inset} ${900 - inset * 0.7} ${1440 - inset - r * 0.4} ${900 - inset * 0.7} H${inset + r * 0.4} Q${inset} ${900 - inset * 0.7} ${inset} ${900 - inset * 0.7 - r * 0.4} V${inset * 0.8 + r} Q${inset} ${inset * 0.8} ${inset + r} ${inset * 0.8}Z`;

const depth = (d: number) => ({ "--depth": d }) as CSSProperties;

const QUEUE: { x: number; y: number; s: number }[] = Array.from({ length: 30 }, (_, i) => {
  const t = i / 29;
  // From the front right, across the hills, to the arena gate on the left.
  const x = 1250 - 800 * t - Math.sin(t * Math.PI * 2) * 70;
  const y = 835 - 185 * Math.pow(t, 0.8) + Math.sin(t * Math.PI * 3) * 8;
  return { x: Math.round(x), y: Math.round(y), s: Math.round((19 - 13 * t) * 10) / 10 };
});

export function Diorama({ children, craneStage }: { children: ReactNode; craneStage: number }) {
  const root = useRef<HTMLElement>(null);
  const stage = Math.max(0, Math.min(5, Math.round(craneStage))) as CraneStage;

  // Parallax: the layers shift a little with the pointer, like tilting a shadow box.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    let raf = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    const step = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      el.style.setProperty("--px", x.toFixed(4));
      el.style.setProperty("--py", y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const move = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(step);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <main className="stage diorama" ref={root}>
      <div className="diorama__scene" aria-hidden>
        {/* sky: the pleated fan sun */}
        <div className="diorama__layer" style={depth(3)}>
          <svg className="diorama__art diorama__art--flat" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
            <g transform="translate(268 520)">
              {Array.from({ length: 26 }, (_, i) => {
                const a0 = Math.PI + (Math.PI * i) / 26, a1 = Math.PI + (Math.PI * (i + 1)) / 26;
                const r = 318;
                const p = (a: number): Pt => [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)];
                return <polygon key={i} points={pts([0, 0], p(a0), p(a1))} fill={i % 2 ? "#ffe9d6" : "#ffdcc8"} />;
              })}
              <path d="M-318 0 A318 318 0 0 1 318 0" fill="none" stroke="#fff6ee" strokeWidth="4" />
            </g>
          </svg>
        </div>

        {/* far: lilac mountains and cloud bands */}
        <div className="diorama__layer" style={depth(7)}>
          <div className="diorama__pop" style={{ animationDelay: "0ms" }}>
            <svg className="diorama__art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
              <Ridge
                base={700}
                light="#f6e0f0"
                dark="#e3c3df"
                fold="#edd2e8"
                line={[[520, 640], [690, 392], [800, 520], [905, 330], [1040, 500], [1150, 270], [1290, 470], [1380, 380], [1500, 560]]}
              />
              <Ridge base={700} light="#f6e0ee" dark="#e5c3dc" fold="#eed2e6" line={[[-40, 600], [60, 470], [150, 590]]} />
              <polygon points="1150,270 1118,322 1139,314 1156,330 1172,312 1190,326" fill="#fffaf8" />
              <polygon points="905,330 880,372 899,366 912,380 930,368" fill="#fffaf8" />
            </svg>
          </div>
        </div>
        <div className="diorama__layer diorama__layer--clouds" style={depth(11)}>
          <svg className="diorama__art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
            <g className="diorama__drift">
              <Cloud x={980} y={190} s={0.9} />
              <Cloud x={420} y={120} s={0.62} />
            </g>
            <g className="diorama__drift diorama__drift--slow">
              <Cloud x={1210} y={330} s={0.55} />
              <Cloud x={40} y={250} s={0.7} />
            </g>
          </svg>
        </div>

        {/* the arena, glowing on the left */}
        <div className="diorama__layer" style={depth(14)}>
          <div className="diorama__pop" style={{ animationDelay: "120ms" }}>
            <svg className="diorama__art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
              <Arena />
            </svg>
          </div>
        </div>

        {/* mid hills, trees and the queue */}
        <div className="diorama__layer" style={depth(20)}>
          <div className="diorama__pop" style={{ animationDelay: "240ms" }}>
            <svg className="diorama__art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
              <Ridge
                base={960}
                light="#fbc4cd"
                dark="#f3a3b6"
                fold="#f7b3c1"
                line={[[-60, 700], [130, 628], [420, 668], [640, 640], [900, 700], [1160, 580], [1340, 660], [1420, 630], [1520, 720]]}
              />
              <path d="M1300 860 C1120 800 1010 742 880 716 S600 676 440 656" fill="none" stroke="#ffe6e2" strokeWidth="26" strokeLinecap="round" opacity=".55" />
              <Tree x={1088} y={640} h={74} a="#cfeedd" b="#9fd3bb" />
              <Tree x={1122} y={632} h={50} a="#dff5e9" b="#b2dfc9" />
              <Tree x={1262} y={640} h={62} a="#e7d8f5" b="#c8b0e4" />
              <Tree x={500} y={672} h={56} a="#cfeedd" b="#9fd3bb" />
              <Tree x={66} y={668} h={66} a="#e7d8f5" b="#c8b0e4" />
              <Tree x={104} y={650} h={44} a="#dff5e9" b="#b2dfc9" />
              {QUEUE.slice()
                .reverse()
                .map((p, i) => (
                  <Person key={i} x={p.x} y={p.y} s={p.s} c={(i * 7) % 4} />
                ))}
            </svg>
          </div>
        </div>

        {/* front hills */}
        <div className="diorama__layer" style={depth(32)}>
          <div className="diorama__pop" style={{ animationDelay: "360ms" }}>
            <svg className="diorama__art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
              <Ridge base={980} light="#ee8ea6" dark="#dc6c8a" fold="#e57d98" line={[[-80, 860], [120, 742], [420, 880], [520, 900]]} />
              <Ridge base={980} light="#ee8ea6" dark="#dc6c8a" fold="#e57d98" line={[[900, 910], [1010, 880], [1260, 760], [1520, 880]]} />
              <Tree x={212} y={800} h={104} a="#bfe5d3" b="#86c4a8" />
              <Tree x={268} y={824} h={66} a="#d6f0e2" b="#a3d6bf" />
              <Tree x={1356} y={812} h={92} a="#d9c4ec" b="#b598d8" />
            </svg>
          </div>
        </div>

        {/* cranes on threads */}
        <div className="diorama__layer diorama__layer--hang" style={depth(40)}>
          <Hanging x="9%" drop={170} size={132} turn={-70} tone="rose" delay={-1.2} />
          <Hanging x="19%" drop={270} size={92} turn={20} tone="paper" delay={-3.1} />
          <Hanging x="29%" drop={110} size={70} turn={-30} tone="paper" delay={-0.4} />
          <Hanging x="70%" drop={130} size={84} turn={-110} tone="paper" delay={-2.2} />
          <Hanging x="87%" drop={230} size={124} turn={50} tone="rose" delay={-4} />
        </div>

        {/* the box: two paper frames */}
        <svg className="diorama__frame diorama__frame--inner" viewBox="0 0 1440 900" preserveAspectRatio="none">
          <path fillRule="evenodd" d={FRAME(30, 150)} />
        </svg>
        <svg className="diorama__frame diorama__frame--outer" viewBox="0 0 1440 900" preserveAspectRatio="none">
          <path fillRule="evenodd" d={FRAME(11, 120)} />
        </svg>
        <div className="diorama__grain" />
      </div>

      {/* the wish itself: one more fold for every answer */}
      <div className="diorama__perch" data-stage={stage}>
        <span className="diorama__moon" aria-hidden />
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
