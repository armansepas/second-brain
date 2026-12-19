---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-scraping docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [retry, exponential backoff, jitter, Retry-After, 429 Too Many Requests]
tags: [web-scraping, http, reliability, httpx]
---

# Web Scraping Retries and Backoff

> [!abstract] In one breath
> Some failures are temporary: a timeout, a `503`, a `429 Too Many Requests`. Retry those, waiting **longer each time** (exponential backoff, with random jitter), and when the server sends **`Retry-After`**, wait exactly that long.
> Never retry a `404`: it will be just as missing in 10 seconds.

## The story

The job-board crawl of 10 pages dies on page 3 with `429 Too Many Requests`. Rerun, and it dies on page 6. The data is fine, the server is just busy, or asking you to slow down.
Retrying instantly makes it worse: you hit a struggling server harder. Retrying after a growing, slightly random pause gives it room to recover.

## The picture

```mermaid
flowchart TD
  G["client.get(url)"] --> X{"what happened?"}
  X -->|"2xx"| OK(["return response"])
  X -->|"4xx except 429"| FAIL(["raise now:<br/>retrying won't help"])
  X -->|"429 / 5xx"| RA{"Retry-After<br/>header?"}
  X -->|"timeout / network error"| BO["sleep backoff(attempt)"]
  RA -->|"yes"| SRA["sleep what the<br/>server asked"]
  RA -->|"no"| BO
  SRA --> N{"attempts left?"}
  BO --> N
  N -->|"yes"| G
  N -->|"no"| FAIL2(["raise the last error"])
```
*Sort the failure first: client mistakes fail fast, "try later" answers wait and loop.*[^1][^2]

## How it works

### 1. Which failures to retry
| Failure | Retry? | Why |
|---|---|---|
| `httpx.TimeoutException`, `httpx.NetworkError` | yes | the request never got a real answer |
| `429 Too Many Requests` | yes, after `Retry-After` | the server is rate limiting you[^2] |
| `500`, `502`, `503`, `504` | yes | server-side trouble, often brief |
| `404`, `410`, `400`, `401`, `403` | **no** | the answer won't change by asking again |

Only retry **idempotent** requests (repeating them has the same effect as once): GET is. RFC 9110 says idempotent requests "can be repeated automatically if a communication failure occurs".[^3]

### 2. What httpx gives you (and doesn't)
`httpx.HTTPTransport(retries=2)` retries only `ConnectError` and `ConnectTimeout`. For read errors or a `503`, the httpx docs point to tenacity (a retry library, *no topic yet*).[^1]
The job board keeps transport retries for flaky connections, and adds a 30-line helper for the rest. That's small enough that a dependency isn't worth it.

### 3. Exponential backoff with full jitter
**Exponential backoff:** wait `base · 2^attempt` (0.5 s, 1 s, 2 s, 4 s…), capped. **Jitter:** pick a random wait between 0 and that number, so many clients that failed together don't all retry at the same instant.

```python
def backoff(attempt: int, base: float = 0.5, cap: float = 30.0) -> float:
    return random.uniform(0, min(cap, base * 2**attempt))   # attempt 0..6 → caps 0.5,1,2,4,8,16,30
```

### 4. `Retry-After`: the server's own instruction
`Retry-After` is "either an HTTP-date or a number of seconds", e.g. `Retry-After: 120` or `Retry-After: Fri, 31 Dec 1999 23:59:59 GMT`.[^4] Parse both:
```python
def retry_after_seconds(response: httpx.Response) -> float | None:
    value = response.headers.get("Retry-After")
    if value is None:
        return None
    if value.isdigit():
        return float(value)                                     # "120" → 120.0
    try:
        when = parsedate_to_datetime(value)                     # stdlib email.utils parses HTTP-dates
    except (TypeError, ValueError):
        return None
    return max(0.0, (when - datetime.now(timezone.utc)).total_seconds())  # a past date → 0
```

### 5. The retry loop
**In the job board** (`scripts/scrape/scrape/retry.py`: every GET in the scraper goes through here, so the policy lives in one place)
```python
RETRY_STATUSES = {429, 500, 502, 503, 504}

def get_with_retry(client: httpx.Client, url: str, max_attempts: int = 5) -> httpx.Response:
    for attempt in range(max_attempts):
        try:
            response = client.get(url)
        except (httpx.TimeoutException, httpx.NetworkError):
            if attempt == max_attempts - 1:
                raise                                           # out of attempts: let it surface
            time.sleep(backoff(attempt))
            continue
        if response.status_code not in RETRY_STATUSES or attempt == max_attempts - 1:
            return response.raise_for_status()                  # success, a final 4xx, or give up
        delay = retry_after_seconds(response)                   # the server's instruction wins
        time.sleep(delay if delay is not None else backoff(attempt))
    raise AssertionError("unreachable")                         # the loop always returns or raises
```
**Real run** against the practice site in `--flaky` mode (every 3rd `/jobs` request → `429`, `Retry-After: 1`), counting statuses with an httpx event hook:
```text
100 jobs   statuses seen: {200: 11, 429: 5}    ← 10 pages + robots.txt; five 429s, all recovered
```

## Use it when / skip it when

| Write your own helper when | Use tenacity when |
|---|---|
| one call site, simple policy | many functions need different retry policies |
| you want zero dependencies | you want decorators, async support, stop/wait combinators |

## Gotchas

> [!warning] Retries multiply your traffic
> 5 attempts × 100 pages = up to 500 requests. Keep `max_attempts` small, keep the throttle running between pages, and stop the whole crawl if most requests are failing.

> [!warning] A 404 page with status 200
> Some sites answer "Job not found" with status `200`. No status check catches that; the parser does, by raising when a required selector matches nothing (see [[Web Scraping Parsing HTML]]).

## Check yourself

> [!question]- Why add jitter to backoff?
> So many clients that failed at the same moment don't all retry at the same moment and knock the server over again.

> [!question]- A response is `429` with `Retry-After: 30`. What does the helper do?
> Sleeps 30 s (the header wins over backoff), then retries, if attempts remain.

> [!question]- Why does `get_with_retry` only do GET?
> GET is idempotent: repeating it has no extra effect. Retrying a POST could create a duplicate application.

> [!ai] Verified (2026-11-29, httpx 0.29.0, Python 3.14.10)
> `retry.py` passes `mypy --strict` and `pyright`. Real output: `retry_after_seconds` gives `120.0` for `"120"` and `0.0` for the 1999 date; the flaky crawl recovered from five 429s; `get_with_retry` on a missing page raised `HTTPStatusError` with status 404 on the first attempt.
> The full-jitter formula is a common industry pattern, not from the sources.

## Related

[[Web Scraping Fetching with httpx]] · [[Web Scraping Politeness and Legality]] · [[Web Scraping Pagination]]

[^1]: [[src 2026-11-29 web-scraping docs]]: httpx advanced/transports (retries), exceptions
[^2]: [[src 2026-11-29 web-scraping docs]]: RFC 6585 §4 (429 Too Many Requests)
[^3]: [[src 2026-11-29 web-scraping docs]]: RFC 9110 §9.2.2 (Idempotent Methods)
[^4]: [[src 2026-11-29 web-scraping docs]]: RFC 9110 §10.2.3 (Retry-After)

> [!lesson-nav] Web Scraping · 6 of 10
> [[Web Scraping Politeness and Legality|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Pagination|Next → Pagination]]
