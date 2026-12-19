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
aliases: [httpx, httpx Client, AsyncClient, User-Agent]
tags: [web-scraping, python, http, httpx]
---

# Web Scraping Fetching with httpx

> [!abstract] In one breath
> **httpx** is a Python HTTP client: it sends the GET and hands back status, headers and body. For scraping, make **one `httpx.Client`** per run with your User-Agent, explicit timeouts and `follow_redirects=True`, and call `raise_for_status()` before you parse (httpx 0.29.0, 2026-11).

## The story

The first job-board script was `httpx.get(url).text` in a loop. Three things went wrong:
- It opened a **new connection for every request**, slow for you and wasteful for the server.
- A redirect came back as a `301` with an empty body, and the parser happily found zero jobs.
- An error page (`503`) got parsed as if it were jobs.

A configured `Client` plus `raise_for_status()` fixes all three.

## The picture

```mermaid
sequenceDiagram
  participant S as fake_jobs.py
  participant C as httpx.Client (pool)
  participant W as realpython.github.io
  S->>C: client.get("/fake-jobs/")
  C->>W: GET + User-Agent (new TCP + TLS)
  W-->>C: 200 OK, HTML
  C-->>S: Response
  S->>C: client.get("/fake-jobs/jobs/…-0.html")
  C->>W: GET (reuses the same connection)
  W-->>C: 200 OK
  Note over C,W: one handshake, many requests
```
*A `Client` keeps the connection open and reuses it for the next request to the same host.*[^1]

## How it works

### 1. One Client for the whole run
The top-level `httpx.get()` opens and closes a connection each time. A `Client` pools connections, and the docs say to use one for "anything more than experimentation, one-off scripts, or prototypes".[^1]

**Pattern**
```python
with httpx.Client(headers={...}, timeout=..., follow_redirects=True) as client:  # `with` closes the pool
    response = client.get(url)    # every request shares the config and the pool
```

**In the job board** (`scripts/scrape/scrape/http.py`: one place for "how we talk HTTP", imported by every step)
```python
USER_AGENT = "JobBoardPracticeBot/0.1 (+https://example.com/bot; learning project)"

def make_client(**overrides: Any) -> httpx.Client:   # Any: from typing
    return httpx.Client(
        headers={"User-Agent": USER_AGENT},          # say who you are; robots.txt groups match on this
        timeout=httpx.Timeout(10.0, connect=5.0),    # 10 s read/write/pool, 5 s to connect
        follow_redirects=True,                       # off by default in httpx
        transport=httpx.HTTPTransport(retries=2),    # retries ConnectError/ConnectTimeout only
        **overrides,                                 # e.g. event_hooks=… in tests
    )
```
Client-level headers merge with request-level ones, and `base_url=` can prefix every path.[^1]

### 2. Timeouts: four kinds, 5 s by default
httpx raises `TimeoutException` "after 5 seconds of network inactivity" by default. It has four separate timeouts: **connect** (open the socket), **read** (wait for the next chunk), **write** (send a chunk), and **pool** (wait for a free connection from the pool).[^2]

`httpx.Timeout(10.0, connect=5.0)` sets 10 s for all four, then overrides connect. Never pass `timeout=None` in a scraper: one stuck server would hang the run forever.

### 3. Redirects are off by default
"By default, HTTPX will **not** follow redirects." You get the `301` and `response.next_request` instead.[^3]
```python
httpx.get("http://github.com/").status_code                         # 301, body is not the page
httpx.get("http://github.com/", follow_redirects=True).history      # [<Response [301 Moved Permanently]>]
```

### 4. Check the status before you parse
`raise_for_status()` raises `HTTPStatusError` on anything that isn't 2xx, and returns the response otherwise, so it chains.[^3]
```python
def fetch_html(client: httpx.Client, url: str) -> str:
    response = client.get(url)
    response.raise_for_status()  # a 404/503 page must never reach the parser
    return response.text         # decoded with the charset from Content-Type
```

### 5. Which exception means what
```mermaid
flowchart TD
  HE["HTTPError"] --> RE["RequestError<br/>no usable response"]
  HE --> SE["HTTPStatusError<br/>got a 4xx/5xx"]
  RE --> TE["TransportError"]
  TE --> TO["TimeoutException<br/>Connect/Read/Write/PoolTimeout"]
  TE --> NE["NetworkError<br/>ConnectError, ReadError…"]
  RE --> TMR["TooManyRedirects"]
```
*Catch `HTTPError` for "anything went wrong", or split `RequestError` (network) from `HTTPStatusError` (server said no).*[^4]

This split drives retries: timeouts and 503s are worth retrying, a 404 is not. See [[Web Scraping Retries and Backoff]].

### 6. Async, for many pages at once
`httpx.AsyncClient` has the same API with `await`.[^5] Concurrency is where scrapers get rude, so put a **semaphore** (a counter that lets only N tasks in at once) around each request.

**In the job board** (`scripts/scrape/scrape/details.py`: fetches each job's detail page for its description)
```python
async def fetch_description(client: httpx.AsyncClient, gate: asyncio.Semaphore, url: str) -> str:
    async with gate:                         # at most N requests in flight to this host
        response = await client.get(url)
        response.raise_for_status()
        await asyncio.sleep(0.5)             # still polite: pause before releasing the slot
    node = BeautifulSoup(response.text, "lxml").select_one(".box .content p")
    return node.get_text(strip=True) if node else ""

async def fetch_descriptions(urls: list[str], concurrency: int = 2) -> list[str]:
    gate = asyncio.Semaphore(concurrency)
    async with httpx.AsyncClient(headers={"User-Agent": USER_AGENT}, timeout=10.0) as client:
        return await asyncio.gather(*(fetch_description(client, gate, u) for u in urls))  # keeps input order
# 4 detail pages, concurrency 2 → 4 descriptions in 1.8s
```
Sync `Client` vs `AsyncClient`: pick sync for one site at polite speed (simpler to read and debug). Async only wins when you fetch many hosts, or a site that explicitly allows parallel requests.

## Gotchas

> [!warning] `Limits` is not a rate limit
> `httpx.Limits(max_connections=100)` (the default) caps open **connections**, not requests per second. A tight loop on one connection can still send hundreds of requests a second. Throttle yourself: see [[Web Scraping Politeness and Legality]].[^6]

> [!warning] Transport `retries=` only covers connecting
> `HTTPTransport(retries=2)` retries `ConnectError` and `ConnectTimeout`. It does nothing for read timeouts or `503`. The docs point to tenacity (retry library, *no topic yet*) for those; this topic writes a small helper instead.[^7]

> [!tip] See every request with event hooks
> `httpx.Client(event_hooks={"response": [log]})` calls `log(response)` for each response. Hooks "must always be set as a list of callables". This topic uses one to count 429s in tests.[^8]

## Check yourself

> [!question]- Why does a scraper use `httpx.Client` instead of `httpx.get`?
> Connection pooling (reuses TCP/TLS per host) and shared config (User-Agent, timeouts, redirects) for every request.

> [!question]- You get 0 jobs and status 301. What's wrong?
> httpx doesn't follow redirects by default. Set `follow_redirects=True` on the client.

> [!question]- Which exception means "the server answered, but with an error"?
> `httpx.HTTPStatusError`, raised by `raise_for_status()`. Network failures are `httpx.RequestError`.

> [!ai] Verified (2026-11-29, httpx 0.29.0, httpcore 1.0.9, Python 3.14.10)
> `make_client`, `fetch_html` and `details.py` pass `mypy --strict` and `pyright`. Real runs: the 301 + `next_request` from `http://github.com/`, `httpx.Client().timeout` printing `Timeout(timeout=5.0)`, and the async fetch of 4 sandbox detail pages in 1.8 s.

## Related

[[Web Scraping Overview]] · [[Web Scraping Parsing HTML]] · [[Web Scraping Retries and Backoff]] · [[Web Scraping Politeness and Legality]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 web-scraping docs]]: httpx advanced/clients (Why use a Client?, Merging of configuration, base_url)
[^2]: [[src 2026-11-29 web-scraping docs]]: httpx advanced/timeouts
[^3]: [[src 2026-11-29 web-scraping docs]]: httpx quickstart (Redirection and History, Exceptions)
[^4]: [[src 2026-11-29 web-scraping docs]]: httpx exceptions (hierarchy)
[^5]: [[src 2026-11-29 web-scraping docs]]: httpx async
[^6]: [[src 2026-11-29 web-scraping docs]]: httpx advanced/resource-limits
[^7]: [[src 2026-11-29 web-scraping docs]]: httpx advanced/transports
[^8]: [[src 2026-11-29 web-scraping docs]]: httpx advanced/event-hooks

> [!lesson-nav] Web Scraping · 2 of 10
> [[Web Scraping Overview|← Previous]] · [[_Web Scraping|Topic map]] · [[Web Scraping Parsing HTML|Next → Parsing HTML]]
