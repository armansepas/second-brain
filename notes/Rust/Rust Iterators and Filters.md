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

# Rust Iterators and Filters

> [!abstract] Search only the jobs people can apply for
> Four titles contain “Rust”, yet only one of those jobs is accepting applications. Chain two filters so a search can’t bring a hidden job back.[^1]

## Two questions for each job

An **iterator** supplies items one at a time. Calling `jobs.iter()` supplies shared references to the jobs. A **filter** produces another iterator that passes along only the items that satisfy its test.[^1]

```mermaid
flowchart TB
 A["Five stored jobs"] --> B{"Visible?"}
 B -->|Yes| C{"Title contains Rust?"}
 B -->|No| D["Skip"]
 C -->|No| D
 C -->|Yes| E["Print Rust developer"]
```
*Trace Designer through the second test and Rust lead through the first. Each item travels separately.*[^1]

## Read the bars

**Pattern** — In `.filter(|item| test)`, `|item| test` is a closure, a small function written where it’s used. The bars enclose its input. The expression after them returns a Boolean. A closure can also read a nearby variable such as `query`.[^1]

In `job_board/src/main.rs`, keep the five listings from lesson 8. Replace the loop and footer inside `main` with this block. The full file below works independently.[^1]

```rust
let query = "Rust";
let results = jobs.iter()
    .filter(|job| job.visible())             // Exclude unavailable roles.
    .filter(|job| job.title.contains(query)); // Search the remaining titles.

for job in results {
    card(&job.title); // The loop asks the iterator for its next match.
}
println!("Stored: {}", jobs.len());
```

The chain is **lazy**. Creating `results` sets up the work. The loop requests items, which runs the tests. If a job fails the first filter, its title never reaches the second. The loop consumes `results` while the vector stays available.[^1]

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
>     let results = jobs.iter()
>         .filter(|job| job.visible())             // Keep eligible jobs.
>         .filter(|job| job.title.contains(query)); // Keep matching titles.
> 
>     for job in results {
>         card(&job.title); // Pull results one at a time.
>     }
>     println!("Stored: {}", jobs.len());
> }
> ```

Run `cargo run` from `job_board`. Expect `Rust developer` and `Stored: 5`. Try `"Design"` for a partial match and `"Python"` for no matches. For the last case, the footer should be the only line.[^1]

> [!ai] Verified
> Ran the full file with Rust and Cargo 1.100.1, edition 2024. Rust returned Rust developer, Design returned Designer and Python returned no card. Every run kept five jobs.

## Check yourself

> [!question]- Why does Rust lead disappear even though its title matches?
> It already has three applications, so the first filter drops it.[^1]

> [!question]- How could you run a second search over these jobs?
> Start another chain with `jobs.iter()`. The first loop used up its iterator and left the vector intact.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Vectors and Loops]]

[^1]: [[src 2026-12-20 rust board model]] §§8.1, 12.4 and 13.2.

> [!lesson-nav] Rust · 9 of 14
> [[Rust Vectors and Loops|← Previous]] · [[_Rust|Topic map]] · [[Rust Option and Job Lookup|Next → Option and Job Lookup]]
