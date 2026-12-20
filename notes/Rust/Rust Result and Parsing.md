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

# Rust Result and Parsing

> [!abstract] Read an application limit from text
> The board currently closes every job at three applications. Before accepting a different limit, give the person entering it a useful response when they type “many”.[^1]

## A different kind of empty screen

A valid search can return `None`. If the board cannot read the limit, it cannot yet decide which jobs are eligible. A `Result<T, E>` contains either a success value `Ok(T)` or an error `Err(E)` explaining the failure.[^1]

**Pattern** — `text.parse::<u32>()` asks Rust to interpret the text as an unsigned 32-bit integer. The `::<u32>` selects the target type. Here the success value is a number and the error is a `ParseIntError`.[^1]

## Try the parser by itself

Save lesson 10’s file or reopen its full example later. Temporarily replace `job_board/src/main.rs` with this small experiment so only the input changes. Run `cargo run` from `job_board` after each edit.[^1]

```rust
fn main() {
    let raw = "3"; // Simulate a text field.
    let parsed = raw.parse::<u32>();
    match parsed {
        Ok(limit) => println!("Capacity: {limit}"),
        Err(error) => println!("Invalid capacity: {error}"),
    }
}
```

| Change raw to | Branch | Reason |
|---|---|---|
| `"3"` | Ok | The board’s original capacity |
| `"many"` | Err | Letters cannot form this integer |
| `"-1"` | Err | The target is unsigned |
| `"4294967296"` | Err | Too large for a u32 |
| `"0"` | Ok | Zero fits the type |

## Decide what zero means

> [!ai] Exercise rule
> We’ll require a positive capacity. Zero parses successfully, so the next lesson will reject it in a separate check. This keeps the rule visible and gives zero a more specific message.

Avoid `unwrap()` here. On an error it panics, which would stop this example before it could explain the input problem in our own words.[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Ran all five inputs. Zero reached Ok and all three malformed or out-of-range values reached Err.

## Check yourself

> [!question]- Does Ok mean the job has space?
> It means the conversion succeeded. We still need to compare the count with a valid capacity.[^1]

> [!question]- Why keep the error?
> The error lets the caller explain why the conversion failed.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Option and Job Lookup]]

[^1]: [[src 2026-12-20 rust lookup errors and tests]] §9.2 and str::parse. See [[src 2026-12-20 rust board model]] for the job types and iterator basics.

> [!lesson-nav] Rust · 11 of 14
> [[Rust Option and Job Lookup|← Previous]] · [[_Rust|Topic map]] · [[Rust Error Propagation|Next → Error Propagation]]
