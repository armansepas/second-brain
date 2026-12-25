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

# AI Probability and Bayes

> [!abstract] A warning appeared. How likely is a clash?
> A warning system can catch most real room clashes and still be wrong most times it warns. Bayes' rule changes which group we count, combining the strength of a signal with how common a clash was beforehand.[^1]

## Count the right group

A **random variable** assigns a value to each possible outcome. Let $C$ record whether a room clash exists and $W$ whether a warning appears. For these yes/no variables, write $C$ for “clash” and $\neg C$ for “no clash.” A probability distribution spreads a total weight of 1 over possible outcomes.[^1]

> [!ai] Illustrative Job Board audit
> Imagine 1,000 booking attempts with independently checked outcomes. These are synthetic counts chosen for arithmetic, not observed incident rates.

| Outcome | Warning | Quiet | Total |
|---|---:|---:|---:|
| Clash | 18 | 2 | 20 |
| No clash | 98 | 882 | 980 |
| Total | 116 | 884 | 1,000 |

Read $P(C\mid W)$ aloud as “probability of a clash given a warning.” The condition **after** the bar determines the denominator.[^1]

- **Joint** probability answers “both?” Divide 18 by all 1,000 attempts.
- **Marginal** probability answers “clash regardless of warning?” Add 18 and 2, then divide by 1,000.
- **Conditional** probability answers “clash among warnings?” Divide 18 by 116, about 15.5%. Reverse the condition and 18 of 20 clashes triggered a warning, or 90%.

## Derive Bayes from one cell #level/mid

There are two ways to reach the 18 observations in the upper-left cell. Start with clashes and take the warned fraction, or start with warnings and take the clash fraction. Both yield the same joint probability.[^1]

$$
P(C)P(W\mid C)=P(C,W)=P(W)P(C\mid W)
$$

Divide by $P(W)>0$. The denominator collects every way to get a warning, including false alarms.[^1][^2]

$$
P(C\mid W)=
\frac{P(W\mid C)P(C)}
{P(W\mid C)P(C)+P(W\mid\neg C)P(\neg C)}
=\frac{0.90(0.02)}{0.90(0.02)+0.10(0.98)}
$$

The **prior** is 2% before seeing the warning. The **likelihood** for a clash is the chance of this evidence if a clash exists. The **posterior** is the revised 15.5%. The warning multiplies the odds of a clash by nine, yet an actual clash is still the minority outcome.[^1]

```mermaid
flowchart TB
  C["Clash · 2%"] -->|90% warn| A["1.8% of attempts"]
  N["Clear · 98%"] -->|10% warn| B["9.8% of attempts"]
  A --> W["11.6% warned"]
  B --> W
```
*Sum the two paths to get the evidence probability before dividing the first path by that total.*[^1][^2]

> [!ai] Run `ai-demo-4.py`
> Hold warning behavior fixed and vary the prior. The function returns a fraction between zero and one. Predict the answer for a 10% prior.

```python
def posterior(prior: float) -> float:
    hit = 0.90 * prior       # Joint mass of a clash and a warning.
    false = 0.10 * (1 - prior)
    return hit / (hit + false)  # Normalize over warned attempts.

print(round(posterior(0.02), 3), round(posterior(0.10), 3))
```

> [!ai] Verified
> Ran the illustrative experiment with Python 3.14.10. It printed `0.155 0.5`.

## Two alerts from one source #level/senior

A **Bayesian network** uses a directed graph without cycles. Each variable has a distribution conditional on its parents. Multiplying those local distributions gives the joint distribution. Missing dependencies are modeling assumptions with consequences.[^2]

Suppose clash status is the only parent of each of two warnings. The graph says the warnings are **conditionally independent** given that status. Within each status group their joint likelihood factors as $P(W_1\mid C)P(W_2\mid C)$, with a corresponding expression for no clash.[^1][^2]

> [!ai] Test that assumption
> The app and email may copy the identical flag. Then seeing both is exactly as informative as seeing one. Multiplying their likelihoods would give $0.02(0.9)^2/[0.02(0.9)^2+0.98(0.1)^2]\approx62.3\%$. The correct answer for copies stays 15.5%. Inspect how the alerts are generated before combining them.

## Check yourself

> [!question]- No warning appeared. What is the revised probability?
> Two clashes occurred among 884 quiet attempts, about 0.23%. Use the quiet column.[^1]

> [!question]- What if the model assigns zero probability to every warning?
> The denominator is zero, so the conditional probability is undefined. Check the assumed model and the observation before giving an estimate.[^1]

## Related

[[AI Logic and Constraints]] · [[AI Decisions and Markov Decision Processes]]

[^1]: [[src 2026-12-22 berkeley cs188 reasoning]] · 6.1 Probability rundown, chain rule and independence
[^2]: [[src 2026-12-22 berkeley cs188 reasoning]] · 6.2–6.3 Inference and Bayesian network representation

> [!lesson-nav] AI Fundamentals · 4 of 20
> [[AI Logic and Constraints|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Decisions and Markov Decision Processes|Next → AI Decisions and Markov Decision Processes]]
