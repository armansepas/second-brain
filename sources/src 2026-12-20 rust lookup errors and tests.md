---
type: source
status: draft
sources: []
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-01-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [rust]
---

# src 2026-12-20 rust lookup errors and tests

A lookup can finish successfully without finding a job.
Parsing a capacity can fail before the lookup starts.
The board module keeps both decisions together and tests them independently of printing.

## Origin

[The Rust Programming Language](https://doc.rust-lang.org/book/) by Steve Klabnik, Carol Nichols and Chris Krycho with the Rust community, baseline 1.98.0+, edition 2024. [Standard library](https://doc.rust-lang.org/std/) by the Rust project, 1.100.1. Fetched 2026-12-20. The [release notes](https://doc.rust-lang.org/stable/releases.html) still show 1.100.1 (2026-11-27) as in [[src 2026-12-20 rust board model]].

## Key quotes

- [§6.1 Option](https://doc.rust-lang.org/book/ch06-01-defining-an-enum.html) — “enum Option<T> { None, Some(T), }”
- [Iterator::find](https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.find) — “find() takes a closure that returns true or false”
- [str::parse](https://doc.rust-lang.org/std/primitive.str.html#method.parse) — “Parses this string slice into another type.”
- [§9.2 Result and propagation](https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html) — “the ? operator will return early out of the whole function”
- [Result::map_err](https://doc.rust-lang.org/std/result/enum.Result.html#method.map_err) — “a contained Err value, leaving an Ok value untouched.”
- [§7.3 Paths and visibility](https://doc.rust-lang.org/book/ch07-03-paths-for-referring-to-an-item-in-the-module-tree.html) — “mark it with the pub keyword”
- [§7.5 Module files](https://doc.rust-lang.org/book/ch07-05-separating-modules-into-different-files.html) — “the module tree remains the same.”
- [§11.1 Writing tests](https://doc.rust-lang.org/book/ch11-01-writing-tests.html) — “assert_eq!(result, 4);”
- [§11.3 Organizing tests](https://doc.rust-lang.org/book/ch11-03-test-organization.html) — “The #[cfg(test)] annotation on the tests module”

## Used in

[[_Rust]] · [[Rust Option and Job Lookup]] · [[Rust Result and Parsing]] · [[Rust Error Propagation]] · [[Rust Modules and Visibility]] · [[Rust Unit Tests]]
