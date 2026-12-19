---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python Threads Processes and Interpreters

> [!abstract] Four feeds arrive at once. Decide whether the bottleneck is waiting, CPU work or sharing state.[^1]

## The pattern

An executor schedules calls and returns futures representing eventual results. Threads share process memory. Processes isolate memory. InterpreterPoolExecutor runs isolated interpreters in threads, each with its own interpreter state.[^1]

## Run it

Save `threads_processes_and_interpreters.py` beside `pyproject.toml`. Predict the output, then run `uv run python threads_processes_and_interpreters.py`.

```python
from concurrent.futures import ThreadPoolExecutor, as_completed
def clean(value: str) -> str:
    return value.strip().casefold()
if __name__ == "__main__":  # safe entry for spawned processes
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = [pool.submit(clean, v) for v in [" API ", "QA"]]
        print(sorted(f.result() for f in as_completed(jobs)))
```

The sorted output is api and qa. Completion order is unconstrained. result re-raises a worker exception. The context waits for executor shutdown.[^1]

## Change one thing #level/mid

Replace ThreadPoolExecutor in both places with ProcessPoolExecutor, then InterpreterPoolExecutor. Run from the saved file. Keep functions importable and values serializable. Compare startup plus total elapsed time over a real batch.

## Where it breaks #level/senior

Threads suit blocking I/O. For CPU-bound Python under the ordinary GIL, evaluate processes or isolated interpreters against serialization costs. Avoid a worker waiting on another future in an exhausted pool. Protect compound shared updates even on a free-threaded build.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why sort the result?
> Completion order depends on scheduling.

> [!question]- Would submitting a closure make the same portable example?
> Process and isolated interpreter boundaries require serializable calls. Prefer a module-level function.

## Related

[[Python Async with asyncio]] · [[Python Queues and Dependency Graphs]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — concurrent.futures executors, pickle and threading.

> [!lesson-nav] Python · 39 of 54
> [[Python Subprocesses and Exit Codes|← Previous]] · [[_Python|Topic map]] · [[Python Async Queues and Backpressure|Next → Async Queues and Backpressure]]
