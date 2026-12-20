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

# Rust Vectors and Loops

> [!abstract] Walk the board without losing it
> Five jobs are stored. Only two should print, but the footer still needs the total. Borrow the collection for the loop so the footer can read it afterward.[^1]

## One collection, many jobs

A vector, written `Vec<T>`, is a growable collection where every item has the same type `T`. Here that type is `Job`. The `vec![…]` macro builds a vector from the listed values. Rust infers `Vec<Job>` from the jobs inside.[^1]

**Pattern** — `for item in &items` visits each element by shared reference. On each pass `item` stands for one borrowed element. Use the dot syntax from [[Rust Structs and Methods]] to call its methods.[^1]

## Predict the printout

| Title | Status | Applications | Print? |
|---|---|---|---|
| Rust developer | Open | 2 | Yes |
| Rust lead | Open | 3 | Full, skip |
| Rust intern | Paused | 0 | Skip |
| Rust writer | Closed | 1 | Skip |
| Designer | Open | 0 | Yes |

The following loop belongs inside `main` after creating `jobs`. The name `job` changes with each pass. The collection stays available.[^1]

```rust
for job in &jobs {
    if job.visible() {
        card(&job.title); // Borrow this listing’s title.
    }
}
println!("Stored: {}", jobs.len()); // Count every stored job.
```

Replace `job_board/src/main.rs` with the complete file. The new helper `listing` builds one job from three inputs. Inside the struct, `status,` is shorthand for `status: status,` because the field and input share a name.[^1]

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
>     for job in &jobs {
>         if job.visible() {
>             card(&job.title); // Print only jobs accepting applications.
>         }
>     }
>     println!("Stored: {}", jobs.len()); // The board still owns all five.
> }
> ```

Run `cargo run` from `job_board`. Expect `Rust developer`, `Designer` and `Stored: 5`. Then remove the ampersand in `for job in &jobs`. That loop takes ownership of the vector, so the footer can no longer borrow it. Restore the ampersand.[^1]

> [!ai] Verified
> Ran the full file with Rust and Cargo 1.100.1, edition 2024. The two visible titles printed in insertion order. Consuming the vector produced E0382 at the footer.

## Check yourself

> [!question]- Why does the footer show five?
> The condition only decides whether to print. It never removes an element.[^1]

> [!question]- Could the next element be a bare title?
> No. This vector expects a Job for every element. Construct another listing first.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Enums and Match]]

[^1]: [[src 2026-12-20 rust board model]] §§5.1, 8.1 and 13.2.

> [!lesson-nav] Rust · 8 of 18
> [[Rust Enums and Match|← Previous]] · [[_Rust|Topic map]] · [[Rust Iterators and Filters|Next → Iterators and Filters]]
