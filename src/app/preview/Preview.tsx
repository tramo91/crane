"use client";

import { Renderer, type ActionEvent, type OpenUIError } from "@openuidev/react-lang";
import { useMemo, useState } from "react";

import { library, promptOptions } from "@/lib/library";
import { makeToolProvider } from "@/lib/tool-provider";
import "@/styles/styleguide.css";

const MOMENTS = [
  "1 · Ticket",
  "2 · Wish",
  "3 · Decoder",
  "4 · Plan A, B, C",
  "5 · Your turn",
  "Next drop · saved wish",
];

const LOAD = Date.now().toString(36);

const SAMPLE_WISH = {
  party: ["2 adults", "+ grandma"],
  budget: 90,
  priorities: ["Sit together", "Stage view"],
  plan: ["pedana", "laterale", "gold"],
  needs: ["step-free", "near exit"],
  ifNone: "next drop",
};

/** Dev-only: every promptOptions example through the real Renderer and tools, no model call. */
export function Preview() {
  const toolProviders = useMemo(
    () =>
      promptOptions.examples.map((_, i) => {
        // A fresh queue per page load: the clock keeps running, and an old session would already be at its turn.
        const tools = makeToolProvider(`preview-${i + 1}-${LOAD}`);
        // The "next drop" example needs a wish already saved on this phone.
        const getWish = tools.get_wish;
        tools.get_wish = async (args) => {
          const out = (await getWish(args)) as { wish: unknown };
          return out.wish ? out : { wish: SAMPLE_WISH };
        };
        return tools;
      }),
    [],
  );
  const [log, setLog] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<number, OpenUIError[]>>({});

  const onAction = (i: number) => (e: ActionEvent) => {
    const line = `#${i + 1} ${e.type}: ${e.humanFriendlyMessage} ${JSON.stringify(e.params?.context ?? {})}`;
    console.log("[preview action]", line);
    setLog((l) => [...l, line]);
  };

  return (
    <main className="stage">
      <div className="phone">
        <div className="feed" style={{ paddingBottom: 40 }}>
          {promptOptions.examples.map((program, i) => (
            <div key={i} data-example={i + 1} style={{ display: "contents" }}>
              <h2 className="sg-cap">{MOMENTS[i] ?? `Example ${i + 1}`}</h2>
              <Renderer
                library={library}
                response={program}
                toolProvider={toolProviders[i]}
                queryLoader={null}
                onAction={onAction(i)}
                onError={(list) => {
                  if (list.length) console.error("[preview]", i + 1, JSON.stringify(list));
                  setErrors((prev) => (list.length || prev[i] ? { ...prev, [i]: list } : prev));
                }}
              />
              {errors[i]?.length ? (
                <div className="oops" role="alert">
                  <p>{errors[i].map((e) => e.message).join(" · ")}</p>
                </div>
              ) : null}
            </div>
          ))}
          <p className="say say--note" data-testid="action-log">
            {log.length ? log.join(" | ") : "No actions yet."}
          </p>
        </div>
      </div>
    </main>
  );
}
