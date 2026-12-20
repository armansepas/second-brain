---
type: map
status: draft
sources: ["[[src 2026-12-20 rust book and releases]]", "[[src 2026-12-20 rustjx first page]]", "[[src 2026-12-20 rust board model]]"]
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
> Start with no Rust experience. In nine lessons you’ll build a terminal job board that searches titles and hides jobs that can’t accept applications. The eventual goal is a RustJX page at `/jobs`.[^1][^3][^2]

## The journey

```mermaid
flowchart TB
 A["Rust Setup and Cargo"] --> B["Rust Variables and Types"]
 B --> C["Rust Functions and Decisions"]
 C --> D["Rust Ownership and Borrowing"]
 D --> E["Rust String Slices"]
 E --> F["Rust Structs and Methods"]
 F --> G["Rust Enums and Match"]
 G --> H["Rust Vectors and Loops"]
 H --> I["Rust Iterators and Filters"]
 class A,B,C,D,E,F,G,H,I internal-link
```
*Open a node to continue. Keep the same job_board project throughout both units.*[^1][^3]

## Reading order

| # | Note | What you’ll make |
|---|---|---|
| 1 | [[Rust Setup and Cargo]] | Print one job title |
| 2 | [[Rust Variables and Types]] | Count applications and mark the listing open |
| 3 | [[Rust Functions and Decisions]] | Hide a listing when it fills up |
| 4 | [[Rust Ownership and Borrowing]] | Let two parts of the program read the same title |
| 5 | [[Rust String Slices]] | Print a full title, a badge and a fixed label |
| 6 | [[Rust Structs and Methods]] | Keep the title and visibility rule on one job |
| 7 | [[Rust Enums and Match]] | Distinguish paused, closed and open listings |
| 8 | [[Rust Vectors and Loops]] | Print eligible jobs and keep the total |
| 9 | [[Rust Iterators and Filters]] | Search visible titles without losing the board |

## Practice

| Start after | Try this | Success looks like |
|---|---|---|
| Lesson 2 | Add a second application | The count changes to 2 |
| Lesson 3 | Test counts 2, 3 and 4 with a limit of 3 | Only 2 passes |
| Lesson 4 | Add a second call to the card printer | Both cards and the final line print |
| Lesson 7 | Add a Draft variant | The compiler points to the missing match arm |
| Lesson 9 | Search for lead | Only the footer prints because the role is full |

## Road to RustJX

> [!ai] Next after lesson 9
> 3. **Handle missing and invalid data.** Look up a job with `Option`, parse a limit with `Result`, then test the boundary cases in a separate module.
> 4. **Serve the board.** Start with one static page, then supply the open jobs from Rust. Check the initial HTML for an open title and the absence of a closed one.

The RustJX guide pairs `app/blog/page.tsx` with `/blog` and starts its server in `src/main.rs`. Our target is the same pattern for `app/jobs/page.tsx` and `/jobs`. Return to [[_React|React]] and [[_TypeScript|TypeScript]] for the UI before that unit. RustJX has no topic yet.[^2]

## Reference

[[_Job Board|Job Board]] · [[_Programming Fundamentals|Programming Fundamentals]]

[^1]: [[src 2026-12-20 rust book and releases]] chapters 1, 3 and 4.
[^2]: [[src 2026-12-20 rustjx first page]] v0.3.1, December 2026.
[^3]: [[src 2026-12-20 rust board model]] chapters 4–6, 8, 12 and 13.

> [!lesson-nav] Rust
> [[System Design Scenario - Daily Job Alert Emails|← Previous]] · [[index|All topics]] · [[Rust Setup and Cargo|Next → Setup and Cargo]]
