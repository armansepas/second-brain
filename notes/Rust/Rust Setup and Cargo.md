---
type: howto
status: draft
sources: ["[[src 2026-12-20 rust book and releases]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [rust]
---

# Rust Setup and Cargo

> [!abstract] Your first listing
> Before a browser can show a job, get one title onto your screen. You’ll create a Rust project, edit one file and run it from a terminal.[^1]

## Install once

A terminal is where you type commands. Follow the [installation instructions for your operating system](https://doc.rust-lang.org/book/ch01-01-installation.html), including the linker setup. The linker combines compiled pieces into a runnable program. Open a fresh terminal and check both tools.[^1]

```sh
rustc --version  # The compiler translates Rust into a program.
cargo --version  # Cargo manages projects and runs the compiler.
```

If either command is missing, stop here and use the installation guide’s troubleshooting section. Both should print versions. This course uses the 2024 edition, the set of language rules selected in the project settings.[^1]

## Create the project

**Pattern** — Run `cargo new NAME` once in the folder where you keep projects. Then change into the folder it creates.[^1]

```sh
cargo new job_board  # Create the project and starter files.
cd job_board         # Run the rest of the course commands here.
cargo run            # Expect Hello, world!
```

Open `Cargo.toml`, the project settings file. Look for `edition = "2024"`. Leave it alone. Open `src/main.rs`, the starting file for this executable, and replace its contents.[^1]

```rust
fn main() {
    println!("Rust developer"); // Print a line in the terminal.
}
```

Read it from the outside in. `fn` defines a function, a named piece of work. Execution starts in `main`. The braces enclose its work. The `!` marks a macro, here a tool that expands a printing instruction into Rust code. The semicolon ends that instruction.[^1]

```mermaid
flowchart LR
 A["Save main.rs"] --> B["cargo run"] --> C["Rust developer"]
```
*Cargo builds the changed code and runs it. The last box is your program’s output.*[^1]

Save, then run `cargo run` again. Change the title to your own and repeat. Try `cargo check` when you only want to catch compilation errors.[^1]

> [!ai] Verified
> Rust and Cargo 1.100.1, edition 2024. Created the project, checked the replacement file and ran it. It printed `Rust developer`.

## Check yourself

> [!question]- Which file changes the printed title?
> Edit `job_board/src/main.rs`, save it and run `cargo run` from `job_board`.[^1]

> [!question]- Why did a successful cargo check print no job?
> It checks the code without running your program.[^1]

## Related

[[_Rust|Rust course]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-12-20 rust book and releases]] §§1.1–1.3, installation, main and Cargo.

> [!lesson-nav] Rust · 1 of 18
> [[_Rust|← Previous]] · [[_Rust|Topic map]] · [[Rust Variables and Types|Next → Variables and Types]]
