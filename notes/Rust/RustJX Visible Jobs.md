---
type: howto
status: draft
sources: ["[[src 2026-12-20 rustjx jobs route]]", "[[src 2026-12-20 rust lookup errors and tests]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [rust]
---

# RustJX Visible Jobs

> [!abstract] Return every eligible title
> The terminal featured one job. The web page should show every job still taking applications. Reuse the rule from lesson 13 and change how the board gathers its answers.[^2]

## From one match to a collection

In [[Rust Option and Job Lookup]], `find` stopped at the first match. A page can have zero, one or many rows. Return a vector instead. If nothing qualifies, the empty vector gives React a reason to show an empty message.[^1][^2]

**Pattern** — Start with owned items, keep the ones that pass a test, transform each survivor, then gather the results. The return type `Vec<String>` tells `collect()` what to build.[^1]

```rust
// At the end of visible_titles in src/board.rs
jobs.into_iter()
    .filter(|job| job.visible(limit)) // Keep eligible jobs.
    .map(|job| job.title)             // Take each surviving title.
    .collect()
```

```mermaid
flowchart TB
 A["Five jobs"] --> B{"Open and below capacity?"}
 B -->|No| C["Drop lead, intern and writer"]
 B -->|Yes| D["Move title out of each job"]
 D --> E["Rust developer and Designer"]
```
*At a limit of three, the lead role is full. The intern role is paused and the writer role is closed.*[^2]

## Build the web version

Create `job-site/src/board.rs`. The full file below keeps the original five jobs and `visible` rule. This read-only page takes a fixed numeric limit. The text parser and single-result search stay in the terminal project.[^2]

> [!example]- job-site/src/board.rs — complete module with two tests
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
>     fn visible(&self, limit: u32) -> bool {
>         match self.status {
>             Status::Open => self.count < limit, // Equality means full.
>             Status::Paused => false,
>             Status::Closed => false,
>         }
>     }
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
> pub fn visible_titles(limit: u32) -> Vec<String> {
>     let jobs = vec![
>         listing("Rust developer", Status::Open, 2),
>         listing("Rust lead", Status::Open, 3),
>         listing("Rust intern", Status::Paused, 0),
>         listing("Rust writer", Status::Closed, 1),
>         listing("Designer", Status::Open, 0),
>     ];
>
>     jobs.into_iter()
>         .filter(|job| job.visible(limit)) // Apply the rule before sending data.
>         .map(|job| job.title)             // Move just the title out.
>         .collect()
> }
>
> #[cfg(test)]
> mod tests {
>     use super::*;
>
>     #[test]
>     fn only_eligible_titles_leave_the_board() {
>         assert_eq!(visible_titles(3), vec!["Rust developer", "Designer"]);
>     }
>
>     #[test]
>     fn one_more_spot_reopens_the_lead_role() {
>         assert_eq!(visible_titles(4), vec!["Rust developer", "Rust lead", "Designer"]);
>     }
> }
> ```

Replace `job-site/src/main.rs` with the following. The new declaration loads the board module. The generated server entry point stays the same.[^1][^2]

```rust
mod board; // Make src/board.rs available to the loader.

fn main() -> std::io::Result<()> {
    rustjx::app!().serve()
}
```

Run `cargo test` from `job-site`. The two tests check the entire sequence of titles at limits three and four. If the lead job appears at three, inspect the comparison in `visible`. If the tests pass but the page still shows only a heading, that’s expected. The next lesson connects the files.[^2]

> [!ai] Verified
> Both tests passed with Rust 1.100.1 and RustJX 0.3.1. Capacity three returned two titles and capacity four returned three.

## Check yourself

> [!question]- Why does the job count disappear from the output?
> The filter reads the count, then map moves only the title into the output vector.[^1]

> [!question]- Why not use find again?
> It would stop at Rust developer before reaching Designer.[^1]

## Related

[[_Rust|Rust course]] · [[RustJX First Route]] · [[Rust Iterators and Filters]]

[^1]: [[src 2026-12-20 rustjx jobs route]] Iterator, routes and application macro.
[^2]: [[src 2026-12-20 rust lookup errors and tests]] board module and test cases.

> [!lesson-nav] Rust · 16 of 18
> [[RustJX First Route|← Previous]] · [[_Rust|Topic map]] · [[RustJX Page Loaders|Next → RustJX Page Loaders]]
