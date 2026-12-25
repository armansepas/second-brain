---
type: interview
status: draft
sources: ["[[src 2026-12-22 berkeley cs188 reasoning]]"]
topics: ["[[_AI Fundamentals|AI Fundamentals]]"]
lessons: ["[[AI Probability and Bayes]]", "[[AI Decisions and Markov Decision Processes]]", "[[AI Reinforcement Learning]]"]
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

# AI Fundamentals Interview - Decisions under Uncertainty

> [!abstract] Decisions under Uncertainty
> Use evidence to revise a belief, turn that belief into a decision and learn from observed consequences.

[[AI Probability and Bayes]] · [[AI Decisions and Markov Decision Processes]] · [[AI Reinforcement Learning]]

## Easy

### Q1 · easy · There were 20 clashes, 116 warnings and 18 warned clashes. What fraction of warnings corresponded to clashes?

> [!success]- Answer
> **Short answer** — 18 out of 116, about 15.5%.
>
> **Why** — Condition on warnings. Dividing by 20 instead gives the share of actual clashes that triggered a warning.
>
> **Learn it** — [[AI Probability and Bayes#Count the right group]]

### Q2 · easy · What should the scheduler return when a check can leave a room ready or blocked?

> [!success]- Answer
> **Short answer** — A policy with an action for each possible state.
>
> **Why** — After a ready result it can book. After a blocked result it can switch rooms. A fixed instruction to book ignores the outcome.
>
> **Learn it** — [[AI Decisions and Markov Decision Processes#From a plan to a policy]]

### Q3 · easy · What information makes up one learning transition?

> [!success]- Answer
> **Short answer** — Record the current state, chosen action, observed reward and next state.
>
> **Why** — For example, checking from waiting costs 1 and can lead to a ready room. This transition alone reveals no outcome for manual scheduling.
>
> **Learn it** — [[AI Reinforcement Learning#What one experience tells us]]

## Medium

### Q4 · medium · A warning catches 90% of clashes and fires on 10% of clear cases. With a 10% prior, how likely is a clash given a warning? #level/mid

> [!success]- Answer
> **Short answer** — The posterior is 50%.
>
> **Why** — The joint mass of warned clashes is 0.9 × 0.1. The joint mass of warned clear cases is 0.1 × 0.9. Equal contributions split the warnings evenly.
>
> **Learn it** — [[AI Probability and Bayes#Derive Bayes from one cell]]

### Q5 · medium · Checking costs 1 and prevents a loss of 10. At what clash probability do the choices tie? #level/mid

> [!success]- Answer
> **Short answer** — At 10%. Above that probability, checking has lower expected cost.
>
> **Why** — Proceeding costs 10 times the clash probability on average. Setting that equal to the certain cost of 1 gives the threshold.
>
> **Learn it** — [[AI Decisions and Markov Decision Processes#Price the consequences]]

### Q6 · medium · A terminal action earns 8. The old estimate is 2 and the learning rate is one half. What gets stored? #level/mid

> [!success]- Answer
> **Short answer** — The updated estimate is 5.
>
> **Why** — No future value follows termination. Add half the error of 6 to the old estimate of 2.
>
> **Learn it** — [[AI Reinforcement Learning#Learn before an episode ends]]

## Hard

### Q7 · hard · The warning behavior is unchanged, but the percentage of warnings that identify real clashes falls. What should you check? #level/senior

> [!success]- Answer
> **Short answer** — Check whether clashes became rarer in the booking population.
>
> **Why** — The posterior depends on the prior. With the same conditional rates, a fall from 10% to 2% prevalence lowers the posterior from 50% to about 15.5%.
>
> **Learn it** — [[AI Probability and Bayes#Derive Bayes from one cell]]

### Q8 · hard · A check costs 1. Readiness has probability 0.8 and pays 8 next step. Otherwise switching pays 2. At discount 0.9, does it beat 4 now? #level/senior

> [!success]- Answer
> **Short answer** — Yes. Its expected discounted value is 5.12.
>
> **Why** — Average the two possible follow-up values to get 6.8. Discount that to 6.12, then subtract the immediate cost. Discounting the cost too would misplace it in time.
>
> **Learn it** — [[AI Decisions and Markov Decision Processes#Work backward with Bellman]]

### Q9 · hard · With two actions and 10% uniform exploration, how often is the unique favorite selected? #level/senior

> [!success]- Answer
> **Short answer** — 95% of the time under this behavior policy.
>
> **Why** — Exploitation selects it 90% of the time. Half of the 10% random choices select it too. An alternative receives only 5%.
>
> **Learn it** — [[AI Reinforcement Learning#Explore without confusing the target]]

## Expert

### Q10 · expert · An email and an app notification repeat one warning. Why can multiplying the likelihoods flip the apparent decision? #level/senior

> [!success]- Answer
> **Short answer** — The notifications are copies. Their joint likelihood is the single warning likelihood, so counting both separately exaggerates the evidence.
>
> **Why** — The independent calculation raises the example posterior from 15.5% to 62.3%. A decision threshold between these values would change the action. Check conditional independence within each clash status.
>
> **Learn it** — [[AI Probability and Bayes#Two alerts from one source]]

### Q11 · expert · Why does the optimal decision for the same waiting screen change near a deadline? #level/senior

> [!success]- Answer
> **Short answer** — With one step left the check cannot pay off. With two steps it can. Include time remaining or index the policy by time.
>
> **Why** — The same display hides different future opportunities. Manual earns 4 immediately, while checking costs 1 now and only yields its advantage on a later step.
>
> **Learn it** — [[AI Decisions and Markov Decision Processes#What the state must remember]]

### Q12 · expert · The next action in the log was exploratory. Should Q-learning use that action’s estimated value as the next target component? #level/senior

> [!success]- Answer
> **Short answer** — Use the largest estimated value among legal next actions, even when the behavior policy actually chose another one.
>
> **Why** — Q-learning estimates a greedy continuation while collecting experience under a potentially exploratory policy. This separation does not repair missing coverage when an action is never sampled.
>
> **Learn it** — [[AI Reinforcement Learning#Explore without confusing the target]]

> [!lesson-nav] AI Fundamentals Interview · 2 of 6
> [[AI Fundamentals Interview - Search and Reasoning|← Previous]] · [[_AI Fundamentals Interview|Interview map]] · [[AI Fundamentals Interview - Learning from Data|Next → Learning from Data]]
