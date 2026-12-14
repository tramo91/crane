import type { UpTheme } from "./Up";

export const A: UpTheme = {
  id: "A", mirror: false, style: "ink",
  bg: "#e4dccb",
  pleats: ["#d6ccb6", "#c6bba3", "#dad1bc", "#bbaf96"],
  pleatInk: "#2a2620", headInk: "#1b1915",
  flap: "#efe8d9", flapInk: "#1b1915", flapSoft: "#5d564a",
  inside: "#f8f4ea", ink: "#1b1915", soft: "#5d564a", line: "#1b1915",
  accent: "#c9381f", onAccent: "#f8f4ea",
  stage: "#1b1915", onStage: "#f8f4ea",
  btn: "#1b1915", onBtn: "#f8f4ea",
  edgeLight: "#fbf8f0", edgeDark: "#8d8472",
  shadow: 0.16,
  grain: [0.28, 0.22, 0.14], grainK: 1.3,
  fibreA: "#8f8468", fibreB: "#fffdf6",
  serif: "var(--f-mincho), serif", sans: "var(--f-zen), sans-serif",
};

export const C: UpTheme = {
  id: "C", mirror: true, style: "foil",
  bg: "#1b2142",
  pleats: ["#232a52", "#191e3d", "#20264b", "#161a36"],
  pleatInk: "#d9c08a", headInk: "#e6d3a4",
  flap: "#c2a467", flapInk: "#141831", flapSoft: "#3a3520",
  inside: "#10132a", ink: "#f1e8d4", soft: "#a79f8e", line: "#c9ab6c",
  accent: "#f0703a", onAccent: "#10132a",
  stage: "#c9ab6c", onStage: "#10132a",
  btn: "#f0703a", onBtn: "#10132a",
  edgeLight: "#c9ab6c", edgeDark: "#0a0c1c",
  shadow: 0.42,
  grain: [0.75, 0.75, 0.95], grainK: 0.5,
  fibreA: "#3a4272", fibreB: "#c9ab6c",
  serif: "var(--f-corm), serif", sans: "var(--f-jost), sans-serif",
};
