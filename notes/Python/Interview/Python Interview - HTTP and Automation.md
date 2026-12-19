---
type: interview
status: draft
sources: ["[[src 2026-12-16 python and uv]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python Requests and HTTP Status]]", "[[Python HTTPX Clients and Transports]]", "[[Python Beautiful Soup Selectors]]", "[[Python Typer Commands]]", "[[Python Rich Terminal Reports]]"]
questions: 12
---

# Python Interview - HTTP and Automation

> [!abstract] HTTP and Automation in the Job Board. Start with [[Python Requests and HTTP Status]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · Is a 404 response a transport failure?

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — The server returned an HTTP response with an error status.
>
> **Learn it** — [[Python Requests and HTTP Status#Run it]]

### Q2 · easy · What does a transport receive?

> [!success]- Answer
> **Short answer** — A prepared request.
>
> **Why** — A mock transport can return a response without network I/O.
>
> **Learn it** — [[Python HTTPX Clients and Transports#The pattern]]

### Q3 · easy · What does select_one return on a miss?

> [!success]- Answer
> **Short answer** — None.
>
> **Why** — Check it before reading attributes.
>
> **Learn it** — [[Python Beautiful Soup Selectors#The pattern]]

## Medium

### Q4 · medium · How do the word zero and numeric zero fail differently? #level/mid

> [!success]- Answer
> **Short answer** — One fails numeric parsing.
>
> **Why** — The other reaches the explicit positive-value rule.
>
> **Learn it** — [[Python Typer Commands#Run it]]

### Q5 · medium · Why display an employer label through Text? #level/mid

> [!success]- Answer
> **Short answer** — Brackets may be treated as markup.
>
> **Why** — A literal text object keeps the original label.
>
> **Learn it** — [[Python Rich Terminal Reports#Run it]]

### Q6 · medium · Why encode C++ as a parameter? #level/mid

> [!success]- Answer
> **Short answer** — Literal plus signs must survive query decoding.
>
> **Why** — The client percent-encodes them.
>
> **Learn it** — [[Python Requests and HTTP Status#Run it]]

## Hard

### Q7 · hard · What local fault can surface as a pool timeout? #level/senior

> [!success]- Answer
> **Short answer** — Connections may still be checked out.
>
> **Why** — Inspect concurrency and unclosed responses.
>
> **Learn it** — [[Python HTTPX Clients and Transports#Where it breaks]]

### Q8 · hard · How could a missing link assign a job to the wrong employer? #level/senior

> [!success]- Answer
> **Short answer** — Independent lists drift out of alignment.
>
> **Why** — Query each field within the same card.
>
> **Learn it** — [[Python Beautiful Soup Selectors#Where it breaks]]

### Q9 · hard · Why can a new CLI command break scheduled jobs? #level/senior

> [!success]- Answer
> **Short answer** — Adding subcommands may change the invocation shape.
>
> **Why** — Test existing command lines and exit codes.
>
> **Learn it** — [[Python Typer Commands#Where it breaks]]

## Expert

### Q10 · expert · Can a peer keep a download alive longer than its read timeout? #level/senior

> [!success]- Answer
> **Short answer** — Yes.
>
> **Why** — A read timeout bounds inactivity and the peer can keep sending partial data.
>
> **Learn it** — [[Python Requests and HTTP Status#Where it breaks]]

### Q11 · expert · How should retries differ for a timeout and a definite rejection? #level/senior

> [!success]- Answer
> **Short answer** — Classify the operation and outcome first.
>
> **Why** — Bound eligible retries and avoid replaying unsafe writes.
>
> **Learn it** — [[Python HTTPX Clients and Transports#Change one thing]]

### Q12 · expert · Why should a pipe avoid the operator’s formatted table? #level/senior

> [!success]- Answer
> **Short answer** — Layout varies with the terminal.
>
> **Why** — Emit stable machine records on stdout and presentation separately.
>
> **Learn it** — [[Python Rich Terminal Reports#Where it breaks]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 9 of 10
> [[Python Interview - Packaging and Quality|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Data Pipelines|Next → Data Pipelines]]
