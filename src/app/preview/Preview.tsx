"use client";

import { Renderer } from "@openuidev/react-lang";
import { useMemo } from "react";

import { library, promptOptions } from "@/lib/library";
import { makeToolProvider } from "@/lib/tool-provider";

export function Preview() {
  const toolProvider = useMemo(() => makeToolProvider("preview"), []);
  return (
    <main className="stage">
      <div className="phone">
        <div className="feed">
          {promptOptions.examples.map((program, i) => (
            <Renderer
              key={i}
              library={library}
              response={program}
              toolProvider={toolProvider}
              queryLoader={null}
              onError={(errors) => errors.length && console.error("[preview]", errors)}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
