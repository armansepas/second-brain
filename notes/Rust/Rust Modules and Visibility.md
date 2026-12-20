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

# Rust Modules and Visibility

> [!abstract] Keep the board rules in one place
> The terminal needs a title or a message. A future jobs page will need the same decision. Put the rules in a module so each caller can decide how to display the answer.[^1]

## A module with one public function

A module groups related code behind a name. **Pattern** — declare `mod board;` in `src/main.rs`, define `pub fn first_title` in `src/board.rs`, then call `board::first_title(...)`. The semicolon tells Rust to look for the module in a file. The `pub` keyword makes this function accessible from the parent module.[^1]

Keep `Job`, `Status`, `listing` and `capacity` private. The caller needs only a query and the text from the capacity field. This keeps the terminal independent of the way the board stores jobs.[^1]

## Read the return type from the outside in

`Result<Option<String>, String>` answers two questions in order. Could we run the lookup? If so, did we find a job? The inner string is a title. The outer error string explains invalid input.[^1]

| Query | Limit | Return value | Terminal |
|---|---|---|---|
| lead | 3 | `Ok(None)` | No visible job |
| lead | 4 | `Ok(Some(title))` | Rust lead |
| lead | many | `Err(message)` | Input error and a reason |

## Connect two files

Create `job_board/src/board.rs` beside `main.rs`. Copy the complete module below. Notice where the fixed three from lesson 10 becomes `limit`. The first line of `first_title` checks the input before building the sample jobs.[^1]

> [!example]- job_board/src/board.rs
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
> fn capacity(raw: &str) -> Result<u32, String> {
>     let limit = raw.parse::<u32>()
>         .map_err(|_| String::from("Enter a whole number in the u32 range"))?;
>     if limit == 0 {
>         return Err(String::from("Capacity must be positive"));
>     }
>     Ok(limit) // Only positive values reach this point.
> }
>
> pub fn first_title(query: &str, raw: &str) -> Result<Option<String>, String> {
>     let limit = capacity(raw)?; // Stop before searching if input is invalid.
>     let jobs = vec![
>         listing("Rust developer", Status::Open, 2),
>         listing("Rust lead", Status::Open, 3),
>         listing("Rust intern", Status::Paused, 0),
>         listing("Rust writer", Status::Closed, 1),
>         listing("Designer", Status::Open, 0),
>     ];
>
>     let found = jobs.into_iter()
>         .filter(|job| job.visible(limit))
>         .find(|job| job.title.contains(query));
>
>     match found {
>         Some(job) => Ok(Some(job.title)), // Move the title out to the caller.
>         None => Ok(None),
>     }
> }
> ```

### Why the title can leave the function

Lesson 10 kept the vector for a footer. Here the vector lives only inside the lookup, so a reference to its contents couldn’t outlive the call. We use `into_iter()` to take ownership of the jobs. The matching job then gives up its owned title to the caller. This version omits the stored count.[^1]

Replace `job_board/src/main.rs` with this caller. It owns the terminal output. Run `cargo run` from `job_board` and edit the two arguments to reproduce each row above.[^1]

```rust
mod board; // Load the sibling file board.rs.

fn main() {
    match board::first_title("lead", "3") {
        Ok(Some(title)) => println!("{title}"),
        Ok(None) => println!("No visible job"),
        Err(message) => println!("Input error: {message}"),
    }
}
```

Try removing `pub` from `first_title` and run `cargo check`. The parent can no longer call the private function. Restore it before continuing.[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Ran the two files together for all three table rows, a developer match and a paused listing. Removing pub produced E0603.

## Check yourself

> [!question]- Why does lead appear at four?
> It is open with three applications. Three is less than four, but equal to the old limit.[^1]

> [!question]- Why does invalid input never become Ok(None)?
> The question mark returns Err from first_title before the search begins.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Error Propagation]]

[^1]: [[src 2026-12-20 rust lookup errors and tests]] §§7.3, 7.5 and 9.2, Iterator::find. See also [[src 2026-12-20 rust book and releases]] §4.1 on moves. See [[src 2026-12-20 rust board model]] for the job types and iterator basics.

> [!lesson-nav] Rust · 13 of 14
> [[Rust Error Propagation|← Previous]] · [[_Rust|Topic map]] · [[Rust Unit Tests|Next → Unit Tests]]
