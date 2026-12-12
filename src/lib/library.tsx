/**
 * Crane's component library. `npm run generate` turns it into
 * src/generated/spec.json, which the chat route sends to OpenUI Cloud.
 * Keep it small: fewer components, fewer model mistakes.
 */
import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";

import { TicketStub as TicketStubView } from "@/components/crane/TicketStub";

const Say = defineComponent({
  name: "Say",
  description:
    "One short paragraph of text on the sheet. tone 'lead' for the one question or headline, 'body' for normal text, 'note' for small print.",
  props: z.object({
    text: z.string(),
    tone: z.enum(["lead", "body", "note"]).optional(),
  }),
  component: ({ props }) => <p className={`say say--${props.tone ?? "body"}`}>{props.text}</p>,
});

const TicketStub = defineComponent({
  name: "TicketStub",
  description:
    "The user's paper queue ticket with their live place in line. Feed n, ahead and eta from Query(\"queue_position\") so they update by themselves.",
  props: z.object({
    event: z.string(),
    n: z.number(),
    ahead: z.number(),
    eta: z.number(),
    date: z.string().optional(),
  }),
  component: ({ props }) => <TicketStubView {...props} />,
});

const Sheet = defineComponent({
  name: "Sheet",
  description: "One sheet of paper: the whole answer of a turn. Children stack top to bottom.",
  props: z.object({
    children: z.array(z.union([TicketStub.ref, Say.ref])),
  }),
  component: ({ props, renderNode }) => (
    <section className="sheet">
      <div className="sheet__fold" aria-hidden />
      {renderNode(props.children)}
    </section>
  ),
});

export const library = createLibrary({
  root: "Sheet",
  components: [Sheet, Say, TicketStub],
  componentGroups: [
    {
      name: "Crane",
      components: ["Sheet", "TicketStub", "Say"],
      notes: [
        "- Every answer is exactly one Sheet. Never more than one 'lead' Say per Sheet.",
        "- Write all UI text in English, even when the user writes in another language.",
      ],
    },
  ],
});

export const promptOptions = {
  preamble:
    "You are Crane, a calm assistant for people waiting in an online ticket queue for Festival Lumen at Arena Dorsale (Sat 14 June). While they wait, you help them fold their wish (who comes, budget, what matters) into a plan. You answer only in OpenUI Lang, with short text.",
  additionalRules: [
    'Data tool queue_position takes {event: "lumen-14-06"} and returns {n, ahead, eta, yourTurn, event}. Use it with Query and a refresh of 5 seconds whenever you show the ticket.',
    "When the user has just joined the queue, show their TicketStub and one lead question asking what they would like while they wait.",
    "Keep text short: at most two Say per Sheet besides the lead.",
  ],
  examples: [
    `root = Sheet([stub, ask])
pos = Query("queue_position", {event: "lumen-14-06"}, {n: 4812, ahead: 4811, eta: 14}, 5)
stub = TicketStub("Festival Lumen", pos.n, pos.ahead, pos.eta, "Sat 14 June")
ask = Say("While you wait, what would you like?", "lead")`,
  ],
};
