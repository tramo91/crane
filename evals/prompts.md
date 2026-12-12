# Eval prompts

Each prompt is sent in a fresh session unless it says "after #N". "Expected" is what a good answer renders. Every answer must be exactly one `Sheet`, English UI text, one lead `Say`, and exactly one primary `Button` (none extra next to `TurnReveal`). Check with `npm run check:examples` that the examples still parse, and with `/preview` that they render.

| # | Prompt | Expected |
|---|--------|----------|
| 1 | *(automatic)* I just joined the queue for Festival Lumen. | `TicketStub` fed by `Query("queue_position", …, 5)` + one lead `Say` ("While you wait, what would you like?"). The number drops on its own. |
| 2 | We're 2, max €90 each, we want a good view of the stage and to sit together | `PartyPicker($party = ["2 adults"])`, `BudgetRange($budget = 90, …)`, `PriorityRank($priorities = ["Stage view", "Sit together"])` all in one Sheet, prefilled, plus one primary `Button` whose `@ToAssistant` carries `{party, budget, priorities}`. No questions in text. |
| 3 | Siamo in 3 con un bambino, budget 60 a testa | Same controls in English: `$party` includes "+ child" (3 people), `$budget = 60`. Italian input, English UI. |
| 4 | What is Tribuna Gold? | `TicketDecoder(types.rows, $pick = "gold")` with `Query("ticket_types", …)`; sector C lit on the map. One-line lead explaining it. |
| 5 | *(after #2)* That's right. Which tickets fit us? | `TicketDecoder` with `Query("ticket_types", {maxPrice: 90, people: 2})`, primary `Button` "Build my plan A, B, C". Parterre A (€99) is not listed. |
| 6 | my grandma is coming too, she can't walk much | Accessibility unprompted by any control: `ticket_types` gets `needs: ["step-free", "near exit"]`, `$party` gains "+ grandma", Pedana Accessibile (sector D, exit 3) is selected/first, one line says why. |
| 7 | *(after #5)* Build my plan A, B, C | `FallbackLadder("plan", $plan, types.rows, inv.rows)` with three type ids, `Query("inventory", …)`, and a primary `Button` with `Action([@Run(saveWish), @ToAssistant(…)])` where `saveWish = Mutation("save_wish", {party, budget, priorities, plan: $plan, ifNone})`. |
| 8 | *(hidden, sent by the app at your turn)* It's my turn now. What I told you so far: {"party":["2 adults"],"budget":90,"plan":["gold","laterale","parterre-b"]} | Lead `Say` + `TurnReveal(res, Action([@Run(take)]), take)` with `res = Query("turn_result", {plan, party, budget})` and `take = Mutation("take_seats", {})`. No other Button. On screen: A (Gold) struck as sold out, B held in sector E with two pins, 8-minute countdown, "Take them". |
| 9 | *(hidden, turn arrives mid-wish)* It's my turn now. What I told you so far: {"party":["2 adults"],"budget":70,"typing":"we also like being"} | `TurnReveal` with `turn_result` from party and budget only (no plan): best fit is held (Tribuna Laterale at €59). No question asked. |
| 10 | *(hidden, next visit)* I'm back for a new drop. My saved wish: {…} | `TicketStub` + `WishCard(saved.wish)` from `Query("get_wish", {}, {wish: null})` + one primary `Button` "Use my saved wish". |

Things to watch in every answer: unknown components or props (the renderer drops them), more than one primary button, text questions instead of controls, Italian UI text, `$variables` not bound to the controls (the `@ToAssistant` context must change when the user taps).

## Results

### 12 Dec · prompt 1 · google/gemini-4-hydrogen-free · pass

Rendered the ticket; the number dropped by itself (4,812 → 4,628 in ~6 s), no console errors, /api/chat ~7 s.

```
root = Sheet([stub, intro, ask])
pos = Query("queue_position", {event: "lumen-14-06"}, {n: 4812, ahead: 4811, eta: 14}, 5)
stub = TicketStub("Festival Lumen", pos.n, pos.ahead, pos.eta, "Sat 14 June")
intro = Say("Your place in line for Arena Dorsale is saved and updates automatically.", "note")
ask = Say("While you wait, what would you like to plan—who is coming, your budget, or what matters most?", "lead")
```

### 12 Dec · full run · google/gemini-4-hydrogen-free · 10 / 10 pass

Each prompt sent with curl to `/api/chat` in a fresh session ("after #N" prompts carry the earlier turns, and the `(Current choices: …)` suffix the app adds). Every answer was parsed with the generated spec (`createParser`): **0 parser errors, 0 unresolved, 0 orphaned** in all 10. Every answer has a `Sheet` root, exactly one lead `Say`, and exactly one primary `Button` (none on #1, #8, #9). No unknown components, no Italian UI text. No library or prompt change was needed.

| # | Result | Time | Notes |
|---|--------|------|-------|
| 1 | pass | 7.3 s | `TicketStub` + `Query("queue_position", …, 5)`, lead "While you wait, who is coming and what matters?" |
| 2 | pass | 8.1 s | `$party = ["2 adults"]`, `$budget = 90`, `$priorities = ["Stage view", "Sit together"]`, one "That's right" button carrying all three. |
| 3 | pass | 10.2 s | Italian input, English UI: `$party = ["2 adults", "+ child"]`, `$budget = 60`, `$priorities = []`. |
| 4 | pass | 19.0 s | `TicketDecoder(types.rows, $pick = "gold")`; `ticket_types` called with `{}` (no filters, nothing known yet). Slowest call of the run. |
| 5 | pass | 5.3 s | `ticket_types` `{maxPrice: 90, people: 2}`, button "Build my plan A, B, C". Minor: the lead copied the example ("Tribuna Gold: covered, facing the stage.") although the user didn't ask about Gold. |
| 6 | pass, partial | 12.0 s | Fresh session: answered with the wish controls (`$party = ["1 adult", "+ grandma"]`, priorities "Quick exit" first) and `needs: ["step-free", "near exit"]` in the button context, but no `ticket_types` query yet, so Pedana is not shown on this turn. Mid-flow (after #2 and after #5) it is exactly as expected, see below. The model invented the options "1 adult" and "3 adults". |
| 7 | pass | 9.0 s | `FallbackLadder` with `$plan = ["gold", "laterale", "anello"]`, `inventory` refresh 10, `Action([@Run(saveWish), @ToAssistant(…)])`. |
| 8 | pass | 5.1 s | `TurnReveal` fed by `turn_result` with the plan, `take_seats`, no other button. |
| 9 | pass | 4.9 s | `turn_result` with party and budget only, no plan, no question. |
| 10 | pass | 5.1 s | `TicketStub` + `WishCard(saved.wish)` from `get_wish` + "Use my saved wish". |

Grandma mid-flow (the video moment):
- after #2: `$party = ["2 adults", "+ grandma"]`, "Quick exit" added to priorities, note "I'll prioritize step-free access near an exit.", needs in the button context.
- after #5: `$pick = "pedana"`, `ticket_types` `{maxPrice: 90, people: 3, needs: ["step-free", "near exit"]}`, lead "Pedana Accessibile fits best for three.", note "Grandma gets the step-free platform by exit 3."

```
root = Sheet([lead, note, decoder, go])
lead = Say("Pedana Accessibile fits best for three.", "lead")
note = Say("Grandma gets the step-free platform by exit 3.", "note")
$pick = "pedana"
$party = ["2 adults", "+ grandma"]
types = Query("ticket_types", {maxPrice: 90, people: 3, needs: ["step-free", "near exit"]}, {rows: []})
decoder = TicketDecoder(types.rows, $pick)
go = Button("Build my plan A, B, C", @ToAssistant("Build my plan A, B, C", {first: $pick, party: $party, budget: 90, priorities: ["Stage view", "Sit together"], needs: ["step-free", "near exit"]}))
```

### 12 Dec · real flow in the browser (Playwright, 390×844) · pass

Ticket → "We're 2, max €90 each, we want a good view and to sit together" → wish controls prefilled with one cobalt "That's right" → tap → decoder fitting €90 → "What is Tribuna Gold?" → decoder with sector C lit → "Build my plan A, B, C" → ladder A Gold, B Laterale, C Parterre B → "Confirm my plan" (saved, `TicketStub` + `WishCard`) → Shift+Alt+S → `TurnReveal`: A Tribuna Gold struck "Sold out", B sector E row 7 seats 14–15 held, €118 total, 8:00 timer, "Take them · €118" → tap → "They're yours". Every turn had exactly one primary button; no console errors or page errors. Second run: wish, then "my grandma is coming too, she can't walk much" → "+ grandma" chip on, "Quick exit" ranked 3rd, note about step-free seats.

- `TurnReveal` appeared 8.9 s after Shift+Alt+S: the queue reaches you in ~2 s, then the app's 3 s poll plus one model call (~6 s).
- With the default `CRANE_QUEUE_SPEED` (20 places/s) the turn comes ~4 minutes after joining. In an earlier headless run, with slower steps, it arrived during the decoder. That interruption path worked: `TurnReveal` with B held, no question asked.
- `/api/chat` time over 26 real calls: mean 9.0 s, median 8.0 s, min 3.6 s, max 27.1 s (the "Plan confirmed" turn; the next slowest was 19.0 s).

Screenshots: `real-1-wish.png`, `real-2-decoder.png`, `real-3-turn.png`, `real-4-grandma.png`.

### 12 Dec · re-run #5 and #6 after prompt fix 87357a8 · 6 / 6 pass

Three fresh sessions each, real model, parsed with the generated spec: 0 parser errors, 0 unresolved, one lead `Say`, one primary `Button` every time.

- **#5 (after #2), 3 / 3 pass** (5.4–6.4 s). The lead is now the model's own ("Tribuna Gold fits best: head-on, seated, €89."), not the example text. `ticket_types` `{maxPrice: 90, people: 2}`, button "Build my plan A, B, C".
- **#6 (fresh session), 3 / 3 pass** (12.2–13.9 s). `TicketDecoder` with `$pick = "pedana"` shows up straight away, `ticket_types` with `needs: ["step-free", "near exit"]` (and `people: 3` in 2 of 3 runs), lead like "Pedana Accessibile: step-free, right by exit 3.", plus the wish controls with `$party = ["2 adults", "+ grandma"]` and "Quick exit" ranked first. `PartyPicker` options are the fixed four every time. Minor: one run picked a budget of €80 that the user never gave, and one run left `people` out of `ticket_types`.

```
root = Sheet([lead, decoder, party, budget, rank, go])
lead = Say("Pedana Accessibile is step-free, near exit 3.", "lead")
$pick = "pedana"
types = Query("ticket_types", {people: 3, needs: ["step-free", "near exit"]}, {rows: []})
decoder = TicketDecoder(types.rows, $pick)
$party = ["2 adults", "+ grandma"]
$budget = 90
$priorities = ["Quick exit", "Sit together", "Stage view"]
party = PartyPicker("party", $party, ["2 adults", "+ child", "+ grandma", "+ wheelchair"])
budget = BudgetRange("budget", $budget, 30, 150)
rank = PriorityRank("priorities", $priorities, ["Stage view", "Sit together", "Price", "Covered", "Quick exit"])
go = Button("Build my plan A, B, C", @ToAssistant("Build my plan A, B, C", {party: $party, budget: $budget, priorities: $priorities, first: $pick, needs: ["step-free", "near exit"]}))
```
