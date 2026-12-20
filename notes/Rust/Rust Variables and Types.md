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

# Rust Variables and Types

> [!abstract] Track a changing count
> The first application arrives. Keep the job title fixed, record whether the listing is open and let the application count change.[^1]

## Give each value a job

**Pattern** — `let name: Type = value;` gives a value a name. The type describes what the value can be. Rust can often infer it from the value. Add `mut` after `let` when you plan to assign a new value to that name.[^1]

Replace `job_board/src/main.rs`, the program Cargo runs. Keep the explicit types on the count and flag to make their roles visible.[^1]

```rust
fn main() {
    let title = "Rust developer"; // The title stays fixed.
    let open: bool = true;        // Only true or false.
    let mut count: u32 = 0;       // A nonnegative 32-bit integer.
    count = count + 1;            // Read the old value, then store the new one.
    println!("{title} | open={open} | applications={count}");
}
```

Run `cargo run` from `job_board`. Each name inside braces in the message supplies its value. Expect `Rust developer | open=true | applications=1`.[^1]

## Make the compiler teach you

Delete only `mut`, save and run `cargo check`. The first assignment gives `count` its initial value. The second tries to change a name that Rust treats as immutable, meaning it cannot be reassigned. Restore `mut` and run again.[^1]

Try adding another increment before the print. Predict the count before running it. Each run starts by setting it to zero.[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Ran the example and saw one application. Removing `mut` produced E0384.

## Check yourself

> [!question]- Why doesn’t open need mut?
> This program only reads it. Changing it later with `open = false;` would require `let mut open`.[^1]

> [!question]- Could you start count at -1?
> A `u32` is unsigned. It can hold zero and positive integers within its range.[^1]

## Related

[[_Rust|Rust course]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-12-20 rust book and releases]] §§3.1–3.2 and 3.5, variables, integers, booleans and printing.

> [!lesson-nav] Rust · 2 of 18
> [[Rust Setup and Cargo|← Previous]] · [[_Rust|Topic map]] · [[Rust Functions and Decisions|Next → Functions and Decisions]]
