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

# src 2026-12-20 rust board model

A string slice lets a reader borrow text from several sources.
A struct keeps each listing together and an enum represents its possible states.
Vectors store the listings and iterators select which ones to display.

## Origin

[The Rust Programming Language](https://doc.rust-lang.org/book/), Steve Klabnik, Carol Nichols and Chris Krycho with the Rust community. Fetched 2026-12-20. Book baseline 1.98.0+, edition 2024. [Stable release notes](https://doc.rust-lang.org/stable/releases.html) still list 1.100.1 (2026-11-27), the same iterator inference fix recorded in [[src 2026-12-20 rust book and releases]].

## Key quotes

- [§4.3 slices](https://doc.rust-lang.org/book/ch04-03-slices.html) — “A string slice is a reference”
- [§5.1 defining structs](https://doc.rust-lang.org/book/ch05-01-defining-structs.html) — “pieces of data, which we call fields”
- [§5.3 method syntax](https://doc.rust-lang.org/book/ch05-03-method-syntax.html) — “&self is actually short for self: &Self”
- [§6.1 defining an enum](https://doc.rust-lang.org/book/ch06-01-defining-an-enum.html) — “value can only be one of its variants”
- [§6.2 match](https://doc.rust-lang.org/book/ch06-02-match.html) — “Matches in Rust are exhaustive”
- [§8.1 vectors](https://doc.rust-lang.org/book/ch08-01-vectors.html) — “Vectors can only store values of the same type.”
- [§12.4 testing the library’s functionality](https://doc.rust-lang.org/book/ch12-04-testing-the-librarys-functionality.html) — “Add a call to the contains method”
- [§13.2 iterators](https://doc.rust-lang.org/book/ch13-02-iterators.html) — “In Rust, iterators are lazy”

## Used in

[[_Rust]] · [[Rust String Slices]] · [[Rust Structs and Methods]] · [[Rust Enums and Match]] · [[Rust Vectors and Loops]] · [[Rust Iterators and Filters]]
