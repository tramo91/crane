/** Tools the Renderer runs for Query()/Mutation(), without going back to the model. */
async function callTool(name: string, sessionId: string, args: Record<string, unknown>) {
  const res = await fetch(`/api/tools/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...args, sessionId }),
  });
  if (!res.ok) throw new Error(`${name} failed (${res.status})`);
  return res.json();
}

/** The wish outlives the tab: it is kept on this device for the next drop. */
const WISH_KEY = "crane:wish";

export function readSavedWish(): Record<string, unknown> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(WISH_KEY);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function forgetSavedWish() {
  if (typeof window !== "undefined") localStorage.removeItem(WISH_KEY);
}

type Args = Record<string, unknown>;
const NAMES = ["queue_position", "ticket_types", "inventory", "turn_result", "take_seats"] as const;

export function makeToolProvider(sessionId: string) {
  const tools: Record<string, (args: Args) => Promise<unknown>> = {};
  for (const name of NAMES) tools[name] = (args) => callTool(name, sessionId, args);

  tools.save_wish = async (args) => {
    const out = (await callTool("save_wish", sessionId, args)) as { ok: boolean; wish: unknown };
    if (out?.ok && typeof window !== "undefined") localStorage.setItem(WISH_KEY, JSON.stringify(out.wish));
    return out;
  };
  tools.get_wish = async (args) => {
    const out = (await callTool("get_wish", sessionId, args)) as { wish: unknown };
    if (out?.wish) return out;
    const local = readSavedWish();
    if (local) {
      // A new tab has a new queue session: give the server the saved wish back.
      void callTool("save_wish", sessionId, local);
      return { wish: local };
    }
    return { wish: null };
  };
  return tools;
}

export const demo = {
  skip: (sessionId: string) => callTool("demo_skip", sessionId, {}),
  reset: (sessionId: string) => callTool("demo_reset", sessionId, {}),
  syncWish: (sessionId: string, wish: Record<string, unknown>) => callTool("save_wish", sessionId, wish),
};
