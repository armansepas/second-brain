---
type: concept
status: draft
sources: ["[[src 2026-12-20 rust book and releases]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [rust]
---

# Rust Functions and Decisions

> [!abstract] Decide when a listing disappears
> A job can still be marked open after its last spot fills. Give the board one rule to check before showing the title.[^1]

## Turn the rule into a function

For this exercise a job can accept three applications. Ask two questions in order. Is it open? Is the count still below three?

```mermaid
flowchart TB
 A{"Open?"} -->|Yes| B{"Count below 3?"}
 A -->|No| C["Hide"]
 B -->|No| C
 B -->|Yes| D["Show title"]
```
*The two decisions use Boolean conditions. Follow the arrows for a count of exactly three.*[^1]

**Pattern** — In `fn name(input: Type) -> Output`, a parameter names an input and the arrow introduces the return type. The final expression supplies the answer. An expression is code that produces a value.[^1]

Replace `job_board/src/main.rs` so the rule and its caller are visible together. Start with a fixed count to test the boundary.[^1]

```rust
fn visible(open: bool, count: u32) -> bool {
    if open {
        count < 3 // This comparison produces true or false.
    } else {
        false     // A closed listing always stays hidden.
    }
}

fn main() {
    let count = 2;
    if visible(true, count) {
        println!("Rust developer"); // Show the job.
    } else {
        println!("Hidden");
    }
}
```

Run `cargo run` in `job_board`. The call gives `true` to `open` and `2` to `count`. The comparison gives back `true`, so the outer `if` prints the title. Change 2 to 3 and rerun. Then set the count to 0 and call `visible(false, count)`.[^1]

## One character changes the result

Put a semicolon after `count < 3` and run `cargo check`. That branch now discards the answer. Rust needs a Boolean from both branches here. Remove the semicolon to repair it.[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Ran open counts 2, 3 and 4 and closed count 0. Only open count 2 printed the title. The extra semicolon produced E0308.

## Check yourself

> [!question]- Why does a count of 3 hide an open job?
> The comparison asks whether the count is strictly less than 3. Equality fails that test.[^1]

> [!question]- Can the outer condition be if count?
> Rust requires a Boolean. To ask whether any applications exist, write `if count > 0`.[^1]

## Related

[[_Rust|Rust course]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-12-20 rust book and releases]] §§3.3 and 3.5, parameters, expressions and control flow.

> [!lesson-nav] Rust · 3 of 18
> [[Rust Variables and Types|← Previous]] · [[_Rust|Topic map]] · [[Rust Ownership and Borrowing|Next → Ownership and Borrowing]]
