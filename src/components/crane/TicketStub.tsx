"use client";

import { useEffect, useRef, useState } from "react";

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

  return (
    <div className="stub" data-turn={turn || undefined}>
      <div className="stub__body">
        <div className="stub__event">
          <span>{event}</span>
          {date ? <span className="stub__date">{date}</span> : null}
        </div>
        <div className="stub__label">Your place in line</div>
        <div className="stub__number" aria-live="polite">
          <span className="stub__no">No.</span>
          {fmt.format(shownN)}
        </div>
        <div className="stub__meta">
          {turn ? (
            <strong>It&apos;s your turn</strong>
          ) : (
            <>
              <span>{fmt.format(shownAhead)} ahead of you</span>
              <span className="stub__eta">~{Math.max(1, Number(eta) || 1)} min</span>
            </>
          )}
        </div>
      </div>
      <div className="stub__perforation" aria-hidden />
      <div className="stub__tab" aria-hidden>
        <span>queue</span>
      </div>
    </div>
  );
}
