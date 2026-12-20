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

# Rust Option and Job Lookup

> [!abstract] Give an empty search a message
> The board needs one featured job. Searching for “lead” finds a stored title, but that job is full. Use `Option` to say whether there’s a card to show.[^1]

## Ask for one answer

In lesson 9 a loop printed every eligible match. An empty loop printed no explanation. This time the board wants the first eligible match in the vector’s order, or a message if there isn’t one.[^1]

**Pattern** — `Option<T>` is an enum with two alternatives. `Some(value)` carries one value of type `T`. `None` carries nothing. Here `T` is `&Job` because `iter()` lends us jobs.[^1]

```mermaid
flowchart TB
 A["Read next visible job"] --> B{"Any left?"}
 B -->|No| C["None"]
 B -->|Yes| D{"Title matches?"}
 D -->|No| A
 D -->|Yes| E["Some job"]
```
*The first match stops the search. Exhausting the filtered iterator produces None.*[^1]

## Change the end of main

In `job_board/src/main.rs`, keep everything through `let query = "Rust";`. Replace the old results chain, loop and footer inside `main` with the following lines. Run `cargo run` in `job_board`.[^1]

```rust
    let found = jobs.iter()
        .filter(|job| job.visible())
        .find(|job| job.title.contains(query));

    match found {
        Some(job) => card(&job.title), // Borrow the first match.
        None => println!("No visible job"),
    }
    println!("Stored: {}", jobs.len());
```

The `Some(job)` pattern gives the reference a name inside its arm. The `None` arm has no title to borrow. Both paths leave the vector available for the footer.[^1]

> [!example]- job_board/src/main.rs
> ```rust
> enum Status {
>     Open,
>     Paused,
>     Closed,
> }
>
> struct Job {
>     title: String,
>     status: Status,
>     count: u32,
> }
>
> impl Job {
>     fn visible(&self) -> bool {
>         match self.status {
>             Status::Open => self.count < 3, // Check capacity only here.
>             Status::Paused => false,
>             Status::Closed => false,
>         }
>     }
> }
>
> fn card(text: &str) {
>     println!("{text}"); // Read whatever text the caller lends us.
> }
>
> fn listing(title: &str, status: Status, count: u32) -> Job {
>     Job {
>         title: String::from(title), // Give each listing its own text.
>         status,
>         count,
>     }
> }
>
> fn main() {
>     let jobs = vec![
>         listing("Rust developer", Status::Open, 2),
>         listing("Rust lead", Status::Open, 3),
>         listing("Rust intern", Status::Paused, 0),
>         listing("Rust writer", Status::Closed, 1),
>         listing("Designer", Status::Open, 0),
>     ];
>
>     let query = "Rust";
>     let found = jobs.iter()
>         .filter(|job| job.visible())
>         .find(|job| job.title.contains(query));
>
>     match found {
>         Some(job) => card(&job.title), // Borrow the first match.
>         None => println!("No visible job"),
>     }
>     println!("Stored: {}", jobs.len());
> }
> ```

Try `"lead"` and then `"Python"`. Both print `No visible job` followed by `Stored: 5`. The first title is full and the second is absent. This lookup answers only whether we can display a card.[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Rust found the developer. Both misses kept all five stored jobs. An empty query returned the first eligible job.

## Check yourself

> [!question]- What would find return with no jobs at all?
> None. The iterator runs out before any test succeeds.[^1]

> [!question]- Why filter before find?
> A title match could be full. Filtering first lets the search continue past hidden listings.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Iterators and Filters]]

[^1]: [[src 2026-12-20 rust lookup errors and tests]] §6.1 and Iterator::find. See [[src 2026-12-20 rust board model]] for the job types and iterator basics.

> [!lesson-nav] Rust · 10 of 18
> [[Rust Iterators and Filters|← Previous]] · [[_Rust|Topic map]] · [[Rust Result and Parsing|Next → Result and Parsing]]
