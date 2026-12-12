"use client";

import { Renderer, type ActionEvent } from "@openuidev/react-lang";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Frame } from "@/components/crane/Frame";
import { typeById } from "@/lib/catalog";
import { library } from "@/lib/library";
import { demo, makeToolProvider, readSavedWish } from "@/lib/tool-provider";
import { turnClock } from "@/lib/turn-clock";

/** content is what the feed shows; model (when set) is what the model reads instead. */
type Msg = { id: string; role: "user" | "assistant"; content: string; model?: string; hidden?: boolean };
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

export function Crane() {
  const sessionId = useSessionId();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [interrupt, setInterrupt] = useState<{ text: string; priorities: string[] } | null>(null);
  const started = useRef(false);
  const history = useRef<Msg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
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

  const send = useCallback(async (text: string, opts: { hidden?: boolean; model?: string } = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const user: Msg = { id: newId(), role: "user", content: text, model: opts.model, hidden: opts.hidden };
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
    void send(`It's my turn now. What I told you so far: ${JSON.stringify(told)}`, { hidden: true }).finally(() =>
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
        const pos = (await res.json()) as { yourTurn?: boolean };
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

  // While an answer arrives, follow it; once it is in, show the new sheet from its top
  // (the reveal and the ladder are taller than the screen).
  useEffect(() => {
    if (streamingId || error) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      return;
    }
    const sheets = endRef.current?.parentElement?.querySelectorAll(":scope > .sheet, :scope .sheet");
    const last = sheets?.[sheets.length - 1];
    const t = setTimeout(() => (last ?? endRef.current)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    return () => clearTimeout(t);
  }, [messages.length, streamingId, error]);

  // Hidden demo controls: Shift+Alt+S jumps near your turn (~2 s away), Shift+Alt+R resets the queue.
  useEffect(() => {
    if (!sessionId) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || !e.altKey) return;
      if (e.code === "KeyS") void demo.skip(sessionId);
      if (e.code === "KeyR") {
        void demo.reset(sessionId);
        turnHandled.current = false;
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
    void send(lastUser.content, { hidden: lastUser.hidden, model: lastUser.model });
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

  // One more fold of the crane for every answer that has arrived.
  const craneStage = Math.min(5, messages.filter((m) => m.role === "assistant" && m.content).length);

  // First screen only: the ticket, the question, and three ways to begin.
  const showStarters =
    !streamingId && !error && !interrupt && messages.length === 2 && messages[0].content === KICKOFF && !!messages[1].content;

  return (
    <Frame craneStage={craneStage}>
        <div className="feed">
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
          {messages.map((m) =>
            m.role === "user" ? (
              m.hidden ? null : (
                <p key={m.id} className="wish">
                  {m.content}
                </p>
              )
            ) : m.content ? (
              <Renderer
                key={m.id}
                library={library}
                response={m.content}
                isStreaming={m.id === streamingId}
                toolProvider={toolProvider}
                queryLoader={null}
                onAction={onAction}
                onStateUpdate={(state) => sheetState.current.set(m.id, state)}
                onParseResult={(r) => r?.stateDeclarations && sheetDefaults.current.set(m.id, r.stateDeclarations)}
              />
            ) : (
              <section key={m.id} className="sheet sheet--blank" aria-label="Crane is answering">
                <div className="sheet__fold" aria-hidden />
                <div className="blank-line" />
                <div className="blank-line" />
                <div className="blank-line blank-line--mid" />
                <div className="blank-line blank-line--short" />
              </section>
            ),
          )}
          {error ? (
            <div className="oops" role="alert">
              <p>{error} Your choices are still here.</p>
              <button type="button" onClick={retry}>
                Try again
              </button>
            </div>
          ) : null}
          {showStarters ? (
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
          <div ref={endRef} />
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
    </Frame>
  );
}
