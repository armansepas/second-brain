---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-scraping docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [what is web scraping, scraping pipeline]
tags: [web-scraping, python]
---

# Web Scraping Overview

> [!abstract] In one breath
> **Web scraping** is a program doing what you do in a browser: request a page, read the HTML, copy out the bits you need, and save them as data.
> Every scraper is the same four-step pipeline (fetch → parse → extract → store), wrapped in rules for being a good guest on someone else's server.

## The story

The [[_Job Board|Job Board]] needs realistic jobs to show, search and analyse, and you don't want to type 100 of them by hand.
The **Fake Python** sandbox (<https://realpython.github.io/fake-jobs/>) is a page of 100 fake job cards built for scraping practice.
Copy-pasting them breaks on the 3rd card. A script in `scripts/scrape/` does it in under a second and can do it again tomorrow.

That script is the **running example** for this whole topic: each note adds one piece, until it collects every job politely, survives errors, follows pages, handles a JavaScript page, and writes `jobs.csv` and `jobs.jsonl`.

## The picture

```mermaid
flowchart TB
  R{"robots.txt<br/>allows it?"} -->|"yes"| F["1 · Fetch<br/>httpx GET"]
  R -->|"no"| STOP(["Stop"])
  F --> P["2 · Parse<br/>HTML → tree"]
  P --> E["3 · Extract<br/>CSS selectors → fields"]
  E --> S["4 · Store<br/>CSV / JSON Lines"]
  E -->|"next page link"| F
  F -.->|"429 / 503"| W["wait, retry"] -.-> F
```
*The pipeline: check permission, fetch, parse, extract, store, and loop back for the next page. Failures loop through a wait.*[^1][^2]

## How it works

### 1. The four steps, and the tool for each

| Step | Question it answers | Tool here | Note |
|---|---|---|---|
| Fetch | "Give me the bytes at this URL" | **httpx** (HTTP client) | [[Web Scraping Fetching with httpx]] |
| Parse | "Turn those bytes into a tree" | **Beautiful Soup** or **selectolax** | [[Web Scraping Parsing HTML]] |
| Extract | "Which nodes hold the title, company…?" | **CSS selectors** | [[Web Scraping CSS Selectors]] |
| Store | "Save it so other code can use it" | `csv`, `json` (stdlib) | [[Web Scraping Storing Results]] |

A **parser** reads HTML text and builds a tree of elements. A **selector** is a pattern like `h2.title` that picks nodes from that tree.

### 2. The wrapper: being a good guest

Your script runs on someone else's server. Four habits keep it welcome:
- **Ask first:** read `/robots.txt`, the site's machine-readable crawl rules. See [[Web Scraping Politeness and Legality]].
- **Go slow:** one request at a time per host, with a pause between them.
- **Back off:** when the server says "too many requests" (429), wait and retry. See [[Web Scraping Retries and Backoff]].
- **Say who you are:** a `User-Agent` header naming your bot.

RFC 9309, the robots.txt standard, says its rules "are not a form of access authorization". They are a request you choose to honour, which is why the habits matter.[^2]

### 3. The two harder cases

| Case | What you see | Note |
|---|---|---|
| Many pages | a "Next" link, or `?page=2` | [[Web Scraping Pagination]] |
| JavaScript-built page | the HTML from httpx has no data, the browser shows it | [[Web Scraping Dynamic Pages with Playwright]] |

### 4. The first question: is there an API?

Scraping HTML is the fallback. If the site offers an **API** (an endpoint that returns data as JSON on purpose), use it: it is stable, structured and allowed. See [[Web Scraping Use an API Instead]].

**In the job board:** the sandbox has no API, and its host has no robots.txt (it answers 404, which RFC 9309 treats as "no rules"). So scraping its HTML is the right tool here.[^2][^3]

## The running example, in one screen

The finished entry point, `scripts/scrape/fake_jobs.py`. Every line is explained in a later note.
```python
with make_client() as client:                         # httpx Client: UA header, timeouts, pooling
    robots = load_robots(client, START_URL)           # RFC 9309 rules for this host
    if not allowed(robots, START_URL):
        raise SystemExit("robots.txt says no")
    html = get_with_retry(client, START_URL).text     # retries 429/5xx with backoff
jobs = dedupe(parse_listing(html, base_url=START_URL))  # Beautiful Soup + CSS selectors
write_csv(jobs, OUT / "jobs.csv")                     # for spreadsheets and pandas
write_jsonl(jobs, OUT / "jobs.jsonl")                 # for the DB seeding step
# → saved 100 jobs; first: ScrapedJob(title='Senior Python Developer', company_name='Payne, Roberts and Davis', …)
```

## Where it lives in the job board

```text
job-board/scripts/scrape/        # Python tooling, kept outside the TS build
├─ pyproject.toml                # uv project: httpx, beautifulsoup4, lxml, selectolax, playwright
├─ fake_jobs.py                  # entry point: `uv run python fake_jobs.py`
├─ fixture_site.py               # local practice site: pages, a JS page, 429s
├─ fixtures/fake-jobs.html       # saved copy of the sandbox listing
├─ scrape/                       # the package, one module per step
│  ├─ models.py   http.py   parse.py   polite.py
│  └─ retry.py   paginate.py   dynamic.py   details.py   store.py
└─ data/                         # output: jobs.csv, jobs.jsonl (git-ignored)
```
`scripts/scrape/` is the folder the [[_Job Board|Job Board]] spec reserves for scraping and pandas analysis. Python lives apart from the TypeScript apps so neither build has to know about the other.

> [!ai] Added context, not from a source
> **Why `fixture_site.py`?** The sandbox is one static page. To practise pagination, a JavaScript page and rate limiting without hammering anyone, this topic serves the same 100 cards from a tiny local server (`/jobs?page=N`, `/api/jobs`, `/app`, and a `--flaky` mode that returns 429). It's test infrastructure written for these notes, not part of any library.
> **uv** (Python package manager, *no topic yet*) runs everything: `uv add httpx beautifulsoup4 lxml selectolax playwright`.

## Use it when / skip it when

| Scrape when | Don't scrape when |
|---|---|
| the data is public and there's no API | an official API or export exists |
| you need it once, or on a slow schedule | the site's terms forbid it, or it's behind a login you don't own |
| a few hundred pages, politely | you'd need to dodge blocks or CAPTCHAs to get it |

## Check yourself

> [!question]- What are the four steps of every scraper?
> Fetch (HTTP GET), parse (HTML → tree), extract (selectors → fields), store (CSV/JSON).

> [!question]- Does robots.txt *authorize* you to fetch a page?
> No. RFC 9309 says its rules "are not a form of access authorization". It's the owner's request about crawling, and it doesn't override terms of service or the law.

> [!question]- Why check for an API before writing a scraper?
> An API returns structured data on purpose and rarely changes shape. HTML is built for humans and breaks your selectors on every redesign.

> [!ai] Verified (2026-11-29, Python 3.14.10, httpx 0.29.0, beautifulsoup4 4.15.0, lxml 6.2.0)
> The entry point ran against the live sandbox and printed the line shown (100 jobs). The robots.txt 404 on `realpython.github.io` was observed with a real request. `mypy --strict` and `pyright` pass on the whole `scrape/` package.

## Related

[[_Web Scraping|Web Scraping]] · [[Web Scraping Fetching with httpx]] · [[Web Scraping Use an API Instead]] · [[_Job Board|Job Board]] · [[_Web Platform|Web Platform]] · [[_pandas|pandas]]

[^1]: [[src 2026-11-29 web-scraping docs]]: httpx quickstart; Beautiful Soup (Making the soup, CSS selectors)
[^2]: [[src 2026-11-29 web-scraping docs]]: RFC 9309 §1, §2.3.1.3
[^3]: [[src 2026-11-29 web-scraping docs]]: Fake Python sandbox (robots.txt → 404)

> [!lesson-nav] Web Scraping · 1 of 10
> [[_Web Scraping|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Fetching with httpx|Next → Fetching with httpx]]
