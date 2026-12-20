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

# src 2026-12-20 rust book and releases

The Rust Book introduces the compiler and Cargo through a small executable.
Chapter 3 builds decisions from typed values and functions.
Chapter 4 explains why a reader can borrow a title while its owner keeps it.

## Origin

[The Rust Programming Language](https://doc.rust-lang.org/book/) by Steve Klabnik, Carol Nichols and Chris Krycho with the Rust community. Fetched 2026-12-20. The online text targets Rust 1.98.0 or later, edition 2024. [Rust release notes](https://doc.rust-lang.org/stable/releases.html) list 1.100.1 (2026-11-27), including an iterator inference fix.

## Key quotes

- [Installation](https://doc.rust-lang.org/book/ch01-01-installation.html) describes rustup as “a command line tool for managing Rust versions and associated tools.”
- [Hello, World](https://doc.rust-lang.org/book/ch01-02-hello-world.html) says “println! calls a Rust macro.”
- [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html) says “We can create a project using cargo new.”
- [Variables](https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html) says “by default, variables are immutable.”
- [Types](https://doc.rust-lang.org/book/ch03-02-data-types.html) says “it must know the types of all variables at compile time.”
- [Functions](https://doc.rust-lang.org/book/ch03-03-how-functions-work.html) says “Expressions do not include ending semicolons.”
- [Control flow](https://doc.rust-lang.org/book/ch03-05-control-flow.html) says “the condition in this code must be a bool”.
- [Ownership](https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html) says “Rust considers s1 as no longer valid.”
- [Borrowing](https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html) explains that references let you read a value “without taking ownership of it.”

## Used in

[[_Rust]] · [[Rust Setup and Cargo]] · [[Rust Variables and Types]] · [[Rust Functions and Decisions]] · [[Rust Ownership and Borrowing]]
