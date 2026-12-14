import { HIGH, LOW, MAP_H, MAP_W, STANDS, mid, sectorCentre, wedge } from "@/lib/catalog";

export type ArenaMapProps = {
  /** Sectors to light up. */
  on?: string[];
  /** Sectors to strike out as sold. */
  sold?: string[];
  /** Small seat dots in a sector (used inside the reveal). */
  seats?: { sector: string; count: number } | null;
  /** Hide the STAGE text (the reveal stands a pin there instead). */
  bareStage?: boolean;
  /** Makes sectors tappable: called with the sector id. */
  onPick?: (sector: string) => void;
};

/** The flat arena: 5 lower stands (A–E), 5 upper (F–J), 2 floor blocks (P1 front, P2 behind the mixer). */
export function ArenaMap({ on = [], sold = [], seats, bareStage, onPick }: ArenaMapProps) {
  const isOn = (id: string) => on.includes(id);
  const isSold = (id: string) => sold.includes(id) && !isOn(id);
  const cls = (id: string, extra = "") =>
    ["seatmap__sector", extra, isOn(id) ? "is-on" : "", isSold(id) ? "is-sold" : ""].filter(Boolean).join(" ");
  const label = (id: string) =>
    ["seatmap__label", isOn(id) ? "seatmap__label--on" : "", isSold(id) ? "seatmap__label--sold" : ""].filter(Boolean).join(" ");
  const lit = on.filter(Boolean);
  const pick = (id: string) =>
    onPick
      ? {
          role: "button" as const,
          tabIndex: 0,
          "aria-label": `Sector ${id}`,
          style: { cursor: "pointer" },
          onClick: () => onPick(id),
          onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && onPick(id),
        }
      : {};

  return (
    <svg
      className="seatmap"
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      preserveAspectRatio="none"
      role={onPick ? "group" : "img"}
      aria-label={`Arena map${lit.length ? `, ${lit.join(", ")} highlighted` : ""}${sold.length ? `, ${sold.join(", ")} sold out` : ""}`}
    >
      <defs>
        <pattern id="crane-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect className="seatmap__hatch-ground" width="5" height="5" />
          <line className="seatmap__hatch" x1="0" y1="0" x2="0" y2="5" />
        </pattern>
      </defs>
      <path className="seatmap__mark" d="M6 14V6h8M286 6h8v8M294 256v8h-8M14 264H6v-8" />
      {STANDS.map((id, k) => (
        <path key={id} className={cls(id)} d={wedge(k % 5, ...(k < 5 ? LOW : HIGH))} {...pick(id)} />
      ))}
      <rect className={cls("P1", "seatmap__sector--floor")} x="112" y="50" width="76" height="46" {...pick("P1")} />
      <rect className={cls("P2", "seatmap__sector--floor")} x="112" y="104" width="76" height="40" {...pick("P2")} />
      <rect className="seatmap__stage" x="96" y="10" width="108" height="24" />
      {bareStage ? null : (
        <text className="seatmap__label seatmap__label--stage" x="150" y="22">
          STAGE
        </text>
      )}
      {STANDS.map((id, k) => {
        const p = mid(k % 5, k < 5 ? LOW : HIGH);
        return (
          <text key={id} className={label(id)} x={p.x} y={p.y}>
            {id}
          </text>
        );
      })}
      <text className={label("P1")} x="150" y="73">
        Floor A
      </text>
      <text className={label("P2")} x="150" y="124">
        Floor B
      </text>
      {seats
        ? seatDots(seats.sector, seats.count).map((p, i) => <circle key={i} className="seatmap__seat" cx={p.x} cy={p.y} r="3.2" />)
        : null}
    </svg>
  );
}

/** Where the held seats sit, in map units: side by side around the sector centre, just below its label. */
export function seatDots(sector: string, count: number, gap = 9) {
  const c = sectorCentre(sector);
  const n = Math.max(1, Math.min(6, count));
  return Array.from({ length: n }, (_, i) => ({ x: c.x + (i - (n - 1) / 2) * gap, y: c.y + 11 }));
}
