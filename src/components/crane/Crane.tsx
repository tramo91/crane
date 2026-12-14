"use client";

import { Renderer, type ActionEvent } from "@openuidev/react-lang";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

import { Fan, type FanItem } from "@/components/crane/Fan";
import { Finale, type Booked } from "@/components/crane/Finale";
import { geoVars, measure, widthAt, type Geo } from "@/components/crane/geometry";
import { KamiCrane } from "@/components/crane/KamiCrane";
import { partySize, typeById } from "@/lib/catalog";
import { library } from "@/lib/library";
import { demo, makeToolProvider, readSavedWish } from "@/lib/tool-provider";
import { turnClock } from "@/lib/turn-clock";

/** content is what the facet shows; model (when set) is what the model reads instead. typed = the user's own words. */
type Msg = { id: string; role: "user" | "assistant"; content: string; model?: string; hidden?: boolean; turn?: boolean; typed?: boolean };
type Choices = Record<string, unknown>;
type Queue = { n?: number; ahead?: number; eta?: number; yourTurn?: boolean };

const KICKOFF = "I just joined the queue for Festival Lumen.";
const POLL_MS = 3000;
const STARTERS = ["We're 2 plus grandma, she walks slowly", "What is Tribuna Gold?", "Under €60 each, somewhere covered"];

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

const SESSION_KEY = "crane:session";
const noop = () => () => {};

/** One queue session per browser tab; null during server render. */
function useSessionId() {
  return useSyncExternalStore(
    noop,
    () => {
      let v = sessionStorage.getItem(SESSION_KEY);
      if (!v) {
        v = crypto.randomUUID();
        sessionStorage.setItem(SESSION_KEY, v);
      }
      return v;
    },
    () => null,
  );
}

/** The live values of a sheet's controls: `$party` → party, form fields unwrapped. */
function readChoices(state: Record<string, unknown> | undefined): Choices {
  const out: Choices = {};
  for (const [key, raw] of Object.entries(state ?? {})) {
    const value = raw && typeof raw === "object" && !Array.isArray(raw) && "value" in raw ? (raw as { value: unknown }).value : raw;
    if (value === undefined || value === null || value === "") continue;
    if (key.startsWith("$")) out[key.slice(1)] = value;
    else if (typeof value !== "object" || Array.isArray(value)) out[key] ??= value;
  }
  return out;
}

const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);

/** "2 adults, + grandma, up to €90, Stage view first" */
function summarise(c: Choices) {
  const parts: string[] = [];
  const party = list(c.party);
  if (party.length) parts.push(party.join(" "));
  const budget = Number(c.budget);
  if (Number.isFinite(budget) && budget > 0) parts.push(`up to €${budget} each`);
  const plan = list(c.plan).map((id) => typeById(id)?.name).filter(Boolean);
  if (plan.length) parts.push(`${plan[0]} first`);
  const pri = list(c.priorities);
  if (pri.length && !plan.length) parts.push(`${pri[0].toLowerCase()} first`);
  return parts.length ? parts.join(", ") : "your best available seats";
}

/**
 * The facets of the crane, in the order the wish is folded. Each answer of the model opens inside
 * one of them; `title` is on the lid until the answer brings its own question.
 */
const FACETS = [
  { name: "Where", title: "Where would you like to be?" },
  { name: "Who", title: "How many of you?" },
  { name: "Budget", title: "What can you spend?" },
  { name: "Plan", title: "Your plan A, B, C" },
  { name: "Seats", title: "It's your turn" },
];
const LAST = FACETS.length - 1;
/** How long a facet takes to hinge shut before the next one starts to open. */
const FOLD_MS = 470;

type Turn = { user?: Msg; reply?: Msg };

/** Which facet an answer belongs in, from the components it uses. null = nothing recognisable (yet). */
function facetOf(content: string): number | null {
  if (/\bTurnReveal\(/.test(content)) return LAST;
  if (/\b(FallbackLadder|WishCard)\(/.test(content)) return 3;
  if (/\bPartyPicker\(/.test(content)) return 1;
  if (/\b(BudgetRange|PriorityRank)\(/.test(content)) return 2;
  if (/\b(TicketDecoder|SeatMap)\(/.test(content)) return 0;
  return null;
}

/** The question the model asked, for the lid of the facet. */
function leadOf(content: string | undefined): string | null {
  const m = content?.match(/Say\(\s*"((?:[^"\\]|\\.)*)"\s*,\s*"lead"\s*\)/);
  if (!m) return null;
  try {
    return JSON.parse(`"${m[1]}"`) as string;
  } catch {
    return m[1];
  }
}

/**
 * Turn → facet. An answer goes where its components belong (map → Where, people → Who, …, the reveal → Seats);
 * an answer still on its way is expected in the next facet, and one with only text stays where we are.
 * pending = the newest answer has not shown what it is yet: its facet is only beginning to open.
 */
function place(messages: Msg[], streamingId: string | null) {
  const facets: Turn[][] = FACETS.map(() => []);
  const next = (cur: number, turn?: boolean) => (turn || cur >= LAST ? LAST : cur < 0 ? 0 : Math.min(cur + 1, LAST - 1));
  let user: Msg | undefined;
  let latest = -1;
  let pending = true;
  for (const m of messages) {
    if (m.role === "user") {
      user = m;
      continue;
    }
    const known = m.content ? facetOf(m.content) : null;
    const arriving = !m.content || (m.id === streamingId && known === null);
    latest = known ?? (arriving ? next(latest, user?.turn) : user?.turn ? LAST : Math.max(latest, 0));
    pending = arriving;
    facets[latest].push({ user, reply: m });
    user = undefined;
  }
  if (user) {
    // A wish whose answer failed: its facet opens on the error slip.
    latest = next(latest, user.turn);
    pending = false;
  }
  return { facets, latest: Math.max(latest, 0), pending };
}

/** What was decided in a facet, for its folded paper: "Tribuna Gold", "3 people", "Up to €90", "A · B · C". */
function noteFor(facet: number, c: Choices): string | null {
  const party = list(c.party);
  const budget = Number(c.budget);
  const plan = list(c.plan).filter((id) => typeById(id));
  const pick = typeById(c.pick ?? c.decoder)?.name;
  const people = party.length ? `${partySize(party)} ${partySize(party) === 1 ? "person" : "people"}` : null;
  const money = Number.isFinite(budget) && budget > 0 ? `Up to €${budget}` : null;
  const steps = plan.length ? plan.map((_, i) => "ABC"[i]).join(" · ") : null;
  const order = [
    [pick, people, money, steps],
    [people, money, pick, steps],
    [money, people, pick, steps],
    [steps, pick, people, money],
    [steps],
  ][facet];
  return order.find(Boolean) ?? null;
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The phone's own size: the facets are drawn to it. */
function usePhoneSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/**
 * One facet of the crane: a triangle of paper hinged on the crease. state "shut" = folded up and away,
 * "ajar" = an answer is on its way, "open" = the page lives in it. Children stay mounted in every state.
 * Its content is fitted to the triangle: every block is kept as wide as the paper is at its lower edge;
 * content that cannot fit makes the facet open wider (roomy) and scroll.
 */
function Facet({ g, index, state, fitKey, children }: { g: Geo; index: number; state: "shut" | "ajar" | "open"; fitKey: string; children: ReactNode }) {
  const inside = useRef<HTMLDivElement>(null);
  const [roomyKey, setRoomyKey] = useState<string | null>(null);
  const roomy = roomyKey === fitKey;

  useEffect(() => {
    const root = inside.current;
    const body = root?.firstElementChild as HTMLElement | null;
    if (!root || !body) return;
    let raf = 0;
    const blocks = () => {
      const out: HTMLElement[] = [];
      body.querySelectorAll<HTMLElement>(":scope > .slip, :scope > .turn:not([hidden]) .sheet > *").forEach((el) => {
        if (el.classList.contains("actions--tip") || el.classList.contains("sheet__fold") || !el.offsetParent) return;
        if (el.hasAttribute("data-taper")) out.push(...(Array.from(el.children) as HTMLElement[]));
        else out.push(el);
      });
      return out;
    };
    const bottomOf = (el: HTMLElement) => {
      let y = el.offsetHeight;
      for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      return y;
    };
    const run = () => {
      raf = 0;
      const items = blocks();
      if (roomy) {
        for (const el of items) if (el.style.maxWidth) el.style.maxWidth = "";
        return;
      }
      let lowest = 0;
      for (let pass = 0; pass < 4; pass++) {
        let changed = false;
        lowest = 0;
        for (const el of items) {
          const bottom = bottomOf(el);
          lowest = Math.max(lowest, bottom);
          const w = Math.max(96, Math.floor(Math.min(g.W - 36, widthAt(g, bottom + 4) - 26)));
          if (Math.abs((parseFloat(el.style.maxWidth) || 0) - w) > 1) {
            el.style.maxWidth = `${w}px`;
            changed = true;
          }
        }
        if (!changed) break;
      }
      const tip = body.querySelector(".turn:not([hidden]) .actions--tip");
      if (lowest > (tip ? g.tipT - 10 : g.ht - 64)) setRoomyKey(fitKey);
    };
    const schedule = () => {
      raf ||= requestAnimationFrame(run);
    };
    const mo = new MutationObserver(schedule);
    mo.observe(body, { childList: true, subtree: true, characterData: true, attributes: true });
    void document.fonts?.ready.then(schedule);
    schedule();
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [g, fitKey, roomy]);

  return (
    <section
      className="facet"
      data-state={state}
      data-roomy={roomy || undefined}
      aria-label={`Fold ${index + 1}: ${FACETS[index].name}`}
      inert={state !== "open"}
      style={{ "--paper": `var(--paper-${index + 1})`, "--paper-shade": `var(--paper-${index + 1}-shade)` } as CSSProperties}
    >
      <div className="facet__tri">
        <div className="facet__back" aria-hidden />
        <div className="facet__in" ref={inside}>
          <div className="facet__body">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function Crane() {
  const sessionId = useSessionId();
  const [phoneRef, size] = usePhoneSize();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [interrupt, setInterrupt] = useState<{ text: string; priorities: string[] } | null>(null);
  const [queue, setQueue] = useState<Queue | null>(null);
  /** The facet the user reopened to look at; null follows the newest answer. */
  const [view, setView] = useState<number | null>(null);
  /** What each folded facet decided, written when the next answer is asked for. */
  const [notes, setNotes] = useState<(string | null)[]>([]);
  const [booked, setBooked] = useState<Booked | null>(null);
  /** We start outside the crane; a beat later we are in it. */
  const [entered, setEntered] = useState(false);
  /** …and once the fly-in has landed, the first facet may open. */
  const [inside, setInside] = useState(false);
  /** The ending: every facet folds shut, the crane re-forms and is sent into the event, the confirmation stays. */
  const [outro, setOutro] = useState<"none" | "closing" | "sending" | "done" | "still">("none");
  const outroRef = useRef(false);
  const started = useRef(false);
  const history = useRef<Msg[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const streamingRef = useRef<string | null>(null);
  const draftRef = useRef("");
  const turnHandled = useRef(false);
  /** Live control values per assistant message, newest wins. */
  const sheetState = useRef(new Map<string, Record<string, unknown>>());
  /** The $variable defaults each sheet declared, for controls the user never touched. */
  const sheetDefaults = useRef(new Map<string, Record<string, unknown>>());

  const toolProvider = useMemo(() => (sessionId ? makeToolProvider(sessionId) : null), [sessionId]);
  const g = useMemo(() => (size ? measure(size.w, size.h) : null), [size]);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    if (!sessionId) return;
    const slow = !reducedMotion();
    const a = setTimeout(() => setEntered(true), slow ? 1250 : 0);
    const b = setTimeout(() => setInside(true), slow ? 1250 + 640 : 0);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [sessionId]);

  const send = useCallback(async (text: string, opts: { hidden?: boolean; model?: string; turn?: boolean; typed?: boolean } = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // Every facet that has an answer is labelled with what its controls say right now.
    const closing = place(history.current, null);
    setNotes(
      closing.facets.map((turns, i) => {
        const c: Choices = {};
        for (const t of turns) {
          if (t.reply) Object.assign(c, readChoices(sheetDefaults.current.get(t.reply.id)), readChoices(sheetState.current.get(t.reply.id)));
        }
        return turns.length ? noteFor(i, c) : null;
      }),
    );
    setView(null);

    const user: Msg = { id: newId(), role: "user", content: text, model: opts.model, hidden: opts.hidden, turn: opts.turn, typed: opts.typed };
    const reply: Msg = { id: newId(), role: "assistant", content: "" };
    // A reply cut short by an interruption stays on screen but leaves the model's history.
    const convo = [...history.current.filter((m) => m.role === "user" || m.content), user];
    history.current = [...convo, reply];
    setMessages(history.current);
    setStreamingId(reply.id);
    streamingRef.current = reply.id;
    setError(null);

    const update = (content: string) => {
      history.current = history.current.map((m) => (m.id === reply.id ? { ...m, content } : m));
      setMessages(history.current);
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: convo.map(({ role, content, model }) => ({ role, content: model ?? content })),
        }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? `The model did not answer (${res.status}).`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        update(acc);
      }
      if (!acc.trim()) throw new Error("The model sent an empty answer.");
    } catch (e) {
      // Keep the user's turn, drop the empty reply, let them retry with one tap.
      history.current = history.current.filter((m) => m.id !== reply.id || m.content);
      setMessages(history.current);
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStreamingId(null);
        streamingRef.current = null;
      }
    }
  }, []);

  /** Everything the user has told Crane so far, from the controls on every sheet. */
  const collectChoices = useCallback((): Choices => {
    const merged: Choices = {};
    for (const m of history.current) {
      if (m.role !== "assistant") continue;
      Object.assign(merged, readChoices(sheetDefaults.current.get(m.id)), readChoices(sheetState.current.get(m.id)));
    }
    const saved = readSavedWish();
    if (saved) for (const k of ["party", "budget", "priorities", "plan", "needs"]) merged[k] ??= saved[k];
    delete merged.pick;
    return merged;
  }, []);

  // Moment one: joining the queue (or coming back with a saved wish). The model answers with the ticket.
  useEffect(() => {
    if (!sessionId || started.current) return;
    started.current = true;
    const saved = readSavedWish();
    if (saved) {
      void demo.syncWish(sessionId, saved);
      void send(`I'm back for a new drop. My saved wish: ${JSON.stringify(saved)}`, { hidden: true });
    } else {
      void send(KICKOFF, { hidden: true });
    }
  }, [sessionId, send]);

  // The turn: watched at app level, so it arrives even in the middle of an answer.
  const onTurn = useCallback(() => {
    turnClock.start();
    const choices = collectChoices();
    const typing = draftRef.current.trim();
    if (typing || streamingRef.current) {
      setInterrupt({ text: `Searching with what you told me so far: ${summarise(choices)}.`, priorities: list(choices.priorities) });
    }
    const told = typing ? { ...choices, typing } : choices;
    // What they were typing goes with the search, so the box is free again.
    if (typing) setDraft("");
    void send(`It's my turn now. What I told you so far: ${JSON.stringify(told)}`, { hidden: true, turn: true }).finally(() =>
      setTimeout(() => setInterrupt(null), 900),
    );
  }, [collectChoices, send]);

  useEffect(() => {
    if (!sessionId) return;
    let alive = true;
    const poll = async () => {
      if (turnHandled.current) return;
      try {
        const res = await fetch("/api/tools/queue_position", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        const pos = (await res.json()) as Queue;
        if (alive && typeof pos.n === "number") setQueue(pos);
        if (alive && pos.yourTurn && !turnHandled.current) {
          turnHandled.current = true;
          onTurn();
        }
      } catch {
        /* the next poll tries again */
      }
    };
    void poll();
    const t = setInterval(poll, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [sessionId, onTurn]);

  // "Take them" went through (TurnReveal says so): fold every facet shut, send the crane, leave the confirmation.
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onTaken = (e: Event) => {
      const detail = (e as CustomEvent<Booked>).detail;
      if (!detail?.seats) return;
      setBooked(detail);
      if (outroRef.current) return;
      outroRef.current = true;
      setNotes((n) => {
        const next = [...n];
        next[LAST] = "Taken";
        return next;
      });
      if (reducedMotion()) {
        setOutro("still");
        return;
      }
      setOutro("closing");
      timers.push(setTimeout(() => setOutro("sending"), 760));
      timers.push(setTimeout(() => setOutro("done"), 760 + 4200));
    };
    window.addEventListener("crane:taken", onTaken);
    return () => {
      window.removeEventListener("crane:taken", onTaken);
      timers.forEach(clearTimeout);
    };
  }, []);

  // Hidden demo controls: Shift+Alt+S jumps near your turn (~2 s away), Shift+Alt+R resets the queue.
  useEffect(() => {
    if (!sessionId) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || !e.altKey) return;
      if (e.code === "KeyS") void demo.skip(sessionId);
      if (e.code === "KeyR") {
        void demo.reset(sessionId);
        turnHandled.current = false;
        outroRef.current = false;
        setOutro("none");
        setBooked(null);
        setView(null);
        turnClock.clear();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sessionId]);

  const onAction = useCallback(
    (event: ActionEvent) => {
      if (event.type !== "continue_conversation" || streamingRef.current) return;
      const text = event.humanFriendlyMessage;
      const context = event.params?.context;
      const choices = {
        ...readChoices(event.formState as Record<string, unknown> | undefined),
        ...(context && typeof context === "object" && !Array.isArray(context) ? (context as Choices) : {}),
      };
      const extra = Object.keys(choices).length ? `\n\n(Current choices: ${JSON.stringify(choices)})` : "";
      void send(text, { model: text + extra });
    },
    [send],
  );

  const retry = () => {
    const lastUser = [...history.current].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    history.current = history.current.filter((m) => m.id !== lastUser.id);
    void send(lastUser.content, { hidden: lastUser.hidden, model: lastUser.model, turn: lastUser.turn, typed: lastUser.typed });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || streamingId) return;
    setDraft("");
    const choices = collectChoices();
    const extra = Object.keys(choices).length ? `\n\n(Current choices: ${JSON.stringify(choices)})` : "";
    void send(text, { model: text + extra, typed: true });
  };

  /** A starter line, sent exactly like a typed wish. */
  const ask = (text: string) => {
    if (streamingId) return;
    const choices = collectChoices();
    const extra = Object.keys(choices).length ? `\n\n(Current choices: ${JSON.stringify(choices)})` : "";
    void send(text, { model: text + extra, typed: true });
  };

  const { facets, latest, pending } = useMemo(() => place(messages, streamingId), [messages, streamingId]);
  const ending = outro !== "none";
  /** The facet that should be open now. */
  const target = !inside || ending ? null : (view ?? latest);
  const targetTurn = target === null ? undefined : facets[target].at(-1);
  const key = `${target}:${targetTurn?.reply?.id ?? ""}:${error && target === latest ? "error" : ""}`;
  // What is on screen runs one fold behind: the open facet hinges shut first, then the next one opens.
  const [live, setLive] = useState<{ key: string; target: number | null; turn?: string; error: boolean }>({ key: "", target: null, error: false });
  useEffect(() => {
    if (live.key === key) return;
    const next = { key, target, turn: targetTurn?.reply?.id, error: !!error && target === latest };
    const t = setTimeout(() => setLive(next), reducedMotion() ? 0 : FOLD_MS);
    return () => clearTimeout(t);
  }, [key, live.key, target, targetTurn?.reply?.id, error, latest]);
  const folding = live.key !== key;
  const reviewing = view !== null && view !== latest;

  const shownTurn = (i: number) => (i === live.target ? facets[i].find((t) => t.reply?.id === live.turn) : undefined) ?? (i === live.target && folding ? undefined : facets[i].at(-1));
  const lidTurn = live.target === null ? undefined : shownTurn(live.target);
  const lidTitle = live.target === null ? "" : live.error ? "That fold slipped." : (leadOf(lidTurn?.reply?.content) ?? FACETS[live.target].title);

  const items: FanItem[] = FACETS.map((f, i) => ({ name: f.name, note: notes[i] ?? undefined, ready: facets[i].some((t) => t.reply?.content) }));
  /** The colour of the sheet around the open facet; the ending fades to the night the crane flies in. */
  const paper = ending ? 3 : (target ?? live.target ?? 0) + 1;
  const ahead = queue?.ahead ?? null;
  const fmt = (n: number) => n.toLocaleString("en-US");
  const showStarters = focused && !draft && !streamingId && !ending && messages.filter((m) => m.role === "user").length < 2;

  return (
    <main className="desk">
      <aside className="eventcard" aria-hidden>
        <p className="eventcard__band">Festival Lumen</p>
        <p className="eventcard__where">Arena Dorsale · Sat 14 June</p>
        <p className="eventcard__line">Crane folds your wish while you wait in the queue, and holds your seats the moment your turn comes.</p>
        <p className="eventcard__foot">Built with OpenUI</p>
      </aside>

      <div
        className="phone"
        ref={phoneRef}
        data-outro={outro}
        data-entered={entered || undefined}
        style={{ ...(g ? geoVars(g) : {}), "--paper": `var(--paper-${paper})`, "--paper-shade": `var(--paper-${paper}-shade)`, "--on-paper": `var(--on-paper-${paper})` } as CSSProperties}
      >
        <header className="top">
          <span className="brand">Crane</span>
          <p className="queue" data-turn={queue?.yourTurn || undefined} aria-live="polite">
            {queue?.yourTurn ? <b>Your turn</b> : ahead !== null ? <b>{fmt(ahead)} ahead</b> : <b>In line</b>}
            <span>
              {queue?.yourTurn || !queue?.n ? "Festival Lumen" : `No. ${fmt(queue.n)}`}
              {!queue?.yourTurn && queue?.eta ? ` · about ${queue.eta} min` : ""}
            </span>
          </p>
        </header>

        <div className="lid" data-up={live.target !== null && !folding ? true : undefined}>
          <div className="lid__paper" aria-hidden />
          {live.target !== null ? (
            <div className="lid__text" key={live.key} data-len={lidTitle.length > 44 ? "long" : lidTitle.length > 28 ? "mid" : "short"}>
              <small>
                {reviewing ? `Fold ${live.target + 1} · looking back` : `Fold ${live.target + 1} of ${FACETS.length}`}
              </small>
              <h1>{lidTitle}</h1>
            </div>
          ) : null}
        </div>

        {g ? <Fan g={g} items={items} open={target} onPick={(i) => !ending && setView(i === latest ? null : i)} /> : null}

        {g
          ? facets.map((turns, i) => {
              const shown = shownTurn(i);
              const showError = live.error && i === live.target;
              const state = folding || target !== i ? "shut" : pending && !reviewing && !showError ? "ajar" : "open";
              return (
                <Facet key={i} g={g} index={i} state={state} fitKey={`${showError ? "error" : (shown?.reply?.id ?? "")}`}>
                  {reviewing && i === view ? (
                    <button type="button" className="slip slip--back" onClick={() => setView(null)}>
                      Back to fold {latest + 1}, {FACETS[latest].name.toLowerCase()}
                    </button>
                  ) : shown?.user?.typed && !showError ? (
                    <p className="slip">{shown.user.content}</p>
                  ) : null}
                  {turns.map(({ reply }) =>
                    reply ? (
                      <div key={reply.id} className="turn" hidden={showError || reply.id !== shown?.reply?.id} data-lead={leadOf(reply.content) ? "lid" : undefined}>
                        {reply.content ? (
                          <Renderer
                            library={library}
                            response={reply.content}
                            isStreaming={reply.id === streamingId}
                            toolProvider={toolProvider}
                            queryLoader={null}
                            onAction={onAction}
                            onStateUpdate={(state) => sheetState.current.set(reply.id, state)}
                            onParseResult={(r) => r?.stateDeclarations && sheetDefaults.current.set(reply.id, r.stateDeclarations)}
                          />
                        ) : null}
                      </div>
                    ) : null,
                  )}
                  {showError ? (
                    <div className="turn">
                      <section className="sheet sheet--oops" role="alert">
                        <p className="say">{error}</p>
                        <p className="say say--note">Your choices are still here.</p>
                        <div className="actions actions--tip">
                          <button type="button" className="btn-primary tip" onClick={retry}>
                            <span className="tip__label">Try again</span>
                            <svg className="tip__arrow" viewBox="0 0 24 40" aria-hidden>
                              <path d="M12 2v32M3 26l9 9 9-9" />
                            </svg>
                          </button>
                        </div>
                      </section>
                    </div>
                  ) : null}
                </Facet>
              );
            })
          : null}

        {interrupt ? (
          <div className="interrupt" role="alert">
            <strong className="interrupt__title">It&apos;s your turn</strong>
            <p className="interrupt__text">{interrupt.text}</p>
          </div>
        ) : null}

        {showStarters ? (
          <div className="starters">
            {STARTERS.map((line) => (
              <button key={line} type="button" className="starter" onMouseDown={(e) => e.preventDefault()} onClick={() => ask(line)}>
                {line}
              </button>
            ))}
          </div>
        ) : null}

        <form className="composer" onSubmit={submit}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Or say it your way…"
            aria-label="Tell Crane in your own words"
          />
          <button type="submit" disabled={!draft.trim() || !!streamingId} aria-label="Fold it in">
            <svg viewBox="0 0 20 20" aria-hidden>
              <path d="M4 10h12M11 5l5 5-5 5" />
            </svg>
          </button>
        </form>

        <div className="intro" aria-hidden={entered}>
          <KamiCrane />
          <p>
            <b>Joining the queue</b>
            <span>Festival Lumen · Arena Dorsale</span>
          </p>
        </div>

        {booked && outro !== "none" && outro !== "closing" ? <Finale booked={booked} still={outro !== "sending"} /> : null}
      </div>
    </main>
  );
}
