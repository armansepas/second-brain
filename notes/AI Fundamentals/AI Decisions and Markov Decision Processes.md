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

# AI Decisions and Markov Decision Processes

> [!abstract] A probability cannot decide on its own
> If a calendar warning suggests a clash, should the Job Board check the room or proceed? An action's value depends on the consequences of being wrong and the choices that will still be available afterward.[^1][^2]

## Price the consequences

**Utility** gives preferred outcomes higher scores. **Expected utility** adds each possible score multiplied by its probability. This weights an unlikely disaster differently from a common inconvenience. Specify the preferences before comparing actions.[^1]

> [!ai] A one-step decision
> Using the 18 clashes among 116 warnings in [[AI Probability and Bayes]], suppose checking costs 1 point and prevents a clash. Proceeding costs 10 if a clash occurs and zero otherwise.
>
> The expected cost of proceeding is $10(18/116)\approx1.55$. A check costs 1. Choose the check. With clash probability $p$, the switch occurs at $10p=1$, or $p=0.10$. If a clash cost only 5, proceeding would win. To maximize a score instead, use negative costs.

## From a plan to a policy

Suppose an automated check can fail. A fixed plan such as “check, then book” may be wrong after failure. A **policy** tells the agent what to do in each state it might actually encounter.[^2]

A **Markov decision process** (MDP) specifies states $s$, available actions $a$, probabilities $T(s' \mid s,a)$ of reaching each next state $s'$, immediate rewards $R(s,a,s')$ and a start state. A terminal state ends the task. A discount $\gamma$ determines how much later rewards count.[^2]

> [!ai] A separate two-step booking model
> Immediate manual scheduling earns 4 and finishes. A check costs 1 now. With probability 0.8 the next state is ready, where booking earns 8. Otherwise the next state is blocked, where switching rooms earns 2. Giving up earns zero in either next state.

```mermaid
flowchart TB
  S["Waiting"] -->|Manual +4| T["Done"]
  S -->|Check costs 1| C{"Outcome"}
  C -->|80%| R["Ready"]
  C -->|20%| B["Blocked"]
  R -->|Book +8| T
  B -->|Switch +2| T
```
*The diamond is chance. The diagram shows the best follow-up action in each branch and omits giving up.*[^2]

## Work backward with Bellman #level/mid

$V^*(s)$ means the best expected discounted total starting in state $s$. $Q^*(s,a)$ means the corresponding total if we must take action $a$ first and choose optimally thereafter. The star denotes the best achievable value under this model.[^3]

$$
Q^*(s,a)=\sum_{s'}T(s'\mid s,a)\big[R(s,a,s')+\gamma V^*(s')\big],
\qquad V^*(s)=\max_a Q^*(s,a)
$$

The sum averages outcomes we do not control. The maximum chooses among actions we do control. The terminal future value is zero because we already counted the reward for entering it.[^3]

> [!ai] Run `ai-demo-5.py`
> At $\gamma=0.9$, the check scores $-1+0.9(0.8\times8+0.2\times2)=5.12$. Compare this with manual scheduling. Then halve the weight given to future rewards.

```python
ready = max(8, 0)    # Book or give up after success.
blocked = max(2, 0)  # Switch or give up after failure.
for gamma in (0.9, 0.45):
    check = -1 + gamma * (0.8 * ready + 0.2 * blocked)
    values = {"manual": 4.0, "check": check}
    best = max(values, key=values.__getitem__)
    print(best, round(check, 2))
```

> [!ai] Verified
> Ran the illustrative experiment with Python 3.14.10. It printed `check 5.12` followed by `manual 2.06`.

## What the state must remember #level/senior

**Value iteration** starts with zero remaining value and repeatedly computes each new table from the prior table using the Bellman rule. With one action left, manual wins because the check incurs a cost without time to benefit. With two actions left and $\gamma=0.9$, checking wins.[^2][^3]

The **Markov property** requires the current state and action to capture what matters from history for predicting the next outcome. For a deadline, include time remaining in the state or use a policy indexed by time. Otherwise “waiting” demands two incompatible actions.[^2][^3]

> [!ai] Where a policy can go wrong
> A high score in the assumed model only answers the decision problem you specified. If success drops to 50%, a check at $\gamma=0.9$ scores $-1+0.9(5)=3.5$. Monitor success by state and recompute the policy if the model changes.

## Check yourself

> [!question]- Why not use 8 for every future outcome of checking?
> The agent chooses actions, while chance determines whether the room is ready. Weight the best achievable value in each branch by that branch's probability.[^3]

> [!question]- What happens if the discount is zero?
> Only the immediate reward matters. Manual earns 4 and the check earns −1.[^2]

## Related

[[AI Probability and Bayes]] · [[AI Reinforcement Learning]]

[^1]: [[src 2026-12-22 berkeley cs188 reasoning]] · 7.1 Utilities and maximum expected utility
[^2]: [[src 2026-12-22 berkeley cs188 reasoning]] · 4.1–4.2 Markov decision processes, time and policy
[^3]: [[src 2026-12-22 berkeley cs188 reasoning]] · 4.2–4.3 Bellman equation, value iteration and policy extraction

> [!lesson-nav] AI Fundamentals · 5 of 20
> [[AI Probability and Bayes|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Reinforcement Learning|Next → AI Reinforcement Learning]]
