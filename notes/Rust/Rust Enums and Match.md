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

# Rust Enums and Match

> [!abstract] Give a pause its own name
> A recruiter can pause a listing and reopen it later. A single open flag loses the distinction between paused and closed. An enum gives each state a name.[^1]

## One state at a time

**Pattern** — An `enum` defines a type by listing its alternatives, called variants. A value of that type is one variant at a time. Write `Status::Paused` to pick the paused variant of `Status`.[^1]

Keep the struct for facts that coexist, like title and count. Replace its `open: bool` field with `status: Status`. The rule can now handle each possibility explicitly.[^1]

```mermaid
flowchart TB
 S{"Job status"} -->|Open| A["Return count below 3"]
 S -->|Paused| B["Return false"]
 S -->|Closed| B
```
*Only an open job consults its count. Each arrow corresponds to a match arm below.*[^1]

## Ask the compiler what you missed

A `match` expression checks a value against patterns. Each arm pairs a pattern on the left of `=>` with the result on the right. The method returns whichever Boolean the matching arm produces.[^1]

Replace `job_board/src/main.rs` with this version to change one listing over time. Run `cargo run` in `job_board`. Expect its title followed by two lines ending in `false`.[^1]

> [!example]- job_board/src/main.rs — complete replacement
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
> 
> fn main() {
>     let mut job = Job {
>         title: String::from("Rust developer"),
>         status: Status::Open,
>         count: 2,
>     };
>     if job.visible() {
>         card(&job.title); // Borrow the title after checking the job.
>     }
>     job.status = Status::Paused;
>     println!("Paused visible? {}", job.visible());
>     job.status = Status::Closed;
>     println!("Closed visible? {}", job.visible());
> }
> ```

Remove just the `Status::Paused => false,` arm. Run `cargo check`. Rust reports E0004 because a match must cover every possibility. Restore the arm. Leaving the cases explicit means a future variant will prompt another decision here.[^1]

> [!ai] Verified
> Ran the full file with Rust and Cargo 1.100.1, edition 2024. The open card printed once. Removing the paused arm produced E0004.

## Check yourself

> [!question]- Can one status be both paused and closed?
> No. Each value selects one variant.[^1]

> [!question]- Why use mut on job?
> The example assigns new values to its status field after construction.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Structs and Methods]]

[^1]: [[src 2026-12-20 rust board model]] §§5.1, 5.3, 6.1 and 6.2.

> [!lesson-nav] Rust · 7 of 18
> [[Rust Structs and Methods|← Previous]] · [[_Rust|Topic map]] · [[Rust Vectors and Loops|Next → Vectors and Loops]]
