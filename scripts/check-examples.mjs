// Parses every promptOptions example against the generated library spec.
// Usage: npm run generate && node scripts/check-examples.mjs
import { createParser } from "@openuidev/lang-core";
import fs from "node:fs";

const spec = JSON.parse(fs.readFileSync(new URL("../src/generated/spec.json", import.meta.url), "utf8"));
const parser = createParser(spec.schema, spec.root);
let bad = 0;
spec.promptOptions.examples.forEach((ex, i) => {
  const r = parser.parse(ex);
  const problems = [
    ...r.meta.errors.map((e) => `error: ${JSON.stringify(e)}`),
    ...r.meta.unresolved.map((u) => `unresolved: ${u}`),
    ...r.meta.orphaned.map((o) => `orphaned: ${o}`),
    ...(r.root ? [] : ["no root"]),
  ];
  if (problems.length) bad++;
  console.log(`example ${i + 1}: ${problems.length ? "FAIL" : "ok"} (${r.meta.statementCount} statements, ${r.queryStatements.length} queries, ${r.mutationStatements.length} mutations)`);
  for (const p of problems) console.log("   ", p);
});
process.exit(bad ? 1 : 0);
