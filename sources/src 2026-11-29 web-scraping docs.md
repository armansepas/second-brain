---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Web Scraping docs, httpx docs, Beautiful Soup docs, selectolax docs, Playwright Python docs, RFC 9309]
tags: [web-scraping, python, http]
---

# Web Scraping docs

## Origin

Fetched 2026-11-29. One bundle of official docs for the Web Scraping topic.

| Part | Where from | Version at capture |
|---|---|---|
| **httpx** | `encode/httpx` repo, `master`, raw markdown: `quickstart`, `advanced/clients`, `advanced/timeouts`, `advanced/transports`, `advanced/resource-limits`, `advanced/event-hooks`, `async`, `exceptions`, `api`, `CHANGELOG.md`. Site: https://www.python-httpx.org | `httpx` **0.29.0** (PyPI, 2026-11-26). Repo head `e347fb5e93` (2026-11-26); last commit touching `docs/` `ca097c96f9` (2025-12-10) |
| **Beautiful Soup** | `doc/index.rst` and `CHANGELOG` from the 4.15.0 sdist on PyPI (Launchpad git refused the fetch). Site: https://www.crummy.com/software/BeautifulSoup/bs4/doc/ | `beautifulsoup4` **4.15.0** (2026-06-07); the doc says "This document covers Beautiful Soup version 4.15.0". `soupsieve` 4.1.3 installed with it |
| **selectolax** | `rushter/selectolax` repo, `master` tarball: `README.md`, `CHANGES.md`, `docs/index.rst`, `docs/examples.rst`, `docs/lexbor.rst` | `selectolax` **1.0.2** (PyPI, 2026-10-22). Repo head `1a774549af` (2026-11-10) |
| **Playwright for Python** | `microsoft/playwright` repo, `main`, `docs/src/`: `library-python`, `intro-python`, `locators`, `network`, `actionability`, `navigations`, `browsers`, `release-notes-python`, `api/class-page`, `api/class-locator`, `api/class-response`, `api/class-route`, `api/class-browsercontext`, `api/params`. Site: https://playwright.dev/python/ | `playwright` **1.65.2** (PyPI, 2026-11-14). Repo head `a804c19356` (2026-11-27) |
| **RFC 9309** Robots Exclusion Protocol | https://www.rfc-editor.org/rfc/rfc9309.txt. Authors M. Koster, G. Illyes, H. Zeller, L. Sassman (Google LLC), September 2022 | Standards Track, final |
| Supporting: **RFC 9110** (HTTP Semantics, Retry-After, idempotent methods), **RFC 6585** (429 Too Many Requests) | rfc-editor.org `.txt` | final |
| Supporting: **Python 3.14 stdlib docs** `urllib.robotparser`, `csv`, `json` | `python/cpython` branch `3.14`, `Doc/library/*.rst` | Python 3.14 (runtime used for checks: 3.14.10) |
| Supporting: **Fake Python** scraping sandbox | https://realpython.github.io/fake-jobs/ (listing + one detail page saved). `robots.txt` on that host answers **404** | page `last-modified: Mon, 12 Apr 2021` |

- **Raw copy:** `raw/2026-11-29 web-scraping-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

httpx sends the requests: use one `Client` for pooling and shared config; it has a 5 s default timeout, doesn't follow redirects unless asked, and its transport only retries connection failures.
Beautiful Soup and selectolax turn HTML into a tree you query with CSS selectors; Playwright drives a real browser for pages built by JavaScript.
RFC 9309 defines robots.txt: groups by user-agent, longest-match rules, 4xx means "no rules", 5xx or unreachable means "disallow all", caching up to 24 h. It is not access authorization.

## Key quotes

### httpx
- "If you do anything more than experimentation, one-off scripts, or prototypes, then you should use a `Client` instance." (advanced/clients)
- "a `Client` instance uses HTTP connection pooling. This means that when you make several requests to the same host, the `Client` will reuse the underlying TCP connection" (advanced/clients)
- "HTTPX is careful to enforce timeouts everywhere by default. The default behavior is to raise a `TimeoutException` after 5 seconds of network inactivity." (advanced/timeouts)
- "There are four different types of timeouts that may occur. These are **connect**, **read**, **write**, and **pool** timeouts." (advanced/timeouts)
- "By default, HTTPX will **not** follow redirects for all HTTP methods, although this can be explicitly enabled." (quickstart)
- "The `HTTPStatusError` class is raised by `response.raise_for_status()` on responses which are not a 2xx success code." (quickstart)
- "There is also a base class `HTTPError` that includes both of these categories" (quickstart, Exceptions)
- "Requests will be retried the given number of times in case an `httpx.ConnectError` or an `httpx.ConnectTimeout` occurs … If you need other forms of retry behaviors, such as handling read/write errors or reacting to `503 Service Unavailable`, consider general-purpose tools such as tenacity." (advanced/transports)
- "`max_connections`, maximum number of allowable connections … (Default 100)"; "`max_keepalive_connections` … (Defaults 20)" (advanced/resource-limits)
- "Event hooks must always be set as a **list of callables**" (advanced/event-hooks)
- "To make asynchronous requests, you'll need an `AsyncClient`." (async)
- "## 0.29.0 (26 November, 2026) · Minimum supported Python version is now 3.10 · Expose `FunctionAuth` from the public API." (CHANGELOG)

### Beautiful Soup
- Parser table: `html.parser` "Batteries included · Decent speed" vs "Not as fast as lxml, less lenient than html5lib"; `lxml` "Very fast" with "External C dependency"; `html5lib` "Parses pages the same way a web browser does" but "Very slow". (Installing a parser)
- "If you can, I recommend you install and use lxml for speed." (Installing a parser)
- "Note that if a document is invalid, different parsers will generate different Beautiful Soup trees for it." (Installing a parser)
- "`BeautifulSoup` and `Tag` objects support CSS selectors through their `.css` property. The actual selector implementation is handled by the Soup Sieve package" (CSS selectors)
- "There's also a method called `select_one()`, which finds only the first tag that matches a selector" (CSS selectors)
- "If CSS selectors are all you need, you should skip Beautiful Soup altogether and parse the document with `lxml`: it's a lot faster." (CSS selectors)
- "You can tell Beautiful Soup to strip whitespace from the beginning and end of each bit of text" → `soup.get_text("|", strip=True)` (get_text)
- "The most common multi-valued attribute is `class` (that is, a tag can have more than one CSS class)." … "By default, Beautiful Soup stores the value(s) of a multi-valued attribute as a list" (Multi-valued attributes)
- "This is the last Beautiful Soup release to officially support Python 3.7." (CHANGELOG 4.15.0)

### selectolax
- "A fast HTML5 parser with CSS selectors, written in Cython, using the Lexbor engine." (README)
- Benchmark (README, "top 754 domains"): "Beautiful Soup (html.parser) 61.02 sec. · lxml / Beautiful Soup (lxml) 9.09 sec. · selectolax (Lexbor) 2.39 sec."
- "The main change is that the Modest backend is no longer available." (CHANGES 1.0.0)
- `tree.css_first('h1#title').text()`, `.attributes`, `tree.css('.post')` (README examples); `p:lexbor-contains("awesome" i)` for case-insensitive text match (README)

### Playwright for Python
- "Playwright supports two variations of the API: synchronous and asynchronous." (library-python)
- "By default, Playwright runs the browsers in headless mode." (library-python)
- "Playwright performs a range of actionability checks on the elements before making actions … It auto-waits for all the relevant checks to pass" (actionability)
- "Locators are strict. This means that all operations on locators that imply some target DOM element will throw an exception if more than one element matches." (locators)
- "If you absolutely must use CSS or XPath locators, you can use `page.locator`" (locators)
- "`Locator.all` does not wait for elements to match the locator, and instead immediately returns whatever is present in the page." (api/class-locator)
- "`'networkidle'` - **DISCOURAGED** … Don't use this method for testing, rely on web assertions to assess readiness instead." (api/params)
- `wait-for-selector-state`: "Defaults to `'visible'`." · `timeout`: "Defaults to `30000` (30 seconds)." (api/params)
- `Page.content`: "Gets the full HTML contents of the page, including the doctype." (api/class-page)
- "You can abort requests using `Page.route` and `Route.abort`." → `page.route("**/*.{png,jpg,jpeg}", lambda route: route.abort())` (network)
- `with page.expect_response("**/api/fetch_data") as response_info: …` (network, Network events)
- "Playwright can operate against the branded Google Chrome and Microsoft Edge browsers available on the machine … Available channels are `chrome`, `msedge`, …" (browsers)
- "Playwright for Python now bundles Node.js 26 … On Linux, Node.js 26 requires `libatomic.so.1`." (release notes 1.65)

### RFC 9309 (robots.txt)
- "These rules are not a form of access authorization." (§1)
- "Crawlers MUST use case-insensitive matching to find the group that matches the product token" … "If no matching group exists, crawlers MUST obey the group with a user-agent line with the "*" value" (§2.2.1)
- "The most specific match found MUST be used. The most specific match is the match that has the most octets." … "If an "allow" rule and a "disallow" rule are equivalent, then the "allow" rule SHOULD be used." (§2.2.2)
- `*` "Designates 0 or more instances of any character", `$` "Designates the end of the match pattern" (§2.2.3)
- "Crawlers MAY interpret other records that are not part of the robots.txt protocol -- for example, "Sitemaps"" (§2.2.4) — `Crawl-delay` is not defined by the RFC.
- "The rules MUST be accessible in a file named "/robots.txt" (all lowercase) in the top-level path of the service." (§2.3)
- "If a server status code indicates that the robots.txt file is unavailable to the crawler, then the crawler MAY access any resources on the server." (§2.3.1.3, 400–499)
- "If the robots.txt file is unreachable due to server or network errors … the crawler MUST assume complete disallow." (§2.3.1.4, 500–599)
- "Crawlers SHOULD NOT use the cached version for more than 24 hours, unless the robots.txt file is unreachable." (§2.4)
- "The parsing limit MUST be at least 500 kibibytes [KiB]." (§2.5)

### HTTP RFCs
- "The 429 status code indicates that the user has sent too many requests in a given amount of time ("rate limiting")." … "MAY include a Retry-After header" (RFC 6585 §4)
- "The Retry-After field value can be either an HTTP-date or a number of seconds to delay after receiving the response." (RFC 9110 §10.2.3)
- "Idempotent methods are distinguished because the request can be repeated automatically if a communication failure occurs" (RFC 9110 §9.2.2)

### Python 3.14 stdlib
- `RobotFileParser`: "answers questions about whether or not a particular user agent can fetch a URL on the website that published the robots.txt file. For more details on the structure of robots.txt files, see RFC 9309." · `crawl_delay(useragent)` "Returns the value of the `Crawl-delay` parameter" (urllib.robotparser)
- "If `newline=''` is not specified, newlines embedded inside quoted fields will not be interpreted correctly" (csv, footnote 1)
- `ensure_ascii`: "If `True` (the default), the output is guaranteed to have all incoming non-ASCII and non-printable characters escaped." (json)

## Notes created

[[_Web Scraping|Web Scraping]] (entry) · [[Web Scraping Overview]] · [[Web Scraping Fetching with httpx]] · [[Web Scraping Parsing HTML]] · [[Web Scraping CSS Selectors]] · [[Web Scraping Politeness and Legality]] · [[Web Scraping Retries and Backoff]] · [[Web Scraping Pagination]] · [[Web Scraping Dynamic Pages with Playwright]] · [[Web Scraping Use an API Instead]] · [[Web Scraping Storing Results]]

## Not captured yet (still on the sites)

httpx: HTTP/2, proxies, SSL, streaming downloads · Beautiful Soup: tree navigation and modification, encodings (`UnicodeDammit`) · selectolax: node editing, `template_fragments()` · Playwright: auth state reuse, tracing, codegen, `APIRequestContext` · Soup Sieve's full selector list · sitemaps protocol
