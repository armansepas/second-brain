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

# AI Search and Heuristics

> [!abstract] The shortest plan can be expensive
> A single manual call could fix a calendar clash. Two automated changes could cost less. Search keeps competing partial plans alive until the rule for choosing among them justifies a decision.[^1][^2]

## Describe a search problem

Start with a **state**, the details that matter now. An **action** takes it to a successor state, adding a step cost. A **goal test** tells us when the problem is solved. A path lists the actions taken, so two paths can reach the same state at different costs.[^1]

> [!ai] Job Board model
> Assume the room and both people are available. A manual call confirms everything for 8 effort units. Alternatively reserve the room for 2, then confirm attendees for 3. Assume deterministic success. Real cancellations come later in [[AI Decisions and Markov Decision Processes]].

```mermaid
flowchart LR
  S["Clash"] -->|8| G["Confirmed"]
  S -->|2| H["Room held"]
  H -->|3| G
```
*The state graph has one confirmed state. A search tree can contain two paths to it.*[^1]

## Decide which path to expand

The **frontier** holds unfinished candidates, including goals waiting to be selected. Expanding one path generates its one-step extensions. These strategies differ in which candidate comes out first.[^2][^3]

| Strategy | Select | Consequence here |
|---|---|---|
| Depth-first | Most recently added | Order determines the first solution |
| Breadth-first | Fewest actions | The call wins in one step |
| Uniform-cost | Lowest cost so far, $g$ | The hold for 2 beats the call for 8 |
| Greedy best-first | Lowest estimated cost left, $h$ | The goal looks perfect because $h=0$ |
| A* | Lowest $f=g+h$ | With $h(H)=2$, the hold scores 4 and wins expansion |

See [[Programming Fundamentals Graphs, BFS and DFS]] for stacks and queues. Breadth-first minimizes total cost when each step costs the same positive amount. Uniform-cost search handles differing nonnegative costs on a finite graph with repeated states handled correctly.[^2][^3]

## Trace A* #level/mid

A **heuristic** is an estimate of remaining cost. An **admissible** one obeys $0\le h(s)\le h^*(s)$, where $h^*$ is the true cheapest cost left. At a goal this forces $h=0$. One way to find a lower bound is to solve an easier problem with a constraint removed.[^3]

> [!ai] Run `ai-demo-2.py`
> This tiny graph has no cycles, so we can keep both routes. Each tuple holds estimated total, actual cost and state. Taking the minimum compares the first field first. Predict the result if you replace the hold estimate with 7.

```python
edges = {"S": [("G", 8), ("H", 2)], "H": [("G", 3)]}
h = {"S": 0, "H": 2, "G": 0}  # Lower bounds on remaining work.
frontier = [(h["S"], 0, "S")]
while frontier:
    item = min(frontier)  # A list is enough for this tiny trace.
    frontier.remove(item)
    _, cost, state = item
    if state == "G":  # Test on selection, not on discovery.
        print(cost)
        break
    for child, step in edges[state]:
        paid = cost + step
        frontier.append((paid + h[child], paid, child))
```

> [!ai] Verified
> Ran the illustrative experiment with Python 3.14.10. It printed `5`.

The first expansion discovers a goal costing 8. The hold has a lower bound of 4, so we expand it and discover the goal costing 5. With $h(H)=7$, the hold scores 9 and the call wins incorrectly. Setting every estimate to zero recovers uniform-cost search.[^3]

## Why the stopping rule works #level/senior

For a path on an optimal route costing $C^*$, admissibility implies $g+h\le C^*$. A more expensive goal has $f=g>C^*$. While any prefix of that optimal route is on the frontier, that expensive goal cannot be selected first.[^3]

That reasoning depends on preserving the cheaper route. In graph search, store the lowest known cost per state. When a cheaper route arrives, queue it even if you already expanded that state. Skip stale entries whose cost exceeds the best known one.[^3]

> [!ai] Break a permanent visited flag
> Reach a hold for 5 with $h=0$, or via a step costing 1 with $h=5$ followed by another step costing 1. Confirmation after the hold costs 5. The estimate 5 is legal because 6 remains on the indirect route.
>
> The direct hold expands first and queues a goal for 10. The indirect route then reaches the hold for 2. Discarding that revisit loses the goal costing 7.

## Check yourself

> [!question]- Two admissible estimates say 3 and 4. Can you use 7?
> Their maximum, 4, remains a lower bound. Adding them could count the same work twice if only 4 remains.[^3]

> [!question]- Does seeing a goal prove we should stop?
> Discovery gives an upper bound on the cheapest solution. A cheaper path may still be waiting, as the call costing 8 shows.[^3]

## Related

[[AI Agents and Environments]] · [[AI Logic and Constraints]]

[^1]: [[src 2026-12-22 berkeley cs188 reasoning]] · 1.2 State spaces and search problems
[^2]: [[src 2026-12-22 berkeley cs188 reasoning]] · 1.3 Uninformed search
[^3]: [[src 2026-12-22 berkeley cs188 reasoning]] · 1.4 Informed search, admissibility and repeated states

> [!lesson-nav] AI Fundamentals · 2 of 20
> [[AI Agents and Environments|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Logic and Constraints|Next → AI Logic and Constraints]]
