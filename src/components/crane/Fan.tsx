"use client";

import type { CSSProperties } from "react";

import { rayY, spans, wedgePath, type Geo } from "./geometry";

export type FanItem = {
  name: string;
  /** What was decided there, once it is folded in. */
  note?: string;
  /** Has an answer inside: tapping it opens the facet again. */
  ready: boolean;
};

/**
 * The closed facets of the crane: wedges of paper that share the apex under the open facet.
 * Folded ones stack to the left, the ones still to come wait on the right; with open = null
 * the fan closes into even pleats (start and end of the visit).
 */
export function Fan({ g, items, open, onPick }: { g: Geo; items: FanItem[]; open: number | null; onPick: (i: number) => void }) {
  const layout = spans(items.length, open, g.theta);
  return (
    <div className="fan" data-even={open === null || undefined}>
      {layout.map((s, i) => {
        const mid = (s.a0 + s.a1) / 2;
        // The half further from the open facet is in shade; the edge next to it catches its cut shadow.
        const shade = s.side < 0 ? [s.p0, mid] : s.side > 0 ? [mid, s.p1] : [s.a1, s.a1];
        const cast = s.side < 0 ? [s.a1 - 2.4, s.a1] : s.side > 0 ? [s.a0, s.a0 + 2.4] : null;
        const tappable = items[i].ready && s.kind !== "open" && s.kind !== "even";
        return (
          <button
            key={i}
            type="button"
            className="wedge"
            data-kind={s.kind}
            style={{ clipPath: wedgePath(g, s.p0, s.p1), "--paper": `var(--paper-${i + 1})`, "--paper-shade": `var(--paper-${i + 1}-shade)`, zIndex: 10 - Math.abs(i - (open ?? 0)) } as CSSProperties}
            disabled={!tappable}
            tabIndex={tappable ? 0 : -1}
            aria-label={`Fold ${i + 1}, ${items[i].name}${items[i].note ? `: ${items[i].note}` : ""}`}
            onClick={() => onPick(i)}
          >
            <i className="wedge__shade" style={{ clipPath: wedgePath(g, shade[0], shade[1]) }} />
            {cast ? <i className="wedge__cast" style={{ clipPath: wedgePath(g, cast[0], cast[1]) }} /> : null}
          </button>
        );
      })}
      {layout.map((s, i) => {
        const it = items[i];
        const style: CSSProperties = { "--on": `var(--on-paper-${i + 1})` } as CSSProperties;
        if (s.kind === "big") {
          style.top = Math.min(g.ht - 8, rayY(g, s.a0 < 0 ? s.a0 : s.a1, 16) - 6);
          style[s.side < 0 ? "left" : "right"] = 16;
        } else if (s.kind === "sliver") {
          style.top = rayY(g, (s.a0 + s.a1) / 2, 12);
          style[s.side < 0 ? "left" : "right"] = 10;
        } else {
          const r = ((s.a0 + s.a1) / 2) * (Math.PI / 180);
          const d = Math.min(150, g.W * 0.36);
          style.top = g.ht - d * Math.cos(r);
          style.left = g.W / 2 + d * Math.sin(r);
        }
        return (
          <span key={i} className="wedge-label" data-kind={s.kind} data-side={s.side} data-ready={it.ready || undefined} style={style} aria-hidden>
            <b>{i + 1}</b>
            <span>{it.note ?? it.name}</span>
          </span>
        );
      })}
    </div>
  );
}
