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

# Rust Ownership and Borrowing

> [!abstract] Let two readers share a title
> The job card needs the title, and the board needs it again for a summary. Pass the card permission to read it while the board keeps ownership.[^1]

## First, lose the title

Use `String::from("Rust developer")` to make an owned text value. Its owner is responsible for the value until ownership moves or the value is dropped. When the owner leaves its scope, the region where it is valid, Rust cleans up the value.[^1]

Replace `job_board/src/main.rs` with this isolated experiment. Run `cargo check` from `job_board`. **Expect it to fail.**[^1]

```rust
fn card(title: String) {
    println!("Card: {title}"); // This function now owns the text.
}

fn main() {
    let title = String::from("Rust developer");
    card(title);                // Move ownership into card.
    println!("Board: {title}"); // Error E0382, the old name is unusable.
}
```

The compiler points to the later use because passing the `String` by value moved it into the parameter. Returning from `card` doesn’t hand it back. The earlier lesson’s `u32` count behaves differently because Rust copies that integer when passing it by value.[^1]

## Borrow for the duration of the call

**Pattern** — A reader can accept `&T`, a shared reference to a value of type `T`. Call it with `&value`. Creating that reference is called borrowing. The owner keeps the value.[^1]

```mermaid
sequenceDiagram
 participant M as main
 participant C as card
 M->>C: Lend a reference
 C->>C: Print the title
 C-->>M: Return
 M->>M: Print the title again
```
*The reference goes to the reader. The String stays with main.*[^1]

Replace the same file. Look for the two ampersands, one where the function accepts a reference and one where the caller creates it.[^1]

```rust
fn card(title: &String) {
    println!("Card: {title}"); // Read through the reference.
}

fn main() {
    let title = String::from("Rust developer");
    card(&title);               // Lend access for this call.
    println!("Board: {title}"); // The owner can read it again.
}
```

Run `cargo run`. Expect `Card: Rust developer` and then `Board: Rust developer`. This example keeps `String` visible on both sides to isolate the ownership change.[^1]

## Put the pieces together

Bring back `visible` from [[Rust Functions and Decisions]] above `card`. Replace the call in `main` with `if visible(true, 3) { card(&title); }`. Keep the board print outside that block. Run again with 2. Which line appears both times?[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Confirmed E0382 in the first example and both output lines in the second. Tested the combined rule at counts 2 and 3.

## Check yourself

> [!question]- Why does changing only the call fail?
> A function expecting an owned `String` cannot take a reference in its place. Change the parameter too.[^1]

> [!question]- Which output survives when the job fills up?
> The board summary. Only the borrowed card call sits inside the condition.[^1]

## Related

[[_Rust|Rust course]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-12-20 rust book and releases]] §§4.1–4.2, scope, moves, Copy and shared references.

> [!lesson-nav] Rust · 4 of 14
> [[Rust Functions and Decisions|← Previous]] · [[_Rust|Topic map]] · [[Rust String Slices|Next → String Slices]]
