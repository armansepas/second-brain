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
aliases: [robots.txt, RFC 9309, rate limiting, crawl delay, scraping legality, terms of service]
tags: [web-scraping, http, robots-txt, ethics]
---

# Web Scraping Politeness and Legality

> [!abstract] In one breath
> Before fetching, read the site's **robots.txt** (RFC 9309) and obey the group that matches your bot; while fetching, go **one request at a time with a pause**, and identify yourself.
> robots.txt is a courtesy protocol, "not a form of access authorization", so the site's **terms of service** and the law still decide what you may do with the data.

## The story

The job-board scraper works. Now picture it pointed at a small company's careers site, with no pause, in a loop. That's a few hundred requests a second from one IP: to the owner it looks like an attack, and their server pays for it.
The fix isn't clever code. It's asking (robots.txt), pacing (throttle) and being honest (User-Agent), plus knowing when not to scrape at all.

## The picture

```mermaid
flowchart TD
  A["GET /robots.txt<br/>with OUR User-Agent"] --> B{"status?"}
  B -->|"2xx"| C["parse rules<br/>(first 500 KiB)"]
  B -->|"4xx (404, 403…)"| D["unavailable:<br/>MAY crawl anything"]
  B -->|"5xx or network error"| E["unreachable:<br/>assume complete disallow"]
  C --> F{"can_fetch(url)?"}
  D --> G["fetch, throttled"]
  F -->|"yes"| G
  F -->|"no"| H(["skip URL"])
  E --> H
  G --> I["cache the rules<br/>≤ 24 h, then refetch"]
```
*RFC 9309's decision table: a missing file means "no rules", a broken server means "stay out".*[^1]

## How it works

### 1. What a robots.txt says
```text
User-agent: *              # a group: these rules apply to every bot without its own group
Disallow: /admin/          # don't fetch paths starting with /admin/
Allow: /admin/public/      # …except this, which is longer, so it wins
Crawl-delay: 1             # NOT in RFC 9309, but common; Python can read it
```
That's the job board's practice site (`fixture_site.py`). The rules the RFC defines:[^1][^2]

| Rule | RFC 9309 |
|---|---|
| Location | `/robots.txt`, all lowercase, at the top of the host, UTF-8 `text/plain` |
| Which group | match your **product token** (bot name) case-insensitively; else the `*` group; groups for the same name merge |
| Which rule | the **most specific match** (most characters) wins; a tie goes to `allow` |
| Wildcards | `*` = any characters, `$` = end of URL |
| No match | allowed. `/robots.txt` itself is always allowed |
| Caching | SHOULD NOT reuse a cached copy for more than **24 hours** |
| Size | parse at least **500 KiB** |
| Other lines | `Sitemap`, `Crawl-delay`… MAY be interpreted; they're outside the standard |

**Real output** of the rules above (`allowed()` for our bot):
```text
/jobs?page=1     → True
/admin/x         → False
/admin/public/y  → True     ← the longer Allow beat the shorter Disallow
```

### 2. Fetch it yourself, then let Python match
Python's `urllib.robotparser.RobotFileParser` "answers questions about whether or not a particular user agent can fetch a URL". Its `can_fetch()` and `crawl_delay()` are what we want.[^3]
Its own `read()` uses urllib (with urllib's User-Agent, not yours), so fetch with your httpx client and hand the lines to `parse()`.

**In the job board** (`scripts/scrape/scrape/polite.py`: everything about being a good guest, so the crawl code stays about crawling)
```python
DISALLOW_ALL = ["User-agent: *", "Disallow: /"]

def load_robots(client: httpx.Client, site: str) -> RobotFileParser:
    parts = urlsplit(site)
    rp = RobotFileParser()
    try:
        response = client.get(f"{parts.scheme}://{parts.netloc}/robots.txt")
    except httpx.TransportError:
        rp.parse(DISALLOW_ALL)                 # unreachable (network) → complete disallow
        return rp
    if response.status_code >= 500:
        rp.parse(DISALLOW_ALL)                 # unreachable (5xx) → complete disallow
    elif response.status_code >= 400:
        rp.parse([])                           # unavailable (4xx, even 401/403) → no rules
    else:
        rp.parse(response.text[: 500 * 1024].splitlines())  # parse the first 500 KiB
    rp.modified()                              # record fetch time; refetch after 24 h
    return rp

def allowed(rp: RobotFileParser, url: str) -> bool:
    return rp.can_fetch(USER_AGENT, url)       # matches our token against the groups
```
On the real sandbox host, `robots.txt` answers **404**, so `allowed()` is `True` for everything. With nothing listening (`127.0.0.1:9`), it's `False`.

### 3. Throttle: one request per interval
A **throttle** guarantees a minimum gap between requests to one host. Use the site's `Crawl-delay` when it sets one, else a default of about 1 s.

```python
class Throttle:
    def __init__(self, min_interval: float) -> None:
        self.min_interval = min_interval
        self._last = 0.0

    def wait(self) -> None:
        elapsed = time.monotonic() - self._last     # monotonic: immune to clock changes
        if elapsed < self.min_interval:
            time.sleep(self.min_interval - elapsed)
        self._last = time.monotonic()

throttle = Throttle(float(robots.crawl_delay(USER_AGENT) or 1))  # crawl_delay is typed str | None
```
The practice site's 10 pages take about **9 s** with `Crawl-delay: 1`: slow on purpose.

### 4. Identify yourself
RFC 9309 says the product token SHOULD be part of your `User-Agent` header.[^2] The job board's is `JobBoardPracticeBot/0.1 (+https://example.com/bot; learning project)`: a name robots.txt can target, a version, and where to learn more.

## Legality: what robots.txt doesn't decide

> [!ai] Added context, not from a source (not legal advice)
> None of this topic's sources cover law, and the rules differ by country. Treat these as questions to answer before scraping a real site, and ask a lawyer when money or personal data is involved:
> - **Terms of service.** Many sites forbid automated access in their ToS. Logging in usually means you agreed to them.
> - **Personal data.** Names, emails and profiles of real people are regulated in many places (for example the EU's GDPR) no matter how public they look.
> - **Copyright and databases.** Facts are usually free to use; copying a site's text, images or whole database can be a different matter.
> - **Access controls.** Getting around logins, paywalls, CAPTCHAs or IP blocks is the line where "scraping" starts to look like unauthorised access.
>
> The job board avoids all of this by scraping only the **Fake Python sandbox**, which exists for practice, and never real job sites.

## Gotchas

> [!warning] Python's `read()` treats 401/403 differently from the RFC
> In Python 3.14.10, `RobotFileParser.read()` maps 401/403 to "disallow all", while RFC 9309 says any 4xx means the crawler MAY access everything. Fetching with httpx and calling `parse()` yourself (as above) puts the decision in your hands. Here the code follows the RFC; being stricter is also a fine choice.

> [!warning] An empty parser denies everything
> `RobotFileParser().can_fetch(...)` returns `False` until `parse()` (or `read()`) has run. Forgetting to load the rules looks like "the whole site is disallowed".

> [!tip] Respect the owner's signal, not just the file
> A 429, a sudden wall of 403s or a CAPTCHA page means "you're too much". Slow down or stop; don't rotate IPs to push through.

## Check yourself

> [!question]- robots.txt returns 404. May you crawl?
> Yes: 4xx means "unavailable", and the crawler MAY access any resource. A 5xx or network error is the opposite: assume complete disallow.

> [!question]- `Disallow: /admin/` and `Allow: /admin/public/`. Is `/admin/public/a` allowed?
> Yes. The most specific (longest) match wins, and `/admin/public/` is longer.

> [!question]- The site's robots.txt allows everything. Is scraping it automatically fine?
> No. robots.txt is a crawling courtesy, "not a form of access authorization". ToS, personal-data and copyright rules still apply.

> [!ai] Verified (2026-11-29, Python 3.14.10 `urllib.robotparser`, httpx 0.29.0)
> `polite.py` passes `mypy --strict` and `pyright`. The three `allowed()` results, `crawl_delay` = 1, the 404 → allowed on `realpython.github.io`, the unreachable → disallowed case and the 9 s crawl of 10 pages are real runs against the local practice site and the sandbox.
> That 3.14.10's parser applies longest-match and `*`/`$` wildcards was tested directly. The 401/403 behaviour of `read()` was read from the 3.14.10 source (`Lib/urllib/robotparser.py`), not the docs. `crawl_delay` typed `str | None` comes from typeshed (mypy flagged it).

## Related

[[Web Scraping Overview]] · [[Web Scraping Retries and Backoff]] · [[Web Scraping Pagination]] · [[Web Scraping Use an API Instead]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 web-scraping docs]]: RFC 9309 §1, §2.2.2, §2.2.3, §2.2.4, §2.3, §2.3.1.3, §2.3.1.4, §2.4, §2.5
[^2]: [[src 2026-11-29 web-scraping docs]]: RFC 9309 §2.2.1 (user-agent line, product token)
[^3]: [[src 2026-11-29 web-scraping docs]]: Python 3.14 `urllib.robotparser`

> [!lesson-nav] Web Scraping · 5 of 10
> [[Web Scraping CSS Selectors|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Retries and Backoff|Next → Retries and Backoff]]
