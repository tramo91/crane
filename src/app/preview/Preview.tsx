"use client";

import { Renderer } from "@openuidev/react-lang";
import { useMemo } from "react";

import { Frame } from "@/components/crane/Frame";
import { library, promptOptions } from "@/lib/library";
import { makeToolProvider } from "@/lib/tool-provider";

export function Preview() {
  const toolProvider = useMemo(() => makeToolProvider("preview"), []);
  return (
    <Frame>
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
    </Frame>
  );
}
