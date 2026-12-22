---
type: interview
status: draft
sources: ["[[src 2026-12-22 d2l backprop]]", "[[src 2026-12-22 d2l mlp]]", "[[src 2026-12-22 slp chapter 11]]", "[[src 2026-12-22 slp chapter 5]]", "[[src 2026-12-22 slp chapter 7]]"]
topics: ["[[_AI Fundamentals|AI Fundamentals]]"]
lessons: ["[[AI Neural Networks]]", "[[AI Backpropagation]]", "[[AI Embeddings and Similarity]]"]
questions: 12
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "interview", "enriched"]
---

# AI Fundamentals Interview - Neural Networks and Embeddings

> [!abstract] Predict the outcome first, then explain the mechanism. Open each answer to check your reasoning against the linked Job Board experiment.

### Q1 · easy · What changes when a neuron’s bias increases by one?

> [!success]- Answer
> **Short answer** — Its preactivation increases by one for every input.
>
> **Why** — The bias is added after the weighted sum. The activation can still clip that change.
>
> **Learn it** — [[AI Neural Networks#One neuron]]

### Q2 · easy · What does a positive loss gradient of 12 mean for one weight?

> [!success]- Answer
> **Short answer** — A small increase raises loss locally. A small decrease should lower it.
>
> **Why** — The slope describes a rate near the current weight with the other parameters held fixed.
>
> **Learn it** — [[AI Backpropagation#A slope you can measure]]

### Q3 · easy · Why do two one-hot job titles tie against a third distinct one-hot title?

> [!success]- Answer
> **Short answer** — For distinct one-hot terms the score is always zero.
>
> **Why** — Their single nonzero coordinates never overlap. Context vectors let related terms share features.
>
> **Learn it** — [[AI Embeddings and Similarity#Build a vector by counting]]

### Q4 · medium · How can two ReLUs detect disagreement between flags 0 and 1? #level/mid

> [!success]- Answer
> **Short answer** — Feed the two signed differences into separate units and sum their positive parts.
>
> **Why** — For this input the first gives zero and the second gives one. Reversing the inputs swaps the active unit.
>
> **Learn it** — [[AI Neural Networks#Why one boundary fails]]

### Q5 · medium · A prediction of six should have been four. The hidden output was two. What is the outgoing weight gradient under half squared error? #level/mid

> [!success]- Answer
> **Short answer** — It is four.
>
> **Why** — Multiply the error of two by the hidden output of two. The incoming weight has a different path to the loss.
>
> **Learn it** — [[AI Backpropagation#Walk backward]]

### Q6 · medium · A listing has twice as many copies of every term. Which similarity stays constant for raw counts? #level/mid

> [!success]- Answer
> **Short answer** — Cosine stays constant for nonzero vectors.
>
> **Why** — Doubling the document doubles both numerator and denominator. The raw dot product doubles.
>
> **Learn it** — [[AI Embeddings and Similarity#Measure direction]]

### Q7 · hard · A team inserts five fully connected layers and still fails XOR. What would you inspect first? #level/senior

> [!success]- Answer
> **Short answer** — Check for a nonlinearity between layers.
>
> **Why** — Affine layers compose into one affine map. Extra parameters cannot separate the opposite corners without a nonlinear operation.
>
> **Learn it** — [[AI Neural Networks#Depth and cost]]

### Q8 · hard · The calculated slope is zero despite a missed target. Is the backward pass broken? #level/senior

> [!success]- Answer
> **Short answer** — Check whether the ReLU input is negative and probe the weight on both sides.
>
> **Why** — Small changes on the inactive side leave the prediction fixed. At the corner a symmetric probe can disagree with the chosen derivative convention.
>
> **Learn it** — [[AI Backpropagation#Audit a gradient]]

### Q9 · hard · Why include sampled negatives when training word vectors? #level/senior

> [!success]- Answer
> **Short answer** — They penalize high scores for sampled alternatives.
>
> **Why** — A positive-only objective rewards raising observed scores without asking the model to distinguish them from unrelated pairs.
>
> **Learn it** — [[AI Embeddings and Similarity#How coordinates are learned]]

### Q10 · expert · Two objectives share an activation. Their local gradients are 7 and −7. What reaches the shared input for their sum? #level/senior

> [!success]- Answer
> **Short answer** — Zero through that activation.
>
> **Why** — Contributions add before propagation. Keeping only the final contribution would update shared weights even though the effects cancel here.
>
> **Learn it** — [[AI Backpropagation#Shared paths]]

### Q11 · expert · A new query encoder preserves all query-to-query angles. Why might retrieval collapse? #level/senior

> [!success]- Answer
> **Short answer** — Its coordinates may no longer align with stored documents.
>
> **Why** — Rotating only queries preserves their internal geometry while changing cross-scores. Test paired encoders and rebuild compatible document vectors.
>
> **Learn it** — [[AI Embeddings and Similarity#When similarity misleads]]

### Q12 · expert · A training run runs out of activation memory. Why can discarding selected intermediate values still yield the same gradients? #level/senior

> [!success]- Answer
> **Short answer** — Recompute those values during the reverse pass using the same inputs and parameters.
>
> **Why** — Local derivatives need the forward values. Reproducing them exactly saves storage at the cost of additional computation.
>
> **Learn it** — [[AI Backpropagation#Shared paths]]

> [!lesson-nav] AI Fundamentals Interview · 5 of 6
> [[AI Fundamentals Interview - Training and Evaluation|← Previous]] · [[_AI Fundamentals Interview|Interview map]] · [[AI Fundamentals Interview - Language Models and Retrieval|Next → Language Models and Retrieval]]
