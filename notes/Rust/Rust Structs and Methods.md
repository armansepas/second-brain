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

# Rust Structs and Methods

> [!abstract] Keep one job together
> A title from one listing and a count from another can make the wrong job disappear. Group the values in a struct and let each job check its own visibility.[^1]

## Name the fields

A **struct** is a type you define by naming the pieces of data that belong together. Each piece is a field. One actual value of that type is an instance. Our `Job` owns a title and carries the two inputs to the rule from [[Rust Functions and Decisions]].[^1]

**Pattern** — Declare fields as `name: Type` inside `struct Job`. Create an instance with `Job { name: value, … }`. Read a field with a dot, as in `job.count`.[^1]

## Give the rule a home

A method is a function you call on a value. Inside `impl Job`, the block that defines behavior for jobs, `&self` means a shared reference to this particular job. In `job.visible()`, Rust supplies that reference for you.[^1]

```rust
// Inside main, once job exists:
if job.visible() {
    card(&job.title); // The method borrowed job, so its title is still here.
}
```

Replace `job_board/src/main.rs` with the full program below. It keeps the printer from lesson 5 and moves the rule into `Job`. Run `cargo run` in `job_board`.[^1]

> [!example]- job_board/src/main.rs — complete replacement
> ```rust
> struct Job {
>     title: String,
>     open: bool,
>     count: u32,
> }
> 
> impl Job {
>     fn visible(&self) -> bool {
>         if self.open {
>             self.count < 3 // Three applications fill this job.
>         } else {
>             false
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
>     let job = Job {
>         title: String::from("Rust developer"),
>         open: true,
>         count: 2,
>     };
>     if job.visible() {
>         card(&job.title); // Borrow the title after checking the job.
>     }
> }
> ```

You should see `Rust developer`. Change only `count: 2` to `count: 3`. Expect no card. Restore the count and set `open: false` to test the other reason for hiding it.[^1]

> [!ai] Verified
> Ran the full file with Rust and Cargo 1.100.1, edition 2024. The open job printed at two applications. Both the full and closed cases printed nothing.

## Check yourself

> [!question]- What does self.count refer to?
> The count on the particular job that received the method call.[^1]

> [!question]- Why borrow self here?
> The test needs to read the fields. The caller still needs the title afterward.[^1]

## Related

[[_Rust|Rust course]] · [[Rust String Slices]]

[^1]: [[src 2026-12-20 rust board model]] §§4.3, 5.1 and 5.3.

> [!lesson-nav] Rust · 6 of 18
> [[Rust String Slices|← Previous]] · [[_Rust|Topic map]] · [[Rust Enums and Match|Next → Enums and Match]]
