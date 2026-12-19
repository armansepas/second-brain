---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-scraping docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [CSS selectors for scraping, select, select_one, Soup Sieve]
tags: [web-scraping, css, html, beautifulsoup, selectolax]
---

# Web Scraping CSS Selectors

> [!abstract] In one breath
> A **CSS selector** is a pattern for picking elements, the same language stylesheets use: `h2.title`, `#ResultsContainer .card`, `a[href*="/jobs/"]`.
> Good scraping selectors hook onto **meaning** (ids, semantic classes, attributes, URLs), never onto position or layout classes, so they survive the next redesign.

## The story

The job board's parser needs five fields from each card. Your browser's "Copy selector" offers `#ResultsContainer > div:nth-child(1) > div > div > div.media > div.media-content > h2`.
It works today. It breaks the day the site adds a banner card at the top. You want selectors that say *what* the thing is, not *where* it happens to sit.

## The picture

One real card from the sandbox, and the selector that grabs each field:
```mermaid
flowchart TD
  RC["div#ResultsContainer"] --> COL["div.column"]
  COL --> CC["div.card-content<br/>← one job: #ResultsContainer .card-content"]
  CC --> MC["div.media-content"]
  MC --> H2["h2.title · 'Senior Python Developer'<br/>← h2.title"]
  MC --> H3["h3.company · 'Payne, Roberts and Davis'<br/>← h3.company"]
  CC --> CT["div.content"]
  CT --> LOC["p.location · 'Stewartbury, AA'<br/>← p.location"]
  CT --> TM["time datetime='2021-04-08'<br/>← time[datetime]"]
  CC --> FT["footer.card-footer"]
  FT --> L1["a · Learn → realpython.com"]
  FT --> L2["a · Apply → /fake-jobs/jobs/…-0.html<br/>← footer a[href*='/jobs/']"]
```
*Scope to the card first, then pick each field inside it with a short, meaningful selector.*[^1]

## How it works

### 1. The selectors you'll use 90% of the time
Every row was run against the sandbox page; counts are real (100 cards).[^2]

| Selector | Means | On the sandbox |
|---|---|---|
| `h2` | every `<h2>` tag | |
| `.title` | class `title` | |
| `h2.title` | an `<h2>` with class `title` | 100 |
| `#ResultsContainer` | the element with `id="ResultsContainer"` | 1 |
| `#ResultsContainer .card-content` | descendant: `.card-content` anywhere inside | 100 |
| `#ResultsContainer > .column` | child: direct children only | 100 |
| `.media-content > h3` | an `h3` directly inside `.media-content` | 100 |
| `time[datetime]` | has the attribute | 100 |
| `a[href*="/jobs/"]` | attribute **contains** | 100 |
| `a[href$=".html"]` | attribute **ends with** (`^=` starts with) | 100 |
| `footer a:nth-of-type(2)` | the 2nd `<a>` among its siblings | 100 |
| `h2.title, h3.company` | either (a selector list) | 200 |
| `div:has(> h2.title)` | a `div` that has a direct `h2.title` child | 100 |

### 2. `select` vs `select_one`
**Pattern**
```python
soup.select("h2.title")       # list of ALL matches ([] if none)
soup.select_one("h2.title")   # the FIRST match, or None
card.select_one("h3.company") # called on a card: searches only inside that card
```
`select_one()` "finds only the first tag that matches a selector". Both live on `soup.css` too; `soup.select(...)` is the shortcut.[^1]

**In the job board** (`scripts/scrape/scrape/parse.py`): scope, then pick.
```python
for card in soup.select("#ResultsContainer .card-content"):  # 1. one element per job
    title = card.select_one("h2.title")                       # 2. search inside this card only
```
Searching from `soup` instead of `card` would return the **first card's** title 100 times.

### 3. Choose selectors that survive change
| Fragile (avoid) | Robust (prefer) | Why |
|---|---|---|
| `div:nth-child(3) > div > h2` | `h2.title` | position changes when anything is added |
| `footer a:nth-of-type(2)` | `footer a[href*="/jobs/"]` | the link's *target* defines it, not its order |
| `.is-5`, `.has-text-grey` | `.company`, `.location`, `time[datetime]` | layout classes (Bulma's sizes/colours) change with the design |
| text shown to users | `datetime` attribute | `<time datetime>` is the machine-readable value |

The job board's parser started with `footer a:nth-of-type(2)` and switched to `a[href*="/jobs/"]` for exactly this reason.

### 4. Matching by text (non-standard)
CSS has no "contains text" selector, so each library adds its own pseudo-class:
```python
soup.select('h2.title:-soup-contains("Python")')           # Soup Sieve (Beautiful Soup): 10 matches
tree.css('h2.title:lexbor-contains("python" i)')            # selectolax; `i` = case-insensitive: 10 matches
```
They don't transfer: selectolax raises `SelectolaxError` on `:-soup-contains`.[^3]

### 5. Find selectors in the browser
Open the page, right-click the field → **Inspect**. Read the element's tag, id, classes and attributes, then write the shortest selector from the robust column above.
Test it live in the DevTools console with `document.querySelectorAll('h2.title').length`. Expect 100 on the sandbox.

> [!ai] Added context, not from a source
> The DevTools workflow and `document.querySelectorAll` are standard browser features, not from this topic's sources. Browsers and Soup Sieve both implement CSS selectors, but Soup Sieve's support list is its own: check <https://facelessuser.github.io/soupsieve/selectors/> for anything exotic.

## Gotchas

> [!warning] What you see in DevTools may not be in the HTML
> DevTools shows the **live DOM**, after JavaScript ran. httpx gets the **original HTML**. If a selector works in the console but finds nothing in Python, the content is built by JavaScript: see [[Web Scraping Dynamic Pages with Playwright]].

> [!warning] Your selectors are the site's contract with you, and it never signed it
> Sites change markup without notice. Make the parser fail loudly on a missing field (`text_of` raises), so a redesign stops the run instead of silently writing empty rows.

## Check yourself

> [!question]- `h2.title` vs `h2 .title`?
> `h2.title` is one `<h2>` with class `title`. `h2 .title` (with a space) is any element with class `title` *inside* an `<h2>`.

> [!question]- Why call `card.select_one(...)` instead of `soup.select_one(...)` inside the loop?
> Scoping: `card.select_one` searches only that card. `soup.select_one` always returns the first match on the whole page.

> [!question]- Why is `footer a:nth-of-type(2)` a weak selector for the Apply link?
> It depends on link order. Adding one link breaks it. `a[href*="/jobs/"]` depends on where the link points.

> [!ai] Verified (2026-11-29, beautifulsoup4 4.15.0 + soupsieve 4.1.3, selectolax 1.0.2)
> Every count in the table, the `:-soup-contains`/`:lexbor-contains` results and the `SelectolaxError` were produced by running the selectors on the saved sandbox page with both libraries; both gave identical counts for all standard selectors.

## Related

[[Web Scraping Parsing HTML]] · [[Web Scraping Dynamic Pages with Playwright]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 web-scraping docs]]: Beautiful Soup CSS selectors (select, select_one, .css)
[^2]: [[src 2026-11-29 web-scraping docs]]: Fake Python sandbox (saved listing page)
[^3]: [[src 2026-11-29 web-scraping docs]]: selectolax README (`lexbor-contains`)

> [!lesson-nav] Web Scraping · 4 of 10
> [[Web Scraping Parsing HTML|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Politeness and Legality|Next → Politeness and Legality]]
