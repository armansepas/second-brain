---
type: interview
status: draft
sources: ["[[src 2026-12-22 google ml framing and regression]]", "[[src 2026-12-22 google ml training and validation]]", "[[src 2026-12-22 google ml evaluation and fairness]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, interview]
topics: ["[[_AI Fundamentals|AI Fundamentals]]"]
lessons: ["[[AI Loss and Optimization]]", "[[AI Generalization and Overfitting]]", "[[AI Evaluation and Bias]]"]
questions: 12
---

# AI Fundamentals Interview - Training and Evaluation

> [!abstract] Can you diagnose learning curves and defend an alert policy?
> Start with [[AI Loss and Optimization]] · [[AI Generalization and Overfitting]] · [[AI Evaluation and Bias]].

## Easy

### Q1 · easy · Why would a recruiter prefer RMSE to MSE when reading a report?

> [!success]- Answer
> **Short answer** — RMSE comes in applications, the same unit as the forecast.
>
> **Why** — MSE averages squared errors, so its unit is applications squared. The square root restores the original unit and preserves model ordering.
>
> **Learn it** — [[AI Loss and Optimization#Decide how to count a miss]]

### Q2 · easy · Which data should decide between two alert cutoffs?

> [!success]- Answer
> **Short answer** — Use validation data to choose the cutoff.
>
> **Why** — That choice changes the deployed rule. Save the test set for estimating how the selected rule performs.
>
> **Learn it** — [[AI Generalization and Overfitting#Give each dataset one job]]

### Q3 · easy · Six alerts out of twelve were useful. There were ten actual positives. What are precision and recall?

> [!success]- Answer
> **Short answer** — Precision is 50% and recall is 60%.
>
> **Why** — Precision divides six hits by twelve alerts. Recall divides the same hits by ten actual positives.
>
> **Learn it** — [[AI Evaluation and Bias#Pick the denominator]]

## Medium

### Q4 · medium · A parameter is zero, its derivative is −12 and the rate is 0.25. Where does it move? #level/mid

> [!success]- Answer
> **Short answer** — It moves to 3.
>
> **Why** — Subtracting $0.25$ times $-12$ adds three. The negative slope indicates that a small increase lowers loss locally.
>
> **Learn it** — [[AI Loss and Optimization#Follow one slope]]

### Q5 · medium · How many updates occur in five epochs of 100 rows with batches of ten? #level/mid

> [!success]- Answer
> **Short answer** — Fifty updates if every row is used once per epoch.
>
> **Why** — Each pass has ten batches. Increasing the batch size to 100 gives only five updates over the same number of passes.
>
> **Learn it** — [[AI Loss and Optimization#Budget updates]]

### Q6 · medium · A classifier scores 90% accuracy on 100 listings with ten positives. Can it miss every positive? #level/mid

> [!success]- Answer
> **Short answer** — Yes. Predicting no alerts gets 90 healthy listings right and all ten struggling listings wrong.
>
> **Why** — Accuracy counts the majority of healthy listings. Recall shows that zero of ten positives were detected.
>
> **Learn it** — [[AI Evaluation and Bias#Read a confusion matrix]]

## Hard

### Q7 · hard · A developer scales features before splitting and never uses labels. Is the evaluation independent? #level/senior

> [!success]- Answer
> **Short answer** — No. Held-out values influence the training transformation.
>
> **Why** — Fit the scaler on training examples only and apply it unchanged to later splits. Unlabeled inputs can leak distribution information.
>
> **Learn it** — [[AI Generalization and Overfitting#Prevent leakage]]

### Q8 · hard · Candidate A has loss 1 and weight 4. B has loss 2 and weight 2. Which wins with L2 rate 0.1? #level/senior

> [!success]- Answer
> **Short answer** — B wins the regularized objective, 2.4 against 2.6.
>
> **Why** — The penalties are 0.4 and 1.6 respectively. Compare predictive loss on validation before deciding whether that penalty rate is useful.
>
> **Learn it** — [[AI Generalization and Overfitting#Limit flexibility]]

### Q9 · hard · Can lowering a threshold improve both precision and recall? #level/senior

> [!success]- Answer
> **Short answer** — Yes. In the experiment the newly admitted listing is a true positive.
>
> **Why** — Lowering 0.8 to 0.7 changes precision from 1/2 to 2/3 and recall from 1/3 to 2/3. The next admission at 0.6 is a false positive.
>
> **Learn it** — [[AI Evaluation and Bias#Move the threshold]]

## Expert

### Q10 · expert · The loss is a convex quadratic, but the prediction alternates between 0 and 12. Why does training fail? #level/senior

> [!success]- Answer
> **Short answer** — A learning rate of one repeatedly overshoots the minimum at six for this particular loss.
>
> **Why** — The update is $b-2(b-6)=12-b$. It preserves distance from the optimum. Reduce the step size and check that loss decreases.
>
> **Learn it** — [[AI Loss and Optimization#Follow one slope]]

### Q11 · expert · How would you estimate performance next month on employers never seen before? #level/senior

> [!success]- Answer
> **Short answer** — Combine a time cutoff with an employer split and a seven-day label maturity check.
>
> **Why** — Earlier examples cannot use outcomes still incomplete at the cutoff. Reusing an employer across splits would also weaken the cold-start test.
>
> **Learn it** — [[AI Generalization and Overfitting#Prevent leakage]]

### Q12 · expert · Two groups each receive six alerts per fifty listings. Could opportunity still differ sharply? #level/senior

> [!success]- Answer
> **Short answer** — Yes. Equal alert rates can coexist with recalls of 100% and 20%.
>
> **Why** — With five struggling listings in each group, the alerts could reach five in one and one in the other. Inspect counts and label reliability because a single hit moves each rate by 20 percentage points.
>
> **Learn it** — [[AI Evaluation and Bias#Break down the average]]

## Related

[[_AI Fundamentals Interview|AI Fundamentals interview bank]] · [[_AI Fundamentals|AI Fundamentals]]

> [!lesson-nav] AI Fundamentals Interview · 4 of 6
> [[AI Fundamentals Interview - Learning from Data|← Previous]] · [[_AI Fundamentals Interview|Interview map]] · [[AI Fundamentals Interview - Neural Networks and Embeddings|Next → Neural Networks and Embeddings]]
