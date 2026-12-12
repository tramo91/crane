/**
 * Fake backend for the demo: one invented event, a simulated queue with an
 * accelerated clock. Lives in server memory; nothing here is real ticketing.
 */

import { TICKET_TYPES, impliedNeeds, partySize, typeById, type TicketType } from "@/lib/catalog";

export const EVENT = {
  id: "lumen-14-06",
  name: "Festival Lumen",
  venue: "Arena Dorsale",
  date: "Sat 14 June",
} as const;

/** Where every new visitor joins the queue. */
const START_POSITION = 4812;
/** Story time: how many people the real queue lets in per minute. */
const STORY_PEOPLE_PER_MINUTE = 344;
/** Demo time: how many places the number drops per real second. */
const DEMO_PLACES_PER_SECOND = Number(process.env.CRANE_QUEUE_SPEED ?? 20);

type QueueSession = { joinedAt: number; skippedTo?: number };

// globalThis survives Next.js dev hot reloads.
const store = globalThis as unknown as { __craneQueues?: Map<string, QueueSession> };
const queues = (store.__craneQueues ??= new Map());

function session(sessionId: string): QueueSession {
  let s = queues.get(sessionId);
  if (!s) {
    s = { joinedAt: Date.now() };
    queues.set(sessionId, s);
  }
  return s;
}

export type QueuePosition = {
  /** Your ticket number in the queue (1 = your turn). */
  n: number;
  /** People ahead of you. */
  ahead: number;
  /** Estimated minutes until your turn, in story time. */
  eta: number;
  /** True once it is your turn. */
  yourTurn: boolean;
  event: string;
};

export function queuePosition(sessionId: string): QueuePosition {
  const s = session(sessionId);
  const elapsed = (Date.now() - s.joinedAt) / 1000;
  const dropped = Math.floor(elapsed * DEMO_PLACES_PER_SECOND);
  const n = Math.max(1, (s.skippedTo ?? START_POSITION) - dropped);
  const ahead = n - 1;
  return {
    n,
    ahead,
    eta: Math.ceil(ahead / STORY_PEOPLE_PER_MINUTE),
    yourTurn: ahead === 0,
    event: EVENT.name,
  };
}

/** Hidden demo control: jump close to your turn. */
export function skipQueue(sessionId: string, ahead = 40) {
  const s = session(sessionId);
  s.joinedAt = Date.now();
  s.skippedTo = ahead + 1;
}

export function resetQueue(sessionId: string) {
  queues.delete(sessionId);
  resetExtras(sessionId);
}

/* ==========================================================================
   Tickets, inventory, the saved wish and the turn.
   ========================================================================== */

export type Status = "available" | "few" | "sold";
export type TypeRow = Omit<TicketType, "row"> & { left: number; status: Status };

export type Wish = {
  party: unknown;
  budget: number | null;
  priorities: string[];
  plan: string[];
  planNames: string[];
  ifNone: string;
  needs: string[];
  savedAt: number;
};

export type Held = {
  typeId: string;
  name: string;
  sector: string;
  row: string;
  seats: number[];
  each: number;
  total: number;
  heldUntil: number;
};

export type TurnStep = { letter: string; typeId: string; name: string; status: "sold" | "held" | "skipped" };

type Extra = { wish?: Wish; held?: Held; taken?: { ref: string; at: number } };
const extras = ((globalThis as unknown as { __craneExtras?: Map<string, Extra> }).__craneExtras ??= new Map());
const extra = (sessionId: string) => {
  let e = extras.get(sessionId);
  if (!e) extras.set(sessionId, (e = {}));
  return e;
};

/** Seats left before the drop opens. Parterre A is gone from the start; Gold is almost gone. */
const BASE_LEFT: Record<string, number> = { gold: 6, laterale: 38, "parterre-b": 120, "parterre-a": 0, anello: 260, pedana: 4 };
const HOLD_MS = 8 * 60 * 1000;

function turnArrived(sessionId: string) {
  return queuePosition(sessionId).yourTurn || !!extra(sessionId).held;
}

/** Scripted drama: Tribuna Gold sells out the moment your turn arrives. */
function leftFor(sessionId: string, id: string, turn = turnArrived(sessionId)) {
  if (id === "gold" && turn) return 0;
  return BASE_LEFT[id] ?? 0;
}
const statusOf = (left: number): Status => (left <= 0 ? "sold" : left <= 8 ? "few" : "available");

function row(sessionId: string, t: TicketType, turn?: boolean): TypeRow {
  const { row: _row, ...rest } = t;
  void _row;
  const left = leftFor(sessionId, t.id, turn);
  return { ...rest, left, status: statusOf(left) };
}

const toList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String).filter(Boolean) : typeof v === "string" && v ? v.split(",").map((s) => s.trim()) : [];

const toNum = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};

function matchesNeeds(t: TicketType, needs: string[]) {
  return needs.every((need) => {
    const n = need.toLowerCase();
    if (/step|wheel|access|walk/.test(n)) return t.accessible;
    if (/exit/.test(n)) return t.nearExit;
    if (/cover|rain/.test(n)) return t.covered;
    if (/seat|sit/.test(n)) return t.seated;
    return true;
  });
}

export function ticketTypes(sessionId: string, args: Record<string, unknown>) {
  const maxPrice = toNum(args.maxPrice);
  const needs = toList(args.needs);
  const rows = TICKET_TYPES.filter((t) => (maxPrice ? t.price <= maxPrice : true) && matchesNeeds(t, needs)).map((t) =>
    row(sessionId, t),
  );
  return { rows, people: partySize(args.people ?? 2), maxPrice, needs };
}

export function inventory(sessionId: string) {
  const turn = turnArrived(sessionId);
  return { rows: TICKET_TYPES.map((t) => ({ id: t.id, name: t.name, ...statusAndLeft(sessionId, t.id, turn) })), yourTurn: turn };
}
function statusAndLeft(sessionId: string, id: string, turn: boolean) {
  const left = leftFor(sessionId, id, turn);
  return { left, status: statusOf(left) };
}

export function saveWish(sessionId: string, args: Record<string, unknown>) {
  const plan = toList(args.plan).filter((id) => typeById(id));
  const wish: Wish = {
    party: args.party ?? null,
    budget: toNum(args.budget),
    priorities: toList(args.priorities),
    plan,
    planNames: plan.map((id) => typeById(id)!.name),
    ifNone: typeof args.ifNone === "string" && args.ifNone ? args.ifNone : "next drop",
    needs: Array.from(new Set([...toList(args.needs), ...impliedNeeds(args.party)])),
    savedAt: Date.now(),
  };
  extra(sessionId).wish = wish;
  return { ok: true, wish };
}

export function getWish(sessionId: string) {
  return { wish: extra(sessionId).wish ?? null };
}

/** Best fit when there is no plan: respects needs and budget, prefers the better view, then the cheaper seat. */
const VIEW_RANK = ["gold", "pedana", "laterale", "parterre-a", "parterre-b", "anello"];
function bestFit(sessionId: string, people: number, budget: number | null, needs: string[]) {
  // The accessible platform is kept for people who need it.
  const fits = TICKET_TYPES.filter((t) => matchesNeeds(t, needs) && (needs.length > 0 || !t.accessible));
  const ok = fits.filter((t) => (budget ? t.price <= budget : true));
  const pool = ok.length ? ok : fits;
  return pool
    .filter((t) => leftFor(sessionId, t.id, true) >= people)
    .sort((a, b) => VIEW_RANK.indexOf(a.id) - VIEW_RANK.indexOf(b.id))
    .slice(0, 1)
    .map((t) => t.id);
}

/** Seat numbers that look plausible for a sector, side by side. */
function seatsFor(t: TicketType, people: number) {
  const first = t.seated ? ({ gold: 21, laterale: 14, anello: 32, pedana: 3 } as Record<string, number>)[t.id] ?? 10 : 0;
  return Array.from({ length: people }, (_, i) => (t.seated ? first + i : i + 1));
}

export function turnResult(sessionId: string, args: Record<string, unknown>) {
  const e = extra(sessionId);
  const saved = e.wish;
  const people = partySize(args.party ?? saved?.party ?? 2);
  const budget = toNum(args.budget) ?? saved?.budget ?? null;
  const needs = Array.from(new Set([...toList(args.needs), ...impliedNeeds(args.party ?? saved?.party)]));
  let plan = toList(args.plan).filter((id) => typeById(id));
  if (!plan.length && saved?.plan.length) plan = saved.plan;
  if (!plan.length) plan = bestFit(sessionId, people, budget, needs);

  // A hold that is still running keeps the same seats when the Query refreshes.
  const live = e.held && e.held.heldUntil > Date.now() ? e.held : null;

  let held: Held | null = live && plan.includes(live.typeId) ? live : null;
  const steps: TurnStep[] = plan.slice(0, 3).map((id, i) => {
    const t = typeById(id)!;
    const letter = "ABC"[i];
    if (held) return { letter, typeId: id, name: t.name, status: held.typeId === id ? "held" : i < plan.indexOf(held.typeId) ? "sold" : "skipped" };
    if (leftFor(sessionId, id, true) < people) return { letter, typeId: id, name: t.name, status: "sold" };
    held = {
      typeId: id,
      name: t.name,
      sector: t.sectors[Math.floor(t.sectors.length / 2)],
      row: t.row,
      seats: seatsFor(t, people),
      each: t.price,
      total: t.price * people,
      heldUntil: Date.now() + HOLD_MS,
    };
    return { letter, typeId: id, name: t.name, status: "held" };
  });
  e.held = held ?? undefined;
  return { steps, held, people, budget, needs };
}

export function takeSeats(sessionId: string) {
  const e = extra(sessionId);
  if (!e.held || e.held.heldUntil < Date.now()) return { ok: false, ref: null, error: "The hold ran out." };
  e.taken ??= { ref: `LUM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`, at: Date.now() };
  return { ok: true, ref: e.taken.ref, seats: e.held };
}

export function resetExtras(sessionId: string) {
  const e = extras.get(sessionId);
  if (e) extras.set(sessionId, { wish: e.wish });
}
