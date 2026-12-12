/**
 * The one invented event and its ticket types. Shared by the fake backend
 * (sim.ts) and the client components, so it holds no state.
 */

export type TicketType = {
  id: string;
  name: string;
  /** Where it is, in plain words. */
  where: string;
  /** What you see from there. */
  view: string;
  covered: boolean;
  seated: boolean;
  /** Price per person, euros. */
  price: number;
  /** Sector ids on the arena map: A–E lower ring, F–J upper ring, P1/P2 floor. */
  sectors: string[];
  accessible: boolean;
  nearExit: boolean;
  /** Row label used when seats are held. */
  row: string;
};

export const TICKET_TYPES: TicketType[] = [
  { id: "gold", name: "Tribuna Gold", where: "Sector C, rows 4–12", view: "Head-on", covered: true, seated: true, price: 89, sectors: ["C"], accessible: false, nearExit: false, row: "6" },
  { id: "laterale", name: "Tribuna Laterale", where: "Sector E, side stand", view: "From the side", covered: true, seated: true, price: 59, sectors: ["E"], accessible: false, nearExit: false, row: "7" },
  { id: "parterre-b", name: "Parterre B", where: "Standing, behind the mixer", view: "Fair", covered: false, seated: false, price: 69, sectors: ["P2"], accessible: false, nearExit: false, row: "—" },
  { id: "parterre-a", name: "Parterre A", where: "Standing, front of the stage", view: "Close-up", covered: false, seated: false, price: 99, sectors: ["P1"], accessible: false, nearExit: false, row: "—" },
  { id: "anello", name: "Anello Superiore", where: "Upper ring, sectors F–J", view: "Far, whole stage", covered: true, seated: true, price: 39, sectors: ["F", "G", "H", "I", "J"], accessible: false, nearExit: false, row: "18" },
  { id: "pedana", name: "Pedana Accessibile", where: "Sector D platform, step-free, next to exit 3", view: "Angled, clear", covered: true, seated: true, price: 59, sectors: ["D"], accessible: true, nearExit: true, row: "P" },
];

export const typeById = (id: unknown) => TICKET_TYPES.find((t) => t.id === id);

/**
 * "2 adults" → 2, "+ child" → 1, "+ grandma" → 1, 3 → 3, ["2 adults", "+ child"] → 3.
 * Anything without a number counts as one person.
 */
export function partySize(party: unknown): number {
  if (typeof party === "number" && Number.isFinite(party)) return Math.max(1, Math.round(party));
  const list = Array.isArray(party) ? party : typeof party === "string" ? party.split(/[,;]| and /) : [];
  let n = 0;
  for (const raw of list) {
    const s = String(raw).trim().toLowerCase();
    if (!s) continue;
    const words: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
    const digit = s.match(/\d+/);
    const word = Object.keys(words).find((w) => new RegExp(`\\b${w}\\b`).test(s));
    n += digit ? Number(digit[0]) : word ? words[word] : 1;
  }
  return Math.max(1, n || 2);
}

/** Needs implied by who is coming: a wheelchair or a grandma who walks little. */
export function impliedNeeds(party: unknown): string[] {
  const text = (Array.isArray(party) ? party.join(" ") : String(party ?? "")).toLowerCase();
  return /wheelchair|grandma|grandpa|nonna|nonno|step-free|walk/.test(text) ? ["step-free", "near exit"] : [];
}

/* ---- Arena geometry, shared by the flat map and the reveal pins ---- */
export const MAP_W = 300;
export const MAP_H = 270;
const CX = 150, CY = 96;
export const LOW: [[number, number], [number, number]] = [[60, 74], [97, 110]];
export const HIGH: [[number, number], [number, number]] = [[102, 115], [140, 152]];
export const STANDS = "ABCDEFGHIJ".split("");

const at = (rx: number, ry: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(CX + rx * Math.cos(a)).toFixed(1)} ${(CY + ry * Math.sin(a)).toFixed(1)}`;
};
/** A wedge of the horseshoe between two ellipses. Index 0 is on the left of the stage, 4 on the right. */
export function wedge(i: number, inner: [number, number], outer: [number, number]) {
  const a0 = 205 - (i + 1) * 46 + 1.2, a1 = 205 - i * 46 - 1.2;
  return `M${at(outer[0], outer[1], a0)} A${outer[0]} ${outer[1]} 0 0 1 ${at(outer[0], outer[1], a1)} L${at(inner[0], inner[1], a1)} A${inner[0]} ${inner[1]} 0 0 0 ${at(inner[0], inner[1], a0)}Z`;
}
export function mid(i: number, ring: typeof LOW) {
  const a = ((205 - (i + 0.5) * 46) * Math.PI) / 180;
  const rx = (ring[0][0] + ring[1][0]) / 2, ry = (ring[0][1] + ring[1][1]) / 2;
  return { x: Math.round(CX + rx * Math.cos(a)), y: Math.round(CY + ry * Math.sin(a)) };
}
/** Centre of a sector in map units. */
export function sectorCentre(id: string) {
  if (id === "P1") return { x: 150, y: 73 };
  if (id === "P2") return { x: 150, y: 124 };
  const k = STANDS.indexOf(id);
  if (k < 0) return { x: 150, y: 130 };
  return mid(k % 5, k < 5 ? LOW : HIGH);
}
