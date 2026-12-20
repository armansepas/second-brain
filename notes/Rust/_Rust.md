---
type: map
status: draft
sources: ["[[src 2026-12-20 rust book and releases]]", "[[src 2026-12-20 rustjx first page]]", "[[src 2026-12-20 rust board model]]", "[[src 2026-12-20 rust lookup errors and tests]]", "[[src 2026-12-20 rustjx jobs route]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: [Rust]
tags: [rust]
---

# Rust

> [!abstract] From a blank terminal to a jobs page
> Start with no Rust experience. Build and test a terminal job board, then reuse its visibility rule to serve a React page at `/jobs` with RustJX. By lesson 18 you’ll be able to check exactly which jobs reached the browser.[^1][^3][^4][^5]

## The journey

```mermaid
flowchart TB
 A["Rust Setup and Cargo"] --> B["Rust Variables and Types"]
 B --> C["Rust Functions and Decisions"]
 C --> D["Rust Ownership and Borrowing"]
 D --> E["Rust String Slices"]
 E --> F["Rust Structs and Methods"]
 F --> G["Rust Enums and Match"]
 G --> H["Rust Vectors and Loops"]
 H --> I["Rust Iterators and Filters"]
 class A,B,C,D,E,F,G,H,I internal-link
```
*Open a node to continue. Keep the same job_board project throughout the first three units.*[^1][^3]

### Unit 3 · Handle missing and invalid data

```mermaid
flowchart TB
 J["Rust Option and Job Lookup"] --> K["Rust Result and Parsing"]
 K --> L["Rust Error Propagation"]
 L --> M["Rust Modules and Visibility"]
 M --> N["Rust Unit Tests"]
 class J,K,L,M,N internal-link
```
*Start with the search from lesson 9. Finish with six tests that exercise the board independently of the terminal.*[^4]

### Unit 4 · Serve the board with RustJX

```mermaid
flowchart TB
 O["RustJX First Route"] --> P["RustJX Visible Jobs"]
 P --> Q["RustJX Page Loaders"]
 Q --> R["RustJX Server Rendering"]
 class O,P,Q,R internal-link
```
*Create a separate job-site project. Follow a request from the page file through the Rust loader to the HTML response.*[^2][^5]

## Reading order

| # | Note | What you’ll make |
|---|---|---|
| 1 | [[Rust Setup and Cargo]] | Print one job title |
| 2 | [[Rust Variables and Types]] | Count applications and mark the listing open |
| 3 | [[Rust Functions and Decisions]] | Hide a listing when it fills up |
| 4 | [[Rust Ownership and Borrowing]] | Let two parts of the program read the same title |
| 5 | [[Rust String Slices]] | Print a full title, a badge and a fixed label |
| 6 | [[Rust Structs and Methods]] | Keep the title and visibility rule on one job |
| 7 | [[Rust Enums and Match]] | Distinguish paused, closed and open listings |
| 8 | [[Rust Vectors and Loops]] | Print eligible jobs and keep the total |
| 9 | [[Rust Iterators and Filters]] | Search visible titles without losing the board |
| 10 | [[Rust Option and Job Lookup]] | Find the first eligible job or show an empty result |
| 11 | [[Rust Result and Parsing]] | Parse a capacity entered as text |
| 12 | [[Rust Error Propagation]] | Give zero and invalid text different messages |
| 13 | [[Rust Modules and Visibility]] | Move the lookup into a reusable board module |
| 14 | [[Rust Unit Tests]] | Catch a full job appearing by mistake |
| 15 | [[RustJX First Route]] | Serve a heading at `/jobs` |
| 16 | [[RustJX Visible Jobs]] | Collect and test every eligible title |
| 17 | [[RustJX Page Loaders]] | Pass the titles from Rust to React |
| 18 | [[RustJX Server Rendering]] | Check the HTML with and without hydration |

## Practice

| Start after | Try this | Success looks like |
|---|---|---|
| Lesson 2 | Add a second application | The count changes to 2 |
| Lesson 3 | Test counts 2, 3 and 4 with a limit of 3 | Only 2 passes |
| Lesson 4 | Add a second call to the card printer | Both cards and the final line print |
| Lesson 7 | Add a Draft variant | The compiler points to the missing match arm |
| Lesson 9 | Search for lead | Only the footer prints because the role is full |
| Lesson 13 | Search for lead at limits 3 and 4 | Only 4 shows Rust lead |
| Lesson 14 | Allow equality in the capacity check | One test fails until you restore the strict comparison |
| Lesson 17 | Compare the JSON key with the component input | Both use `titles` |
| Lesson 18 | Raise the capacity to four | Rust lead appears, Rust writer stays hidden |

## Finished example

The page uses five in-memory listings. At capacity three, only Rust developer and Designer appear. Rebuild it from the files below.[^4][^5]

- [[RustJX First Route]] creates the project.
- [[RustJX Visible Jobs]] supplies `src/main.rs` and `src/board.rs`.
- [[RustJX Page Loaders]] adds the dependencies and `app/jobs/page.tsx`.
- [[RustJX Server Rendering]] supplies the final read-only `app/jobs/page.rs`. Run `cargo rustjx dev` from `job-site` and open [the jobs page](http://127.0.0.1:3000/jobs).

## Reference

[[_React|React]] · [[_TypeScript|TypeScript]] · [[_Job Board|Job Board]] · [[_Programming Fundamentals|Programming Fundamentals]]

[^1]: [[src 2026-12-20 rust book and releases]] chapters 1, 3 and 4.
[^2]: [[src 2026-12-20 rustjx first page]] v0.3.1, December 2026.
[^3]: [[src 2026-12-20 rust board model]] chapters 4–6, 8, 12 and 13.
[^4]: [[src 2026-12-20 rust lookup errors and tests]] lookup, parsing, modules and tests.
[^5]: [[src 2026-12-20 rustjx jobs route]] RustJX 0.3.1, December 2026.

> [!lesson-nav] Rust
> [[System Design Scenario - Daily Job Alert Emails|← Previous]] · [[index|All topics]] · [[Rust Setup and Cargo|Next → Setup and Cargo]]
