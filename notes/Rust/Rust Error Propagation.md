---
type: concept
status: draft
sources: ["[[src 2026-12-20 rust lookup errors and tests]]", "[[src 2026-12-20 rust board model]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [rust]
---

# Rust Error Propagation

> [!abstract] Stop at the first bad input
> A capacity of zero needs a different message from “many”. Put both checks in a helper and leave the decision to print a message in main.[^1]

## Read the question mark as a branch

**Pattern** — Inside a function returning a compatible `Result`, `let value = operation()?;` unwraps the success value for the next line. On failure, `?` returns an error from this function immediately, converting the error type when required. Passing failure back to the caller is called propagation.[^1]

```mermaid
flowchart TB
 A["Parse text"] --> B{"Fits u32?"}
 B -->|No| C["Return format error"]
 B -->|Yes| D{"Zero?"}
 D -->|Yes| E["Return positive capacity error"]
 D -->|No| F["Return Ok with limit"]
```
*Only successful conversions reach the zero check. The caller handles either error in one place.*[^1]

## Give both errors the same type

The parser supplies a `ParseIntError`. Our own check supplies a `String`. The method `map_err` changes only the error side. The closure `|_|` accepts and ignores the original detail so the board can supply one short message. The tradeoff is that overflow and malformed text now look alike.[^1]

Replace `job_board/src/main.rs` with this program. Run `cargo run` in `job_board` with each of the three inputs in the comment.[^1]

```rust
fn capacity(raw: &str) -> Result<u32, String> {
    let limit = raw.parse::<u32>()
        .map_err(|_| String::from("Enter a whole number in the u32 range"))?;
    if limit == 0 {
        return Err(String::from("Capacity must be positive"));
    }
    Ok(limit) // Only positive values reach this point.
}

fn main() {
    let raw = "3"; // Try "0" and "many" too.
    match capacity(raw) {
        Ok(limit) => println!("Capacity: {limit}"),
        Err(message) => println!("{message}"),
    }
}
```

Trace `"0"` first. The parser returns `Ok(0)`, so `?` yields zero and execution reaches the explicit return. With `"many"`, the early return happens at `?`. In both cases the match in `main` prints the message.[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Confirmed 3 passes, 0 reports the positive capacity rule and many reports a conversion failure.

## Check yourself

> [!question]- Which line decides what the user sees?
> The match in main prints the result. The helper produces the number or message.[^1]

> [!question]- Why not move the question mark into this main?
> This main returns the unit type (). It cannot propagate a Result error. The helper declares a compatible return type.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Result and Parsing]]

[^1]: [[src 2026-12-20 rust lookup errors and tests]] §9.2 and Result::map_err. See [[src 2026-12-20 rust board model]] for the job types and iterator basics.

> [!lesson-nav] Rust · 12 of 18
> [[Rust Result and Parsing|← Previous]] · [[_Rust|Topic map]] · [[Rust Modules and Visibility|Next → Modules and Visibility]]
