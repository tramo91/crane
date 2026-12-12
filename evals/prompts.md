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
