---
type: concept
status: draft
sources: ["[[src 2026-12-22 google ml framing and regression]]", "[[src 2026-12-22 google ml evaluation and fairness]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Logistic Classification

> [!abstract] In one breath
> Which listings might receive fewer than five applications in a week? Estimate the probability of that event, then separately decide when to alert a recruiter.[^1]

## Turn a count into an event

Reuse the counts 8, 7 and 3 from [[AI Learning from Data]]. Define a **positive** as fewer than five completed applications in seven days. The labels become 0, 0 and 1. Positive names the event being detected, even when that event is unwelcome.[^1]

A line can output −2 or 4, outside the probability range. Logistic regression keeps the linear score $z=b+wx$ and passes it through the **sigmoid**, an S-shaped function. $e$ is the exponential base, approximately 2.718.[^1]

$$p=P(y=1\mid x)=\frac{1}{1+e^{-z}}$$

| Requirements $x$ | Example score $z=x-2$ | Estimated probability |
|---:|---:|---:|
| 1 | −1 | 0.269 |
| 2 | 0 | 0.500 |
| 3 | 1 | 0.731 |

These weights are illustrative. At zero, $e^0=1$, giving $1/(1+1)=0.5$. A larger score shrinks the exponential in the denominator and moves the estimate toward one.[^1]

```mermaid
flowchart TB
  A["Listing features"] --> B["Linear score"]
  B --> C["Sigmoid probability"]
  C --> D{"At least the threshold?"}
  D -->|Yes| E["Review"]
  D -->|No| F["No alert"]
```
*The threshold belongs to the alert rule. A different threshold leaves the model score unchanged.*[^1]

## Price a confident mistake

#level/mid **Odds** compare the chance of an event to the chance of its opposite. Rearranging the sigmoid gives $p/(1-p)=e^z$. Taking the natural logarithm, the inverse of exponentiation by $e$, recovers $z=\ln(p/(1-p))$. One extra requirement here multiplies the odds by $e$.[^1]

Training commonly minimizes average **log loss**. For one row, $\ell=-[y\ln p+(1-y)\ln(1-p)]$. A positive row leaves only $-\ln p$. A negative one leaves $-\ln(1-p)$. Both penalize assigning very little probability to the answer that happened.[^1]

> [!ai] Experiment
> Save `ai_logistic_classification.py` to vary the decision independently of the training loss. The scores here are small enough for direct exponentiation.

```python
from math import exp, log
p = 1 / (1 + exp(-1))  # Three requirements, score +1.
alerts = [p >= t for t in (0.5, 0.8)]
losses = [round(-log(q), 3) for q in (p, 1 - p)]  # True, then false.
print(alerts, losses)
```

Expect `[True, False] [0.313, 1.313]`. Raising the threshold to 0.8 suppresses the alert. The two losses describe alternative true outcomes for that same listing. If the event occurred, a model that assigned it 0.01 would incur about 4.605 loss.[^1]

## Choose an alert policy

#level/senior An **alert threshold** is a cutoff on $p$. Here equality triggers an alert. Explicitly test 0.5 at a cutoff of 0.5, since a strict greater-than comparison would route it differently. Raising the cutoff on fixed scores can remove both useful alerts and false alarms.[^1][^2]

> [!ai] Make the cost assumption visible
> In a toy policy, a false alarm costs one unit, a missed event costs four, and correct actions cost zero. If $p$ represents the actual event chance, alerting costs $1-p$ in expectation and silence costs $4p$. Alert when $1-p\le4p$, or $p\ge0.2$.
>
> Inspect outcomes among listings near 0.2. If the observed share is far from two in ten, the cost calculation rests on a weak probability estimate. Check actual workload and errors on validation data before committing to a cutoff.

**Separation** can make fitting deceptive. With these labels, a score $z=c(x-2.5)$ classifies every training row correctly for any $c>0$. Raising $c$ pushes the probabilities closer to 0 and 1 and keeps reducing log loss. Penalizing large weights or stopping early can limit this effect.[^1]

> [!ai] Verified
> Ran the standalone experiment with Python 3.14.10. The Job Board data and decisions are invented for practice.

## Check yourself

> [!question]- Why can loss improve while the number of correct alerts stays fixed?
> Loss sees the probability of the actual label. The alert changes only when the score crosses the cutoff.

> [!question]- Do odds of 3 mean a probability of 0.3?
> No. Three chances for each one against means a probability of 3/4.

## Related

[[AI Linear Regression]] · [[AI Generalization and Overfitting]] · [[AI Evaluation and Bias]]

[^1]: [[src 2026-12-22 google ml framing and regression]] — sigmoid, log odds, log loss and thresholding.
[^2]: [[src 2026-12-22 google ml evaluation and fairness]] — threshold metrics and error trade-offs.

> [!lesson-nav] AI Fundamentals · 9 of 20
> [[AI Linear Regression|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Clustering|Next → AI Clustering]]
