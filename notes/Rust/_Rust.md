---
type: map
status: draft
sources: ["[[src 2026-12-20 rust book and releases]]", "[[src 2026-12-20 rustjx first page]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: [Rust]
tags: [rust]
---

# Rust

> [!abstract] From a blank terminal to a jobs page
> Start with no Rust experience. In four lessons you’ll build a terminal program that decides whether to show a job and prints its title twice. The eventual goal is a RustJX page at `/jobs`.[^1][^2]

## The journey

```mermaid
flowchart TB
 A["Rust Setup and Cargo"] --> B["Rust Variables and Types"]
 B --> C["Rust Functions and Decisions"]
 C --> D["Rust Ownership and Borrowing"]
 class A,B,C,D internal-link
```
*Open a node to continue. Keep the same job_board project throughout the first unit.*[^1]

## Reading order

| # | Note | What you’ll make |
|---|---|---|
| 1 | [[Rust Setup and Cargo]] | Print one job title |
| 2 | [[Rust Variables and Types]] | Count applications and mark the listing open |
| 3 | [[Rust Functions and Decisions]] | Hide a listing when it fills up |
| 4 | [[Rust Ownership and Borrowing]] | Let two parts of the program read the same title |

## Practice

| Start after | Try this | Success looks like |
|---|---|---|
| Lesson 2 | Add a second application | The count changes to 2 |
| Lesson 3 | Test counts 2, 3 and 4 with a limit of 3 | Only 2 passes |
| Lesson 4 | Add a second call to the card printer | Both cards and the final line print |

## Road to RustJX

> [!ai] Planned units
> 2. **Model the board.** Put each job in a struct, give it a status with an enum, then filter a vector of jobs with an iterator. Revisit borrowing with string slices.
> 3. **Handle missing and invalid data.** Look up a job with `Option`, parse a limit with `Result`, then test the boundary cases in a separate module.
> 4. **Serve the board.** Start with one static page, then supply the open jobs from Rust. Check the initial HTML for an open title and the absence of a closed one.

The RustJX guide pairs `app/blog/page.tsx` with `/blog` and starts its server in `src/main.rs`. Our target is the same pattern for `app/jobs/page.tsx` and `/jobs`. Return to [[_React|React]] and [[_TypeScript|TypeScript]] for the UI before that unit. RustJX has no topic yet.[^2]

## Reference

[[_Job Board|Job Board]] · [[_Programming Fundamentals|Programming Fundamentals]]

[^1]: [[src 2026-12-20 rust book and releases]] chapters 1, 3 and 4.
[^2]: [[src 2026-12-20 rustjx first page]] v0.3.1, December 2026.

> [!lesson-nav] Rust
> [[System Design Scenario - Daily Job Alert Emails|← Previous]] · [[index|All topics]] · [[Rust Setup and Cargo|Next → Setup and Cargo]]
