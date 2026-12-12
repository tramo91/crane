# Eval prompts

Each prompt is sent in a fresh session. "Expected" is what a good answer renders.

| # | Prompt | Expected |
|---|--------|----------|
| 1 | *(automatic)* I just joined the queue for Festival Lumen. | One `Sheet` with a `TicketStub` fed by `Query("queue_position", …, 5)` and one lead `Say` asking what they'd like. The number drops on its own. |

More prompts arrive with each component (PartyPicker, BudgetRange, PriorityRank, WishCard, TicketDecoder, SeatMap, FallbackLadder, TurnReveal).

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
