---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-scraping docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [Playwright, Playwright for Python, JavaScript-rendered pages, headless browser]
tags: [web-scraping, python, playwright, javascript]
---

# Web Scraping Dynamic Pages with Playwright

> [!abstract] In one breath
> Some pages arrive as an empty shell and build their content with JavaScript, so httpx sees nothing. **Playwright** (1.65.2) drives a real, headless browser: open the page, **wait for the element you need**, then take `page.content()` and parse it as usual.
> Before reaching for it, check the browser's Network tab: the page usually got its data from a JSON endpoint you can call directly.

## The story

The practice site's `/app` page shows 10 job cards in the browser. Your httpx scraper finds **0**. The HTML it received holds only `<p class="loading">Loading…</p>` and a `<script>`.
The cards are added 0.8 s later by JavaScript calling `/api/jobs`. To see them, something has to run that JavaScript: a browser.

## The picture

```mermaid
sequenceDiagram
  participant S as dynamic.py
  participant B as Headless Chromium
  participant W as practice site
  S->>B: page.goto("/app")
  B->>W: GET /app
  W-->>B: shell HTML + script
  Note over S,B: httpx would stop here: 0 cards
  B->>W: fetch("/api/jobs?page=1") (the page's JS)
  W-->>B: JSON
  B->>B: JS renders .card elements
  S->>B: locator(".card").first.wait_for()
  B-->>S: visible
  S->>B: page.content()
  B-->>S: rendered HTML → Beautiful Soup
```
*Playwright's job ends at `page.content()`. From there it's the same parser and selectors as every other page.*[^1][^2]

## How it works

### 1. Is the page dynamic? Test, don't guess
Fetch it with httpx and count what your selector finds:
```python
raw = client.get("http://127.0.0.1:8765/app").text
len(BeautifulSoup(raw, "lxml").select(".card"))       # 0, and .loading says "Loading…"
```
0 here but cards in the browser means JavaScript builds them. (DevTools shows the live DOM, so it can't tell you this.)

### 2. Install and first script
```bash
uv add playwright
uv run playwright install chromium     # downloads the browser build matching this Playwright version
```
Playwright has a **sync** and an **async** API, and runs headless by default.[^1] The sync API fits a script like ours:
```python
from playwright.sync_api import sync_playwright

with sync_playwright() as p:               # starts the Playwright driver
    browser = p.chromium.launch()          # headless Chromium; headless=False to watch it
    page = browser.new_page()
    page.goto("https://playwright.dev")
    print(page.title())
    browser.close()
```

### 3. Wait for the thing you need
Playwright **auto-waits** before actions like `click()` (visible, stable, enabled…).[^3] Reading HTML isn't an action, so you wait explicitly for the element that proves the data is there:
```python
page.locator(".card").first.wait_for()   # default state "visible", default timeout 30 s
```
Don't wait with `time.sleep(2)` (too slow or too short) or `wait_until="networkidle"`, which the docs mark **DISCOURAGED**.[^4]

> [!warning] Locators are strict
> An action on a locator that matches several elements "will throw an exception". That's why it's `.first.wait_for()`, not `page.locator(".card").wait_for()` with 10 cards on the page.[^5]

### 4. The job board's dynamic scraper
**In the job board** (`scripts/scrape/scrape/dynamic.py`: the only module that starts a browser, so the rest stays fast and simple)
```python
def render_html(url: str, wait_for: str, channel: str | None = None) -> str:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=channel)    # channel="chrome" = the installed Chrome
        context = browser.new_context(user_agent=USER_AGENT)  # same identity as our httpx client
        page = context.new_page()
        page.route("**/*.{png,jpg,jpeg,gif,woff2}", lambda route: route.abort())  # skip images/fonts
        page.goto(url)
        page.locator(wait_for).first.wait_for()
        html = page.content()                            # the rendered DOM, doctype included
        browser.close()
        return html

def scrape_app(url: str, channel: str | None = None) -> list[ScrapedJob]:
    soup = BeautifulSoup(render_html(url, wait_for=".card", channel=channel), "lxml")
    return [
        ScrapedJob(
            title=text_of(card, "h2.title"),
            company_name=text_of(card, "h3.company"),
            location=text_of(card, "p.location"),
            posted_at=text_of(card, "time"),
            source_url=url,                              # the JS app has no per-job links
        )
        for card in soup.select("#ResultsContainer .card")
    ]
# → playwright cards: 10  ScrapedJob(title='Senior Python Developer', company_name='Payne, Roberts and Davis', …)
```
`page.route(...)` + `route.abort()` blocks requests you don't need, which makes pages load faster and costs the site less.[^6]

### 5. Better: catch the JSON the page fetched
The page called `/api/jobs` to get its data. Playwright can hand you that response directly:[^7]
```python
with page.expect_response("**/api/jobs*") as response_info:   # start listening BEFORE navigating
    page.goto(url)
data = response_info.value.json()          # {'jobs': [10 dicts], 'next': '/api/jobs?page=2'}
```
Now you know the endpoint, and you can drop the browser and call it with httpx (see [[Web Scraping Use an API Instead]] and the `crawl_api` loop in [[Web Scraping Pagination]]).

## Use it when / skip it when

| Use Playwright when | Skip it when |
|---|---|
| content only exists after JS runs, and there's no usable JSON endpoint | httpx already gets the data (most server-rendered sites) |
| you must click, scroll or log in to reach the data | you found the JSON endpoint: call it with httpx |
| you need a screenshot of what users see | you need thousands of pages fast: a browser per page is heavy |

## Gotchas

> [!warning] `Locator.all()` doesn't wait
> It "immediately returns whatever is present in the page", so on a page still loading it returns too few. Wait for the first element (or a count) before calling it.[^5]

> [!warning] Browser downloads can fail
> `playwright install` pulls browser builds from Playwright's CDN. If that's blocked, `launch(channel="chrome")` uses the Chrome already on the machine ("Available channels are `chrome`, `msedge`, …"). Branded Chrome uses the new headless mode, so behaviour can differ slightly from the default headless shell.[^8]

> [!warning] Linux needs `libatomic.so.1` since 1.65
> Playwright for Python 1.65 bundles Node.js 26, which needs `libatomic.so.1`. Slim Docker images (`python:*-slim`) may need `libatomic1` installed first.[^9]

## Check yourself

> [!question]- How do you prove a page is JavaScript-rendered?
> Fetch it with httpx and run your selector: 0 matches there, but visible in the browser, means JS builds it.

> [!question]- Why `page.locator(".card").first.wait_for()` and not `time.sleep(2)`?
> It returns as soon as the card is visible (fast when the page is fast) and fails clearly after 30 s. A sleep is either wasted time or too short.

> [!question]- You found the page's JSON call with `expect_response`. What next?
> Call that endpoint directly with httpx and drop the browser: faster, lighter, structured data.

> [!ai] Verified (2026-11-29, playwright 1.65.2, Google Chrome via `channel="chrome"`, Python 3.14.10)
> `dynamic.py` passes `mypy --strict` and `pyright`. Against the local practice site: httpx saw 0 cards and "Loading…"; `scrape_app` returned 10 jobs; `capture_api` returned 10 jobs and `next: /api/jobs?page=2`. `page.locator(".card").wait_for()` without `.first` really raised "strict mode violation: locator(".card") resolved to 10 elements". The first script ran against playwright.dev.
> `playwright install chromium` failed here (the CDN answered 403 for this location), so the runs used the installed Chrome. The code with `channel=None` uses Playwright's own Chromium, which wasn't runnable on this machine.

## Related

[[Web Scraping CSS Selectors]] · [[Web Scraping Use an API Instead]] · [[Web Scraping Pagination]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 web-scraping docs]]: Playwright library-python (Installation, Usage, First script)
[^2]: [[src 2026-11-29 web-scraping docs]]: Playwright api/class-page (`Page.content`)
[^3]: [[src 2026-11-29 web-scraping docs]]: Playwright actionability (Auto-waiting)
[^4]: [[src 2026-11-29 web-scraping docs]]: Playwright api/params (`wait-for-selector-state`, `input-timeout`, `networkidle` DISCOURAGED)
[^5]: [[src 2026-11-29 web-scraping docs]]: Playwright locators (Strictness), api/class-locator (`Locator.all`, `Locator.waitFor`)
[^6]: [[src 2026-11-29 web-scraping docs]]: Playwright network (Abort requests)
[^7]: [[src 2026-11-29 web-scraping docs]]: Playwright network (Network events, `expect_response`)
[^8]: [[src 2026-11-29 web-scraping docs]]: Playwright browsers (Google Chrome & Microsoft Edge)
[^9]: [[src 2026-11-29 web-scraping docs]]: Playwright release notes 1.65 (Announcements)

> [!lesson-nav] Web Scraping · 8 of 10
> [[Web Scraping Pagination|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Use an API Instead|Next → Use an API Instead]]
