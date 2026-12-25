---
type: interview
status: draft
sources: ["[[src 2026-12-22 berkeley cs188 reasoning]]"]
topics: ["[[_AI Fundamentals|AI Fundamentals]]"]
lessons: ["[[AI Agents and Environments]]", "[[AI Search and Heuristics]]", "[[AI Logic and Constraints]]"]
questions: 12
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2028-12-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, interview]
---

# AI Fundamentals Interview - Search and Reasoning

> [!abstract] Search and Reasoning
> Decide what a scheduler can know, compare possible plans and test whether a conclusion is forced.

[[AI Agents and Environments]] · [[AI Search and Heuristics]] · [[AI Logic and Constraints]]

## Easy

### Q1 · easy · A calendar reports an opening and the scheduler books it. Which parts are the sensor and actuator?

> [!success]- Answer
> **Short answer** — Reading availability is the sensor operation. Reserving the slot is the actuator operation.
>
> **Why** — The read supplies an observation. The reservation changes what the next scheduler can do.
>
> **Learn it** — [[AI Agents and Environments#From observation to action]]

### Q2 · easy · A call costs 8. Holding and confirming cost 2 and 3. Which route does breadth-first search find first?

> [!success]- Answer
> **Short answer** — It finds the call because that goal is one action away.
>
> **Why** — Breadth-first search ranks paths by depth. Uniform-cost search accounts for the effort units and finds the route costing 5.
>
> **Learn it** — [[AI Search and Heuristics#Decide which path to expand]]

### Q3 · easy · Every confirmed meeting needs a reservation. Is a reserved room proof of confirmation?

> [!success]- Answer
> **Short answer** — No. An unconfirmed meeting with a reserved room still obeys the rule.
>
> **Why** — The implication excludes a confirmed meeting with no room. Both truth values of confirmation remain possible when a room is reserved.
>
> **Learn it** — [[AI Logic and Constraints#What a rule guarantees]]

## Medium

### Q4 · medium · A can attend at 9 or 10, B only at 9. How does a planner beat earliest-first for A? #level/mid

> [!success]- Answer
> **Short answer** — Give A the 10 slot and B the 9 slot.
>
> **Why** — Look ahead one more assignment. Taking 9 for A leaves no feasible start for B, so the earlier choice scores one booking instead of two.
>
> **Learn it** — [[AI Agents and Environments#Reflex or plan]]

### Q5 · medium · A goal costs 8. A hold costs 2 and has a remaining estimate of 2. What does A* select next? #level/mid

> [!success]- Answer
> **Short answer** — The hold. Its priority is 4, compared with 8 for the goal.
>
> **Why** — A* adds cost already paid and estimated remaining cost. Discovering a goal does not eliminate cheaper routes.
>
> **Learn it** — [[AI Search and Heuristics#Trace A*]]

### Q6 · medium · After assigning B to 9, A has only 10 and C has 10 or 11. What happens on assigning A? #level/mid

> [!success]- Answer
> **Short answer** — Forward checking removes 10 from C, leaving only 11.
>
> **Why** — Sharing a room rules out equal times. If C had only 10, an empty domain would immediately trigger backtracking.
>
> **Learn it** — [[AI Logic and Constraints#Stop before a dead end]]

## Hard

### Q7 · hard · A team stores only the number of free hours. Give a counterexample that proves the state is inadequate. #level/senior

> [!success]- Answer
> **Short answer** — Compare two calendars with a single free hour, one at 9 and one at 10, for someone available only at 9.
>
> **Why** — Equal counts hide different legal actions. Keep the identities of available hours so feasibility can be predicted.
>
> **Learn it** — [[AI Agents and Environments#Which details matter?]]

### Q8 · hard · Two admissible lower bounds are 3 and 4. How do you safely obtain a stronger bound? #level/senior

> [!success]- Answer
> **Short answer** — Take their maximum, 4.
>
> **Why** — If only 4 units remain, both estimates are valid but their sum of 7 is too high. The larger bound still cannot exceed the true minimum.
>
> **Learn it** — [[AI Search and Heuristics#Why the stopping rule works]]

### Q9 · hard · A solver finds one schedule with A at 10. How do you prove that hour is mandatory? #level/senior

> [!success]- Answer
> **Short answer** — Forbid A at 10 and solve again with the same rules.
>
> **Why** — The original solution establishes feasibility. A second solution would disprove necessity. An exhaustive proof of infeasibility under the added constraint establishes it.
>
> **Learn it** — [[AI Logic and Constraints#What a rule guarantees]]

## Expert

### Q10 · expert · The scheduler maximizes offers and sends three to one person. How would you change the objective and test concurrent reservations? #level/senior

> [!success]- Answer
> **Short answer** — Count distinct confirmed interviews and prohibit conflicting reservations. Simulate two agents competing for one slot.
>
> **Why** — The original metric rewards repeated offers. Once the first agent succeeds, the second should observe failure and replan from a fresh calendar.
>
> **Learn it** — [[AI Agents and Environments#When success is misleading]]

### Q11 · expert · Can an admissible heuristic still lose the best route if every expanded state is closed permanently? #level/senior

> [!success]- Answer
> **Short answer** — Yes. An expensive route may expand a shared state before a cheaper arrival.
>
> **Why** — A hold reached for 5 can queue a goal for 10. If a later route reaches the hold for 2, reopening it exposes a goal for 7. Store best costs and allow improvements.
>
> **Learn it** — [[AI Search and Heuristics#Why the stopping rule works]]

### Q12 · expert · Three interviews share two possible hours and each pair must differ. Why can arc consistency report no deletions? #level/senior

> [!success]- Answer
> **Short answer** — Every value has a supporting value in each individual neighbor, but no complete assignment exists.
>
> **Why** — For any pair, 9 can be matched with 10 and vice versa. Those pairwise witnesses cannot be combined into three distinct starts. Stronger global reasoning or search is needed.
>
> **Learn it** — [[AI Logic and Constraints#Local support can mislead]]

> [!lesson-nav] AI Fundamentals Interview · 1 of 6
> [[_AI Fundamentals Interview|← Previous]] · [[_AI Fundamentals Interview|Interview map]] · [[AI Fundamentals Interview - Decisions under Uncertainty|Next → Decisions under Uncertainty]]
