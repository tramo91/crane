import { notFound } from "next/navigation";

import { StyleGuide } from "./StyleGuide";

/** Dev-only: every moment of the brief as static markup on the shared classes. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <StyleGuide />;
}
