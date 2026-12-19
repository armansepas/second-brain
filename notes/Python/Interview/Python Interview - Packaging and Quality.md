---
type: interview
status: draft
sources: ["[[src 2026-11-30 python docs]]", "[[src 2026-12-16 python and uv]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python Projects with uv]]", "[[Python Modules Packages and Imports]]", "[[Python Testing with pytest]]", "[[Python Ruff and Type Checks]]", "[[Python Wheels and Publishing]]", "[[Python uv Workspaces]]", "[[Python pytest Isolation]]"]
questions: 12
---

# Python Interview - Packaging and Quality

> [!abstract] Packaging and Quality in the Job Board. Start with [[Python Projects with uv]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · Where is the exact resolved dependency set recorded?

> [!success]- Answer
> **Short answer** — In uv.lock.
>
> **Why** — The project metadata can permit a range.
>
> **Learn it** — [[Python Projects with uv#How it works]]

### Q2 · easy · What does the main guard separate?

> [!success]- Answer
> **Short answer** — Execution as an entry point from importing a module.
>
> **Why** — Imports can then reuse definitions without starting the command.
>
> **Learn it** — [[Python Modules Packages and Imports#How it works]]

### Q3 · easy · How do you run one test over several inputs?

> [!success]- Answer
> **Short answer** — Parametrize it.
>
> **Why** — Each argument set becomes a distinct case.
>
> **Learn it** — [[Python Testing with pytest#How it works]]

## Medium

### Q4 · medium · Why run both a formatter and a checker? #level/mid

> [!success]- Answer
> **Short answer** — They inspect different properties.
>
> **Why** — Valid formatting says little about the declared return type.
>
> **Learn it** — [[Python Ruff and Type Checks#Install the checks]]

### Q5 · medium · Which distribution tests installed behavior directly? #level/mid

> [!success]- Answer
> **Short answer** — The wheel.
>
> **Why** — Install it in isolation to avoid importing checkout dependencies by accident.
>
> **Learn it** — [[Python Wheels and Publishing#Build a distribution]]

### Q6 · medium · Does declaring a workspace member make it a dependency? #level/mid

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — The consuming project must declare what it imports.
>
> **Learn it** — [[Python uv Workspaces#Trace resolution]]

## Hard

### Q7 · hard · A test succeeds when selected individually. What should you inspect? #level/senior

> [!success]- Answer
> **Short answer** — Shared fixture lifetimes.
>
> **Why** — Earlier cases can mutate a module-scoped value.
>
> **Learn it** — [[Python pytest Isolation#Cause a leak]]

### Q8 · hard · Why can importing json execute project code unexpectedly? #level/senior

> [!success]- Answer
> **Short answer** — A local module shadows the library.
>
> **Why** — Inspect the loaded file and restart after renaming.
>
> **Learn it** — [[Python Modules Packages and Imports#Diagnose it in the Job Board]]

### Q9 · hard · Which CI behavior catches a stale lock before running tests? #level/senior

> [!success]- Answer
> **Short answer** — Use uv sync --locked.
>
> **Why** — It fails on disagreement instead of silently refreshing resolution.
>
> **Learn it** — [[Python Projects with uv#Diagnose it in the Job Board]]

## Expert

### Q10 · expert · What can a local source mapping conceal from package consumers? #level/senior

> [!success]- Answer
> **Short answer** — A dependency unavailable outside the workspace.
>
> **Why** — Test a build without local source substitutions.
>
> **Learn it** — [[Python Wheels and Publishing#Release gate]]

### Q11 · expert · What if setup fails halfway through acquiring several resources? #level/senior

> [!success]- Answer
> **Short answer** — Arrange cleanup per successful acquisition.
>
> **Why** — A later failure must not strand an earlier resource.
>
> **Learn it** — [[Python pytest Isolation#Expensive setup]]

### Q12 · expert · When is a shared lock a poor fit for two services? #level/senior

> [!success]- Answer
> **Short answer** — When their requirements cannot be resolved together.
>
> **Why** — Separate dependency environments permit independent constraints.
>
> **Learn it** — [[Python uv Workspaces#Choose a boundary]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 8 of 10
> [[Python Interview - Concurrency|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - HTTP and Automation|Next → HTTP and Automation]]
