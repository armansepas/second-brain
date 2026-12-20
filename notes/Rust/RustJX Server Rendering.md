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

# RustJX Server Rendering

> [!abstract] Prove the board arrived in the first response
> Seeing a list on screen doesn’t tell you when it appeared. Inspect the original HTML, then remove hydration for this read-only page and compare the two responses.[^1]

## First check the default

Start `cargo rustjx dev` from `job-site` with lesson 17’s files. Open [the jobs page](http://127.0.0.1:3000/jobs) and choose **View Page Source**. Search the source for `<li>Rust developer</li>` and `<li>Designer</li>`. Looking for list markup distinguishes rendered rows from strings stored only in JSON.[^1]

**Server rendering** means RustJX runs React on the server and sends the resulting HTML. **Hydration** is the later step where React in the browser takes over that existing page using the embedded data.[^1]

```mermaid
flowchart TB
 A["Rust loader supplies titles"] --> B["React renders HTML on the server"]
 B --> C{"Response mode"}
 C -->|Default| D["HTML, initial props and script"]
 D --> E["Browser hydrates React"]
 C -->|Server only| F["HTML and styles"]
```
*Both responses include the list. Only the default path needs the hydration data for this page.*[^1]

## Serve a read-only document

**Pattern** — Call `page.server_only()` before `render` for a page that needs no hydrated React interactions. Our list has no buttons or local state. Keep the default mode if you later add a React click handler.[^1]

Stop the server. In `job-site/app/jobs/page.rs`, keep the imports and the board call. The only change is the method before `render`. Here’s the complete loader.[^1]

```rust
use axum::response::Response;
use rustjx::{Metadata, Page};
use serde_json::json;

pub(super) async fn load(page: Page) -> Response {
    let titles = crate::board::visible_titles(3); // Fixed capacity for this page.
    let props = json!({ "titles": titles });
    page.server_only().render(props, Metadata::title("Open jobs")).await
}
```

Restart `cargo rustjx dev`. Open the source afresh. Check the **whole response** for the hidden titles, including any data outside the visible list.[^1][^2]

| Check at capacity 3 | Default | Server only |
|---|---|---|
| Heading and two list items | Present | Present |
| Rust lead, Rust intern, Rust writer | Absent | Absent |
| Embedded page props and hydration script | Present | Absent |
| Stylesheet link | Present | Present |

## Change one input

In `app/jobs/page.rs`, try `visible_titles(4)` and restart. Rust lead now has room. Rust intern and Rust writer must stay hidden because their status still excludes them. Restore three after the experiment.[^2]

> [!ai] Empty-state experiment
> Pass zero directly to `visible_titles` and restart. The numeric comparison excludes all five jobs, so you should see “No open jobs”. This deliberately bypasses the terminal parser’s positive-limit rule. Restore three for the finished page.

## What you built

The same visibility rule now drives a terminal exercise and a web page. The Rust tests check which titles leave the board. The HTML check confirms what the server actually sent. The five sample jobs still live in `src/board.rs`.[^1][^2]

> [!ai] Verified
> With RustJX 0.3.1, both response modes returned 200. Checked the full source at three, four and zero in server-only mode. The respective results were two rows, three rows and the empty message.

## Check yourself

> [!question]- Does server_only stop React from producing the list?
> No. React still renders on the server. Browser hydration is omitted.[^1]

> [!question]- Why search beyond the visible list?
> The default page also embeds props. A hidden row could still be in the response if the loader sent all jobs and the component filtered them.[^1]

## Related

[[_Rust|Rust course]] · [[RustJX Page Loaders]] · [[Rust Unit Tests]]

[^1]: [[src 2026-12-20 rustjx jobs route]] rendering, Page::server_only and the 0.3.1 changelog.
[^2]: [[src 2026-12-20 rust lookup errors and tests]] board module and test cases.

> [!lesson-nav] Rust · 18 of 18
> [[RustJX Page Loaders|← Previous]] · [[_Rust|Topic map]] · [[_Drizzle ORM|Next → Drizzle ORM]]
