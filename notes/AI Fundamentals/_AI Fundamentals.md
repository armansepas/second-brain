---
type: map
status: draft
sources: ["[[src 2026-12-22 ai instructgpt paper]]", "[[src 2026-12-22 ai rag paper]]", "[[src 2026-12-22 ai transformer paper]]", "[[src 2026-12-22 berkeley cs188 reasoning]]", "[[src 2026-12-22 d2l backprop]]", "[[src 2026-12-22 d2l mlp]]", "[[src 2026-12-22 google and sklearn clustering]]", "[[src 2026-12-22 google ml evaluation and fairness]]", "[[src 2026-12-22 google ml framing and regression]]", "[[src 2026-12-22 google ml training and validation]]", "[[src 2026-12-22 slp chapter 11]]", "[[src 2026-12-22 slp chapter 2]]", "[[src 2026-12-22 slp chapter 3]]", "[[src 2026-12-22 slp chapter 5]]", "[[src 2026-12-22 slp chapter 7]]", "[[src 2026-12-22 slp chapter 8]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: ["AI Fundamentals", "Artificial Intelligence"]
tags: ["ai", "enriched"]
---

# AI Fundamentals

> [!abstract] Can the Job Board make a good decision?
> Start with a calendar clash. First plan the interview, then handle uncertainty, learn from past listings and build an assistant that can explain a policy using evidence.

## Start here

**Artificial intelligence** is the broad subject of building systems that reason, decide or learn. A scheduler can search possible calendars using rules written by a person. **Machine learning** enters when examples or experience shape the behavior of the system.[^1][^2]

**Deep learning** learns representations through multiple neural layers. A modern **large language model** (LLM) uses such layers to model text. The course builds a tiny next-token predictor so you can inspect each step without downloading a model.[^3][^4]

Open [[AI Agents and Environments]] first. For every experiment predict the output, copy the code to the named file, run it and change one input. The examples use synthetic data and Python’s standard library. No account, training service or GPU is needed.

> [!tip] First time coding?
> Start with [[Python Setup with uv]], [[Python First File and REPL]], [[Python Loops and Lists]] and [[Python Functions from Scratch]]. Read the story and tables first if you want to work on paper.

## Reading your first equations

> [!ai] Keep this key nearby
> Read $x_i$ as “the input in row $i$” and $\hat y_i$ as “our prediction for that row.” The hat separates a guess from the outcome $y_i$. The symbol $\sum$ tells you to add the terms.
>
> Suppose two listings receive 8 and 3 applications and we predict 6 for each. The errors are $6-8=-2$ and $6-3=3$. Squaring and averaging gives $((-2)^2+3^2)/2=6.5$. You just computed the mean squared error used in [[AI Loss and Optimization]].
>
> In [[AI Probability and Bayes]], read $P(C\mid W)$ as “among cases with a warning, what fraction have a clash?” The condition after the bar tells you which cases to count first.

## The journey

```mermaid
flowchart TB
  A["AI Agents and Environments"] --> B["AI Probability and Bayes"]
  B --> C["AI Learning from Data"]
  C --> D["AI Loss and Optimization"]
  D --> E["AI Neural Networks"]
  E --> F["AI Tokens and Language Models"]
  class A,B,C,D,E,F internal-link
```
*Select the first lesson of any stage. Use the numbered route for the full sequence.*

## Reading order

### 1. Search and Reasoning

1. [[AI Agents and Environments]] · Define the scheduler’s observations, actions and success measure.
2. [[AI Search and Heuristics]] · Compare the price of a direct fix with a two-step repair using A*.
3. [[AI Logic and Constraints]] · Prove what a rule implies and find a feasible timetable.

**Ready to move on?** Explain why a plan with two actions can be cheaper than one. Try [[AI Fundamentals Interview - Search and Reasoning|the 12 questions]].

### 2. Decisions under Uncertainty

4. [[AI Probability and Bayes]] · Turn warning rates into the probability of a real conflict.
5. [[AI Decisions and Markov Decision Processes]] · Price uncertain outcomes and work backward through a decision.
6. [[AI Reinforcement Learning]] · Update a value from experience and decide when to explore.

**Ready to move on?** Show why two copies of one warning supply no extra evidence. Try [[AI Fundamentals Interview - Decisions under Uncertainty|the 12 questions]].

### 3. Learning from Data

7. [[AI Learning from Data]] · Choose the prediction time, label and baseline before fitting.
8. [[AI Linear Regression]] · Fit a line to three listings and inspect its errors.
9. [[AI Logistic Classification]] · Convert a score into a probability and choose an alert threshold.
10. [[AI Clustering]] · Group unlabeled listings and test the effect of scale.

**Ready to move on?** Decide whether a new feature is available at prediction time. Try [[AI Fundamentals Interview - Learning from Data|the 12 questions]].

### 4. Training and Evaluation

11. [[AI Loss and Optimization]] · Derive a gradient and make the same learner converge or oscillate.
12. [[AI Generalization and Overfitting]] · Catch a perfect validation score caused by duplicates.
13. [[AI Evaluation and Bias]] · Use the confusion matrix to expose hidden misses across groups.

**Ready to move on?** Defend a threshold using the counts of missed cases and false alerts. Try [[AI Fundamentals Interview - Training and Evaluation|the 12 questions]].

### 5. Neural Networks and Embeddings

14. [[AI Neural Networks]] · Build a two-unit disagreement detector and prove why one boundary fails.
15. [[AI Backpropagation]] · Derive an update and check it with a tiny perturbation.
16. [[AI Embeddings and Similarity]] · Compare context counts, learned vectors and cosine rankings.

**Ready to move on?** Explain why a large error might produce a zero gradient. Try [[AI Fundamentals Interview - Neural Networks and Embeddings|the 12 questions]].

### 6. Language Models and Retrieval

17. [[AI Tokens and Language Models]] · Build a next-token table and measure surprise.
18. [[AI Attention and Transformers]] · Separate attention over positions from prediction over words.
19. [[AI Post-Training and Preferences]] · Compare demonstrations, reward learning and direct preferences.
20. [[AI Retrieval and Failure Analysis]] · Isolate outdated evidence, ranking mistakes and unsupported answers.

**Ready to move on?** Design a controlled test for an answer that cites the wrong policy. Try [[AI Fundamentals Interview - Language Models and Retrieval|the 12 questions]].

## Practice

| Format | Open | Goal |
|---|---|---|
| Interview | [[_AI Fundamentals Interview\|AI Fundamentals interview bank]] | 72 questions, easy to expert |
| Application | [[FastAPI RAG Local Lab]] | Trace retrieval in an existing application |

Start with the easy questions after each stage. For the middle pass, change a Python input and explain the result before opening a medium answer. For the senior pass, defend a design against a changed constraint in the hard and expert questions.

## Coverage

- 2026-12-22 · First enrichment of the six stages above. AI fundamentals has no single software release. This dated checkpoint tracks the materials used rather than a package version.
- Search and decisions follow [[src 2026-12-22 berkeley cs188 reasoning|Berkeley CS 188]]. Machine learning draws on [[src 2026-12-22 google ml framing and regression|problem framing and regression]], [[src 2026-12-22 google and sklearn clustering|clustering]], [[src 2026-12-22 google ml training and validation|training]] and [[src 2026-12-22 google ml evaluation and fairness|evaluation]].
- Neural computation follows *Dive into Deep Learning* build 2026.12.02. Language modeling follows Jurafsky and Martin’s draft of 2026-08-19. Compare the paper versions for [[src 2026-12-22 ai transformer paper|attention]], [[src 2026-12-22 ai instructgpt paper|instruction following]] and [[src 2026-12-22 ai rag paper|RAG]] with the textbook treatments.
- This route concentrates on decision making and text. Computer vision, speech and robotics are outside this course.

[^1]: [[src 2026-12-22 berkeley cs188 reasoning]]
[^2]: [[src 2026-12-22 google ml framing and regression]]
[^3]: [[src 2026-12-22 d2l mlp]]
[^4]: [[src 2026-12-22 slp chapter 7]]

> [!lesson-nav] AI Fundamentals
> [[SQLAlchemy Interview - Queries and Concurrency|← Previous]] · [[index|All topics]] · [[AI Agents and Environments|Next → AI Agents and Environments]]
