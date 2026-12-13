"use client";

import { Renderer, type ActionEvent } from "@openuidev/react-lang";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { FoldCrane, SEGMENTS } from "@/components/crane/FoldCrane";
import { Board } from "@/components/crane/Frame";
import { partySize, typeById } from "@/lib/catalog";
import { library } from "@/lib/library";
import { demo, makeToolProvider, readSavedWish } from "@/lib/tool-provider";
import { turnClock } from "@/lib/turn-clock";

/** content is what the feed shows; model (when set) is what the model reads instead. */
type Msg = { id: string; role: "user" | "assistant"; content: string; model?: string; hidden?: boolean; turn?: boolean };
type Choices = Record<string, unknown>;

const KICKOFF = "I just joined the queue for Festival Lumen.";
const POLL_MS = 3000;
const STARTERS = [
  "We're 2, max €90 each, good view, sit together",
  "What is Tribuna Gold?",
  "Grandma is coming, she walks slowly",
];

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

/** The segments the crane unfolds into, in the order the turns arrive. */
const SEGMENT_NAMES = ["Queue", "Wish", "Tickets", "Plan", "Seats"];
const LAST = SEGMENTS - 1;

type Turn = { user?: Msg; reply?: Msg };
type Booked = { seats: string; name: string; total?: number; ref?: string | null; elapsed?: number | null };
type Note = { short: string; long: string };

/**
 * Turn → segment, by order and nothing else: the first answer is the queue, then the wish, the tickets,
 * the plan. The answer to "it's my turn" is always the last segment (seats). Extra turns stay in the
 * segment that is open; a segment is never gone back to.
 */
function bySegment(messages: Msg[]) {
  const segments: Turn[][] = Array.from({ length: SEGMENTS }, () => []);
  let user: Msg | undefined;
  let order = 0;
  let latest = 0;
  for (const m of messages) {
    if (m.role === "user") {
      user = m;
      continue;
    }
    latest = user?.turn ? LAST : Math.max(latest, Math.min(order, LAST - 1));
    order += 1;
    segments[latest].push({ user, reply: m });
    user = undefined;
  }
  if (user) segments[latest].push({ user }); // a wish whose answer failed: it waits next to "Try again"
  return { segments, latest };
}

const lastWord = (name: string | undefined) => name?.split(" ").at(-1) ?? "";

/** What was decided in a segment, for its label: "3 · €90" and "2 adults + grandma · up to €90 each". */
function noteFor(c: Choices): Note | null {
  const party = list(c.party);
  const budget = Number(c.budget);
  const hasBudget = Number.isFinite(budget) && budget > 0;
  if (party.length || hasBudget) {
    const people = partySize(party);
    return {
      short: [party.length ? `${people} ppl` : "", hasBudget ? `€${budget}` : ""].filter(Boolean).join(" · "),
      long: [party.join(" "), hasBudget ? `up to €${budget} each` : ""].filter(Boolean).join(" · "),
    };
  }
  const plan = list(c.plan).map((id) => typeById(id)?.name).filter(Boolean) as string[];
  if (plan.length) {
    return { short: plan.map((_, i) => "ABC"[i]).filter(Boolean).join(" · "), long: plan.slice(0, 3).map((n, i) => `${"ABC"[i]} ${lastWord(n)}`).join(" · ") };
  }
  const pick = typeById(c.pick ?? c.first)?.name;
  if (pick) return { short: lastWord(pick), long: `${pick} first` };
  const pri = list(c.priorities);
  if (pri.length) return { short: pri[0], long: pri.slice(0, 3).join(" · ") };
  return null;
}

export function Crane() {
  const sessionId = useSessionId();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [interrupt, setInterrupt] = useState<{ text: string; priorities: string[] } | null>(null);
  /** The segment the user reopened to look at; null follows the newest turn. */
  const [view, setView] = useState<number | "booked" | null>(null);
  /** What each closed segment decided, written when the next turn is asked for. */
  const [notes, setNotes] = useState<(Note | null)[]>([]);
  const [booked, setBooked] = useState<Booked | null>(null);
  /** The ending: panels fold shut, the crane folds itself back and flies, the confirmation is left. */
  const [outro, setOutro] = useState<"none" | "closing" | "flying" | "done">("none");
  const outroRef = useRef(false);
  const queueNo = useRef<number | null>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const send = useCallback(async (text: string, opts: { hidden?: boolean; model?: string; turn?: boolean } = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // Each segment that has turns is labelled with what its controls say right now.
    const closing = bySegment(history.current);
    setNotes((before) =>
      closing.segments.map((turns, i) => {
        if (i === 0 && before[0]) return before[0]; // the number you drew stays on the ticket
        const c: Choices = {};
        for (const t of turns) {
          if (t.reply) Object.assign(c, readChoices(sheetDefaults.current.get(t.reply.id)), readChoices(sheetState.current.get(t.reply.id)));
        }
        if (i === 0 && queueNo.current) {
          const no = `No. ${queueNo.current.toLocaleString("en-US")}`;
          return { short: no, long: `${no} in line` };
        }
        return noteFor(c);
      }),
    );
    setView(null);

    const user: Msg = { id: newId(), role: "user", content: text, model: opts.model, hidden: opts.hidden, turn: opts.turn };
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
        const pos = (await res.json()) as { yourTurn?: boolean; n?: number };
        if (typeof pos.n === "number") queueNo.current = pos.n;
        if (alive && pos.yourTurn && !turnHandled.current) {
          turnHandled.current = true;
          onTurn();
        }
      } catch {
        /* the next poll tries again */
      }
    };
    const t = setInterval(poll, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [sessionId, onTurn]);

  // Inside the open segment: while an answer arrives, follow it; once it is in, show the new sheet
  // from its top (the reveal and the ladder are taller than the screen).
  useEffect(() => {
    const feed = roomRef.current?.querySelector('.fold-panel[data-open="true"] .feed');
    if (!feed) return;
    if (streamingId || error) {
      feed.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "end" });
      return;
    }
    const sheets = feed.querySelectorAll(".sheet");
    const last = sheets[sheets.length - 1];
    const t = setTimeout(() => last?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    return () => clearTimeout(t);
  }, [messages.length, streamingId, error]);

  // A folded segment opened again starts from its top, where the label of what was decided is.
  useEffect(() => {
    if (view === null) return;
    const feeds = roomRef.current?.querySelectorAll(".fold-panel > .feed");
    const feed = feeds?.[view === "booked" ? feeds.length - 1 : view];
    if (feed) feed.scrollTop = 0;
  }, [view]);

  // "Take them" went through (TurnReveal says so): fold everything shut, let the crane fly, leave the confirmation.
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
        next[LAST] = { short: "Taken", long: detail.seats };
        return next;
      });
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setOutro("done");
        setView("booked");
        return;
      }
      const flight = window.matchMedia("(min-width: 960px)").matches ? 2950 : 2450;
      setOutro("closing");
      timers.push(setTimeout(() => setOutro("flying"), 520));
      timers.push(
        setTimeout(() => {
          setOutro("done");
          setView("booked");
        }, 520 + flight),
      );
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
    void send(lastUser.content, { hidden: lastUser.hidden, model: lastUser.model, turn: lastUser.turn });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || streamingId) return;
    setDraft("");
    const choices = collectChoices();
    const extra = Object.keys(choices).length ? `\n\n(Current choices: ${JSON.stringify(choices)})` : "";
    void send(text, { model: text + extra });
  };

  /** A starter line, sent exactly like a typed wish. */
  const ask = (text: string) => {
    if (streamingId) return;
    const choices = collectChoices();
    const extra = Object.keys(choices).length ? `\n\n(Current choices: ${JSON.stringify(choices)})` : "";
    void send(text, { model: text + extra });
  };

  const { segments, latest } = useMemo(() => bySegment(messages), [messages]);
  // The crane stays folded until the first answer starts to arrive, then it opens.
  const opened = !!error || messages.some((m) => m.role === "assistant" && m.content);
  const ending = outro === "closing" || outro === "flying";
  const shown: number | "booked" | null = ending ? null : !opened ? null : view === "booked" && !booked ? latest : (view ?? latest);
  const reviewing = typeof shown === "number" && (shown !== latest || (outro === "done" && view !== null));

  // First screen only: the ticket, the question, and three ways to begin.
  const showStarters =
    !streamingId && !error && !interrupt && messages.length === 2 && messages[0].content === KICKOFF && !!messages[1].content;

  return (
    <main className="stage">
      <Board />

      <div className="phone phone--folds" data-outro={outro} data-fresh={messages.length <= 2}>
        <header className="mast mast--folds">
          <div className="mast__row">
            <span className="brand">Crane</span>
            <span className="mast__event">Festival Lumen · Arena Dorsale</span>
          </div>
          <nav className="segnav" aria-label="Your wish, fold by fold">
            {SEGMENT_NAMES.map((name, i) => {
              const has = opened && segments[i].length > 0;
              const state = shown === i ? "open" : has ? "done" : "next";
              return (
                <button
                  key={name}
                  type="button"
                  className="segnav__item"
                  data-state={state}
                  aria-current={shown === i ? "step" : undefined}
                  disabled={!has || ending}
                  onClick={() => setView(i === latest && outro !== "done" ? null : i)}
                >
                  <span className="segnav__name">
                    <b>{i + 1}</b>
                    {name}
                  </span>
                  <span className="segnav__note">{has && shown !== i ? (notes[i]?.short ?? "") : ""}</span>
                </button>
              );
            })}
          </nav>
          <div className="fold-band" ref={bandRef} />
        </header>

        <div className="folds" ref={roomRef}>
          {!opened ? <p className="folds__wait">Joining the queue</p> : null}
          {interrupt ? (
            <div className="interrupt" role="alert">
              <strong className="interrupt__title">It&apos;s your turn</strong>
              <p className="interrupt__text">{interrupt.text}</p>
              {interrupt.priorities.length ? (
                <div className="field">
                  <div className="field__label">What matters most</div>
                  <div className="rank">
                    {interrupt.priorities.slice(0, 3).map((p, i) => (
                      <span key={p} className="chip" aria-pressed="true">
                        <span className="rank__badge">{i + 1}</span>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {segments.map((turns, i) => (
            <section key={i} className="fold-panel" data-open={shown === i} aria-label={SEGMENT_NAMES[i]} inert={shown !== i}>
              <div className="feed">
                {reviewing && shown === i ? (
                  <div className="review">
                    <span className="review__what">
                      Fold {i + 1} of {SEGMENTS}
                      {notes[i] ? <b>{notes[i]?.long}</b> : null}
                    </span>
                    <button type="button" className="btn-quiet" onClick={() => setView(outro === "done" ? "booked" : null)}>
                      {outro === "done" ? "Back to your booking" : `Back to ${SEGMENT_NAMES[latest].toLowerCase()}`}
                    </button>
                  </div>
                ) : null}
                {turns.map(({ user, reply }) => (
                  <Fragment key={reply?.id ?? user?.id}>
                    {user && !user.hidden ? <p className="wish">{user.content}</p> : null}
                    {!reply ? null : reply.content ? (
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
                    ) : (
                      <section className="sheet sheet--blank" aria-label="Crane is answering">
                        <div className="sheet__fold" aria-hidden />
                        <div className="blank-line" />
                        <div className="blank-line" />
                        <div className="blank-line blank-line--mid" />
                        <div className="blank-line blank-line--short" />
                      </section>
                    )}
                  </Fragment>
                ))}
                {error && i === latest ? (
                  <div className="oops" role="alert">
                    <p>{error} Your choices are still here.</p>
                    <button type="button" onClick={retry}>
                      Try again
                    </button>
                  </div>
                ) : null}
                {showStarters && i === 0 ? (
                  <div className="starters">
                    <div className="field__label">
                      Say it your way <span className="field__hint">or start here</span>
                    </div>
                    {STARTERS.map((line) => (
                      <button key={line} type="button" className="starter" onClick={() => ask(line)}>
                        {line}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>
          ))}

          {booked ? (
            <section className="fold-panel" data-open={shown === "booked"} aria-label="Your booking" inert={shown !== "booked"}>
              <div className="feed">
                <section className="sheet">
                  <p className="say say--lead">They&apos;re yours. See you at the arena.</p>
                  <dl className="receipt">
                    <div className="receipt__seats">
                      <dt>Your seats</dt>
                      <dd>{booked.seats}</dd>
                    </div>
                    <div>
                      <dt>Ticket</dt>
                      <dd>{booked.name}</dd>
                    </div>
                    <div>
                      <dt>Total</dt>
                      <dd>€{Math.round(Number(booked.total) || 0)}</dd>
                    </div>
                    <div>
                      <dt>Booking ref</dt>
                      <dd>{booked.ref ?? "…"}</dd>
                    </div>
                    <div>
                      <dt>When</dt>
                      <dd>Sat 14 June</dd>
                    </div>
                  </dl>
                  <p className="say">Your wish stays saved for the next drop.</p>
                  <p className="say say--note">Demo: no payment taken.</p>
                  {booked.elapsed ? (
                    <p className="metric">
                      From your turn to your seats <strong>{booked.elapsed} s</strong>
                    </p>
                  ) : null}
                </section>
              </div>
            </section>
          ) : null}
        </div>

        <form className="composer" onSubmit={submit}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Tell Crane what you'd like…"
            aria-label="Your wish"
          />
          <button type="submit" disabled={!draft.trim() || !!streamingId}>
            Fold
          </button>
        </form>
      </div>

      <FoldCrane
        mode={outro !== "none" && outro !== "closing" ? "fly" : opened ? "flat" : "crane"}
        active={outro === "none" && typeof shown === "number" ? shown : -1}
        reached={opened ? latest : -1}
        band={bandRef}
        room={roomRef}
      />
    </main>
  );
}
