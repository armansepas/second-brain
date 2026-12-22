---
type: concept
status: draft
sources: ["[[src 2026-12-22 slp chapter 8]]", "[[src 2026-12-22 ai instructgpt paper]]", "[[src 2026-12-22 slp chapter 7]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "enriched"]
---

# AI Post-Training and Preferences

> [!abstract] A model trained on job listings continues a question with another question. How can we teach it to answer concisely, quote the listing and acknowledge missing evidence?

```mermaid
flowchart TB
  A["Pretrained model"] --> B["Learn from demonstrations"]
  B --> C["Rank candidate answers"]
  C --> D["Train reward model and optimize policy"]
  C --> E["Optimize preferences directly"]
```
*Two ways to use ranked responses after supervised examples.*[^1]

## Change the training examples

Pretraining rewards predicting observed text. A plausible continuation may be a second customer message. **Supervised fine-tuning** (SFT) supplies prompts paired with demonstrations of the response we want. A common training objective sums negative log probabilities over the answer tokens, conditioning on the prompt and preceding answer.[^1][^3]

> [!ai] One demonstration
> **Prompt** — Listing says “hybrid, two office days.” Can I work entirely remotely?
>
> **Target** — “The listing requires two office days. It does not mention exceptions.”
>
> An answer-only loss lets the prompt provide context without asking the model to reproduce the user’s question. At inference a prompt changes the context. A training update changes parameters.

## From comparison to reward #level/mid

One demonstration leaves multiple acceptable phrasings. Show a reviewer two completions of the same prompt. Record the chosen answer $a$ and rejected answer $b$. A reward model assigns each a score. A common pairwise model predicts the probability of preferring $a$ as $\sigma(r_a-r_b)$, where $\sigma(t)=1/(1+e^{-t})$.[^1][^2]

> [!ai] Save as `preference.py`
> Compare a supported answer against “Yes, fully remote.” Examine the loss when the model ranks the pair backwards.

```python
from math import exp, log
def pair_loss(chosen: float, rejected: float) -> float:
    # A positive gap favors the answer the reviewer chose.
    return log(1 + exp(rejected - chosen))

for good, bad in [(2, 0), (0, 0), (0, 2)]:
    print(round(pair_loss(good, bad), 3))
assert pair_loss(2, 0) == pair_loss(12, 10)
```

Losses are 0.127, 0.693 and 2.127. Shifting both rewards by ten changes nothing. Pair comparisons identify relative order and margins under a model. They provide no absolute scale of factual correctness.[^1]

## Two training routes #level/senior

In the InstructGPT study, demonstrations trained an initial policy, a distribution over possible responses. Rankings trained a separate reward model. Proximal policy optimization (PPO) then adjusted the policy using sampled answers and reward feedback. A penalty discouraged excessive departure from a reference policy.[^2]

Direct preference optimization (DPO) uses chosen and rejected completions directly. For one prompt let $s(y)=\log\pi(y)-\log\pi_{ref}(y)$, the change in log probability from a frozen reference. A DPO loss is $-\log\sigma(\beta[s(a)-s(b)])$ with positive scale $\beta$.[^1]

If both answers become twice as likely relative to the reference, their changes cancel. DPO rewards a relative improvement for the chosen response. It avoids a separate reward-model training stage but still depends on which comparisons were collected.[^1]

## Test what the signal misses #level/senior

The InstructGPT authors evaluated preferences and truthfulness separately. A reviewer can reward a persuasive answer even when its factual basis is weak. For a task with a checkable outcome, an automatic verifier can supply another signal. Its scope depends on what it actually checks.[^1][^2]

> [!ai] Holdout design
> Pair near-identical listings that differ only in required office days. Hide both from training. Score the stated number, the supporting quote and the response style separately. Add a third listing that omits the policy. If the model answers “two” every time, a preference for polished wording hid a grounding failure.

> [!ai] Verified
> I ran the illustrative Job Board experiment with Python 3.14.10 and checked it with mypy 2.5.0 in strict mode. All inputs are synthetic.

## Check yourself

> [!question]- What does a reward gap of zero predict?
> A preference probability of one half under this pairwise model.

> [!question]- Can fine-tuning alone guarantee the latest policy?
> No. A policy edited after training requires a current information source. Check the retrieved evidence separately.

## Related

[[AI Reinforcement Learning]] · [[AI Tokens and Language Models]] · [[AI Attention and Transformers]] · [[AI Retrieval and Failure Analysis]]

[^1]: [[src 2026-12-22 slp chapter 8]]
[^2]: [[src 2026-12-22 ai instructgpt paper]]
[^3]: [[src 2026-12-22 slp chapter 7]]

> [!lesson-nav] AI Fundamentals · 19 of 20
> [[AI Attention and Transformers|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Retrieval and Failure Analysis|Next → AI Retrieval and Failure Analysis]]
