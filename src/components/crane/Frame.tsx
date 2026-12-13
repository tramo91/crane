import type { ReactNode } from "react";

import { PaperCrane } from "./PaperCrane";

const FACTS = [
  ["Event", "Festival Lumen"],
  ["Venue", "Arena Dorsale"],
  ["Date", "Sat 14 June"],
  ["Sectors", "12"],
] as const;

type FrameProps = {
  children: ReactNode;
  /** Folds of the crane, 0..5: one more for every answer that has arrived. */
  craneStage?: number;
  /** Dev preview: the phone grows with its content instead of scrolling. */
  long?: boolean;
};

/** The desktop signage column. */
export function Board() {
  return (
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
  );
}

/** Page shell: signage column on desktop, the phone with its masthead, then the feed. */
export function Frame({ children, craneStage = 0, long }: FrameProps) {
  const stage = Math.max(0, Math.min(5, Math.round(craneStage)));
  return (
    <main className="stage">
      <Board />

      <div className={long ? "phone phone--long" : "phone"}>
        <header className="mast">
          <div className="mast__text">
            <span className="brand">Crane</span>
            <span className="mast__event">
              Festival Lumen
              <br />
              Arena Dorsale
            </span>
            <span className="pips" role="img" aria-label={`Your wish: fold ${stage} of 5`}>
              {[1, 2, 3, 4, 5].map((i) => (
                <i key={i} className="pip" data-on={i <= stage || undefined} />
              ))}
              <span className="pips__count">Fold {stage}/5</span>
            </span>
          </div>
          <div className="mast__crane">
            <PaperCrane stage={stage} />
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
