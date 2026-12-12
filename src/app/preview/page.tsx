import { notFound } from "next/navigation";

import { Preview } from "./Preview";

/** Dev-only: renders the library's example program without calling the model. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Preview />;
}
