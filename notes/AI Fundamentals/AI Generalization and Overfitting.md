---
type: concept
status: draft
sources: ["[[src 2026-12-22 google ml training and validation]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Generalization and Overfitting

> [!abstract] In one breath
> An exact memory of old listings can win a test filled with reposts. Generalization asks whether the chosen rule still works on the new cases that will actually arrive.[^1]

## Give each dataset one job

The Job Board wants to forecast first-week applications on listings from unfamiliar employers. Split the data around that question. A random row split can put near-identical reposts on both sides and make a lookup table look brilliant.[^1]

| Split | What it may influence | Example |
|---|---|---|
| Training | Fitted weights and preprocessing statistics | Fit the line, calculate feature means |
| Validation | Development choices | Compare features, penalties, epochs and thresholds |
| Test | Final independent estimate | Score the frozen choice once |

```mermaid
flowchart TB
  A["Split before fitting"] --> B["Train candidates"]
  B --> C["Compare on validation"]
  C -->|Revise| B
  C -->|Choose| D["Freeze the full rule"]
  D --> E["Evaluate on test"]
```
*Changing the rule after inspecting test performance turns the test into another development signal.*[^1]

**Underfitting** means a model struggles even on the training examples. **Overfitting** means it learned details that fail to carry over. If training error falls while validation error rises, further training may be making the deployed forecast worse.[^1]

## Catch a misleading perfect score

> [!ai] Experiment
> Save `ai_generalization_and_overfitting.py` to compare the same lookup rule on reposts and new employers. The fallback predicts the training average of six.

```python
known = {"A": 10, "B": 2}
fallback = sum(known.values()) / len(known)
def mae(rows: list[tuple[str, int]]) -> float:
    # A new employer has no entry in the training table.
    return sum(abs(known.get(k, fallback) - y) for k, y in rows) / len(rows)

reposts = [("A", 10), ("B", 2)]
new = [("C", 10), ("D", 2)]
print(mae(reposts), mae(new))
```

Expect `0.0 4.0` applications of average error. Both sets contain exactly the same outcomes. The change is whether the keys were seen before. A test made entirely of reposts answers a different question from a test of cold starts, cases with no history.[^1]

## Prevent leakage

#level/mid **Leakage** lets information cross a boundary it would never cross in use. Compute normalization means and spreads from training only. Transform validation and test with those fixed numbers. Even a preprocessing step that never reads labels can reveal the future input distribution.[^1]

> [!ai] Match the deployment question
> For new employers, keep every listing from an employer in one split. For next month’s traffic, train on earlier listings and evaluate later ones. At each cutoff, exclude training examples whose seven-day labels have yet to mature. For future unseen employers, satisfy both constraints.
>
> A repeated employer can be legitimate when the service actually has that history. Report separate scores for returning and new employers if both matter.

## Limit flexibility

#level/mid **L2 regularization** changes the training objective to $J=L+\lambda\sum_j w_j^2$. The nonnegative penalty rate $\lambda$ determines how much fit you are willing to sacrifice for smaller weights. For equal losses, a weight of 4 adds $16\lambda$ while a weight of 2 adds $4\lambda$.[^1]

Consider two candidates with losses 1 and 2, and weights 4 and 2. At $\lambda=0.1$ their objectives are 2.6 and 2.4. The second wins. Compare actual prediction loss on validation when selecting the rate. An excessive penalty can erase useful signal.[^1]

**Early stopping** uses a validation checkpoint. If validation loss across epochs is 5, 3, 2, 2.5 while training loss keeps falling, keep the third checkpoint among these four. Looking at test loss every epoch would spend the independence needed for the final estimate.[^1]

## Distinguish change from memorization

#level/senior An error gap alone cannot identify a cause. Check overlap and feature availability first. Compare training and serving data for differences in units, missingness and population. A feed that switches from days to hours can break the forecast without any additional training.[^1]

If developers have repeatedly chosen models using test results, collect a fresh, representative holdout. More regularization might change the next fit. It cannot erase what previous model decisions learned from an old test.[^1]

> [!ai] Verified
> Ran the standalone experiment with Python 3.14.10. The Job Board data and decisions are invented for practice.

## Check yourself

> [!question]- Could a large training and validation error indicate underfitting?
> Yes. Inspect the features and model flexibility, and check label quality before increasing complexity.

> [!question]- What makes a feature mean learned on all examples risky?
> Held-out feature values influence the transformation used to fit the model. Fit the transformation after splitting.

## Related

[[AI Learning from Data]] · [[AI Loss and Optimization]] · [[AI Evaluation and Bias]]

[^1]: [[src 2026-12-22 google ml training and validation]] — dataset splits, overfitting, L2 regularization, leakage and monitoring.

> [!lesson-nav] AI Fundamentals · 12 of 20
> [[AI Loss and Optimization|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Evaluation and Bias|Next → AI Evaluation and Bias]]
