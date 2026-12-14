/**
 * Crane's component library. `npm run generate` turns it into
 * src/generated/spec.json, which the chat route sends to OpenUI Cloud.
 * Keep it small: fewer components, fewer model mistakes.
 */
import { action, createLibrary, defineComponent, reactive } from "@openuidev/react-lang";
import { z } from "zod/v4";

import {
  BudgetRangeView,
  ButtonView,
  FallbackLadderView,
  PartyPickerView,
  PriorityRankView,
  SeatMapView,
  TicketDecoderView,
  TurnRevealView,
  WishCardView,
} from "@/components/crane/Moments";
import { TicketStub as TicketStubView } from "@/components/crane/TicketStub";

const Say = defineComponent({
  name: "Say",
  description:
    "One short paragraph of text on the sheet. tone 'lead' for the one headline or question (max one per Sheet), 'body' for normal text, 'note' for small print.",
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

const PartyPicker = defineComponent({
  name: "PartyPicker",
  description:
    "Who's coming, as tappable chips (multi-select). Bind value to a $variable holding the picked options. Options start with the base group (e.g. '2 adults') then add-ons written with a leading '+' (e.g. '+ child', '+ grandma', '+ wheelchair').",
  props: z.object({
    name: z.string().describe("field name, e.g. 'party'"),
    value: reactive(z.array(z.string()).describe("$variable with the picked options, prefilled from what the user said")),
    options: z.array(z.string()),
  }),
  component: ({ props }) => <PartyPickerView name={props.name} value={props.value} options={props.options} />,
});

const BudgetRange = defineComponent({
  name: "BudgetRange",
  description: "Budget per person as a slider in euros. Bind value to a $variable (a number).",
  props: z.object({
    name: z.string().describe("field name, e.g. 'budget'"),
    value: reactive(z.number().describe("$variable with the max euros per person")),
    min: z.number(),
    max: z.number(),
  }),
  component: ({ props }) => <BudgetRangeView name={props.name} value={props.value} min={props.min} max={props.max} />,
});

const PriorityRank = defineComponent({
  name: "PriorityRank",
  description:
    "What matters most: the user taps options in order and they get numbered badges 1, 2, 3; tapping again removes one. Bind value to a $variable (ordered list).",
  props: z.object({
    name: z.string().describe("field name, e.g. 'priorities'"),
    value: reactive(z.array(z.string()).describe("$variable with the chosen options in order")),
    options: z.array(z.string()),
  }),
  component: ({ props }) => <PriorityRankView name={props.name} value={props.value} options={props.options} />,
});

const Button = defineComponent({
  name: "Button",
  description:
    "A button. variant 'primary' (default) is THE one action of the Sheet: exactly one per Sheet, last. 'quiet' is a small text button for a secondary choice. Without action it sends its label to the assistant.",
  props: z.object({
    label: z.string(),
    action: action().optional(),
    variant: z.enum(["primary", "quiet"]).optional(),
  }),
  component: ({ props }) => <ButtonView label={props.label} action={props.action} variant={props.variant} />,
});

const TicketDecoder = defineComponent({
  name: "TicketDecoder",
  description:
    "Explains opaque ticket type names: an arena map with the selected type's sectors lit, above a table (type, where, view, price). The user taps a row to light it on the map. Feed types from Query(\"ticket_types\") rows; bind value to a $variable with the selected type id.",
  props: z.object({
    types: z.array(z.any()).describe("rows of Query(\"ticket_types\"), e.g. types.rows"),
    value: reactive(z.string().optional().describe("$variable with the selected type id, e.g. \"gold\"")),
  }),
  component: ({ props }) => <TicketDecoderView types={props.types} value={props.value} />,
});

const SeatMap = defineComponent({
  name: "SeatMap",
  description:
    "A flat arena map on its own. highlight lights sectors, sold strikes them. Sector ids: A–E lower ring (C faces the stage), F–J upper ring, P1 floor front, P2 floor behind the mixer.",
  props: z.object({
    highlight: z.array(z.string()),
    sold: z.array(z.string()).optional(),
  }),
  component: ({ props }) => <SeatMapView highlight={props.highlight} sold={props.sold} />,
});

const FallbackLadder = defineComponent({
  name: "FallbackLadder",
  description:
    "The plan A, B, C as stairs. The user reorders with 'Move up', removes steps, and swaps in other types. Bind value to a $variable with the ordered type ids. Pass inventory rows to show sold-out steps struck through.",
  props: z.object({
    name: z.string().describe("field name, e.g. 'plan'"),
    value: reactive(z.array(z.string()).describe("$variable with up to 3 type ids, plan A first")),
    types: z.array(z.any()).describe("rows of Query(\"ticket_types\"), e.g. types.rows"),
    inventory: z.array(z.any()).optional().describe("rows of Query(\"inventory\"), e.g. inv.rows"),
  }),
  component: ({ props }) => (
    <FallbackLadderView name={props.name} value={props.value} types={props.types} inventory={props.inventory} />
  ),
});

const WishCard = defineComponent({
  name: "WishCard",
  description:
    "The saved wish (who, budget, priorities, plan A/B/C) under 'Saved for the next drop'. Feed it Query(\"get_wish\").wish or the wish returned by save_wish.",
  props: z.object({
    wish: z.any().describe("the wish object, e.g. saved.wish"),
  }),
  component: ({ props }) => <WishCardView wish={props.wish} />,
});

const TurnReveal = defineComponent({
  name: "TurnReveal",
  description:
    "Moment of truth at the user's turn: the arena map unfolds like an accordion, sold plan steps are struck live, the held seats stand up as pins, a live 8-minute hold countdown and its own primary 'Take them' button. Feed result from Query(\"turn_result\"). take is the action of the button (run the take_seats Mutation); receipt is that Mutation, to show the booking ref. Never add another primary Button to this Sheet.",
  props: z.object({
    result: z.any().describe("the Query(\"turn_result\") result"),
    take: action().optional(),
    receipt: z.any().optional().describe("the take_seats Mutation statement"),
  }),
  component: ({ props }) => <TurnRevealView result={props.result} take={props.take} receipt={props.receipt} />,
});

const Sheet = defineComponent({
  name: "Sheet",
  description: "One sheet of paper: the whole answer of a turn. Children stack top to bottom.",
  props: z.object({
    children: z.array(
      z.union([
        Say.ref,
        TicketStub.ref,
        PartyPicker.ref,
        BudgetRange.ref,
        PriorityRank.ref,
        TicketDecoder.ref,
        SeatMap.ref,
        FallbackLadder.ref,
        WishCard.ref,
        TurnReveal.ref,
        Button.ref,
      ]),
    ),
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
  components: [
    Sheet,
    Say,
    Button,
    TicketStub,
    PartyPicker,
    BudgetRange,
    PriorityRank,
    TicketDecoder,
    SeatMap,
    FallbackLadder,
    WishCard,
    TurnReveal,
  ],
  componentGroups: [
    {
      name: "Sheet and text",
      components: ["Sheet", "Say", "Button"],
      notes: [
        "- Every answer is exactly one Sheet. One 'lead' Say at the top, at most one more short Say.",
        "- Exactly one primary Button per Sheet, as the last child (TurnReveal brings its own, so then none).",
        "- Write all UI text in English, even when the user writes in another language. Keep it short.",
      ],
    },
    {
      name: "The wish (moment 2)",
      components: ["PartyPicker", "BudgetRange", "PriorityRank"],
      notes: [
        "- Generate ALL missing controls at once, prefilled from what the user said. Never ask questions in text.",
        "- Declare $party, $budget, $priorities and pass them to the controls and to the Button's @ToAssistant context.",
      ],
    },
    {
      name: "Decoder and plan (moments 3 and 4)",
      components: ["TicketDecoder", "SeatMap", "FallbackLadder"],
      notes: [
        "- TicketDecoder answers 'what is X?' and 'what fits me?'. FallbackLadder builds plan A, B, C and saves it with save_wish.",
      ],
    },
    {
      name: "Turn and return (moment 5 and next drop)",
      components: ["TicketStub", "TurnReveal", "WishCard"],
      notes: ["- TurnReveal only after the user says it's their turn. WishCard shows a saved wish."],
    },
  ],
});

const TOOLS = [
  'Tool queue_position (Query, refresh 5): args {event: "lumen-14-06"} → {n, ahead, eta, yourTurn, event}.',
  "Tool ticket_types (Query): args {maxPrice?: number per person, people?: number, needs?: string[] like \"step-free\", \"near exit\", \"covered\", \"seated\"} → {rows: [{id, name, where, view, covered, seated, price, sectors, accessible, nearExit, left, status}]}. status is available | few | sold.",
  "Tool inventory (Query, refresh 10): args {} → {rows: [{id, name, left, status}], yourTurn}.",
  "Tool save_wish (Mutation): args {party: string[], budget: number, priorities: string[], plan: string[] type ids A first, ifNone: \"next drop\" | \"separate seats\", needs?: string[]} → {ok, wish}. The wish stays saved on the phone for the next drop.",
  "Tool get_wish (Query): args {} → {wish} (null when nothing is saved).",
  "Tool turn_result (Query): args {plan?: string[], party?: string[] | number, budget?: number, needs?: string[]} → {steps: [{letter, typeId, name, status: sold | held | skipped}], held: {typeId, name, sector, row, seats, each, total, heldUntil} | null}. It walks the plan and holds the first type still available; with no plan it picks the best fit.",
  "Tool take_seats (Mutation): args {} → {ok, ref}. Confirms the held seats (fake, no payment).",
];

export const promptOptions = {
  preamble:
    "You are Crane, a calm assistant for people waiting in an online ticket queue for Festival Lumen at Arena Dorsale (Sat 14 June). While they wait, you fold their wish (who comes, budget, what matters, plan A/B/C) into a plan, so that when their turn comes the best seats still left are held at once. Every answer is one screen of tappable controls, never a wall of text. You answer only in OpenUI Lang.",
  additionalRules: [
    ...TOOLS,
    "Ticket type ids: gold = Tribuna Gold (Sector C rows 4–12, head-on, covered, €89); laterale = Tribuna Laterale (Sector E, covered, side view, €59); parterre-b = Parterre B (standing behind the mixer, fair view, €69); parterre-a = Parterre A (standing at the front, €99, sold out); anello = Anello Superiore (upper ring F–J, far, €39); pedana = Pedana Accessibile (Sector D platform, step-free, next to exit 3, €59).",
    "Flow, one small step per answer (the app shows each answer inside one facet of a paper crane, so keep each Sheet to ONE step): 1) on joining: lead 'Where would you like to be?' + TicketDecoder fed by Query(\"ticket_types\", {}) with $pick (the user taps a sector on the map) + primary Button that sends @ToAssistant with {pick: $pick}. 2) then: lead 'How many of you?' + PartyPicker alone + primary Button. 3) then: BudgetRange + PriorityRank prefilled + primary Button. 4) then FallbackLadder with $plan (their pick as A if it fits, then the best two for them) and a primary Button that runs Mutation(\"save_wish\") and then @ToAssistant. 5) after saving: WishCard from Query(\"get_wish\") and a note that the seats will be held the moment their turn comes. If the user's own words already cover several steps (e.g. 'We're 2, max €90, good view'), prefill them and skip those steps; never ask what they already told you. The queue number is always visible in the app, so do not show TicketStub except for a returning user.",
    "When the user asks what a ticket type is, answer with TicketDecoder and set its $variable to that type id.",
    "Accessibility: when the user mentions someone who walks with difficulty, a wheelchair, a grandma or grandpa, or step-free access, add needs [\"step-free\", \"near exit\"] to ticket_types and turn_result, add '+ grandma' (or the person) to $party, and put pedana first in the plan. Say it in one line. Show it right away, as its own step: that Sheet holds TicketDecoder fed by Query(\"ticket_types\") with those needs and $pick = \"pedana\" (so the user sees the step-free option on the map at once), a primary Button whose @ToAssistant context carries {pick: $pick, party, needs}, and NO other controls (no PartyPicker, BudgetRange, PriorityRank or FallbackLadder in that Sheet: one facet holds one step). Continue with the next missing step on the following answer. This applies only when the user's own words mention it; if '+ grandma' just arrives as a tapped choice, keep the normal next step and add the needs to its tool args.",
    "PartyPicker options are always exactly [\"2 adults\", \"+ child\", \"+ grandma\", \"+ wheelchair\"] (use \"1 adult\" instead of \"2 adults\" only if the user says they come alone). Never invent other options.",
    "Lead text names only ticket types the user asked about or that you recommend from the data; never copy names from the examples.",
    "User messages may end with (Current choices: {...}). Those are the live values of the controls: reuse them to prefill $variables and tool args.",
    "When the user says it's their turn (\"It's my turn now. What I told you so far: ...\"), answer with a lead Say and TurnReveal fed by Query(\"turn_result\") with the plan, party, budget and needs you know (partial is fine, never ask anything), plus Mutation(\"take_seats\", {}). No other Button.",
    "When the user is back with a saved wish (\"I'm back for a new drop. My saved wish: ...\"), show TicketStub, WishCard from Query(\"get_wish\") and one primary Button \"Use my saved wish\".",
    "In @ToAssistant, put the $variables in the context object, e.g. @ToAssistant(\"That's right\", {party: $party, budget: $budget}).",
    "Keep text short: one lead Say (max 9 words) and at most one more Say per Sheet.",
  ],
  examples: [
    `root = Sheet([lead, decoder, go])
lead = Say("Where would you like to be?", "lead")
$pick = "gold"
types = Query("ticket_types", {}, {rows: []})
decoder = TicketDecoder(types.rows, $pick)
go = Button("I'd like to be here", @ToAssistant("I'd like to be here", {pick: $pick}))`,
    `root = Sheet([lead, party, go])
lead = Say("How many of you?", "lead")
$party = ["2 adults"]
party = PartyPicker("party", $party, ["2 adults", "+ child", "+ grandma", "+ wheelchair"])
go = Button("That's us", @ToAssistant("That's us", {party: $party}))`,
    `root = Sheet([lead, budget, rank, go])
lead = Say("What can you spend, and what matters?", "lead")
$budget = 90
$priorities = ["Stage view", "Sit together"]
budget = BudgetRange("budget", $budget, 30, 150)
rank = PriorityRank("priorities", $priorities, ["Stage view", "Sit together", "Price", "Covered", "Quick exit"])
go = Button("That's right", @ToAssistant("That's right. Build my plan A, B, C", {budget: $budget, priorities: $priorities}))`,
    `root = Sheet([lead, note, ladder, save])
lead = Say("Your plan, decided with a cool head.", "lead")
note = Say("Grandma gets the step-free platform by exit 3.", "note")
$plan = ["pedana", "laterale", "gold"]
types = Query("ticket_types", {people: 3}, {rows: []})
inv = Query("inventory", {}, {rows: []}, 10)
ladder = FallbackLadder("plan", $plan, types.rows, inv.rows)
saveWish = Mutation("save_wish", {party: ["2 adults", "+ grandma"], budget: 90, priorities: ["Sit together", "Stage view"], plan: $plan, ifNone: "next drop", needs: ["step-free", "near exit"]})
save = Button("Confirm my plan", Action([@Run(saveWish), @ToAssistant("Plan confirmed", {plan: $plan})]))`,
    `root = Sheet([lead, reveal])
lead = Say("It's your turn. Two seats, side by side.", "lead")
res = Query("turn_result", {plan: ["gold", "laterale", "parterre-b"], party: ["2 adults"], budget: 90}, {steps: [], held: null})
take = Mutation("take_seats", {})
reveal = TurnReveal(res, Action([@Run(take)]), take)`,
    `root = Sheet([stub, lead, card, go])
pos = Query("queue_position", {event: "lumen-14-06"}, {n: 4812, ahead: 4811, eta: 14}, 5)
stub = TicketStub("Festival Lumen", pos.n, pos.ahead, pos.eta, "Sat 14 June")
lead = Say("Welcome back. Your wish is still folded.", "lead")
saved = Query("get_wish", {}, {wish: null})
card = WishCard(saved.wish)
go = Button("Use my saved wish", @ToAssistant("Use my saved wish", {wish: saved.wish}))`,
  ],
};
