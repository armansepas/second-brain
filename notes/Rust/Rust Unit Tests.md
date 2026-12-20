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

# Rust Unit Tests

> [!abstract] Catch a job that reopens too early
> Someone changes `<` to `<=`. Now a job with three applications appears at a limit of three. Turn the examples from the last lesson into tests that catch this change automatically.[^1]

## Start with the boundary

A unit test runs a small piece of code and checks its behavior. **Pattern** — mark a function with `#[test]`, call the code under test and compare the actual result with the expected value using `assert_eq!`. The assertion fails if the two sides differ.[^1]

Here is the first test from the full block. Predict what each argument means before reading the expected answer.[^1]

```rust
#[test]
fn full_job_is_hidden() {
    // Rust lead already has three applications.
    assert_eq!(first_title("lead", "3"), Ok(None));
}
```

A function that always returns `Ok(None)` would pass this test. Pair it with a second test at four, where the same job must be visible. That pair checks both sides of the threshold.[^1]

## Put the tests beside the rule

Keep both files from [[Rust Modules and Visibility]]. Append the following block **once** at the bottom of `job_board/src/board.rs`, outside `first_title`. It includes the test above. Leave `src/main.rs` unchanged.[^1]

`#[cfg(test)]` includes this module for testing. The nested `tests` module can access private items in its parent. Here `super` means the surrounding board module, so `use super::*;` lets the tests call even the private `capacity` helper by name.[^1]

> [!example]- job_board/src/board.rs — append only
> ```rust
> #[cfg(test)]
> mod tests {
>     use super::*; // Bring the parent module’s names into scope.
>
>     #[test]
>     fn full_job_is_hidden() {
>         assert_eq!(first_title("lead", "3"), Ok(None));
>     }
>
>     #[test]
>     fn one_space_is_enough() {
>         let expected = String::from("Rust lead");
>         assert_eq!(first_title("lead", "4"), Ok(Some(expected)));
>     }
>
>     #[test]
>     fn paused_and_closed_stay_hidden() {
>         assert_eq!(first_title("intern", "4"), Ok(None));
>         assert_eq!(first_title("writer", "4"), Ok(None));
>     }
>
>     #[test]
>     fn no_such_title_is_a_valid_search() {
>         assert_eq!(first_title("Python", "3"), Ok(None));
>     }
>
>     #[test]
>     fn zero_fails_the_business_rule() {
>         assert_eq!(capacity("0"), Err(String::from("Capacity must be positive")));
>     }
>
>     #[test]
>     fn bad_input_fails_even_when_nothing_matches() {
>         let message = String::from("Enter a whole number in the u32 range");
>         assert_eq!(first_title("Python", "many"), Err(message));
>     }
> }
> ```

## Watch a regression happen

Run `cargo test` from `job_board`. Expect six passing tests. Then change only `self.count < limit` to `self.count <= limit` in `Job::visible`. Save and run the tests again.[^1]

Read the failure from the first assertion. The left side now contains `Ok(Some("Rust lead"))`. The right side expects `Ok(None)`. The job is exactly full. Restore `<` and run `cargo test` once more.[^1]

> [!ai] What the tests cover
> These checks exercise the board rules directly. They don’t check terminal formatting or a rendered web page. Save the HTML check for the RustJX unit.

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Six tests passed. Changing < to <= failed only full_job_is_hidden. Restoring < returned all six to green.

## Check yourself

> [!question]- Why search for Python with invalid input?
> A missing title could hide a validation mistake. The test requires an input error even when the title would never match.[^1]

> [!question]- Must capacity become public for this test?
> No. Its child test module can access private parent items.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Modules and Visibility]]

[^1]: [[src 2026-12-20 rust lookup errors and tests]] §§11.1 and 11.3, assertions and test modules. See [[src 2026-12-20 rust board model]] for the job types and iterator basics.

> [!lesson-nav] Rust · 14 of 18
> [[Rust Modules and Visibility|← Previous]] · [[_Rust|Topic map]] · [[RustJX First Route|Next → RustJX First Route]]
