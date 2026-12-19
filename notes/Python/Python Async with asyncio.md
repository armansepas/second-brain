---
type: concept
status: draft
sources: ["[[src 2026-11-30 python docs]]"]
created: 2026-11-30
updated: 2026-12-16
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [asyncio, async await, TaskGroup, coroutine, event loop]
tags: [enriched, python, asyncio, concurrency]
---

# Python Async with asyncio

> [!abstract] In one breath
> `async def` makes a **coroutine**, a function that can pause at each `await` so others run while it waits. `asyncio.run()` drives them on one thread. A `TaskGroup` runs many at once and waits for all of them. It's the right tool when the program mostly *waits* (network, disk), not when it computes.

## The story

The scraper has 100 job URLs to fetch detail pages for. Each request takes about 0.5 s, almost all of it waiting for the server.
One after another, that's 50 s of a CPU doing nothing. Fired all at once, the target site sees 100 hits in a second and blocks you.
You want **up to 5 requests in flight**, a timeout on each, and the whole batch to fail cleanly if one page errors.

## The picture

```mermaid
sequenceDiagram
  participant M as fetch_all (body)
  participant TG as TaskGroup
  participant A as task: job 1
  participant B as task: job 2
  participant L as event loop
  M->>TG: async with TaskGroup() as tg
  M->>TG: tg.create_task(one(url1)), tg.create_task(one(url2))
  TG->>L: schedule both tasks
  A->>L: await fetch_text(...) (pauses)
  L->>B: run job 2 while job 1 waits
  B->>L: await fetch_text(...) (pauses)
  L-->>A: response ready, resume
  L-->>B: response ready, resume
  TG-->>M: exit async with: all tasks finished
```
*One thread, one loop: a task runs until it hits `await`, then the loop runs another. The `async with` block does not end until every task in the group is done.*[^1][^2]

## How it works

### 1. Coroutines don't run until something drives them
**Pattern** (the docs' own example)
```python
import asyncio

async def main() -> None:
    print("hello")
    await asyncio.sleep(1)     # pause here; the loop is free to run other tasks
    print("world")

asyncio.run(main())            # creates the event loop, runs main(), closes the loop
```
**Coroutine:** a function that "can be entered, exited, and resumed at many different points".[^3] **Event loop:** the scheduler that resumes whichever coroutine is ready.

Calling `main()` alone only builds a coroutine object, it doesn't run anything: real output `<coroutine object fetch_text at 0x7f15492b3680>`.[^1] You need `asyncio.run()` (once, at the top) or `await` (inside another coroutine).

| To… | Use | Notes |
|---|---|---|
| start the program | `asyncio.run(main())` | "should ideally only be called once"[^4] |
| wait for one coroutine | `await coro()` | sequential: the next line waits |
| run many at once | `async with asyncio.TaskGroup() as tg: tg.create_task(...)` | the modern way[^1] |
| cap how many run | `asyncio.Semaphore(n)` + `async with sem:` | the preferred use is `async with`[^5] |
| give up after N s | `async with asyncio.timeout(n):` | raises `TimeoutError` outside the block[^6] |
| call blocking code | `await asyncio.to_thread(func, *args)` | runs it in a separate thread[^7] |

### 2. TaskGroup: run many, wait for all
"Task groups combine a task creation API with a convenient and reliable way to wait for all tasks in the group to finish."[^2]

**Pattern**
```python
async with asyncio.TaskGroup() as tg:
    t1 = tg.create_task(some_coro())
    t2 = tg.create_task(another_coro())
# here both are done: t1.result(), t2.result()
```

If one task fails, "the remaining tasks in the group are cancelled", and the errors come out together as an `ExceptionGroup`.[^2] (Exception groups and `except*`: see [[Python Exceptions and Context Managers]].)

### 3. Blocking code goes to a thread
The scraper uses `urllib` from the standard library, which **blocks**: while it waits, nothing else on the loop runs. `asyncio.to_thread` is "primarily intended to be used for executing IO-bound functions/methods that would otherwise block the event loop".[^7]

**In the job board** (`scripts/scrape/src/scrape/fetch.py`: the only module that knows about concurrency, so `parse` and `clean` stay plain functions)
```python
import asyncio
import urllib.request
from collections.abc import Iterable

async def fetch_text(url: str, timeout: float = 5.0) -> str:
    """urllib blocks, so run it in a worker thread; the event loop stays free."""
    def get() -> str:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            body: bytes = resp.read()
            return body.decode()
    return await asyncio.to_thread(get)
```
In the real scraper, use httpx's async client instead of `urllib` + threads; see [[Web Scraping Fetching with httpx]]. The shape of the code below stays the same.

### 4. The whole batch: limit, timeout, fail fast
**In the job board** (`scripts/scrape/src/scrape/fetch.py`, continued)
```python
async def fetch_all(urls: Iterable[str], limit: int = 5) -> dict[str, str]:
    """GET every url, at most `limit` at a time; fail fast if any fails."""
    sem = asyncio.Semaphore(limit)                 # politeness: cap requests in flight
    pages: dict[str, str] = {}

    async def one(url: str) -> None:
        async with sem:                            # wait for a free slot
            async with asyncio.timeout(10):        # the whole request, thread wait included
                pages[url] = await fetch_text(url)

    async with asyncio.TaskGroup() as tg:          # waits for all; cancels the rest on the first error
        for url in urls:
            tg.create_task(one(url))
    return pages
```
Real timings against a local test site where every page takes 0.5 s, for 10 URLs:

| Version | Time |
|---|---|
| `await fetch_text(u)` in a `for` loop | 5.0 s |
| `fetch_all(urls, limit=5)` | 1.0 s (two waves of 5) |
| `fetch_all(urls, limit=10)` | 0.5 s |

`pages[url] = ...` from many tasks is safe here: all tasks share one thread, and they only switch at `await`.

> [!tip] Why a semaphore and not "just fire them all"
> A **semaphore** is a counter of free slots: `async with sem` takes one and waits if none are left.[^5] It's the async version of the throttle in [[Web Scraping Politeness and Legality]].

### 5. Stop early with `TaskGroup.cancel()` (new in 3.15)
Sometimes you only need the first hit. `tg.cancel()` is "a non-exceptional, early exit of the task group's lifetime"; the group "will exit *without* `asyncio.CancelledError` being raised".[^2]

**Pattern** (real output: three lines, then the group exits after 0.2 s, not 0.9 s)
```python
async def worker(n: int, tg: asyncio.TaskGroup) -> None:
    await asyncio.sleep(n * 0.1)
    print("done", n)
    if n == 2:
        tg.cancel()                      # goal met: cancel every other task, no error

async def main() -> None:
    async with asyncio.TaskGroup() as tg:
        for n in range(10):
            tg.create_task(worker(n, tg))   # pass tg in so a child can stop the group
# done 0 / done 1 / done 2 / group exited cleanly after 0.2s
```

**In the job board** (`scripts/scrape/src/scrape/fetch.py`): "find any job page mentioning Python" stops the rest of the crawl.
```python
async def first_matching(urls: Iterable[str], needle: str) -> str | None:
    found: str | None = None

    async def check(url: str, tg: asyncio.TaskGroup) -> None:
        nonlocal found                                # rebinding the outer name: see the closures note
        if needle in await fetch_text(url):
            found = found or url
            tg.cancel()

    async with asyncio.TaskGroup() as tg:
        for url in urls:
            tg.create_task(check(url, tg))
    return found
```
Before 3.15 this needed "an extra task raising a custom exception which is then suppressed".[^8]

## TaskGroup vs gather

| | `TaskGroup` (3.11+) | `asyncio.gather(*aws)` |
|---|---|---|
| A task fails | cancels the others, raises an `ExceptionGroup`[^2] | raises the first error; the others keep running[^9] |
| Keeps tasks alive | yes, holds strong references | |
| Early stop | `tg.cancel()` (3.15) | |
| Use it for | new code | collecting results in order from older code |

The docs: "TaskGroup will, while gather will not, cancel the remaining scheduled tasks."[^9]

## Use it when / skip it when

| Use asyncio when | Skip it when |
|---|---|
| many network or disk waits (fetching 100 pages) | CPU-heavy work (parsing 1 GB, maths): it runs on one thread |
| the libraries you need have async versions (httpx) | one request per run: plain sync code is simpler |

> [!ai] Added context, not from a source
> For CPU-bound work, use processes (`concurrent.futures.ProcessPoolExecutor`) or a free-threaded build (see [[Python 3.14 and 3.15 Changes]]). asyncio gives *concurrency* (waiting overlaps), not *parallelism* (computing at the same time).

## Gotchas

> [!warning] A blocking call freezes every task
> `time.sleep(1)` inside a coroutine stops the whole loop. Real output: a task scheduled to print after 0.1 s printed `tick at 1.1s`. Use `await asyncio.sleep()`, an async library, or `asyncio.to_thread()`.[^7]

> [!warning] `except HTTPError` doesn't catch a TaskGroup failure
> The group wraps failures: real output `ExceptionGroup unhandled errors in a TaskGroup (1 sub-exception)`. Use `except* HTTPError:` to match inside the group.[^2]

> [!warning] Catch `TimeoutError` *outside* `asyncio.timeout`
> The context manager turns the cancellation into `TimeoutError` as it exits, "which means the `TimeoutError` can only be caught *outside* of the context manager".[^6]

> [!warning] Don't swallow `CancelledError`
> TaskGroup and `timeout` work by cancelling. "In case `asyncio.CancelledError` is explicitly caught, it should generally be propagated when clean-up is complete." Use `try/finally` for clean-up.[^10]

> [!warning] Bare `create_task` tasks can vanish
> "The event loop only keeps weak references to tasks", so an unreferenced task "may get garbage collected at any time". A TaskGroup keeps them for you.[^10]

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Queues and Dependency Graphs]]
> Creating a million tasks behind a ten-slot semaphore still allocates a million tasks. The semaphore bounds entry into a section.
>
> Feed a fixed worker group through a bounded queue. Await puts so the producer slows when the queue fills.

## Check yourself

> [!question]- You call `fetch_all(urls)` without `await` or `asyncio.run`. What happens?
> Nothing runs. You get a coroutine object back; when it's garbage-collected Python prints `RuntimeWarning: coroutine 'fetch_all' was never awaited` (real warning, shown here for a toy coroutine `f`).

> [!question]- Why does `fetch_all` with `limit=5` take 1.0 s for 10 pages of 0.5 s each?
> The semaphore lets 5 requests run at once: two waves of 0.5 s. With `limit=10`, one wave: 0.5 s.

> [!question]- One of 100 pages returns 500 inside a TaskGroup. What happens to the other 99?
> The ones still running are cancelled, and the group raises an `ExceptionGroup` containing the `HTTPError`. Catch it with `except* HTTPError`.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `fetch.py` passes `mypy --strict` and `pyright`. The timings (5.0 s / 1.0 s / 0.5 s), `first_matching` finding job 7, the `ExceptionGroup` message, `TaskGroup.cancel()` exiting after 0.2 s, `timed out after 0.2s` and `tick at 1.1s` are real outputs against a local `ThreadingHTTPServer` whose pages sleep 0.5 s.

## Related

[[Python Type Hints and Type Checkers]] · [[Python Standard Library Highlights]] · [[Python Exceptions and Context Managers]] (`async with`, exception groups) · [[Python Iterators and Generators]] · [[Web Scraping Fetching with httpx]] · [[JavaScript Promises and Async Await]] (the same model in JS) · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: library/asyncio-task.rst, "Coroutines"
[^2]: [[src 2026-11-30 python docs]]: library/asyncio-task.rst, "Task groups" (`TaskGroup`, `cancel`)
[^3]: [[src 2026-11-30 python docs]]: glossary.rst, "coroutine"
[^4]: [[src 2026-11-30 python docs]]: library/asyncio-runner.rst, `asyncio.run`
[^5]: [[src 2026-11-30 python docs]]: library/asyncio-sync.rst, `Semaphore`
[^6]: [[src 2026-11-30 python docs]]: library/asyncio-task.rst, "Timeouts"
[^7]: [[src 2026-11-30 python docs]]: library/asyncio-task.rst, "Running in threads" (`to_thread`)
[^8]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, asyncio
[^9]: [[src 2026-11-30 python docs]]: library/asyncio-task.rst, `gather` (note on TaskGroup)
[^10]: [[src 2026-11-30 python docs]]: library/asyncio-task.rst, "Task cancellation" and `create_task` (important box)

> [!lesson-nav] Python · 24 of 54
> [[Python Type Hints and Type Checkers|← Previous]] · [[_Python|Topic map]] · [[Python Standard Library Highlights|Next → Standard Library Highlights]]
