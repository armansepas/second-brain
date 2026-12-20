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

# RustJX Page Loaders

> [!abstract] Get the titles from Rust into React
> The board can now return the right titles. A loader is the Rust function that prepares a page’s data. Give the jobs page one input named `titles` and let React decide how to display it.[^1][^2]

## Agree on the data

**Pattern** — Place `page.rs` beside `page.tsx`. RustJX calls the loader. The loader gives `page.render` a set of props, the named inputs to a component, plus metadata such as the document title.[^1]

```mermaid
sequenceDiagram
 participant L as Rust loader
 participant B as Board
 participant P as React page
 L->>B: visible_titles(3)
 B-->>L: Two strings
 L->>P: Render with titles
 P-->>L: Page content
```
*The board decides which jobs qualify before React receives the titles. Rendering takes place on the server.*[^1][^2]

## Add the loader dependencies

Run this in `job-site`. Cargo adds both libraries to `Cargo.toml` so our own module can import them. Axum provides the HTTP response type. The `serde_json` macro builds a JSON value from Rust values. Neither library has a separate vault topic yet.[^1]

```sh
# Add the libraries imported directly by page.rs.
cargo add axum@0.8.9 serde_json@1.0.157
```

Create `job-site/app/jobs/page.rs`. RustJX associates this loader with the jobs route because the two page files share a directory.[^1]

```rust
use axum::response::Response;
use rustjx::{Metadata, Page};
use serde_json::json;

pub(super) async fn load(page: Page) -> Response {
    let titles = crate::board::visible_titles(3); // Fixed capacity for this page.
    let props = json!({ "titles": titles });
    page.render(props, Metadata::title("Open jobs")).await
}
```

### Read the signature

- `pub(super)` makes the function available to its parent module. `crate::board` starts at the project’s root module and follows `mod board;` from the previous lesson.[^1][^2]
- `async fn` lets the function wait for work. Calling an async function produces a future, a value representing an eventual result. Here `.await` waits for the rendered response.[^1]
- `Page` represents the page being rendered. `Metadata::title` sets its document title. The visible heading comes from the component below.[^1]

## Read the same field in React

Replace `job-site/app/jobs/page.tsx`. The TypeScript type says that the component expects an array of strings. The braces around `titles` in the parameter pull that field out of the props object. See [[React Components and Props]] for the syntax.[^1]

```tsx
type Props = { titles: string[] };

export default function Jobs({ titles }: Props) {
  return (
    <main>
      <h1>Open jobs</h1>
      {titles.length === 0 ? (
        <p>No open jobs</p>
      ) : (
        // These five sample jobs have distinct titles.
        <ul>{titles.map(title => <li key={title}>{title}</li>)}</ul>
      )}
    </main>
  );
}
```

The condition chooses a message when the array is empty. Otherwise `map` turns each title into a list item. Rust’s earlier `map` produced strings. This one produces elements. Both transform one input at a time.[^1]

> [!warning] Two employers can post the same title
> These sample titles are unique. For repeated titles, include a stable listing ID in each record and use that ID as the React key.[^1]

Run `cargo rustjx dev` from `job-site` and revisit [the local page](http://127.0.0.1:3000/jobs). Expect Rust developer and Designer. If the page fails after renaming a field, compare the literal key in `json!` with the property read in TSX.[^1]

> [!ai] Verified
> RustJX 0.3.1 served HTTP 200. TypeScript 7.1.2 checked the TSX. The HTML contained both eligible list items and no hidden titles, including in the embedded props.

## Check yourself

> [!question]- What connects the loader to this component?
> The sibling page files identify the route. The loader supplies a titles property that the component reads.[^1]

> [!question]- Where would you change the title of the browser tab?
> Change Metadata::title in the loader. Edit the h1 separately for the heading.[^1]

## Related

[[_Rust|Rust course]] · [[RustJX Visible Jobs]] · [[React Components and Props]]

[^1]: [[src 2026-12-20 rustjx jobs route]] routes, rendering, Cargo, Axum, serde_json, Rust Book §17.1 and React props and lists.
[^2]: [[src 2026-12-20 rust lookup errors and tests]] board module and test cases.

> [!lesson-nav] Rust · 17 of 18
> [[RustJX Visible Jobs|← Previous]] · [[_Rust|Topic map]] · [[RustJX Server Rendering|Next → RustJX Server Rendering]]
