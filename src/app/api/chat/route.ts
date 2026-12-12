import librarySpec from "@/generated/spec.json";
import { createOpenAI } from "@ai-sdk/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { streamText, type ModelMessage } from "ai";

// The generated spec carries the library and its prompt options; generateSystemPrompt takes them separately.
const { promptOptions, ...library } = librarySpec;

export const runtime = "nodejs";

/** Free OpenUI Cloud model by default; override with CRANE_MODEL in .env.local. */
const MODEL = process.env.CRANE_MODEL || "google/gemini-4-hydrogen-free";

const system = generateSystemPrompt({ cloud: true, library, promptOptions });

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  const apiKey = process.env.THESYS_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: { message: "THESYS_API_KEY is missing. Run: npx @openuidev/cli@latest generate-api-key" } },
      { status: 500 },
    );
  }

  const body = (await req.json().catch(() => null)) as { messages?: ChatMessage[] } | null;
  const messages = (body?.messages ?? []).filter(
    (m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string",
  );
  if (messages.length === 0 || messages.at(-1)?.role !== "user") {
    return Response.json({ error: { message: "messages must end with a user message" } }, { status: 400 });
  }

  const openai = createOpenAI({ baseURL: "https://api.thesys.dev/v1", apiKey });
  const result = streamText({
    model: openai.chat(MODEL),
    system,
    messages: messages as ModelMessage[],
    abortSignal: req.signal,
    onError: ({ error }) => console.error("[crane] model error", error),
  });

  return result.toTextStreamResponse();
}
