---
type: interview
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python Setup with uv]]", "[[Python First File and REPL]]", "[[Python Values and Input]]", "[[Python Decisions and Indentation]]", "[[Python Loops and Lists]]", "[[Python Tracebacks and Debugging]]"]
questions: 12
---

# Python Interview - First Programs

> [!abstract] First Programs in the Job Board. Start with [[Python Setup with uv]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What should print when the generated first-board command runs?

> [!success]- Answer
> **Short answer** — A greeting naming first-board.
>
> **Why** — uv launches the command declared by the project.
>
> **Learn it** — [[Python Setup with uv#Make a project]]

### Q2 · easy · Why can the prompt display an expression that a file leaves invisible?

> [!success]- Answer
> **Short answer** — The interactive loop displays expression results.
>
> **Why** — A script needs an explicit output operation such as print.
>
> **Learn it** — [[Python First File and REPL#Two prompts]]

### Q3 · easy · Why can two plus two produce 22?

> [!success]- Answer
> **Short answer** — The operands are strings.
>
> **Why** — Their addition concatenates text before any numeric conversion.
>
> **Learn it** — [[Python Values and Input#Run it]]

## Medium

### Q4 · medium · Which status wins for zero vacancies with approval enabled? #level/mid

> [!success]- Answer
> **Short answer** — Closed wins.
>
> **Why** — The first matching branch prevents the later approval check running.
>
> **Learn it** — [[Python Decisions and Indentation#Run it]]

### Q5 · medium · How can two accepted rows be numbered 1 and 3? #level/mid

> [!success]- Answer
> **Short answer** — The counter labels input rows.
>
> **Why** — A blank second item is skipped without resetting enumeration.
>
> **Learn it** — [[Python Loops and Lists#Run it]]

### Q6 · medium · Where would you inspect a malformed vacancy count? #level/mid

> [!success]- Answer
> **Short answer** — Start at the innermost failing conversion.
>
> **Why** — Walk up to see which caller supplied the text.
>
> **Learn it** — [[Python Tracebacks and Debugging#Change one thing]]

## Hard

### Q7 · hard · What evidence separates a missing installation from an editor mismatch? #level/senior

> [!success]- Answer
> **Short answer** — Compare the interpreter paths.
>
> **Why** — One project environment can have a package that the editor’s interpreter cannot see.
>
> **Learn it** — [[Python Setup with uv#Find your bearings]]

### Q8 · hard · An all-blank feed crashes after the loop. Why? #level/senior

> [!success]- Answer
> **Short answer** — The preview has no first item.
>
> **Why** — Guard indexing with a nonempty check before printing.
>
> **Learn it** — [[Python Loops and Lists#Change one thing]]

### Q9 · hard · Why does a check for nonempty input accept a closed listing? #level/senior

> [!success]- Answer
> **Short answer** — The string zero is nonempty.
>
> **Why** — Convert it before testing numeric truth.
>
> **Learn it** — [[Python Values and Input#Where it breaks]]

## Expert

### Q10 · expert · Why is using zero as a fallback for all conversion failures dangerous? #level/senior

> [!success]- Answer
> **Short answer** — It converts unknown input into a business decision.
>
> **Why** — A bad record can quietly close a real vacancy.
>
> **Learn it** — [[Python Tracebacks and Debugging#Where it breaks]]

### Q11 · expert · How can extracting two independent conditions change the final status? #level/senior

> [!success]- Answer
> **Short answer** — Both conditions may run.
>
> **Why** — A later assignment can replace the result chosen earlier.
>
> **Learn it** — [[Python Decisions and Indentation#Where it breaks]]

### Q12 · expert · Which project files should reconstruct a deleted environment? #level/senior

> [!success]- Answer
> **Short answer** — The project metadata, interpreter request and lockfile.
>
> **Why** — The virtual environment is a rebuildable local installation.
>
> **Learn it** — [[Python Setup with uv#Find your bearings]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 1 of 10
> [[_Python Interview|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Objects and Functions|Next → Objects and Functions]]
