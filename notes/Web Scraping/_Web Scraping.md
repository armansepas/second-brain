---
type: map
status: draft
sources: ["[[src 2026-11-29 web-scraping docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Web Scraping, Web Scraping map]
tags: [web-scraping, python]
---

# Web Scraping

> [!abstract] What this topic is
> Web scraping is turning web pages into data with a program: fetch (httpx 0.29.0), parse (Beautiful Soup 4.15.0 or selectolax 1.0.2), extract with CSS selectors, store as CSV/JSON Lines, and use Playwright 1.65.2 when JavaScript builds the page (versions as of 2026-11).
> By the end you can write a polite, robots.txt-aware scraper that follows pages, survives 429s, handles a JS page, and knows when an API is the better answer.

## The running example

You're **filling the [[_Job Board|Job Board]] with practice data**. A Python script in `scripts/scrape/` collects the 100 fake jobs from the Fake Python sandbox (<https://realpython.github.io/fake-jobs/>) into `data/jobs.csv` and `data/jobs.jsonl`, using the Job Board's field names.
A small local practice site (`fixture_site.py`) serves the same jobs paginated, as JSON, as a JavaScript page and with deliberate 429s, so every note runs without hitting anyone's real site.

## The journey

```mermaid
flowchart TB
  subgraph why["Why"]
    A["Web Scraping Overview"]
  end
  subgraph core["Core pipeline"]
    B["Web Scraping Fetching with httpx"] --> C["Web Scraping Parsing HTML"] --> D["Web Scraping CSS Selectors"]
  end
  subgraph guest["Being a good guest"]
    E["Web Scraping Politeness and Legality"] --> F["Web Scraping Retries and Backoff"]
  end
  subgraph harder["Harder pages"]
    G["Web Scraping Pagination"] --> H["Web Scraping Dynamic Pages with Playwright"] --> I["Web Scraping Use an API Instead"]
  end
  subgraph done["Finish"]
    J["Web Scraping Storing Results"]
  end
  A --> B
  D --> E
  F --> G
  I --> J
  class A,B,C,D,E,F,G,H,I,J internal-link
```
*Click a box to open that note. Read left to right: each one adds a piece to `scripts/scrape/`.*

## Reading order

| # | Note | You'll learn | The scraper gets… |
|---|---|---|---|
| 1 | [[Web Scraping Overview]] | the four-step pipeline, when to scrape | the plan and the folder layout |
| 2 | [[Web Scraping Fetching with httpx]] | `Client`, User-Agent, timeouts, redirects, errors, async | `http.py`: one configured client |
| 3 | [[Web Scraping Parsing HTML]] | Beautiful Soup vs selectolax, parsers, text and attributes | `parse.py` and the `ScrapedJob` record |
| 4 | [[Web Scraping CSS Selectors]] | the selectors you need, and which ones survive redesigns | robust selectors for each field |
| 5 | [[Web Scraping Politeness and Legality]] | robots.txt (RFC 9309), throttling, identity, ToS and law | `polite.py`: robots check + throttle |
| 6 | [[Web Scraping Retries and Backoff]] | what to retry, exponential backoff, `Retry-After` | `retry.py`: `get_with_retry` |
| 7 | [[Web Scraping Pagination]] | next links, page numbers, cursors, stop rules | `paginate.py`: `crawl_pages`, `crawl_api` |
| 8 | [[Web Scraping Dynamic Pages with Playwright]] | detecting JS pages, waiting right, catching the page's JSON | `dynamic.py`: `scrape_app` |
| 9 | [[Web Scraping Use an API Instead]] | official APIs, hidden endpoints, sitemaps | the decision to skip HTML when possible |
| 10 | [[Web Scraping Storing Results]] | CSV vs JSON Lines, dedupe, reading back in pandas | `store.py` and the finished `fake_jobs.py` |

## Practice

*Coming next: a scenario and a capstone for this topic.*

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Tools in this topic

| Tool | Role | Topic |
|---|---|---|
| httpx | HTTP client | here |
| Beautiful Soup, Soup Sieve, lxml | parser + CSS engine | here (*no topic yet* of their own) |
| selectolax | fast parser | here |
| Playwright for Python | headless browser | here (the TypeScript test runner side: *no topic yet*) |
| uv | Python packages and runs | *no topic yet* |
| tenacity | retry library (mentioned, not used) | *no topic yet* |
| pandas | analysing the CSV | [[_pandas\|pandas]] |
| PostgreSQL, Drizzle ORM | where the jobs end up | [[_PostgreSQL\|PostgreSQL]] · [[_Drizzle ORM\|Drizzle ORM]] |

## Related topics

- [[_Web Platform|Web Platform]]: HTTP, the DOM and CSS selectors underneath all of this
- [[_Job Board|Job Board]]: the app this data feeds
- [[_Caching|Caching]]: `ETag`/`Cache-Control` and conditional requests, for re-scraping without re-downloading

## Not covered yet

- Crawling frameworks (Scrapy) and distributed crawls
- Conditional requests (`ETag`, `If-Modified-Since`) to skip unchanged pages
- Logging in, cookies and session reuse (httpx cookies, Playwright storage state)
- HTTP/2, proxies, and streaming large downloads with httpx
- Structured data (JSON-LD `JobPosting`) extraction in depth
- Scheduling a scraper (cron, CI) and monitoring it for selector breakage
- Tests for scrapers (httpx `MockTransport`, saved HTML fixtures)

Source: [[src 2026-11-29 web-scraping docs]]

> [!lesson-nav] Web Scraping
> [[Python Interview - Data Pipelines|← Previous]] · [[index|All topics]] · [[Web Scraping Overview|Next → Overview]]
