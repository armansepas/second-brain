---
type: source
status: draft
sources: []
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2028-12-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# src 2026-12-22 berkeley cs188 reasoning

[Introduction to Artificial Intelligence](https://inst.eecs.berkeley.edu/~cs188/textbook/) by Nikhil Sharma, Josh Hug, Jacky Liang and Henry Zhu, UC Berkeley CS 188. Fetched 2026-12-22. The online text identifies Fall 2026 maintenance, with no numbered edition or individual publication dates shown. [Revision history](https://github.com/BerkeleyAI/textbook/commits/) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Summary

An agent chooses actions using observations, goals and assumptions about its world.
Search and constraints support planning, while probability represents incomplete knowledge.
A known transition model permits planning under uncertainty. Observed transitions can instead teach an agent how to act.

## Reading and evidence

### 1.1 Agents

[Agents](https://inst.eecs.berkeley.edu/~cs188/textbook/search/agents.html)

> “Agents use sensors to interact with the environment and act on it using actuators.” — search/agents

Used in [[AI Agents and Environments]].

### 1.2 State and 1.3–1.4 Search

[State](https://inst.eecs.berkeley.edu/~cs188/textbook/search/state.html) · [Uninformed](https://inst.eecs.berkeley.edu/~cs188/textbook/search/uninformed.html) · [Informed](https://inst.eecs.berkeley.edu/~cs188/textbook/search/informed.html)

> “The condition required for optimality when using A* tree search is known as admissibility.” — search/informed

Used in [[AI Search and Heuristics]].

### 10.1, 10.3–10.4 Logic and 2.1–2.3 Constraints

[Knowledge](https://inst.eecs.berkeley.edu/~cs188/textbook/logic/knowledge.html) · [Propositional](https://inst.eecs.berkeley.edu/~cs188/textbook/logic/propositional.html) · [Inference](https://inst.eecs.berkeley.edu/~cs188/textbook/logic/inference.html) · [Csps](https://inst.eecs.berkeley.edu/~cs188/textbook/csp/csps.html) · [Solving](https://inst.eecs.berkeley.edu/~cs188/textbook/csp/solving.html) · [Filtering](https://inst.eecs.berkeley.edu/~cs188/textbook/csp/filtering.html)

> “Constraint satisfaction problems are traditionally solved using a search algorithm known as backtracking search.” — csp/solving

Used in [[AI Logic and Constraints]].

### 6.1–6.3 Probability

[Probability](https://inst.eecs.berkeley.edu/~cs188/textbook/bayes-nets/probability.html) · [Inference](https://inst.eecs.berkeley.edu/~cs188/textbook/bayes-nets/inference.html) · [Representation](https://inst.eecs.berkeley.edu/~cs188/textbook/bayes-nets/representation.html)

> “Conditional probabilities assign probabilities to events conditioned on some known facts.” — bayes-nets/probability

Used in [[AI Probability and Bayes]].

### 7.1 Utilities and 4.1–4.3 Decisions

[Utilities](https://inst.eecs.berkeley.edu/~cs188/textbook/vpis/utilities.html) · [Markov decision processes](https://inst.eecs.berkeley.edu/~cs188/textbook/mdp/markov-decision-processes.html) · [Solve](https://inst.eecs.berkeley.edu/~cs188/textbook/mdp/solve.html) · [Value iteration](https://inst.eecs.berkeley.edu/~cs188/textbook/mdp/value-iteration.html)

> “An optimal policy is one that if followed by the implementing agent, will yield the maximum expected total reward or utility.” — mdp/solve

Used in [[AI Decisions and Markov Decision Processes]].

### 5.1–5.4 Reinforcement learning

[Rl](https://inst.eecs.berkeley.edu/~cs188/textbook/rl/rl.html) · [Mbl](https://inst.eecs.berkeley.edu/~cs188/textbook/rl/mbl.html) · [Mfl](https://inst.eecs.berkeley.edu/~cs188/textbook/rl/mfl.html) · [Eae](https://inst.eecs.berkeley.edu/~cs188/textbook/rl/eae.html)

> “There are two types of reinforcement learning, model-based learning and model-free learning.” — rl/rl

Used in [[AI Reinforcement Learning]].
