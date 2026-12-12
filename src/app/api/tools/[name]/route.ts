import {
  getWish,
  inventory,
  queuePosition,
  resetQueue,
  saveWish,
  skipQueue,
  takeSeats,
  ticketTypes,
  turnResult,
} from "@/lib/sim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Args = Record<string, unknown> & { sessionId?: unknown };

/** Runs the tools that generated UI calls through Query() and Mutation(). */
const tools: Record<string, (sessionId: string, args: Args) => unknown> = {
  queue_position: (sessionId) => queuePosition(sessionId),
  ticket_types: (sessionId, args) => ticketTypes(sessionId, args),
  inventory: (sessionId) => inventory(sessionId),
  save_wish: (sessionId, args) => saveWish(sessionId, args),
  get_wish: (sessionId) => getWish(sessionId),
  turn_result: (sessionId, args) => turnResult(sessionId, args),
  take_seats: (sessionId) => takeSeats(sessionId),
  // Demo controls, not exposed to the model.
  demo_skip: (sessionId) => (skipQueue(sessionId), queuePosition(sessionId)),
  demo_reset: (sessionId) => (resetQueue(sessionId), queuePosition(sessionId)),
};

export async function POST(req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const tool = tools[name];
  if (!tool) return Response.json({ error: `Unknown tool ${name}` }, { status: 404 });

  const args = ((await req.json().catch(() => ({}))) ?? {}) as Args;
  const sessionId = typeof args.sessionId === "string" ? args.sessionId.slice(0, 64) : "";
  if (!sessionId) return Response.json({ error: "sessionId is required" }, { status: 400 });

  if (name !== "queue_position") console.log(`[crane] tool ${name}`, JSON.stringify({ ...args, sessionId: undefined }));
  return Response.json(tool(sessionId, args));
}
