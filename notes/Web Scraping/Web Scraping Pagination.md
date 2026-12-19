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
aliases: [pagination, next page, crawl pages, cursor pagination]
tags: [web-scraping, python, crawling]
---

# Web Scraping Pagination

> [!abstract] In one breath
> Most lists span many pages. Follow the page's own **"next" link** until there isn't one, resolve it with `urljoin`, and always have a **stop rule** (no next link, a page you've seen, a hard page cap).
> If the site has a JSON endpoint that returns `next`, follow that instead: same loop, no HTML.

## The story

The practice site (`fixture_site.py`) serves the same 100 jobs as the sandbox, but **10 per page** at `/jobs?page=1` … `/jobs?page=10`, each with a `<a rel="next">` link.
Scraping only page 1 gives you 10 jobs. Guessing `page=1..20` gives you 10 pages of `404`s. Following "next" gives you exactly 100.

## The picture

```mermaid
stateDiagram-v2
  [*] --> Fetch: url = start_url
  Fetch --> Parse: throttle, GET with retry
  Parse --> FindNext: yield jobs on this page
  FindNext --> Fetch: rel=next found, unseen, allowed, under cap
  FindNext --> [*]: no next link
  FindNext --> [*]: seen before / disallowed / max_pages hit
```
*The loop ends on the site's signal (no next link) or on one of your safety rules.*

## How it works

### 1. Three shapes of pagination
| Shape | What you see | How to walk it |
|---|---|---|
| **Next link** | `<a rel="next" href="/jobs?page=2">` | follow the link until it's gone (most robust) |
| **Page number** | `?page=N` with no link | count up until a page is empty or `404` |
| **Cursor** (API) | JSON `{"jobs": [...], "next": "/api/jobs?page=2"}` | follow `next` until it's `null` |

Prefer the link or cursor the site gives you: it already knows where the end is.

### 2. Resolve relative links with `urljoin`
`href="/jobs?page=2"` is relative to the page it was on. `urllib.parse.urljoin(current_url, href)` makes it absolute.
```python
urljoin("http://127.0.0.1:8765/jobs?page=1", "/jobs?page=2")   # 'http://127.0.0.1:8765/jobs?page=2'
urljoin("https://realpython.github.io/fake-jobs/", "jobs/x.html")  # '.../fake-jobs/jobs/x.html'
```

### 3. The crawl loop
**Pattern**
```python
url = start_url
while url and not done:
    html = fetch(url)
    yield from parse(html)
    url = next_link(html)       # None on the last page → loop ends
```

**In the job board** (`scripts/scrape/scrape/paginate.py`: walks pages, reusing the polite, retry and parse modules)
```python
def crawl_pages(client: httpx.Client, start_url: str, max_pages: int = 50) -> Iterator[ScrapedJob]:
    robots = load_robots(client, start_url)
    throttle = Throttle(float(robots.crawl_delay(USER_AGENT) or 1))  # honour Crawl-delay
    seen_pages: set[str] = set()
    url: str | None = start_url
    while url and len(seen_pages) < max_pages:          # hard cap: no endless "next" loops
        if url in seen_pages or not allowed(robots, url):
            break                                       # a loop in the links, or robots says no
        seen_pages.add(url)
        throttle.wait()
        html = get_with_retry(client, url).text
        yield from parse_listing(html, base_url=url)
        nxt = BeautifulSoup(html, "lxml").select_one('a[rel="next"]')
        url = urljoin(url, str(nxt["href"])) if nxt else None   # no next link → last page
# → crawl_pages: 100 jobs, 9.0s, 100 unique source URLs
```
It's a **generator** (`yield from`): jobs stream out page by page, so the caller can save them as they arrive and a crash on page 9 keeps pages 1–8.

### 4. The same data from the JSON endpoint
The practice site also serves `/api/jobs?page=N`, which returns `{"jobs": [...], "next": ...}`.
```python
def crawl_api(client: httpx.Client, start_url: str) -> Iterator[dict[str, str]]:
    url: str | None = start_url
    while url:
        data = get_with_retry(client, url).json()                        # no HTML parsing at all
        yield from data["jobs"]
        url = urljoin(start_url, data["next"]) if data["next"] else None # the server says where the end is
# → 100 {'title': 'Senior Python Developer', 'company': 'Payne, Roberts and Davis', …}
```
Finding endpoints like this is covered in [[Web Scraping Use an API Instead]].

## Gotchas

> [!warning] "Next" links that never end
> Calendars, filters and some broken sites link forever, or back to page 1. The `seen_pages` set and `max_pages` cap stop both. Never write `while True` around a crawl.

> [!warning] The list shifts while you page
> On a live board, a new job posted while you're on page 3 pushes one job from page 3 to page 4, and you see it twice. Dedupe by a stable key (`source_url`) when storing: see [[Web Scraping Storing Results]].

> [!tip] Parse the page once
> `crawl_pages` parses each page twice (once in `parse_listing`, once for the next link) to keep the functions separate. On big crawls, parse once and pass the soup to both.

## Check yourself

> [!question]- Why follow `rel="next"` instead of looping `page=1..N`?
> The site knows where the list ends; you don't. Counting blindly either stops early or wastes requests on empty pages.

> [!question]- Name the three stop rules in `crawl_pages`.
> No next link; a URL already seen (or disallowed by robots.txt); `max_pages` reached.

> [!question]- Why is `crawl_pages` a generator?
> It streams results: the caller can store each page's jobs right away, and memory stays flat on long crawls.

> [!ai] Verified (2026-11-29, httpx 0.29.0, beautifulsoup4 4.15.0, Python 3.14.10)
> `paginate.py` passes `mypy --strict` and `pyright`. Against the local practice site, `crawl_pages` returned 100 jobs with 100 unique URLs in 9.0 s (Crawl-delay 1), and `crawl_api` returned 100 dicts. The `urljoin` results are real output.
> The three pagination shapes and the stop rules are common practice, not from this topic's sources; the code is what makes them trustworthy here.

## Related

[[Web Scraping Politeness and Legality]] · [[Web Scraping Retries and Backoff]] · [[Web Scraping Use an API Instead]] · [[Web Scraping Storing Results]]

> [!lesson-nav] Web Scraping · 7 of 10
> [[Web Scraping Retries and Backoff|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Dynamic Pages with Playwright|Next → Dynamic Pages with Playwright]]
