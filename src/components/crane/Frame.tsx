import type { ReactNode } from "react";

import { PaperCrane } from "./PaperCrane";

const FACTS = [
  ["Event", "Festival Lumen"],
  ["Venue", "Arena Dorsale"],
  ["Date", "Sat 14 June"],
  ["Sectors", "12"],
] as const;

/** Page shell: signage column on desktop, the phone with its masthead, then the feed. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="stage">
      <aside className="board" aria-hidden>
        <p className="board__kicker">Queue assistant</p>
        <p className="board__name">Crane</p>
        <p className="board__line">Your wish, folded while you wait.</p>
        <dl className="board__facts">
          {FACTS.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="board__foot">Built with OpenUI</p>
      </aside>

      <div className="phone">
        <header className="mast">
          <div className="mast__text">
            <span className="brand">Crane</span>
            <span className="mast__event">
              Festival Lumen
              <br />
              Arena Dorsale
            </span>
          </div>
          <div className="mast__crane">
            <PaperCrane />
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
