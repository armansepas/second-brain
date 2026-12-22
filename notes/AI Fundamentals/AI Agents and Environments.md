---
type: concept
status: draft
sources: ["[[src 2026-12-22 berkeley cs188 reasoning]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2028-12-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Agents and Environments

> [!abstract] Who decides when an interview happens?
> A calendar reports free slots. An **agent** uses observations to choose an action in pursuit of a goal. Designing one starts with deciding what counts as a good outcome.[^1]

## From observation to action

The Job Board sees two open slots. Should it offer the earliest one? Suppose the first interviewer can attend either slot and a second interviewer can attend only the early one. An individually sensible choice can leave the second interview unscheduled.

An agent's **environment** is the part of the world it interacts with. A **sensor** supplies information. An **actuator** changes something. A **performance measure** judges the outcome. Together these four questions form the PEAS description.[^1]

| PEAS component | Illustrative scheduling task |
|---|---|
| Performance | Count interviews booked without conflicts |
| Environment | People, calendars, rooms and other schedulers |
| Actuators | Offer a slot, reserve it or release a hold |
| Sensors | Read availability, acceptances and booking failures |

```mermaid
flowchart LR
  W["Calendar"] -->|Availability| A["Scheduler"]
  A -->|Reserve| W
  W -->|Outcome| J["Bookings scored"]
```
*After the agent acts, its next observation can change. The score describes how to judge the result.*[^1]

A **rational** action maximizes expected performance given what the agent knows. A good choice can still fail when a person declines. To judge the choice fairly, compare alternatives using the information available when the choice was made.[^1]

## Reflex or plan

A **reflex** rule acts on the current situation. A **planning** agent simulates what actions would lead to and compares the outcomes. A model here means a description of consequences. Even a hand-written rule that removes an occupied slot can be a model.[^1]

> [!ai] Job Board experiment
> Use `ai-demo-1.py` as a standalone scratch file. Both interviews need the same room. Python reads `==` as “is equal to” and `!=` as “differs from.” Predict which first choice leaves a slot for the second person.

```python
first = [9, 10]  # Either hour works for the first interview.
second = [9]     # This one has less flexibility.
def booked(hour: int) -> int:
    # Count the first booking plus one if a different hour remains.
    return 1 + int(any(t != hour for t in second))

early = min(first)
plan = max(first, key=booked)  # Compare consequences, one per hour.
print(early, booked(early), plan, booked(plan))
```

> [!ai] Verified
> Ran the illustrative experiment with Python 3.14.10. It printed `9 1 10 2`.

Read each pair as the chosen hour followed by the booking count. Change `second` to `[10]`. Now both methods choose 9. Planning earned its extra work only when the early choice blocked someone.

## Which details matter? #level/mid

A **world state** describes the situation in full. A useful **search state** keeps the details needed to predict legal moves, costs and success. An **observation** gives the agent access to some or all of that information.[^1][^2]

> [!ai] Test a proposed state
> Suppose two calendars both show one free hour. On one it is 9, on the other 10. A person can attend only at 9. A state that keeps only the count forces the same answer in both worlds. Keep the identity of the free hour.

Three independent distinctions affect the design.[^1]

- **Partially observable** means the agent cannot see everything that matters. A private hold may be invisible even if the booking rules are deterministic.
- **Stochastic** means the same action from the same state can produce different outcomes. Even with a known 80% acceptance probability, a particular outcome remains uncertain.
- **Dynamic** means the world can change during interaction. Another scheduler may take a slot before this one commits. The second scheduler also makes this a multi-agent setting.

## When success is misleading #level/senior

> [!ai] Design review
> If the score counts offers sent, sending three offers to one person beats one confirmed interview. A better score for this example counts distinct confirmed interviews. Make double-booking illegal even if it could improve the score.
>
> Simulate two agents reading the same free slot. Let one reserve it first. The second should notice a failed reservation, refresh its state and plan again. A plan computed from an accurate snapshot can become invalid before execution.

## Check yourself

> [!question]- Does a schedule require a trained model to qualify as planning?
> No. Comparing the consequences of possible assignments using known rules suffices.[^1]

> [!question]- If a booking failed, was the action irrational?
> Only the expected performance of the available choices at decision time can settle that question. One unlucky outcome cannot.[^1]

## Related

[[_AI Fundamentals|AI Fundamentals]] · [[AI Search and Heuristics]]

[^1]: [[src 2026-12-22 berkeley cs188 reasoning]] · §1.1 Agents, PEAS and environment types
[^2]: [[src 2026-12-22 berkeley cs188 reasoning]] · §1.2 State spaces and search problems

> [!lesson-nav] AI Fundamentals · 1 of 20
> [[_AI Fundamentals|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Search and Heuristics|Next → AI Search and Heuristics]]
