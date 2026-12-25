---
type: interview
status: draft
sources: ["[[src 2026-12-22 google ml framing and regression]]", "[[src 2026-12-22 google and sklearn clustering]]", "[[src 2026-12-22 google ml training and validation]]", "[[src 2026-12-22 google ml evaluation and fairness]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, interview]
topics: ["[[_AI Fundamentals|AI Fundamentals]]"]
lessons: ["[[AI Learning from Data]]", "[[AI Linear Regression]]", "[[AI Logistic Classification]]", "[[AI Clustering]]"]
questions: 12
---

# AI Fundamentals Interview - Learning from Data

> [!abstract] Can you choose the right learning problem and explain a forecast?
> Start with [[AI Learning from Data]] · [[AI Linear Regression]] · [[AI Logistic Classification]] · [[AI Clustering]].

## Easy

### Q1 · easy · Which part of a new listing is still missing at inference time?

> [!success]- Answer
> **Short answer** — The completed seven-day application count, which is the label.
>
> **Why** — The requirement count already exists at publication. A model can use it without waiting for the outcome.
>
> **Learn it** — [[AI Learning from Data#Freeze the clock]]

### Q2 · easy · What changes if we predict “fewer than five” instead of the count?

> [!success]- Answer
> **Short answer** — The target becomes a binary class. A count forecast is regression.
>
> **Why** — A listing with three applications and one with four now share the same positive label. The exact difference has been discarded.
>
> **Learn it** — [[AI Learning from Data#Choose what the model learns]]

### Q3 · easy · What does a slope of −2.5 mean in the application forecast?

> [!success]- Answer
> **Short answer** — One more requirement reduces the model’s forecast by 2.5 applications.
>
> **Why** — The slope multiplies the feature. With an intercept of 11, moving from one requirement to two changes 8.5 to 6.
>
> **Learn it** — [[AI Linear Regression#Read a line in units]]

## Medium

### Q4 · medium · A forecast always returns six. The outcomes are seven and four. What baseline must a competitor beat on MAE? #level/mid

> [!success]- Answer
> **Short answer** — The baseline averages 1.5 applications of absolute error.
>
> **Why** — The misses are one and two. Compare on the same later rows so differences in the difficulty of each sample do not decide the result.
>
> **Learn it** — [[AI Learning from Data#Beat a constant first]]

### Q5 · medium · A listing has score zero. What probability and decision follow at a threshold of 0.5? #level/mid

> [!success]- Answer
> **Short answer** — Its probability is 0.5. With the lesson’s inclusive cutoff, it gets an alert.
>
> **Why** — The exponential at zero is one. A strict greater-than check would reverse the action at exactly that score.
>
> **Learn it** — [[AI Logistic Classification#Turn a count into an event]] · [[AI Logistic Classification#Choose an alert policy]]

### Q6 · medium · The counts are 1, 3, 9 and 11. Start centers at 1 and 9. Where are they after one update? #level/mid

> [!success]- Answer
> **Short answer** — The centers move to 2 and 10.
>
> **Why** — Each lower count is nearest to 1 and each higher count to 9. Replacing each center with its group mean gives the new pair.
>
> **Learn it** — [[AI Clustering#Decide what similar means]]

## Hard

### Q7 · hard · Clicks arrive earlier than completed applications. Should we train the staffing forecast on clicks? #level/senior

> [!success]- Answer
> **Short answer** — Treat clicks as a proxy and validate against completed applications before relying on them.
>
> **Why** — A title can attract more clicks while discouraging completions. An easier label can change the objective.
>
> **Learn it** — [[AI Learning from Data#Check the target]]

### Q8 · hard · Why does fitting fail if all listings have two requirements, even with thousands of rows? #level/senior

> [!success]- Answer
> **Short answer** — The training data can identify the combined prediction $b+2w$ but cannot separate the intercept and slope.
>
> **Why** — All centered inputs equal zero, so the slope formula divides by zero. Collect variation in requirements or use a constant prediction.
>
> **Learn it** — [[AI Linear Regression#Find the line from scratch]]

### Q9 · hard · Adding page views overwhelms requirement counts in a clustering model. What would you test first? #level/senior

> [!success]- Answer
> **Short answer** — Inspect each coordinate’s contribution to squared distance, then compare groups after scaling.
>
> **Why** — A difference of 100 contributes 10,000 versus 4 for a difference of two. Standardization changes that weighting, so inspect actual group members after the change.
>
> **Learn it** — [[AI Clustering#Challenge the distance]]

## Expert

### Q10 · expert · The classifier gets every label right yet its fitted weights keep growing. What explains that? #level/senior

> [!success]- Answer
> **Short answer** — The examples may be linearly separable. Larger scores in the correct direction keep reducing log loss.
>
> **Why** — For the labels 0, 0, 1 at inputs 1, 2, 3, any positive multiplier of $x-2.5$ separates the rows. Compare regularization or earlier stopping on validation.
>
> **Learn it** — [[AI Logistic Classification#Choose an alert policy]]

### Q11 · expert · When would a cutoff of 0.2 be justified for a low-response alert? #level/senior

> [!success]- Answer
> **Short answer** — When missing an event costs four times a false alarm, correct actions cost zero, and predicted probabilities are reliable.
>
> **Why** — Compare $4p$ for silence to $1-p$ for an alert. They tie at 0.2. If observed event rates disagree with the scores, reevaluate actual costs before deploying.
>
> **Learn it** — [[AI Logistic Classification#Choose an alert policy]]

### Q12 · expert · A proposal gives each listing its own cluster and achieves zero inertia. How do you judge it? #level/senior

> [!success]- Answer
> **Short answer** — Reject it for a browsing task that needs a manageable number of groups. It achieves perfect within-group fit by eliminating compression.
>
> **Why** — More centers can reduce inertia without improving navigation. Compare representative members, group sizes and consistency across starts at useful group counts.
>
> **Learn it** — [[AI Clustering#Pick a useful grouping]]

## Related

[[_AI Fundamentals Interview|AI Fundamentals interview bank]] · [[_AI Fundamentals|AI Fundamentals]]

> [!lesson-nav] AI Fundamentals Interview · 3 of 6
> [[AI Fundamentals Interview - Decisions under Uncertainty|← Previous]] · [[_AI Fundamentals Interview|Interview map]] · [[AI Fundamentals Interview - Training and Evaluation|Next → Training and Evaluation]]
