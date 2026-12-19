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
aliases: [API vs scraping, hidden API, JSON endpoint, sitemap]
tags: [web-scraping, api, http]
---

# Web Scraping Use an API Instead

> [!abstract] In one breath
> HTML is the data dressed up for humans; an **API** is the same data served for programs. Before writing a scraper, look for an official API, then for the JSON endpoint the page itself calls, then for a sitemap. Scrape HTML only when none of those exist.

## The story

The practice site's `/app` page needed a whole browser to scrape (see [[Web Scraping Dynamic Pages with Playwright]]). But the page got its cards from `/api/jobs?page=1`, plain JSON with a `next` link.
Calling that directly gives the same 100 jobs with no HTML parsing, no selectors to break and no browser to start. That's the whole argument of this note.

## The picture

```mermaid
flowchart TD
  Q["I need the site's data"] --> A{"official API<br/>or export?"}
  A -->|"yes"| API["use it: docs, keys, terms"]
  A -->|"no"| B{"does the page fetch JSON?<br/>(DevTools → Network → Fetch/XHR)"}
  B -->|"yes"| H["call that endpoint with httpx"]
  B -->|"no"| C{"sitemap or feed?"}
  C -->|"yes"| SM["use it to list URLs,<br/>then fetch pages"]
  C -->|"no"| D{"data in the<br/>raw HTML?"}
  D -->|"yes"| HT["httpx + parser"]
  D -->|"no"| PW["Playwright"]
```
*Each step down is more work and more fragile. Stop at the first one that works.*

## How it works

### 1. Compare the options
| | Official API | Page's JSON endpoint | HTML scraping | Browser (Playwright) |
|---|---|---|---|---|
| Data shape | documented JSON | JSON, undocumented | whatever the markup is | rendered markup |
| Breaks when | version is retired (announced) | the frontend changes | any redesign | any redesign |
| Speed and load | fast, light | fast, light | medium | slow, heavy |
| Allowed? | yes, under its terms | grey: check ToS | check robots.txt + ToS | check robots.txt + ToS |

### 2. Find the page's own endpoint
In the browser: DevTools → **Network** → filter **Fetch/XHR** → reload. Click each request and look at its **Response**: one of them usually holds the list as JSON.
From code, Playwright can catch it for you:[^1]
```python
with page.expect_response("**/api/jobs*") as response_info:   # listen first, then navigate
    page.goto("http://127.0.0.1:8765/app")
response_info.value.url    # 'http://127.0.0.1:8765/api/jobs?page=1': now you know the endpoint
```

### 3. Call it with httpx
**In the job board** (`scripts/scrape/scrape/paginate.py`, `crawl_api`)
```python
with make_client() as client:
    jobs = list(crawl_api(client, "http://127.0.0.1:8765/api/jobs?page=1"))  # follows "next" until null
len(jobs), jobs[0]
# → 100 {'title': 'Senior Python Developer', 'company': 'Payne, Roberts and Davis',
#        'location': 'Stewartbury, AA', 'posted_at': '2021-04-08'}
```
`response.json()` decodes the body, and the same client, throttle and retry helper still apply.

### 4. Sitemaps: a list of URLs the owner wants found
robots.txt can carry a `Sitemap:` line. RFC 9309 calls it an "other record" crawlers MAY read, and Python's parser exposes it as `site_maps()`.[^2][^3]
```python
robots.site_maps()   # ['https://example.com/sitemap.xml'] or None
```
A sitemap lists every page URL, so you can skip crawling "next" links entirely.

> [!ai] Added context, not from a source
> - **Structured data in the HTML.** Many job pages embed a `<script type="application/ld+json">` block (schema.org `JobPosting`) with title, company, salary and dates as JSON. `json.loads(soup.select_one('script[type="application/ld+json"]').string)` beats scraping the visible text. The sandbox has none.
> - **Hidden endpoints are not a contract.** They change without notice, may need cookies or tokens the page got at login, and the site's ToS still applies. Never reuse someone's session token in a script.
> - **Official APIs** often need an API key, have rate limits in their docs, and return more fields than the HTML shows.

## Gotchas

> [!warning] An endpoint that works in the browser may refuse httpx
> Some endpoints check cookies, a CSRF token or the `Referer` header. If you'd have to fake a login or forge tokens to call it, you've crossed from "using the page's API" to getting around access controls: stop (see [[Web Scraping Politeness and Legality]]).

## Check yourself

> [!question]- Name the order to check before scraping HTML.
> Official API or export → the page's own JSON endpoint → sitemap or feed → raw HTML → browser.

> [!question]- Why is a JSON endpoint less fragile than HTML?
> Its shape is data, not layout: a redesign changes classes and nesting, but rarely the JSON the frontend consumes.

> [!ai] Verified (2026-11-29, httpx 0.29.0, playwright 1.65.2 with installed Chrome)
> `crawl_api` returned the 100 jobs shown from the local practice site; `expect_response` caught `/api/jobs?page=1`. `site_maps()` returned `None` on the practice site's robots.txt, which has no `Sitemap:` line; it wasn't run against a site that has one.

## Related

[[Web Scraping Overview]] · [[Web Scraping Dynamic Pages with Playwright]] · [[Web Scraping Pagination]] · [[_Hono|Hono]] (the job board's own API, the thing others should call instead of scraping it)

[^1]: [[src 2026-11-29 web-scraping docs]]: Playwright network (Network events, `expect_response`)
[^2]: [[src 2026-11-29 web-scraping docs]]: RFC 9309 §2.2.4 (Other records, Sitemaps)
[^3]: [[src 2026-11-29 web-scraping docs]]: Python 3.14 `urllib.robotparser` (`site_maps`)

> [!lesson-nav] Web Scraping · 9 of 10
> [[Web Scraping Dynamic Pages with Playwright|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Storing Results|Next → Storing Results]]
