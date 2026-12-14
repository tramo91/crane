"use client";

/**
 * The views behind Crane's generated components. library.tsx wires them to
 * OpenUI Lang; markup follows the class list at the top of globals.css.
 */
import { useIsQueryLoading, useStateField, useTriggerAction, type ActionPlan } from "@openuidev/react-lang";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { ArenaMap, seatDots } from "@/components/crane/ArenaMap";
import { PaperFigure, figureKind } from "@/components/crane/Figures";
import { MAP_H, MAP_W, TICKET_TYPES, partySize, typeById, type TicketType } from "@/lib/catalog";
import { turnClock } from "@/lib/turn-clock";

type Action = ActionPlan | { type?: string; params?: Record<string, unknown> } | null | undefined;

/* ---------------------------------------------------------------- helpers */

const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);
const asNumber = (v: unknown, fallback: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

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

/* ---------------------------------------------------------------- shared */

/** The one action of a facet: its coral tip. `sub` is a second, smaller line (price, countdown). */
function Tip({ label, sub, disabled, onClick }: { label: string; sub?: string | null; disabled?: boolean; onClick: () => void }) {
  return (
    <div className="actions actions--tip">
      <button type="button" className="btn-primary tip" disabled={disabled} onClick={onClick}>
        <span className="tip__label">{label}</span>
        {sub ? <span className="tip__sub">{sub}</span> : null}
        <svg className="tip__arrow" viewBox="0 0 24 40" aria-hidden>
          <path d="M12 2v32M3 26l9 9 9-9" />
        </svg>
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- who is coming */

const COUNT_WORDS = ["Nobody yet", "Just me", "Two of us", "Three of us", "Four of us", "Five of us", "Six of us"];
const bare = (option: string) => option.replace(/^\+\s*/, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function PartyPickerView({ name, value, options }: { name: string; value?: unknown; options?: string[] | null }) {
  const field = useStateField(name, value);
  const picked = asList(field.value);
  const all = Array.from(new Set([...(options ?? []), ...picked]));
  const base = all.filter((p) => !p.trim().startsWith("+"));
  const adds = all.filter((p) => p.trim().startsWith("+"));
  const n = picked.length ? partySize(picked) : 0;
  const person = (p: string, tone: number, group: boolean) => {
    const on = picked.includes(p);
    const kind = figureKind(p);
    const heads = group ? Math.max(1, Math.min(4, Number(p.match(/\d+/)?.[0] ?? 1))) : 1;
    return (
      <button key={p} type="button" className={group ? "person person--group" : "person"} aria-pressed={on} aria-label={p} onClick={() => field.setValue(toggle(picked, p))}>
        <span className="person__figs">
          {Array.from({ length: heads }, (_, k) => (
            <PaperFigure key={k} kind={kind} on={on} tone={group ? k + 1 : tone} />
          ))}
          {on ? null : <i className="person__plus" />}
        </span>
        <span className="person__name">{cap(bare(p))}</span>
      </button>
    );
  };
  return (
    <div className="party" role="group" aria-label="Who's coming">
      <div className="party__row party__row--base">{base.map((p) => person(p, 1, true))}</div>
      {adds.length ? <div className="party__row">{adds.map((p, i) => person(p, i + 3, false))}</div> : null}
      <p className="party__sum" aria-live="polite">
        <small>Your party</small>
        <strong>{COUNT_WORDS[n] ?? `${n} of us`}</strong>
        <span>{picked.length ? picked.map(bare).join(", ") : "Tap a figure to add them"}</span>
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- budget and priorities */

export function BudgetRangeView({ name, value, min, max }: { name: string; value?: unknown; min: number; max: number }) {
  const field = useStateField(name, value);
  const lo = asNumber(min, 30);
  const hi = Math.max(lo + 10, asNumber(max, 150));
  const v = Math.min(hi, Math.max(lo, asNumber(field.value, Math.round((lo + hi) / 2))));
  return (
    <div className="field budget">
      <div className="range" style={{ "--fill": `${(((v - lo) / (hi - lo)) * 100).toFixed(1)}%` } as CSSProperties}>
        <div className="range__value">
          <small>Up to</small>
          <b>€{v}</b>
          <small>each</small>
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
  if (variant !== "quiet") return <Tip label={label} disabled={busy} onClick={click} />;
  return (
    <div className="actions">
      <button type="button" className="btn-quiet" disabled={busy} onClick={click}>
        {label}
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- where: the arena */

export function TicketDecoderView({ types, value }: { types?: unknown; value?: unknown }) {
  const field = useStateField("decoder", value);
  const loading = useIsQueryLoading();
  const rows = rowsOf(types);
  const at = Math.max(0, rows.findIndex((r) => r.id === field.value));
  const selected = rows[at];
  const soldSectors = rows.filter((r) => r.status === "sold").flatMap((r) => r.sectors ?? []);
  const offered = new Set(rows.flatMap((r) => r.sectors ?? []));
  const offSectors = rows.length ? TICKET_TYPES.flatMap((t) => t.sectors).filter((s) => !offered.has(s)) : [];
  const step = (d: number) => {
    if (rows.length) field.setValue(rows[(at + d + rows.length) % rows.length].id);
  };

  return (
    <>
      <ArenaMap
        on={selected?.sectors ?? []}
        sold={soldSectors}
        off={offSectors}
        onPick={(sector) => {
          const hit = rows.find((r) => (r.sectors ?? []).includes(sector) && r.status !== "sold");
          if (hit) field.setValue(hit.id);
        }}
      />
      {selected ? (
        <div className="pick" data-sold={selected.status === "sold" || undefined}>
          <small className="pick__label">{selected.status === "sold" ? "Sold out" : "You'd like"}</small>
          <div className="pick__name">
            <button type="button" className="pick__step" aria-label="Previous ticket type" onClick={() => step(-1)}>
              <svg viewBox="0 0 12 20" aria-hidden><path d="M9 3 3 10l6 7" /></svg>
            </button>
            <strong aria-live="polite">{selected.name ?? selected.id}</strong>
            <button type="button" className="pick__step" aria-label="Next ticket type" onClick={() => step(1)}>
              <svg viewBox="0 0 12 20" aria-hidden><path d="M3 3l6 7-6 7" /></svg>
            </button>
          </div>
        </div>
      ) : (
        <p className="say say--note">{loading ? "Unfolding the arena…" : "Nothing fits these filters. Try a higher budget."}</p>
      )}
      {selected ? (
        <p className="pick-facts">
          <span>{selected.where}</span>
          <span>
            {selected.view}
            {selected.covered ? " · covered" : selected.seated === false ? " · standing" : ""} · <b>€{selected.price} each</b>
            {selected.status === "few" ? <em> · {selected.left} left</em> : null}
          </span>
        </p>
      ) : null}
    </>
  );
}

export function SeatMapView({ highlight, sold }: { highlight?: string[] | null; sold?: string[] | null }) {
  return <ArenaMap on={asList(highlight)} sold={asList(sold)} />;
}

/* ---------------------------------------------------------------- plan A, B, C */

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
      <ol className="ladder" aria-label="Your plan, A first" data-taper>
        {plan.map((id, i) => {
          const t = info(id);
          const sold = status[id] === "sold";
          const state = sold ? "sold" : id === firstOk ? "on" : undefined;
          return (
            <li key={id} className="ladder__step" data-state={state} data-rung={i + 1}>
              <span className="ladder__badge">{"ABC"[i]}</span>
              <div className="ladder__body">
                <strong>{t.name}</strong>
                <span>
                  {t.where} · {euro(t.price)}
                  {sold ? " · sold out" : state === "on" ? " · first try" : status[id] === "few" ? " · few left" : ""}
                </span>
              </div>
              <span className="ladder__tools">
                {i > 0 ? (
                  <button type="button" className="ladder__tool" aria-label={`Move ${t.name} up`} onClick={() => moveUp(i)}>
                    <svg viewBox="0 0 16 16" aria-hidden><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" /></svg>
                  </button>
                ) : null}
                {plan.length > 1 ? (
                  <button type="button" className="ladder__tool" aria-label={`Remove ${t.name}`} onClick={() => remove(id)}>
                    <svg viewBox="0 0 16 16" aria-hidden><path d="M4 4l8 8M12 4l-8 8" /></svg>
                  </button>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      {others.length ? (
        <div className="field field--swap">
          <div className="field__label">
            Swap in <span className="field__hint">{plan.length >= 3 ? "replaces C" : "adds a step"}</span>
          </div>
          <div className="chips" role="group" aria-label="Other ticket types">
            {others.slice(0, 3).map((r) => (
              <button key={r.id} type="button" className="chip chip--add" aria-pressed={false} onClick={() => add(r.id)}>
                {r.name} · {euro(r.price)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------------- the saved wish */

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
    <div className="wishcard">
      <div className="field__label">
        Saved for the next drop <span className="field__hint">kept on this phone</span>
      </div>
      <p className="wishcard__who">
        <strong>{party.length ? party.map(bare).join(" + ") : "Your party"}</strong>
        {budget ? <span>up to €{budget} each</span> : null}
      </p>
      {priorities.length || needs.length ? (
        <p className="wishcard__tags">
          {priorities.map((p, i) => (
            <span key={p} className="chip" aria-pressed="true">
              <span className="rank__badge">{i + 1}</span>
              {p}
            </span>
          ))}
          {needs.map((n) => (
            <span key={n} className="chip">
              {n}
            </span>
          ))}
        </p>
      ) : null}
      {plan.length ? (
        <ol className="ladder ladder--mini" aria-label="Saved plan">
          {plan.map((id, i) => {
            const t = typeById(id)!;
            return (
              <li key={id} className="ladder__step" data-rung={i + 1}>
                <span className="ladder__badge">{"ABC"[i]}</span>
                <div className="ladder__body">
                  <strong>{t.name}</strong>
                </div>
                <span className="ladder__price">{euro(t.price)}</span>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- your turn */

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

  // The seats stand up once the result is in; plan A is struck a beat later, live.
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

  // The seats are taken: tell the app, so the crane can fold itself back and fly (Crane.tsx listens).
  const takenSeats = held && isTaken ? seatText(held) : null;
  const takenName = held?.name ?? typeById(held?.typeId)?.name ?? "";
  const takenTotal = held?.total;
  const takenCount = held?.seats?.length ?? 0;
  useEffect(() => {
    if (!takenSeats) return;
    window.dispatchEvent(
      new CustomEvent("crane:taken", {
        detail: { seats: takenSeats, name: takenName, total: takenTotal, count: takenCount, ref: receiptRef ?? null, elapsed },
      }),
    );
  }, [takenSeats, takenName, takenTotal, takenCount, receiptRef, elapsed]);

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
  const visibleSteps = steps.filter((s) => s.status !== "skipped");

  return (
    <>
      <div className="reveal" data-open={open && ready}>
        <ArenaMap on={on} sold={shownSold} seats={held?.sector ? { sector: held.sector, count: held.seats?.length ?? 2 } : null} />
        <div className="reveal__pop" aria-hidden>
          {dots.map((p, i) => (
            <span key={i} className="reveal__pin" style={{ left: `${(p.x / MAP_W) * 100}%`, top: `${(p.y / MAP_H) * 100}%`, "--i": i } as CSSProperties}>
              {typeById(held?.typeId)?.seated === false ? "●" : held?.seats?.[i]}
            </span>
          ))}
        </div>
      </div>

      {!ready ? <p className="say say--note">Unfolding your plan…</p> : null}

      {visibleSteps.length ? (
        <ol className="ladder ladder--mini" aria-label="Your plan at your turn">
          {visibleSteps.map((s, i) => {
            const t = typeById(s.typeId);
            const isHeld = s.status === "held" && held;
            const state = struck ? (s.status === "sold" ? "sold" : isHeld ? "on" : undefined) : undefined;
            return (
              <li key={s.letter ?? s.typeId} className="ladder__step" data-state={state} data-rung={i + 1}>
                <span className="ladder__badge">{s.letter}</span>
                <div className="ladder__body">
                  <strong>{isHeld ? seatText(held) : s.name ?? t?.name}</strong>
                  {isHeld ? (
                    <span>
                      {held.name ?? t?.name}
                      {t?.covered ? " · covered" : ""}
                    </span>
                  ) : null}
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
          <Tip label="Tell me at the next drop" onClick={() => trigger("Tell me at the next drop")} />
        </>
      ) : null}

      {held && takeFailed ? <p className="say say--note">That didn&apos;t go through. Tap again, your seats are still held.</p> : null}

      {held && expired ? (
        <div className="actions">
          <button type="button" className="btn-quiet" onClick={() => trigger("My hold ran out. Search again with my plan.")}>
            The hold ran out. Search again
          </button>
        </div>
      ) : null}

      {held && elapsed !== null ? (
        <p className="metric">
          From your turn to your seats <strong>{elapsed} s</strong>
        </p>
      ) : null}

      {held && !isTaken ? (
        <Tip
          label={busy ? "Taking them…" : "Take them"}
          sub={expired ? `${euro(held.total)} · hold ran out` : `${euro(held.total)} · held ${mm}:${String(ss).padStart(2, "0")}`}
          disabled={busy || expired}
          onClick={takeThem}
        />
      ) : null}

      {held && isTaken ? (
        <p className="say say--note" role="status">
          They&apos;re yours.{receiptRef ? ` Booking ref ${receiptRef}.` : ""}
        </p>
      ) : null}
    </>
  );
}
