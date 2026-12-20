---
type: concept
status: draft
sources: ["[[src 2026-12-20 rust board model]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [rust]
---

# Rust String Slices

> [!abstract] One printer, three inputs
> The board wants a full title, a short badge and a fixed label. A string slice lets the same function read all three.[^1]

## What does the printer actually need?

In lesson 4, `card(title: &String)` required a reference to an owned string. Try calling that version with `card("Hiring")`. A quoted literal is already a borrowed view of text, with type `&str`. It doesn’t supply the `&String` that the function requests.[^1]

**Pattern** — Accept `&str` when a function only needs to read text. Rust can turn a borrowed `String` into this view at the call. A slice can also cover part of the text without copying it.[^1]

Replace `job_board/src/main.rs`, the executable’s starting file, and run `cargo run` from `job_board`.[^1]

```rust
fn card(text: &str) {
    println!("{text}"); // Read whatever text the caller lends us.
}

fn main() {
    let title = String::from("Rust developer");
    card(&title);      // All of the owned text.
    card(&title[..4]); // Only the first four bytes.
    card("Hiring");    // A literal already has type &str.
}
```

## Read the range

`&title[..4]` starts at byte zero and stops before byte four. In this example the letters R, u, s and t each use one byte. The space begins at byte four. The output is three lines, `Rust developer`, `Rust` and `Hiring`.[^1]

> [!warning] Byte positions matter
> Rust text uses UTF-8, where a character can occupy several bytes. A range ending inside one panics, stopping the program. Use the whole title for arbitrary listings. The fixed range here is a demonstration on known text.[^1]

> [!ai] Verified
> Ran the full file with Rust and Cargo 1.100.1, edition 2024. All three views printed in order. The old parameter rejected a literal with E0308.

## Check yourself

> [!question]- Does the badge shorten the original title?
> No. The slice borrows a range. Print the whole title again to check.[^1]

> [!question]- How would you print only developer?
> Use `card(&title[5..]);` for this exact title. Byte five starts after the space.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Ownership and Borrowing]]

[^1]: [[src 2026-12-20 rust board model]] §4.3, string literals, ranges and parameters.

> [!lesson-nav] Rust · 5 of 18
> [[Rust Ownership and Borrowing|← Previous]] · [[_Rust|Topic map]] · [[Rust Structs and Methods|Next → Structs and Methods]]
