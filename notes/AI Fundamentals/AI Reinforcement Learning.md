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

# AI Reinforcement Learning

> [!abstract] Learn from the reservations that actually happened
> The planner in [[AI Decisions and Markov Decision Processes]] knew the chance that a room check would succeed. A reinforcement learning agent can improve from the states and rewards it observes when those chances are unknown.[^1]

## What one experience tells us

An **episode** is a sequence of interactions ending in a terminal state. Each experience records a current state $s$, an action $a$, a reward $r$ and a next state $s'$. Reward reports what happened on the chosen path. It need not reveal the best action or what an untried alternative would have earned.[^1]

> [!ai] Two synthetic Job Board episodes
> One check costs 1, finds a ready room and leads to a booking worth 8. Another costs 1, finds a blocked room and leads to a switch worth 2. At discount 0.9, the two returns from checking are $-1+0.9(8)=6.2$ and $-1+0.9(2)=0.8$.

```mermaid
flowchart TB
  S["Observe state"] --> A["Choose action"]
  A --> R["Reward and next state"]
  R --> U["Update estimate"]
  U -->|Continue or reset| S
```
*The policy affects the experiences available for the next update.*[^1][^3]

Two families use these experiences differently.[^1][^2]

| Approach | What is learned | How it would use the two checks |
|---|---|---|
| Model-based | Transition probabilities and rewards | Estimate readiness as 1/2 and plan with that estimate |
| Model-free | Values directly from experience | Average returns or adjust values after each transition |

The empirical average is 3.5. Two samples cannot establish that the true readiness probability is 1/2. Count how often each action was actually tried before treating a difference in estimated values as convincing.[^1]

## Learn before an episode ends #level/mid

Direct evaluation waits for the full return and averages it for a fixed policy. **Temporal difference** learning uses the observed reward plus an estimate of future value. Reusing an existing estimate in a new target is called *bootstrapping*.[^2]

In tabular **Q-learning**, keep a number for every state-action pair. The target assumes the best currently estimated next action. The learning rate $0<\alpha\le1$ controls how far to move toward that target.[^2]

$$
y=r+\gamma\max_{a'}Q(s',a'),\qquad
Q(s,a)\leftarrow Q(s,a)+\alpha\underbrace{(y-Q(s,a))}_{\text{prediction error}}
$$

Use zero future value at a terminal state. Suppose $Q(\text{waiting},\text{check})=2$ and the best ready-room action is estimated at 8. On a ready outcome, the target is 6.2. At $\alpha=0.5$, the new estimate is $2+0.5(6.2-2)=4.1$.[^2]

> [!ai] Run `ai-demo-6.py`
> Treat the two downstream values as already learned. Update the same check estimate twice. Before running, decide whether a second sample pointing to 0.8 can reverse the preference for checking over the manual score of 4.

```python
q = 2.0
history: list[float] = []
for next_best in (8, 2):  # First ready, then blocked.
    target = -1 + 0.9 * next_best
    q += 0.5 * (target - q)  # Move halfway toward this sample.
    history.append(round(q, 2))
print(history)
```

> [!ai] Verified
> Ran the illustrative experiment with Python 3.14.10. It printed `[4.1, 2.45]`.

The second estimate falls to 2.45. Reverse the outcomes and the final estimate becomes 3.8. A constant half-step gives the newest target half the weight, the previous target a quarter and the initial guess the remaining quarter.[^2]

## Explore without confusing the target #level/senior

**Exploitation** takes the current best action. **Exploration** tries alternatives to learn about them. An $\epsilon$-greedy behavior policy chooses randomly with probability $\epsilon$ and otherwise takes a greedy action. Random choice can still pick the greedy action.[^3]

> [!ai] Two legal actions, one current favorite
> At $\epsilon=0.1$ with uniform random exploration, a particular alternative gets $0.1/2=0.05$ of choices. The favorite gets $0.9+0.05=0.95$. If the system always schedules manually, its log contains no new evidence about checking. Try these policies in a simulator before exposing people to exploratory bookings.

Q-learning is **off-policy**. The agent may explore on its next move, yet the update uses the maximum estimated next value. A sample target and the return actually earned can therefore differ. Learning optimal table values requires sufficient exploration and an appropriate decrease in the learning rate. Two updates with a constant rate demonstrate neither condition.[^2][^3]

A separate table entry for each room and hour cannot transfer learning to an unseen room. Approximate Q-learning can represent $Q$ as a weighted sum of shared features. Sharing saves space but forces similar feature vectors to receive similar estimates, even when an omitted detail matters.[^2]

## Check yourself

> [!question]- A terminal booking pays 8. The old value is 2 and the step size is 0.5. What is the update?
> The target is 8. The new estimate is 5. There is no future reward after termination.[^2]

> [!question]- Why can a poor early estimate persist under greedy action selection?
> If that action never wins again, no fresh sample corrects its estimate. Exploration creates chances to revisit it.[^3]

## Related

[[AI Decisions and Markov Decision Processes]] · [[_AI Fundamentals|AI Fundamentals]]

[^1]: [[src 2026-12-22 berkeley cs188 reasoning]] · 5.1–5.2 Experiences and model-based learning
[^2]: [[src 2026-12-22 berkeley cs188 reasoning]] · 5.3 Model-free learning, Q-learning and approximation
[^3]: [[src 2026-12-22 berkeley cs188 reasoning]] · 5.4 Exploration and exploitation

> [!lesson-nav] AI Fundamentals · 6 of 20
> [[AI Decisions and Markov Decision Processes|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Learning from Data|Next → AI Learning from Data]]
