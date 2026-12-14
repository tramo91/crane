import { Bricolage_Grotesque, Cormorant_Garamond, Jost, Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";
import { notFound } from "next/navigation";
import React from "react";

import { DownScene, K } from "./Down";
import { FinalA, FinalB, FinalC } from "./Final";
import { Phone } from "./parts";
import { A, C } from "./themes";
import { UpScene } from "./Up";

const mincho = Shippori_Mincho({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--f-mincho" });
const zen = Zen_Kaku_Gothic_New({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--f-zen" });
const brico = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-brico" });
const corm = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--f-corm" });
const jost = Jost({ subsets: ["latin"], variable: "--f-jost" });

type Dir = {
  key: "A" | "B" | "C"; name: string; line: string; bg: string; ink: string; soft: string; bezel: string;
  serif: string; sans: string; type: string; swatches: string[]; stills: [React.ReactNode, React.ReactNode, React.ReactNode];
};
const DIRS: Dir[] = [
  { key: "A", name: "Sumi", line: "Washi paper, sumi ink, one vermilion seal. An origami diagram you can tap.", bg: "#d3ccbc", ink: "#1b1915", soft: "#5d564a", bezel: "#15130f",
    serif: A.serif, sans: A.sans, type: "Shippori Mincho · Zen Kaku Gothic New", swatches: ["#f8f4ea", "#e4dccb", "#c5baa3", "#1b1915", "#c9381f"],
    stills: [<UpScene key={1} t={A} step={1} />, <UpScene key={2} t={A} step={2} />, <FinalA key={3} />] },
  { key: "B", name: "Kami", line: "A pack of real origami paper: colour outside, white inside, hard cut shadows.", bg: "#e6e1d6", ink: K.ink, soft: K.soft, bezel: "#14161c",
    serif: K.sans, sans: K.sans, type: "Bricolage Grotesque", swatches: [K.inside, K.teal, K.saffron, K.indigo, K.coral],
    stills: [<DownScene key={1} step={1} />, <DownScene key={2} step={2} />, <FinalB key={3} />] },
  { key: "C", name: "Yoru", line: "Night-indigo paper backed with flat gold foil, one lantern-orange light.", bg: "#0b0d1b", ink: "#f1e8d4", soft: "#a79f8e", bezel: "#05060d",
    serif: C.serif, sans: C.sans, type: "Cormorant Garamond · Jost", swatches: ["#10132a", "#1b2142", "#232a52", "#c2a467", "#f0703a"],
    stills: [<UpScene key={1} t={C} step={1} />, <UpScene key={2} t={C} step={2} />, <FinalC key={3} />] },
];
const CAPS = ["1 · The facet opens on the arena", "2 · Next facet: who is coming", "3 · Folded, sent to the event"];

function Board({ d }: { d: Dir }) {
  return (
    <div style={{ width: 1600, height: 1000, background: d.bg, color: d.ink, display: "flex", alignItems: "center", padding: "0 56px", gap: 44, boxSizing: "border-box", fontFamily: d.sans }}>
      <div style={{ width: 290, flex: "none" }}>
        <div style={{ fontSize: 12, letterSpacing: "0.2em", fontWeight: 700, color: d.soft }}>CRANE · DIRECTION {d.key}</div>
        <div style={{ fontFamily: d.serif, fontSize: 92, fontWeight: 600, lineHeight: 1, margin: "18px 0 20px", letterSpacing: "-0.01em" }}>{d.name}</div>
        <div style={{ fontSize: 17, lineHeight: 1.45, fontWeight: 500 }}>{d.line}</div>
        <div style={{ display: "flex", gap: 0, marginTop: 34 }}>
          {d.swatches.map((c) => <div key={c} style={{ width: 46, height: 46, background: c, boxShadow: `0 0 0 1px ${d.soft}55` }} />)}
        </div>
        <div style={{ fontSize: 12.5, marginTop: 16, color: d.soft, fontWeight: 500 }}>{d.type}</div>
      </div>
      <Phone bezel={d.bezel}>{d.stills[0]}</Phone>
      {[1, 2].map((i) => (
        <div key={i} style={{ flex: "none" }}>
          <Phone scale={0.72} bezel={d.bezel}>{d.stills[i]}</Phone>
          <div style={{ fontSize: 12.5, marginTop: 16, color: d.soft, fontWeight: 500 }}>{CAPS[i]}</div>
        </div>
      ))}
    </div>
  );
}

/** Dev-only: three art directions for "the page lives inside the crane". /directions?d=A|B|C|all */
export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { d = "all" } = await searchParams;
  const one = DIRS.find((x) => x.key === d.toUpperCase());
  return (
    <div className={`${mincho.variable} ${zen.variable} ${brico.variable} ${corm.variable} ${jost.variable}`} style={{ position: "fixed", inset: 0, width: 1600, height: 1000, overflow: "hidden", zIndex: 10 }}>
      {one ? <Board d={one} /> : (
        <div style={{ width: 1600, height: 1000, background: "#d9d4c8", display: "flex", alignItems: "center", justifyContent: "center", gap: 84 }}>
          {DIRS.map((x) => (
            <div key={x.key} style={{ position: "relative" }}>
              <Phone bezel={x.bezel}>{x.stills[0]}</Phone>
              <div style={{ position: "absolute", top: -38, left: 8, fontFamily: x.sans, fontSize: 13, fontWeight: 700, letterSpacing: "0.16em", color: "#2a2620" }}>{x.key} · {x.name.toUpperCase()}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
