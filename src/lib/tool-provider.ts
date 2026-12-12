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

export function makeToolProvider(sessionId: string) {
  return {
    queue_position: (args: Record<string, unknown>) => callTool("queue_position", sessionId, args),
  };
}

export const demo = {
  skip: (sessionId: string) => callTool("demo_skip", sessionId, {}),
  reset: (sessionId: string) => callTool("demo_reset", sessionId, {}),
};
