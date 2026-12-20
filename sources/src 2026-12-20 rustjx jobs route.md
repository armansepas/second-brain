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

# src 2026-12-20 rustjx jobs route

RustJX discovers a page from its file path and calls a sibling Rust loader for data.
The loader can send only the visible titles to React.
A read-only response can omit the code and data for browser hydration.

## Origin

RustJX contributors, [overview](https://rustjx.com/docs) and [changelog](https://rustjx.com/changelog), fetched 2026-12-20. Stable 0.3.1 (2026-12-18) still matches [[src 2026-12-20 rustjx first page]]. This release adds the per-page server-only option.

Companion references fetched the same day from the respective project teams. [Rust and Cargo 1.100.1](https://doc.rust-lang.org/stable/releases.html), [Axum 0.8.9](https://github.com/tokio-rs/axum/releases/tag/axum-v0.8.9), [serde_json 1.0.157](https://github.com/serde-rs/json/releases/tag/v1.0.157), [React 19.3.1](https://github.com/facebook/react/releases/tag/v19.3.1) and the [TypeScript JSX handbook](https://www.typescriptlang.org/docs/handbook/jsx.html) ([7.1.2 release](https://github.com/microsoft/TypeScript/releases/tag/v7.1.2)).

## Key quotes

- [First page](https://rustjx.com/docs/getting-started/first-page) — “Restart this command after editing a page.”
- [Routes](https://rustjx.com/docs/routing/routes) — “The build maps each app/**/page.tsx to a GET route.”
- [Application macro](https://docs.rs/rustjx/0.3.1/rustjx/) — “A sibling page.rs can define a load handler for its page.”
- [Rendering](https://rustjx.com/docs/getting-started/rendering) — “In the browser, React hydrates that same TSX tree with the embedded props.”
- [Page::server_only](https://docs.rs/rustjx/0.3.1/rustjx/struct.Page.html#method.server_only) — “no hydration script, props JSON or revalidation”
- [Iterator::collect](https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.collect) — “Transforms an iterator into a collection.”
- [Rust Book §17.1](https://doc.rust-lang.org/book/ch17-01-futures-and-syntax.html) — “use the await keyword to await a future”
- [Cargo](https://doc.rust-lang.org/cargo/commands/cargo-add.html) — “Add dependencies to a Cargo.toml manifest file”
- [Axum response](https://docs.rs/axum/0.8.9/axum/response/type.Response.html) — “Type alias for http::Response”
- [JSON macro](https://docs.rs/serde_json/1.0.157/serde_json/macro.json.html) — “Construct a serde_json::Value from a JSON literal.”
- [React props](https://react.dev/learn/passing-props-to-a-component) — “React components use props to communicate with each other.”
- [React lists](https://react.dev/learn/rendering-lists) — “You need to give each array item a key”

## Used in

[[_Rust]] · [[RustJX First Route]] · [[RustJX Visible Jobs]] · [[RustJX Page Loaders]] · [[RustJX Server Rendering]]
