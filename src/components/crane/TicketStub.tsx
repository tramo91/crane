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
      <div className="stub__roll" aria-hidden />
      <div className="stub__paper">
        <div className="stub__sheet">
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
                <strong className="stub__turn">It&apos;s your turn</strong>
              ) : (
                <>
                  <span>{fmt.format(shownAhead)} ahead of you</span>
                  <span className="stub__eta">~{Math.max(1, Number(eta) || 1)} min</span>
                </>
              )}
            </div>
            <div className="stub__track" style={{ "--done": `${(done * 100).toFixed(1)}%` } as CSSProperties} aria-hidden />
          </div>
          <div className="stub__tab" aria-hidden>
            <span className="stub__tab-text">ADMIT ONE</span>
            <span className="stub__seal">
              <svg viewBox="0 0 24 24">
                <polygon points="3,7 11,13 9,17" fill="#cf2f55" />
                <polygon points="11,13 21,5 14,17 9,17" fill="#df4b6d" />
                <polygon points="11,13 12,3 15,11" fill="#a31d41" />
                <polygon points="21,5 23,8 19.5,7.5" fill="#a31d41" />
                <polygon points="9,17 14,17 11.5,21" fill="#a31d41" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
