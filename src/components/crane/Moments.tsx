"use client";

/**
 * The views behind Crane's generated components. library.tsx wires them to
 * OpenUI Lang; markup follows the class list at the top of globals.css.
 */
import { useIsQueryLoading, useStateField, useTriggerAction, type ActionPlan } from "@openuidev/react-lang";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

import { ArenaMap, seatDots } from "@/components/crane/ArenaMap";
import { MAP_H, MAP_W, TICKET_TYPES, typeById, type TicketType } from "@/lib/catalog";
import { turnClock } from "@/lib/turn-clock";

type Action = ActionPlan | { type?: string; params?: Record<string, unknown> } | null | undefined;

/* ---------------------------------------------------------------- helpers */

const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);
const asNumber = (v: unknown, fallback: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const onEnter = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
};

type Row = Partial<TicketType> & { id: string; status?: string; left?: number };
/** Rows from a Query, completed with the catalog so the view works even with partial data. */
function rowsOf(types: unknown): Row[] {
  if (!Array.isArray(types)) return [];
  return types
    .map((r) => {
      const raw = (typeof r === "string" ? { id: r } : r) as Row | null;
      if (!raw || typeof raw.id !== "string") return null;
      return { ...(typeById(raw.id) ?? {}), ...raw } as Row;
    })
    .filter((r): r is Row => !!r);
}
function statusMap(inventory: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of Array.isArray(inventory) ? inventory : []) {
    if (r && typeof r === "object" && "id" in r) out[String((r as Row).id)] = String((r as Row).status ?? "");
  }
  return out;
}
const euro = (n: unknown) => `€${Math.round(asNumber(n, 0))}`;

/* ---------------------------------------------------------------- moment 2 */

export function PartyPickerView({ name, value, options }: { name: string; value?: unknown; options?: string[] | null }) {
  const field = useStateField(name, value);
  const picked = asList(field.value);
  const all = Array.from(new Set([...(options ?? []), ...picked]));
  return (
    <div className="field">
      <div className="field__label">Who&apos;s coming</div>
      <div className="chips" role="group" aria-label="Who's coming">
        {all.map((p) => (
          <button
            key={p}
            type="button"
            className={p.trim().startsWith("+") ? "chip chip--add" : "chip"}
            aria-pressed={picked.includes(p)}
            onClick={() => field.setValue(toggle(picked, p))}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

export function BudgetRangeView({ name, value, min, max }: { name: string; value?: unknown; min: number; max: number }) {
  const field = useStateField(name, value);
  const lo = asNumber(min, 30);
  const hi = Math.max(lo + 10, asNumber(max, 150));
  const v = Math.min(hi, Math.max(lo, asNumber(field.value, Math.round((lo + hi) / 2))));
  return (
    <div className="field">
      <div className="field__label">Budget per person</div>
      <div className="range" style={{ "--fill": `${(((v - lo) / (hi - lo)) * 100).toFixed(1)}%` } as CSSProperties}>
        <div className="range__value">
          <small>up to</small>€{v}
        </div>
        <input
          type="range"
          min={lo}
          max={hi}
          step={5}
          value={v}
          onChange={(e) => field.setValue(Number(e.target.value))}
          aria-label="Budget per person"
        />
        <div className="range__scale">
          <span>€{lo}</span>
          <span>€{hi}</span>
        </div>
      </div>
    </div>
  );
}

export function PriorityRankView({ name, value, options }: { name: string; value?: unknown; options?: string[] | null }) {
  const field = useStateField(name, value);
  const order = asList(field.value);
  const all = Array.from(new Set([...(options ?? []), ...order]));
  return (
    <div className="field">
      <div className="field__label">
        What matters most <span className="field__hint">tap in order</span>
      </div>
      <div className="rank" role="group" aria-label="What matters most, tap in order">
        {all.map((p) => {
          const k = order.indexOf(p);
          return (
            <button key={p} type="button" className="chip" aria-pressed={k >= 0} onClick={() => field.setValue(toggle(order, p))}>
              <span className="rank__badge">{k >= 0 ? k + 1 : null}</span>
              {p}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ButtonView({ label, action, variant }: { label: string; action?: Action; variant?: string | null }) {
  const trigger = useTriggerAction();
  const [busy, setBusy] = useState(false);
  const click = async () => {
    setBusy(true);
    try {
      await trigger(label, undefined, action ?? undefined);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="actions">
      <button type="button" className={variant === "quiet" ? "btn-quiet" : "btn-primary"} disabled={busy} onClick={click}>
        {label}
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- moment 3 */

export function TicketDecoderView({ types, value }: { types?: unknown; value?: unknown }) {
  const field = useStateField("decoder", value);
  const loading = useIsQueryLoading();
  const rows = rowsOf(types);
  const selected = rows.find((r) => r.id === field.value) ?? rows[0];
  const soldSectors = rows.filter((r) => r.status === "sold").flatMap((r) => r.sectors ?? []);

  return (
    <>
      <ArenaMap
        on={selected?.sectors ?? []}
        sold={soldSectors}
        onPick={(sector) => {
          const hit = rows.find((r) => (r.sectors ?? []).includes(sector) && r.status !== "sold");
          if (hit) field.setValue(hit.id);
        }}
      />
      <div className="field">
        <div className="field__label">
          Ticket types <span className="field__hint">tap the map or a row</span>
        </div>
        {rows.length ? (
          <table className="decoder">
            <thead>
              <tr>
                <th>Type</th>
                <th>View</th>
                <th>Each</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  aria-selected={selected?.id === r.id}
                  tabIndex={0}
                  style={{ cursor: "pointer" }}
                  onClick={() => field.setValue(r.id)}
                  onKeyDown={onEnter(() => field.setValue(r.id))}
                >
                  <td>
                    <strong>{r.name ?? r.id}</strong>
                    <small>
                      {r.where}
                      {r.status === "sold" ? " · sold out" : r.status === "few" ? ` · only ${r.left} left` : ""}
                    </small>
                  </td>
                  <td>
                    {r.view}
                    {r.covered ? <small>Covered</small> : r.seated === false ? <small>Standing</small> : null}
                  </td>
                  <td className="decoder__price">{r.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="say say--note">{loading ? "Unfolding the ticket types…" : "Nothing fits these filters. Try a higher budget."}</p>
        )}
      </div>
    </>
  );
}

export function SeatMapView({ highlight, sold }: { highlight?: string[] | null; sold?: string[] | null }) {
  return <ArenaMap on={asList(highlight)} sold={asList(sold)} />;
}

/* ---------------------------------------------------------------- moment 4 */

export function FallbackLadderView({
  name,
  value,
  types,
  inventory,
}: {
  name: string;
  value?: unknown;
  types?: unknown;
  inventory?: unknown;
}) {
  const field = useStateField(name, value);
  const plan = asList(field.value).filter((id) => typeById(id)).slice(0, 3);
  const known = rowsOf(types);
  const info = (id: string): Row => known.find((r) => r.id === id) ?? (typeById(id) as Row);
  const status = { ...Object.fromEntries(known.map((r) => [r.id, r.status ?? ""])), ...statusMap(inventory) };
  const firstOk = plan.find((id) => status[id] !== "sold");
  const others = (known.length ? known : (TICKET_TYPES as Row[])).filter((r) => !plan.includes(r.id) && status[r.id] !== "sold");

  const moveUp = (i: number) => {
    const next = [...plan];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    field.setValue(next);
  };
  const add = (id: string) => field.setValue(plan.length >= 3 ? [...plan.slice(0, 2), id] : [...plan, id]);
  const remove = (id: string) => field.setValue(plan.filter((x) => x !== id));

  return (
    <>
      <ol className="ladder" aria-label="Your plan, A first">
        {plan.map((id, i) => {
          const t = info(id);
          const sold = status[id] === "sold";
          const state = sold ? "sold" : id === firstOk ? "on" : undefined;
          return (
            <li key={id} className="ladder__step" data-state={state}>
              <span className="ladder__badge">{"ABC"[i]}</span>
              <div className="ladder__body">
                <strong>{t.name}</strong>
                <span>
                  {t.where} · {euro(t.price)} each
                </span>
                <span style={{ display: "flex", gap: 14 }}>
                  {i > 0 ? (
                    <button type="button" className="btn-quiet" style={{ minHeight: 30, padding: "2px 0" }} onClick={() => moveUp(i)}>
                      Move up
                    </button>
                  ) : null}
                  {plan.length > 1 ? (
                    <button type="button" className="btn-quiet" style={{ minHeight: 30, padding: "2px 0" }} onClick={() => remove(id)}>
                      Remove
                    </button>
                  ) : null}
                </span>
              </div>
              {sold ? <span className="ladder__tag">sold out</span> : state === "on" ? <span className="ladder__tag">first try</span> : status[id] === "few" ? <span className="ladder__tag">few left</span> : null}
            </li>
          );
        })}
      </ol>
      {others.length ? (
        <div className="field">
          <div className="field__label">
            Swap in <span className="field__hint">{plan.length >= 3 ? "replaces C" : "adds a step"}</span>
          </div>
          <div className="chips" role="group" aria-label="Other ticket types">
            {others.map((r) => (
              <button key={r.id} type="button" className="chip chip--add" aria-pressed={false} onClick={() => add(r.id)}>
                + {r.name} · {euro(r.price)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------------- returning user */

type WishShape = {
  party?: unknown;
  budget?: unknown;
  priorities?: unknown;
  plan?: unknown;
  planNames?: unknown;
  ifNone?: unknown;
  needs?: unknown;
};

export function WishCardView({ wish }: { wish?: unknown }) {
  const loading = useIsQueryLoading();
  const w = (wish && typeof wish === "object" ? wish : null) as WishShape | null;
  if (!w) {
    return <p className="say say--note">{loading ? "Opening your saved wish…" : "No saved wish yet. Tell me what you'd like."}</p>;
  }
  const party = asList(w.party);
  const needs = asList(w.needs);
  const priorities = asList(w.priorities);
  const plan = asList(w.plan).filter((id) => typeById(id));
  const budget = asNumber(w.budget, 0);
  return (
    <div className="field">
      <div className="field__label">
        Saved for the next drop <span className="field__hint">kept on this phone</span>
      </div>
      <div className="chips" aria-label="Who and how much">
        {party.map((p) => (
          <span key={p} className="chip" aria-pressed="true">
            {p}
          </span>
        ))}
        {budget ? <span className="chip">up to €{budget} each</span> : null}
        {needs.map((n) => (
          <span key={n} className="chip">
            {n}
          </span>
        ))}
      </div>
      {priorities.length ? (
        <div className="rank" aria-label="What matters most">
          {priorities.map((p, i) => (
            <span key={p} className="chip" aria-pressed="true">
              <span className="rank__badge">{i + 1}</span>
              {p}
            </span>
          ))}
        </div>
      ) : null}
      {plan.length ? (
        <ol className="ladder" aria-label="Saved plan">
          {plan.map((id, i) => {
            const t = typeById(id)!;
            return (
              <li key={id} className="ladder__step">
                <span className="ladder__badge">{"ABC"[i]}</span>
                <div className="ladder__body">
                  <strong>{t.name}</strong>
                  <span>
                    {t.where} · {euro(t.price)}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- moment 5 */

type Step = { letter?: string; typeId?: string; name?: string; status?: string };
type HeldShape = {
  typeId: string;
  name?: string;
  sector?: string;
  row?: string;
  seats?: number[];
  each?: number;
  total?: number;
  heldUntil?: number;
};
const HOLD_MS = 8 * 60 * 1000;

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

function seatText(h: HeldShape) {
  const t = typeById(h.typeId);
  const seats = h.seats ?? [];
  if (t && !t.seated) return `${t.sectors.includes("P1") ? "Floor A" : "Floor B"}, standing · ${seats.length} places`;
  const span = seats.length > 1 ? `seats ${seats[0]}–${seats[seats.length - 1]}` : `seat ${seats[0] ?? ""}`;
  return `Sector ${h.sector}, row ${h.row}, ${span}`;
}

export function TurnRevealView({ result, take, receipt }: { result?: unknown; take?: Action; receipt?: unknown }) {
  const trigger = useTriggerAction();
  const r = (result && typeof result === "object" ? result : {}) as { steps?: Step[]; held?: HeldShape | null };
  const steps = Array.isArray(r.steps) ? r.steps : [];
  const held = r.held && typeof r.held === "object" && r.held.typeId ? r.held : null;
  const ready = steps.length > 0;

  const mountedAt = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [struck, setStruck] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [taken, setTaken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    mountedAt.current ??= Date.now();
  }, []);

  // The accordion opens once the result is in; plan A is struck a beat later, live.
  useEffect(() => {
    if (!ready) return;
    const a = setTimeout(() => {
      setOpen(true);
      const start = turnClock.get() ?? mountedAt.current ?? Date.now();
      setElapsed(Math.max(1, Math.round((Date.now() - start) / 1000)));
    }, 380);
    const b = setTimeout(() => setStruck(true), 1150);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [ready]);

  const rec = (receipt && typeof receipt === "object" ? receipt : null) as { status?: string; data?: { ref?: string; ok?: boolean }; error?: string } | null;
  const receiptRef = rec?.data?.ref;
  const takeFailed = rec?.status === "error" || rec?.data?.ok === false;
  const isTaken = !!taken && !takeFailed;
  const now = useNow(!!held && !isTaken);
  const leftMs = held?.heldUntil ? Math.max(0, held.heldUntil - now) : HOLD_MS;
  const expired = !!held && leftMs <= 0 && !isTaken;
  const mm = Math.floor(leftMs / 60000);
  const ss = Math.floor((leftMs % 60000) / 1000);

  // The seats are taken: tell the frame, so the crane can fold itself back and fly (Crane.tsx listens).
  const takenSeats = held && isTaken ? seatText(held) : null;
  const takenName = held?.name ?? typeById(held?.typeId)?.name ?? "";
  const takenTotal = held?.total;
  useEffect(() => {
    if (!takenSeats) return;
    window.dispatchEvent(
      new CustomEvent("crane:taken", { detail: { seats: takenSeats, name: takenName, total: takenTotal, ref: receiptRef ?? null, elapsed } }),
    );
  }, [takenSeats, takenName, takenTotal, receiptRef, elapsed]);

  const takeThem = async () => {
    setBusy(true);
    try {
      await trigger("Take them", undefined, take ?? undefined);
      setTaken("yes");
    } finally {
      setBusy(false);
    }
  };

  const soldSectors = steps
    .filter((s) => s.status === "sold")
    .flatMap((s) => typeById(s.typeId)?.sectors ?? []);
  const shownSold = struck ? soldSectors : [];
  const on = held?.sector ? [held.sector] : [];
  // Pins stand a little apart so their numbers stay readable; the dots on the map stay tight.
  const dots = held?.sector ? seatDots(held.sector, held.seats?.length ?? 2, 24) : [];
  const map = <ArenaMap on={on} sold={shownSold} seats={held?.sector ? { sector: held.sector, count: held.seats?.length ?? 2 } : null} bareStage />;
  const visibleSteps = steps.filter((s) => s.status !== "skipped");

  return (
    <>
      <div className="reveal" data-open={open && ready}>
        <div className="reveal__fold">
          <div className="reveal__panel">
            <div className="reveal__slice">{map}</div>
            <div className="reveal__panel">
              <div className="reveal__slice">{map}</div>
              <div className="reveal__panel">
                <div className="reveal__slice">{map}</div>
              </div>
            </div>
          </div>
          <div className="reveal__pop" aria-hidden>
            <span className="reveal__pin reveal__pin--stage" style={{ left: "50%", top: "9%" }}>
              STAGE
            </span>
            {dots.map((p, i) => (
              <span key={i} className="reveal__pin" style={{ left: `${(p.x / MAP_W) * 100}%`, top: `${(p.y / MAP_H) * 100}%` }}>
                {typeById(held?.typeId)?.seated === false ? "●" : held?.seats?.[i]}
              </span>
            ))}
          </div>
        </div>
      </div>

      {!ready ? <p className="say say--note">Unfolding your plan…</p> : null}

      {visibleSteps.length ? (
        <ol className="ladder" aria-label="Your plan at your turn">
          {visibleSteps.map((s) => {
            const t = typeById(s.typeId);
            const isHeld = s.status === "held" && held;
            const state = struck ? (s.status === "sold" ? "sold" : isHeld ? "on" : undefined) : undefined;
            return (
              <li key={s.letter ?? s.typeId} className="ladder__step" data-state={state}>
                <span className="ladder__badge">{s.letter}</span>
                <div className="ladder__body">
                  <strong>{isHeld ? seatText(held) : s.name ?? t?.name}</strong>
                  <span>
                    {isHeld
                      ? `${held.name ?? t?.name}${t?.covered ? " · covered" : ""} · ${euro(held.total)} total`
                      : t
                        ? `${t.where}`
                        : ""}
                  </span>
                </div>
                {state === "sold" ? <span className="ladder__tag">sold out</span> : state === "on" ? <span className="ladder__tag">held</span> : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {ready && !held ? (
        <>
          <p className="say">Nothing in your plan is left right now. Your wish stays saved for the next drop.</p>
          <div className="actions">
            <button type="button" className="btn-primary" onClick={() => trigger("Tell me at the next drop")}>
              Tell me at the next drop
            </button>
          </div>
        </>
      ) : null}

      {held && takeFailed ? <p className="say say--note">That didn&apos;t go through. Tap again, your seats are still held.</p> : null}

      {held && !isTaken ? (
        <>
          <div className="hold" style={{ "--left": `${((leftMs / HOLD_MS) * 100).toFixed(1)}%` } as CSSProperties}>
            <span className="hold__label">{expired ? "The hold ran out" : "Seats held for you"}</span>
            <span className="hold__time" aria-live="off">
              {mm}:{String(ss).padStart(2, "0")}
            </span>
            <span className="hold__bar" />
          </div>
          <div className="actions">
            <button type="button" className="btn-primary" disabled={busy || expired} onClick={takeThem}>
              {busy ? "Taking them…" : `Take them · ${euro(held.total)}`}
            </button>
            {expired ? (
              <button type="button" className="btn-quiet" onClick={() => trigger("My hold ran out. Search again with my plan.")}>
                Search again
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      {held && isTaken ? (
        <p className="say" role="status">
          They&apos;re yours: {seatText(held)}, {euro(held.total)}.{receiptRef ? ` Booking ref ${receiptRef}.` : ""} (Demo: no payment taken.)
        </p>
      ) : null}

      {held && elapsed !== null ? (
        <p className="metric">
          From your turn to your seats <strong>{elapsed} s</strong>
        </p>
      ) : null}
    </>
  );
}
