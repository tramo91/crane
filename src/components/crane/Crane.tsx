"use client";

import { Renderer, type ActionEvent } from "@openuidev/react-lang";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Diorama } from "@/components/crane/Diorama";
import { library } from "@/lib/library";
import { demo, makeToolProvider } from "@/lib/tool-provider";

type Msg = { id: string; role: "user" | "assistant"; content: string; hidden?: boolean };

const KICKOFF = "I just joined the queue for Festival Lumen.";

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

export function Crane() {
  const sessionId = useSessionId();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const started = useRef(false);
  const history = useRef<Msg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  const toolProvider = useMemo(() => (sessionId ? makeToolProvider(sessionId) : null), [sessionId]);

  const send = useCallback(async (text: string, hidden = false) => {
    const user: Msg = { id: newId(), role: "user", content: text, hidden };
    const reply: Msg = { id: newId(), role: "assistant", content: "" };
    const convo = [...history.current, user];
    history.current = [...convo, reply];
    setMessages(history.current);
    setStreamingId(reply.id);
    setError(null);

    const update = (content: string) => {
      history.current = history.current.map((m) => (m.id === reply.id ? { ...m, content } : m));
      setMessages(history.current);
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: convo.map(({ role, content }) => ({ role, content })),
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
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setStreamingId(null);
    }
  }, []);

  // Moment one: joining the queue. The model answers with the ticket.
  useEffect(() => {
    if (!sessionId || started.current) return;
    started.current = true;
    void send(KICKOFF, true);
  }, [sessionId, send]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, streamingId]);

  // Hidden demo controls: Shift+Alt+S jumps near your turn, Shift+Alt+R resets the queue.
  useEffect(() => {
    if (!sessionId) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || !e.altKey) return;
      if (e.code === "KeyS") void demo.skip(sessionId);
      if (e.code === "KeyR") void demo.reset(sessionId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sessionId]);

  const onAction = useCallback(
    (event: ActionEvent) => {
      if (event.type === "continue_conversation" && !streamingId) {
        void send(event.humanFriendlyMessage);
      }
    },
    [send, streamingId],
  );

  const retry = () => {
    const lastUser = [...history.current].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    history.current = history.current.filter((m) => m.id !== lastUser.id);
    void send(lastUser.content, lastUser.hidden);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || streamingId) return;
    setDraft("");
    void send(text);
  };

  // One more fold of the crane for every answer that has arrived.
  const craneStage = Math.min(5, messages.filter((m) => m.role === "assistant" && m.content).length);

  return (
    <Diorama craneStage={craneStage}>
      <div className="phone">
        <header className="phone__bar">
          <span className="brand">Crane</span>
          <span className="phone__event">Festival Lumen · Arena Dorsale</span>
          <span className="pips" role="img" aria-label={`Your wish: fold ${craneStage} of 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <i key={i} className="pip" data-on={i <= craneStage || undefined} />
            ))}
          </span>
        </header>

        <div className="feed">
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
              <p>{error}</p>
              <button type="button" onClick={retry}>
                Try again
              </button>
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
      </div>
    </Diorama>
  );
}
