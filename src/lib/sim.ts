/**
 * Fake backend for the demo: one invented event, a simulated queue with an
 * accelerated clock. Lives in server memory; nothing here is real ticketing.
 */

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
}
