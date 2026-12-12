/**
 * When the user's turn arrived, so the reveal can show "From your turn to
 * your seats: N s". Crane.tsx starts it; TurnReveal reads it.
 */
let startedAt: number | null = null;

export const turnClock = {
  start(at = Date.now()) {
    startedAt = at;
  },
  clear() {
    startedAt = null;
  },
  get(): number | null {
    return startedAt;
  },
};
