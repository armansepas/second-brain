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

# AI Logic and Constraints

> [!abstract] Can we book both interviews?
> Logic lets us ask which facts must follow from the booking rules. A constraint solver looks for one complete schedule that respects them. The distinction matters when several schedules are possible.[^1][^2]

## What a rule guarantees

A **proposition** is a statement that can be true or false. A **model** in propositional logic assigns truth values. A **knowledge base** is the set of sentences we require to be true. A model satisfying all those sentences describes one possible world.[^1]

Let $C$ mean “the interview is confirmed” and $R$ mean “the room is reserved.” The rule $C\Rightarrow R$ forbids exactly one combination. Equivalently, $\neg C\lor R$ says either the interview is unconfirmed or the room is reserved.[^1]

| Confirmed | Reserved | Rule holds? |
|---|---|---|
| No | No | Yes |
| No | Yes | Yes |
| Yes | No | No |
| Yes | Yes | Yes |

If we learn $C$, the final row is the only possibility. If we learn $R$, rows two and four both survive. A reservation alone leaves confirmation **unknown**. Calling it false would discard a valid world.[^1]

**Entailment** means every world satisfying the knowledge base also satisfies the query. To test it, try to find a world satisfying the rules and the negated query. One such counterexample defeats entailment.[^1]

## Turn facts into assignments

A **constraint satisfaction problem** (CSP) has variables to fill in, a domain of allowed values for each variable and constraints that limit combinations. A solution assigns every variable a value and satisfies every constraint.[^2]

> [!ai] One room and three interviews
> Interviews A, B and C can start at 9, 10 or 11, except A cannot attend at 11 and B must start at 9. All are one hour long. No pair may share the room at the same time.

```mermaid
flowchart TB
  A["A · 9 or 10"] ---|Different| B["B · 9"]
  A ---|Different| C["C · 9, 10 or 11"]
  B ---|Different| C
```
*An edge constrains a pair of variables. Here the three pairwise tests enforce distinct starts.*[^2]

> [!ai] Run `ai-demo-3.py`
> The nested loops try each possible combination. The set inside braces discards duplicates, so a size of three proves all three starts differ. Change C's domain to just 9 and 10, then predict the result.

```python
solutions: list[tuple[int, int, int]] = []
for a in (9, 10):
    for b in (9,):
        for c in (9, 10, 11):
            if len({a, b, c}) == 3:  # Each start must be unique.
                solutions.append((a, b, c))
print(solutions)
```

> [!ai] Verified
> Ran the illustrative experiment with Python 3.14.10. It printed `[(10, 9, 11)]`.

## Stop before a dead end #level/mid

**Backtracking** grows a partial assignment. If the next choice violates a rule, undo it and try another. **Forward checking** goes further by deleting incompatible values from neighboring domains immediately after a choice. An empty domain kills the branch.[^3]

> [!ai] Trace the same schedule by hand
> Start with B at 9. Remove 9 from A and C. A has only 10, so assign it and remove 10 from C. The sole remaining value for C is 11. If C originally lacked 11, this branch would fail. Undo deletions along with assignments before trying a different branch.

## Local support can mislead #level/senior

For a directed arc $A\to B$, keep each value of A only if at least one value of B satisfies their shared constraint. Check both directions and revisit affected arcs after deletions until nothing changes. This is **arc consistency**. It spends more work filtering to avoid some later backtracking.[^3]

> [!ai] Three interviews, two hours
> Give all three interviews the same domain of 9 and 10. For each pair, 9 has support in 10 and 10 has support in 9. Arc consistency removes nothing. Yet filling one room with three distinct starts in two hours is impossible.
>
> There is a related trap in logic. If no world satisfies the rules, there can be no counterexample to **any** query. Check that at least one model exists before treating entailment as useful evidence.[^1]

## Check yourself

> [!question]- What follows if the room is definitely unreserved?
> Confirmation must be false. A confirmed interview without a reservation is the sole forbidden row.[^1]

> [!question]- One schedule assigns A to 10. Does every schedule do so?
> Try forbidding 10 for A and solving again. If another schedule survives, 10 was optional. If none survives and the original was feasible, the assignment was forced.[^1][^2]

## Related

[[AI Search and Heuristics]] · [[AI Probability and Bayes]]

[^1]: [[src 2026-12-22 berkeley cs188 reasoning]] · 10.1, 10.3–10.4 Knowledge, propositions and inference
[^2]: [[src 2026-12-22 berkeley cs188 reasoning]] · 2.1 Constraint satisfaction problems
[^3]: [[src 2026-12-22 berkeley cs188 reasoning]] · 2.2–2.3 Backtracking and filtering

> [!lesson-nav] AI Fundamentals · 3 of 20
> [[AI Search and Heuristics|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Probability and Bayes|Next → AI Probability and Bayes]]
