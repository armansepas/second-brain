---
type: concept
status: draft
sources: ["[[src 2026-12-22 google ml evaluation and fairness]]", "[[src 2026-12-22 google ml training and validation]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Evaluation and Bias

> [!abstract] In one breath
> An alert system can look accurate while missing almost every struggling listing. Count who was flagged, who needed help and which groups carry the errors.[^1]

## Read a confusion matrix

A **positive** is a listing with fewer than five applications after seven days. Suppose the Job Board scores 100 listings. Ten eventually meet that definition. Twelve are flagged for review. Comparing the alert with the observed outcome gives four counts.[^1]

| Decision | Actually positive | Actually negative |
|---|---:|---:|
| Alert | 6 true positives (TP) | 6 false positives (FP) |
| No alert | 4 false negatives (FN) | 84 true negatives (TN) |

**Accuracy** counts correct decisions, $(TP+TN)/100=90\%$. A rule that stays silent also scores 90%. The first system finds six struggling listings. The second finds zero.[^1]

```mermaid
flowchart TB
  A["All 100 listings"] --> B["12 alerted"]
  A --> C["10 actually struggling"]
  B --> D["6 both alerted and struggling"]
  C --> D
```
*Precision starts from the alert queue. Recall starts from actual positives. Both fractions share the same numerator.*[^1]

## Pick the denominator

| Question | Metric | Result |
|---|---|---:|
| How much of the review queue was useful? | Precision $=TP/(TP+FP)$ | 6/12 = 50% |
| How many struggling listings did we catch? | Recall $=TP/(TP+FN)$ | 6/10 = 60% |
| How often did healthy listings trigger alerts? | False positive rate $=FP/(FP+TN)$ | 6/90 ≈ 6.7% |

If there are no alerts, precision has denominator zero. If there are no actual positives, recall has denominator zero. Report the counts and mark the metric undefined. A displayed zero can conceal the absence of evidence.[^1]

## Move the threshold

#level/mid Compare alerts at two cutoffs on the same listings.[^1]

> [!ai] Experiment
> Save `ai_evaluation_and_bias.py` to compare two queues on a six-listing validation sample. Each pair contains a score and an observed label.

```python
rows = [(0.9, 1), (0.8, 0), (0.7, 1), (0.6, 0), (0.4, 0), (0.3, 1)]
def counts(t: float) -> tuple[int, int, int]:
    tp = sum(p >= t and y == 1 for p, y in rows)
    fp = sum(p >= t and y == 0 for p, y in rows)
    fn = sum(p < t and y == 1 for p, y in rows)
    return tp, fp, fn  # Compare workload and misses before choosing.

print(counts(0.8), counts(0.7))
```

Expect `(1, 1, 2) (2, 1, 1)`. Lowering the cutoff admits a true positive. Both precision and recall improve here. Lower it again to 0.6 and only a false positive joins. Lower thresholds cannot decrease recall on fixed rows, but precision can move either way.[^1]

The **ROC curve** plots recall against false positive rate as the threshold varies. With distinct scores, its **area under the curve** (AUC) is the chance a random positive outranks a random negative. Here the three positives outrank 3, 2 and 0 negatives, giving $5/9$.[^1]

A good ranking can still overload the review team. Check the number of alerts and the errors at a cutoff the team can support. Choose on validation, then evaluate the frozen rule on untouched data.[^1][^2]

## Audit the labels

#level/senior **Selection bias** can enter if the only outcomes we observe come from employers who report back. **Reporting bias** can enter if disappointed employers report more often. **Historical bias** can enter if earlier unequal exposure affected the counts used as labels.[^1]

> [!ai] Investigate before changing the threshold
> Compare coverage of the reporting sample to all published listings. Check whether “zero applications” includes broken tracking. Inspect outcomes for listings with similar exposure. A new cutoff cannot repair an incorrectly recorded outcome.

## Break down the average

#level/senior Suppose five of the ten struggling listings are in each of two language groups. Catch all five in one and one in the other. The overall 60% recall hides 100% versus 20%. Each group contains only five positives, so one additional hit changes its recall by 20 percentage points.[^1][^2]

**Equality of opportunity** compares true positive rates across groups when receiving the positive decision is beneficial. **Demographic parity** compares overall positive decision rates. A beneficial alert can reach equal shares of each group while missing different shares of the listings that need help.[^1]

> [!ai] Counterexample
> In two groups of 50, send six alerts to each. Let those capture five and one actual positives respectively. Both alert rates are 12%. The recall gap survives. Check label reliability, counts and consequences before treating a single parity measure as a verdict.

> [!ai] Verified
> Ran the standalone experiment with Python 3.14.10. The Job Board data and decisions are invented for practice.

## Check yourself

> [!question]- Can a classifier with no alerts have high accuracy?
> Yes. With ten positives among 100 it gets 90% accuracy, zero recall and undefined precision.

> [!question]- What does a false positive rate of 6/90 tell you about an alert?
> It describes the chance of alerting a healthy listing. The fraction of alerts that were false is instead 6/12.

## Related

[[AI Logistic Classification]] · [[AI Generalization and Overfitting]]

[^1]: [[src 2026-12-22 google ml evaluation and fairness]] — confusion-matrix metrics, ROC, selection bias and equality of opportunity.
[^2]: [[src 2026-12-22 google ml training and validation]] — monitoring individual slices and validation practice.

> [!lesson-nav] AI Fundamentals · 13 of 20
> [[AI Generalization and Overfitting|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Neural Networks|Next → AI Neural Networks]]
