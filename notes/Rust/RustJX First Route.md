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

# RustJX First Route

> [!abstract] Put the board at a URL
> The terminal board already decides which jobs to show. Give it a home on the web. First serve a heading at `/jobs` so you can check the route before adding any data.[^1][^2]

## Keep the terminal project

Leave `job_board` from [[Rust Unit Tests]] intact. Start in its **parent directory** so `job-site` will be a sibling project. Use the stable Rust installation from [[Rust Setup and Cargo]]. These commands use a Unix shell.[^1][^2]

```sh
# Install the CLI version used in this unit.
cargo install cargo-rustjx --version 0.3.1 --locked
cargo rustjx new job-site  # Prepare React packages, bundles and the server.
cd job-site               # Run the rest of this unit here.
mkdir -p app/jobs         # Create the directory for the jobs URL.
```

The CLI is the command-line tool that creates and builds the project. Leave the generated `src/main.rs` in place. Its `rustjx::app!()` macro sets up the discovered routes and `.serve()` starts the server.[^1]

## How a file becomes a route

**Pattern** — `app/<segment>/page.tsx` supplies a page for a GET request to `/<segment>`. GET asks the server for a resource. TSX is TypeScript with JSX, the markup syntax used by React. The default export identifies the component to render.[^1]

```mermaid
flowchart TB
 A["GET /jobs"] --> B["RustJX selects app/jobs/page.tsx"]
 B --> C["React renders Jobs on the server"]
 C --> D["HTML contains Open jobs"]
```
*The folder selects the URL. The component supplies the heading.*[^1]

Create `job-site/app/jobs/page.tsx`. Keep the starter’s `app/page.tsx` for the home page.[^1]

```tsx
export default function Jobs() {
  // Start with a heading we can find in the response.
  return <main><h1>Open jobs</h1></main>;
}
```

## Check the first response

Run `cargo rustjx dev` from `job-site`. It builds the page and runs the application. Visit [the local jobs page](http://127.0.0.1:3000/jobs). Use **View Page Source** and find `<h1>Open jobs</h1>`. That proves the heading arrived in the response.[^1]

Stop the command with Ctrl+C before the next lesson. Restart it after changing pages or loaders. If the starter welcome message appears, check whether you opened the root path `/` instead of `/jobs`.[^1]

> [!ai] Verified
> Rust 1.100.1, RustJX 0.3.1 and React 19.3.1. TypeScript 7.1.2 checked the component. GET /jobs returned HTTP 200 with the heading in the response.

## Check yourself

> [!question]- What file would provide /teams?
> Create app/teams/page.tsx and restart the development command.[^1]

> [!question]- Would renaming Jobs to Listings change the URL?
> No. The page file path determines this route.[^1]

## Related

[[_Rust|Rust course]] · [[Rust Unit Tests]] · [[React Components and Props]]

[^1]: [[src 2026-12-20 rustjx jobs route]] first page, routes, application macro and JSX handbook.
[^2]: [[src 2026-12-20 rust lookup errors and tests]] board module and test cases.

> [!lesson-nav] Rust · 15 of 18
> [[Rust Unit Tests|← Previous]] · [[_Rust|Topic map]] · [[RustJX Visible Jobs|Next → RustJX Visible Jobs]]
