"use client";

import { useEffect, useRef, type RefObject } from "react";

import { REST, mesh, shade, tone } from "./PaperCrane";

/**
 * The crane as the stage. One sheet of pink paper, 26 facets, drawn over the whole page:
 *
 *   mode "crane"  the folded crane hovers in the middle of the phone (the first answer is on its way)
 *   mode "flat"   it has unfolded into a band of five segments under the masthead (.fold-band);
 *                 the flap of the `active` segment hinges open and points at the panel below,
 *                 segments up to `reached` are lit, the ones still to come are in shadow
 *   mode "fly"    every flap closes, the band folds back into the crane, it turns towards the event
 *                 and flies: to the signage column on desktop, up and out of the screen on a phone
 *
 * Same mesh and light as PaperCrane; the facets are moved by hand every frame, never re-rendered.
 */

export const SEGMENTS = 5;
type Mode = "crane" | "flat" | "fly";
type Pt = [number, number];

const FACES = 26;
const PARTS = ["left", "top", "flap", "right", "tuck"] as const;
type Part = (typeof PARTS)[number];
// Flat paper still catches one light, up and to the left.
const FLAT_LIT: Record<Part, number> = { top: 0.8, left: 0.64, right: 0.4, flap: 0.5, tuck: 0.4 };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

type Props = {
  mode: Mode;
  /** Segment whose flap is open, -1 for none. */
  active: number;
  /** Last segment that has been opened so far. */
  reached: number;
  /** The empty strip in the masthead where the unfolded band lies. */
  band: RefObject<HTMLElement | null>;
  /** The area under the masthead: the folded crane hovers in it. */
  room: RefObject<HTMLElement | null>;
};

export function FoldCrane({ mode, active, reached, band, room }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const want = useRef({ mode, active, reached });

  useEffect(() => {
    want.current = { mode, active, reached };
  }, [mode, active, reached]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paper = [...svg.querySelectorAll<SVGPolygonElement>("[data-paper] polygon")];
    const shadow = [...svg.querySelectorAll<SVGPolygonElement>("[data-shadow] polygon")];
    const shadowGroup = svg.querySelector<SVGGElement>("[data-shadow]");

    // Which facet of the crane becomes which part of which segment: left to right, so the paper never crosses itself.
    const rest = shade(mesh(1, 0.35), REST.yaw, REST.pitch);
    const order = rest.map((f, i) => ({ i, x: (f.pts[0][0] + f.pts[1][0] + f.pts[2][0]) / 3 })).sort((a, b) => a.x - b.x);
    const slot: { cell: number; part: Part }[] = [];
    order.forEach(({ i }, n) => {
      slot[i] = n < 25 ? { cell: Math.floor(n / 5), part: PARTS[n % 5] } : { cell: 4, part: "tuck" };
    });

    let u = want.current.mode === "flat" ? 1 : 0; // 0 folded crane, 1 flat band
    const flaps = Array.from({ length: SEGMENTS }, () => 0);
    const lit: number[] = Array.from({ length: SEGMENTS }, (_, i) => (i <= want.current.reached ? 1 : 0));
    let flight = -1; // ms since the crane was whole again in "fly"
    let gone = false;
    let raf = 0;
    let last = 0;

    const step = (dt: number) => {
      const w = want.current;
      const anyOpen = flaps.some((f) => f > 0.02);
      for (let i = 0; i < SEGMENTS; i++) {
        const open = w.mode === "flat" && u >= 1 && w.active === i;
        const others = flaps.some((f, j) => j !== i && f > 0.05);
        if (open && !others) flaps[i] = Math.min(1, flaps[i] + dt / 460);
        if (!open) flaps[i] = Math.max(0, flaps[i] - dt / 340);
        lit[i] = clamp01(lit[i] + ((i <= w.reached ? 1 : -1) * dt) / 420);
      }
      if (w.mode === "flat") u = Math.min(1, u + dt / 940);
      else if (!anyOpen) u = Math.max(0, u - dt / 820);
      if (w.mode === "fly" && u <= 0) flight = flight < 0 ? 0 : flight + dt;
      if (w.mode !== "fly") {
        flight = -1;
        gone = false;
      }
    };

    const draw = (t: number) => {
      const roomBox = (room.current ?? svg).getBoundingClientRect();
      const bandBox = (band.current ?? svg).getBoundingClientRect();
      const sign = document.querySelector<HTMLElement>(".board__name");
      const signBox = sign && sign.offsetParent ? sign.getBoundingClientRect() : null;
      const s = t / 1000;

      // --- the folded crane: where it is, how big, which way it faces ---
      const home: Pt = [roomBox.left + roomBox.width / 2 - 6, roomBox.top + Math.min(roomBox.height * 0.42, 300)];
      const homeScale = Math.min(118, roomBox.width * 0.3);
      let [cx, cy] = home;
      let scale = homeScale;
      let yaw = REST.yaw + 0.15 * Math.sin(s * 0.55);
      let pitch = REST.pitch + 0.04 * Math.sin(s * 0.8 + 1);
      let wing = 0.35;
      let lift = 0.05 * Math.sin(s * 1.15);
      let shade01 = 1 - u * 2.5;
      if (u > 0 && flight < 0) {
        // unfolding: it rises towards the masthead, spreads its wings and tips flat before the facets let go
        const q = ease(clamp01(u * 1.6));
        cx = lerp(home[0], bandBox.left + bandBox.width / 2, q);
        cy = lerp(home[1], bandBox.bottom + scale * 0.75, q);
        wing = lerp(0.35, 1.2, q);
        pitch = lerp(pitch, 1.15, q);
        yaw = lerp(yaw, 0.12, q);
        lift *= 1 - q;
      }

      if (flight >= 0) {
        const toSign = !!signBox;
        const endScale = toSign ? 50 : 60;
        const end: Pt = toSign ? [signBox.right - 64, signBox.top + 9] : [roomBox.right + 130, roomBox.top - 260];
        const face = toSign ? Math.PI - 0.52 : 0.3;
        const a = ease(clamp01(flight / 520)); // spreads its wings and turns towards the event
        const b = ease(clamp01((flight - 520) / 300)); // gathers itself
        const c = clamp01((flight - 820) / (toSign ? 1500 : 1150)); // flies
        const d = clamp01((flight - 820 - (toSign ? 1500 : 1150)) / 500); // settles
        yaw = lerp(yaw, face, a);
        wing = lerp(0.35, 1, a) - 0.8 * b * (1 - Math.min(1, c * 8));
        if (c > 0) {
          const k = toSign ? ease(c) : c * c * (1.6 - 0.6 * c);
          const mid: Pt = toSign ? [lerp(home[0], end[0], 0.35), Math.min(home[1], end[1]) - 190] : [home[0] - 70, home[1] - 210];
          cx = (1 - k) * (1 - k) * home[0] + 2 * k * (1 - k) * mid[0] + k * k * end[0];
          cy = (1 - k) * (1 - k) * (home[1] + 14) + 2 * k * (1 - k) * mid[1] + k * k * end[1];
          scale = lerp(homeScale * 0.96, endScale, easeOut(c));
          const beat = Math.sin(c * Math.PI * 2 * (toSign ? 4.5 : 3.5) + 1.2);
          wing = lerp(lerp(0.2, 0.62 + 0.55 * beat, Math.min(1, c * 8)), 0.8, d);
          pitch = REST.pitch - 0.22 * Math.sin(Math.PI * c);
          lift = 0;
          shade01 = 0;
        } else {
          cy = home[1] + 14 * b;
          scale = homeScale * (1 - 0.04 * b);
          shade01 = 1 - b;
        }
        if (d >= 1 && !toSign) gone = true;
        if (d > 0 && toSign) lift = 0.012 * Math.sin(s * 1.15);
      }

      const faces = shade(mesh(1, wing), yaw, pitch);
      const flying = flight >= 0;

      // --- the flat band ---
      const gap = 0;
      const cw = (bandBox.width - gap * (SEGMENTS - 1)) / SEGMENTS;
      const top = bandBox.top;
      const bottom = bandBox.bottom;
      const half = bandBox.height / 2;

      const items = faces.map((f, i) => {
        const { cell, part } = slot[i];
        const x0 = bandBox.left + cell * (cw + gap);
        const x1 = x0 + cw;
        const mx = x0 + cw / 2;
        const my = top + half;
        const fl = ease(flaps[cell]);
        let flat: Pt[];
        let flatLit = FLAT_LIT[part];
        let z = 0;
        if (part === "top") flat = [[x0, top], [x1, top], [mx, my]];
        else if (part === "left") flat = [[x0, top], [x0, bottom], [mx, my]];
        else if (part === "right") flat = [[x1, top], [x1, bottom], [mx, my]];
        else if (part === "flap") {
          // hinged on the lower edge: closed it points up into the segment, open it hangs down over the panel
          flat = [[x0, bottom], [x1, bottom], [mx, bottom - half * Math.cos(Math.PI * fl)]];
          flatLit = lerp(0.5, 0.96, fl) + 0.1 * Math.sin(Math.PI * fl);
          z = 1;
        } else {
          flat = [[mx, my], [mx, my], [mx, my]];
          z = -1;
        }
        flatLit *= 0.4 + 0.6 * lit[cell];

        // the facets land one segment after the other, left to right
        const k = ease(clamp01(u * 1.7 - 0.3 - cell * 0.1));
        const pts = f.pts.map((p, j): Pt => {
          const x = cx + p[0] * scale;
          const y = cy - (p[1] + lift) * scale;
          return [lerp(x, flat[j][0], k), lerp(y, flat[j][1], k)];
        });
        return {
          pts,
          depth: lerp(f.depth, z * 10, k),
          fill: tone(lerp(f.lit, flatLit, k) + 0.14 * Math.sin(Math.PI * k)),
          shadow: f.shadow.map((p): Pt => [cx + p[0] * scale, cy - p[1] * scale]),
        };
      });

      const at = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
      items.forEach((it, i) => shadow[i]?.setAttribute("points", it.shadow.map(at).join(" ")));
      [...items]
        .sort((p, q) => p.depth - q.depth)
        .forEach((it, i) => {
          const el = paper[i];
          el.setAttribute("points", it.pts.map(at).join(" "));
          el.setAttribute("fill", it.fill);
          el.setAttribute("stroke", it.fill);
        });
      shadowGroup?.setAttribute("opacity", String(clamp01(shade01)));
      svg.style.visibility = gone ? "hidden" : "visible";
      svg.dataset.state = flying ? "flying" : u >= 1 ? "flat" : u <= 0 ? "crane" : "folding";
    };

    if (still) {
      // No motion: jump to the end of every move whenever something changes.
      const settle = () => {
        for (let i = 0; i < 12; i++) step(1000);
        draw(0);
      };
      settle();
      const t = setInterval(settle, 200);
      window.addEventListener("resize", settle);
      return () => {
        clearInterval(t);
        window.removeEventListener("resize", settle);
      };
    }

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      step(dt);
      draw(t);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [band, room]);

  return (
    <svg ref={svgRef} className="foldcrane" aria-hidden>
      <g data-shadow fill="#060607" stroke="#060607" strokeWidth={0.6}>
        {Array.from({ length: FACES }, (_, i) => (
          <polygon key={i} />
        ))}
      </g>
      <g data-paper strokeWidth={0.7} strokeLinejoin="round">
        {Array.from({ length: FACES }, (_, i) => (
          <polygon key={i} />
        ))}
      </g>
    </svg>
  );
}
