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
aliases: [Beautiful Soup, bs4, selectolax, HTML parser, get_text]
tags: [web-scraping, python, html, beautifulsoup, selectolax]
---

# Web Scraping Parsing HTML

> [!abstract] In one breath
> A parser turns HTML text into a tree you can query. **Beautiful Soup** (4.15.0) is the friendly, flexible one; **selectolax** (1.0.2) is the fast one. Both take the same CSS selectors, so you can start with one and switch later.

## The story

`fake_jobs.py` now has the sandbox's HTML as one 100 KB string. You need the title, company, location, date and link out of each of the 100 cards.
Regexes on HTML break on the first extra space or attribute. A parser understands nesting, entities (`&amp;`) and broken markup, and lets you ask "every `h2.title` inside a card".

## The picture

```mermaid
flowchart TB
  H["HTML string<br/>response.text"] --> P{"which parser?"}
  P -->|"friendly API"| BS["BeautifulSoup(html, 'lxml')"]
  P -->|"speed"| SX["LexborHTMLParser(html)"]
  BS --> T["tree of Tags"]
  SX --> N["tree of Nodes"]
  T --> Q["select / select_one<br/>get_text, ['href']"]
  N --> Q2["css / css_first<br/>text(), attributes"]
```
*Two libraries, same idea: parse once, then query the tree with CSS selectors.*[^1][^2]

## How it works

### 1. Beautiful Soup: pick a parser on purpose
Beautiful Soup is a layer over a parser. The docs compare three:[^1]

| Parser | Call | Upside | Downside |
|---|---|---|---|
| `html.parser` | `BeautifulSoup(html, "html.parser")` | built in, decent speed | slower than lxml, less lenient |
| `lxml` | `BeautifulSoup(html, "lxml")` | very fast | C dependency (`uv add lxml`) |
| `html5lib` | `BeautifulSoup(html, "html5lib")` | parses like a browser | very slow |

"If you can, I recommend you install and use lxml for speed." Always name the parser, because "different parsers will generate different Beautiful Soup trees" for invalid HTML.[^1]

**Real output** for broken markup `<ul><li>Python<li>Django</ul>`:
```text
html.parser → <ul><li>Python<li>Django</li></li></ul>    ← Django nested INSIDE Python
lxml        → <ul><li>Python</li><li>Django</li></ul>    ← two siblings, like a browser
```
With `html.parser`, `ul > li` would match only one item. That's why the job board uses `lxml`.

### 2. Get text and attributes
**Pattern**
```python
tag.get_text(strip=True)   # all text inside, whitespace trimmed at both ends
tag["href"]                # an attribute; KeyError if missing
tag.get("href")            # the same, but None if missing
tag["class"]               # a LIST: class is multi-valued → ['card-footer-item']
```
`strip=True` matters on real pages: the sandbox's location is `'\n        Stewartbury, AA\n      '` raw, `'Stewartbury, AA'` stripped.[^3][^4]

### 3. The job board's parser
**In the job board** (`scripts/scrape/scrape/parse.py`: turns one listing page into `ScrapedJob`s; the only file that knows the site's markup)
```python
def text_of(card: Tag, selector: str) -> str:
    node = card.select_one(selector)
    if node is None:                     # a missing field should fail loudly, not become "None"
        raise ValueError(f"selector {selector!r} matched nothing")
    return node.get_text(strip=True)

def parse_listing(html: str, base_url: str) -> list[ScrapedJob]:
    soup = BeautifulSoup(html, "lxml")
    jobs: list[ScrapedJob] = []
    for card in soup.select("#ResultsContainer .card-content"):     # one loop per job card
        time_tag = card.select_one("time[datetime]")
        apply_link = card.select_one('footer a[href*="/jobs/"]')    # the "Apply" link
        if time_tag is None or apply_link is None:
            raise ValueError("card without date or apply link")
        jobs.append(ScrapedJob(
            title=text_of(card, "h2.title"),
            company_name=text_of(card, "h3.company"),
            location=text_of(card, "p.location"),
            posted_at=str(time_tag["datetime"]),                    # machine-readable value, not display text
            source_url=urljoin(base_url, str(apply_link["href"])),  # relative hrefs → absolute
        ))
    return jobs
```
The selectors themselves (`#ResultsContainer .card-content`, `a[href*="/jobs/"]`) are explained in [[Web Scraping CSS Selectors]].

> [!example]- `scripts/scrape/scrape/models.py`: the record every step passes around
> ```python
> from dataclasses import dataclass
>
> @dataclass(frozen=True, slots=True)
> class ScrapedJob:
>     """One job card, named after the Job Board's `Job` fields."""
>     title: str
>     company_name: str  # becomes Company.name; the DB slice turns it into companyId
>     location: str
>     posted_at: str     # ISO date, "2021-04-08"
>     source_url: str    # added by this slice: where the job came from, also the dedupe key
> ```
> A frozen dataclass (immutable, compares by value) means two parsers' outputs can be compared with `==`.
> `source_url` is the one field this slice adds to the Job Board's `Job` model. Salary, seniority and tags aren't on the sandbox, so they stay empty.

### 4. selectolax: the same job, faster
selectolax is "a fast HTML5 parser with CSS selectors … using the Lexbor engine". Since 1.0.0 the old Modest backend is gone, so import from `selectolax.lexbor`.[^2]

| Beautiful Soup | selectolax |
|---|---|
| `soup.select(sel)` | `tree.css(sel)` |
| `soup.select_one(sel)` | `tree.css_first(sel)` |
| `tag.get_text(strip=True)` | `node.text(strip=True)` |
| `tag["href"]`, `tag.get("href")` | `node.attributes.get("href")` |
| `tag["class"]` → list | `attributes["class"]` → plain string |

```python
tree = LexborHTMLParser(html)
for card in tree.css("#ResultsContainer .card-content"):
    title = card.css_first("h2.title")                 # None if no match, like select_one
    href = card.css_first('footer a[href*="/jobs/"]').attributes.get("href")
```
The full `parse_listing_fast` mirrors `parse_listing` line for line, and returns **exactly the same** 100 jobs.

## Use it when / skip it when

| | Beautiful Soup + lxml | selectolax |
|---|---|---|
| Pick it when | learning, messy pages, you want `find_all`, tree editing, a huge ecosystem of examples | thousands of pages, CPU is the bottleneck, CSS selectors are enough |
| Speed (README benchmark, 754 sites) | 9.09 s | 2.39 s |
| Speed (this page, 20 parses) | 0.72 s | 0.04 s (~19× faster) |

The docs themselves say: if CSS selectors are all you need, a faster parser beats Beautiful Soup.[^1][^2] For one 100-card page, both finish before you blink, so the job board defaults to Beautiful Soup for readability.

## Gotchas

> [!warning] `select_one` returns None, and None has no `.get_text()`
> A selector that matches nothing gives `None`, and the crash comes one line later as `AttributeError`. Check for `None` (as `text_of` does) so the error names the selector that broke.

> [!warning] Mojibake (`Ã©` instead of `é`) means the encoding was wrong
> httpx decodes `.text` with the response's encoding, and "will attempt to automatically determine an encoding" when the server sends none. If the guess is wrong, set `response.encoding = "utf-8"` before reading `.text`.[^5]

> [!ai] Added context, not from a source
> You can also pass `response.content` (bytes) to `BeautifulSoup`, which then detects the encoding itself, including from a `<meta charset>` tag. Try it when a page declares its charset only in the HTML.

## Check yourself

> [!question]- Why always pass a parser name like `"lxml"` to BeautifulSoup?
> Parsers build different trees for invalid HTML; naming one makes results the same on every machine.

> [!question]- What's `tag["class"]` in Beautiful Soup, and in selectolax?
> A list (`['card-footer-item']`) in Beautiful Soup, because class is multi-valued; a plain string in selectolax's `attributes`.

> [!question]- When is selectolax worth the switch?
> When parsing time dominates: many pages, big pages, CSS selectors are enough.

> [!ai] Verified (2026-11-29, beautifulsoup4 4.15.0, soupsieve 4.1.3, lxml 6.2.0, html5lib, selectolax 1.0.2, Python 3.14.10)
> `parse_listing` and `parse_listing_fast` pass `mypy --strict` and `pyright`, and both return the same 100 jobs from the saved sandbox page (`==` is `True`). The broken-`<li>` trees, the raw vs stripped location, the class list vs string, and the 20-parse timings (0.72 s vs 0.04 s on this machine) are real output. Timings vary by machine.

## Related

[[Web Scraping Fetching with httpx]] · [[Web Scraping CSS Selectors]] · [[Web Scraping Storing Results]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 web-scraping docs]]: Beautiful Soup (Installing a parser, Making the soup, CSS selectors)
[^2]: [[src 2026-11-29 web-scraping docs]]: selectolax README (examples, benchmark), CHANGES 1.0.0
[^3]: [[src 2026-11-29 web-scraping docs]]: Beautiful Soup get_text()
[^4]: [[src 2026-11-29 web-scraping docs]]: Beautiful Soup Multi-valued attributes
[^5]: [[src 2026-11-29 web-scraping docs]]: httpx quickstart (Response Content, encoding)

> [!lesson-nav] Web Scraping · 3 of 10
> [[Web Scraping Fetching with httpx|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping CSS Selectors|Next → CSS Selectors]]
