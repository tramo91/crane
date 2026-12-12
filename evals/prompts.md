# Eval prompts

Each prompt is sent in a fresh session. "Expected" is what a good answer renders.

| # | Prompt | Expected |
|---|--------|----------|
| 1 | *(automatic)* I just joined the queue for Festival Lumen. | One `Sheet` with a `TicketStub` fed by `Query("queue_position", …, 5)` and one lead `Say` asking what they'd like. The number drops on its own. |

More prompts arrive with each component (PartyPicker, BudgetRange, PriorityRank, WishCard, TicketDecoder, SeatMap, FallbackLadder, TurnReveal).
