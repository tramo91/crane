"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type TicketStubProps = {
  event: string;
  n: number;
  ahead: number;
  eta: number;
  date?: string | null;
};

const fmt = new Intl.NumberFormat("en-US");

/** Counts smoothly from the previous value to the new one when the Query refreshes. */
function useRolling(value: number, ms = 900) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const v = Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3)));
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

export function TicketStub({ event, n, ahead, eta, date }: TicketStubProps) {
  const shownN = useRolling(Number(n) || 0);
  const shownAhead = useRolling(Number(ahead) || 0);
  const turn = Number(ahead) <= 0;

  const total = Math.max(1, (Number(n) || 1) - 1);
  const done = Math.max(0, Math.min(1, 1 - (Number(ahead) || 0) / total));

  return (
    <div className="stub" data-turn={turn || undefined}>
      <div className="stub__body">
        <div className="stub__event">
          <span>{event}</span>
          {date ? <span className="stub__date">{date}</span> : null}
        </div>
        <div className="stub__label">
          <span>Your place in line</span>
          <span className="stub__live">Live</span>
        </div>
        <div className="stub__number" aria-live="polite">
          <span className="stub__no">No.</span>
          {fmt.format(shownN)}
        </div>
        <div className="stub__track" style={{ "--done": `${(done * 100).toFixed(1)}%` } as CSSProperties} aria-hidden />
        <div className="stub__meta">
          {turn ? (
            <strong className="stub__turn">It&apos;s your turn</strong>
          ) : (
            <>
              <span className="stub__cell">
                <b>{fmt.format(shownAhead)}</b> ahead of you
              </span>
              <span className="stub__cell stub__eta">
                <b>~{Math.max(1, Number(eta) || 1)} min</b> est. wait
              </span>
            </>
          )}
        </div>
      </div>
      <div className="stub__perforation" aria-hidden />
      <div className="stub__tab" aria-hidden>
        <span className="stub__bars" />
        <span className="stub__code">queue · admit one</span>
      </div>
    </div>
  );
}
