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
aliases: [Python iterator, Python generator, yield, yield from, generator expression, iterator protocol, itertools]
tags: [enriched, python, iterators, generators]
---

# Python Iterators and Generators

> [!abstract] In one breath
> An **iterator** hands out items one at a time through `next()` and signals the end with `StopIteration`; every `for` loop runs on this protocol. A **generator** is a function with `yield` that becomes an iterator, pausing between items, so you can stream a huge file through several steps without ever holding it all in memory.

## The story

The scraper's `data/raw/jobs.jsonl` has four lines today; after a few months of nightly runs it has 400,000.
Reading it with `f.readlines()` and building a list of dicts, then a list of `Job`s, then a filtered list, holds three copies in memory.
You want a **pipeline**: read one line → clean it → keep it if remote → hand it on, then the next line. Generators give you exactly that.

## The picture

```mermaid
sequenceDiagram
  participant L as for job in jobs
  participant R as remote_only()
  participant C as clean_all()
  participant F as read_jsonl()
  participant D as jobs.jsonl
  L->>R: next()
  R->>C: next()
  C->>F: next()
  F->>D: read one line
  F-->>C: yield dict
  C-->>R: yield Job
  R-->>L: yield Job (if remote)
  Note over L,D: one item travels the whole chain, then the next is pulled
  L->>R: next()
  R-->>L: StopIteration (file done) → loop ends
```
*The consumer pulls; each step asks the one before it for exactly one item. Nothing runs until the loop asks.*[^1]

## How it works

### 1. Iterable vs iterator
An **iterable** is anything `iter()` can turn into an iterator: lists, dicts, strings, files, your classes with `__iter__`.[^2]
An **iterator** is the stream itself: `__next__` returns the next item or raises `StopIteration`, and its `__iter__` returns itself.[^2]

| | Iterable (`list`, `dict`, `str`) | Iterator (generator, file, `iter(list)`) |
|---|---|---|
| Gives you | a **fresh** iterator per `iter()` call | itself |
| Loop it twice | works twice | second loop is empty |
| `len()`, indexing | usually yes | no |
| Memory | holds all items | one item at a time |

**Pattern:** what `for x in obj:` really does
```python
it = iter(obj)                 # ask the iterable for an iterator (TypeError if it can't)
while True:
    try:
        x = next(it)           # same as it.__next__()
    except StopIteration:      # the iterator is exhausted
        break
    print("got", x)            # the loop body
```
The `for` statement evaluates its expression once, creates an iterator for it, and assigns each item to the target.[^3]

### 2. Generators: resumable functions
Any function containing `yield` is a **generator function**. Calling it runs *nothing*; it returns a generator object that supports the iterator protocol.[^1]
At each `yield` the function's state is suspended with its local variables preserved; the next `next()` resumes it right after the `yield`.[^1]

**Pattern** (real output on 3.15.2: the prints interleave)
```python
def noisy():
    for i in range(3):
        print("  producing", i)
        yield i                  # hand i to the caller and pause here

g = noisy()                      # nothing printed: the body hasn't started
for v in g:
    print("  consumed", v)
#   producing 0 / consumed 0 / producing 1 / consumed 1 / producing 2 / consumed 2
```

**In the job board** (`scripts/scrape/src/scrape/jsonl.py`: the only code that knows the file format)
```python
import json
from collections.abc import Iterator
from pathlib import Path

def read_jsonl(path: Path) -> Iterator[dict[str, str]]:
    """Yield one dict per non-blank line; the file stays open only while you iterate."""
    with path.open(encoding="utf-8") as f:
        for line in f:                  # a file object is itself an iterator of lines
            if line.strip():
                yield json.loads(line)  # pause; resume on the next next()
```
The `with` block stays open while the generator is paused, and closes when it finishes or is closed. [[Web Scraping Storing Results]] writes this same file; [[pandas Reading and Writing Data]] reads it whole when you want a table instead of a stream.

### 3. A pipeline of generators
Each step takes an iterable and returns an iterator, so steps snap together like Unix pipes.

**In the job board** (`scripts/scrape/src/scrape/pipeline.py`: the lazy steps between the file and the database)
```python
def read_many(paths: Iterable[Path]) -> Iterator[dict[str, str]]:
    for path in paths:
        yield from read_jsonl(path)        # pass every item of the inner generator straight through

def clean_all(rows: Iterable[dict[str, str]], errors: list[CleanError]) -> Iterator[Job]:
    for row in rows:
        try:
            yield clean(row)               # clean() is from clean.py
        except CleanError as e:            # one bad row shouldn't stop the stream
            errors.append(e)

def remote_only(jobs: Iterable[Job]) -> Iterator[Job]:
    return (job for job in jobs if job.remote)   # generator expression: lazy too
```
```python
errors: list[CleanError] = []
jobs = remote_only(clean_all(read_many([path, path]), errors))
errors                         # [] : nothing has run yet, so no errors either
[j.title for j in jobs]        # ['Senior Python Developer', 'Senior Python Developer']
[str(e) for e in errors]       # ["salary: cannot clean 'lots'", "salary: cannot clean 'lots'"]
```
(Real output: the file is read twice to show `yield from`; one of four rows per pass is remote, and the deliberately bad fourth row lands in `errors`.)

`yield from <iterable>` passes the inner iterable's values directly to the caller (plus anything sent or thrown in).[^4] It replaces `for x in inner: yield x`.

### 4. Generator expressions vs list comprehensions
Same syntax, different brackets. A **list comprehension** `[…]` builds the whole list now; a **generator expression** `(…)` returns an iterator that computes values as needed, which works even on infinite streams.[^5]

```python
titles = [r["title"] for r in read_jsonl(path)]   # list: all titles in memory
titles = (r["title"] for r in read_jsonl(path))   # <generator object <genexpr> at 0x…>
sum(x * x for x in nums)                          # a lone argument needs no extra parentheses
```
Comprehension syntax itself (and 3.15's new `[*xs for xs in …]`) is in [[Python Built-in Types and Comprehensions]].

### 5. `itertools`: ready-made iterator tools
| Tool | Does | In the job board |
|---|---|---|
| `islice(it, n)` | first *n* items, lazily (no negative indexes) | peek at the first 2 rows: `islice(read_jsonl(path), 2)` |
| `batched(it, n)` | tuples of *n*, last one shorter (`strict=True` raises instead) | insert into the DB 500 rows at a time |
| `groupby(it, key)` | runs of consecutive equal keys | jobs per seniority, **after sorting by it** |
| `chain(a, b)` | one stream from several | the same as `read_many` above |
[^6]

Real output:
```python
from itertools import batched, groupby
from operator import attrgetter
for batch in batched(cleaned, 2):
    print("insert", [j.title for j in batch])
# insert ['Senior Python Developer', 'Energy engineer']
# insert ['Legal executive']
for sen, group in groupby(sorted(cleaned, key=lambda j: j.seniority or ""), key=attrgetter("seniority")):
    print(sen, [j.title for j in group])
# lead ['Legal executive'] / mid ['Energy engineer'] / senior ['Senior Python Developer']
```
For real aggregations over many rows, [[pandas GroupBy and Aggregation]] is the better tool; `groupby` is for streams.

## Gotchas

> [!warning] Iterators are one-pass
> After `next(rows)` and `sum(1 for _ in rows)`, `list(rows)` is `[]` and `next(rows)` raises `StopIteration` (real output). An exhausted iterator just looks like an empty container. If you need two passes, make a list or call `read_jsonl()` again.[^2]

> [!warning] `groupby` only groups neighbours
> It starts a new group every time the key changes, like Unix `uniq`, unlike SQL `GROUP BY`. Sort by the same key first.[^6]

> [!warning] Abandoned generators clean up late
> If you stop early (`islice(…, 2)`), the generator stays paused with its file open until it's closed or garbage-collected; then `close()` runs pending `finally` blocks.[^7] Call `gen.close()` or wrap it in `contextlib.closing` when the timing matters (see [[Python Exceptions and Context Managers]]).

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Queues and Dependency Graphs]]
> Counting a one-shot iterator with `sum(1 for _ in rows)` exhausts it. A subsequent export sees zero jobs.
>
> Count while exporting. Materialize only when the input fits memory and a second pass is necessary.

## Check yourself

> [!question]- What does calling `read_jsonl(path)` do before you loop over it?
> Nothing except create a generator object. The file isn't even opened until the first `next()`.

> [!question]- Why is `errors` still empty right after building the `jobs` pipeline?
> Every step is lazy; no row has been cleaned until something iterates `jobs`.

> [!question]- You loop over a generator twice; the second loop prints nothing. Why, and what are two fixes?
> Generators are iterators, so they're exhausted after one pass. Store `list(gen)` if it fits in memory, or call the generator function again for a fresh one.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `jsonl.py` and `pipeline.py` pass `mypy --strict` and `pyright` (0 errors). The desugared loop, the interleaved `noisy()` output, the exhaustion (`3`, `[]`, `StopIteration`), the pipeline results and `errors`, `batched`, `groupby`, `islice` and the `<genexpr>` repr were printed by `uv run python` on 3.15.2 against the 4-line `data/raw/jobs.jsonl`. A generator with `try/finally` printed its cleanup on `close()`.

## Related

← [[Python Dataclasses and Protocols]] · → [[Python Exceptions and Context Managers]] · [[Python Async with asyncio]] (async generators) · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: howto/functional.rst, "Generators"
[^2]: [[src 2026-11-30 python docs]]: howto/functional.rst, "Iterators"; glossary.rst, "iterable" and "iterator"
[^3]: [[src 2026-11-30 python docs]]: reference/compound_stmts.rst, "The for statement"
[^4]: [[src 2026-11-30 python docs]]: reference/expressions.rst, "Yield expressions"
[^5]: [[src 2026-11-30 python docs]]: howto/functional.rst, "Generator expressions and list comprehensions"
[^6]: [[src 2026-11-30 python docs]]: library/itertools.rst, `islice`, `batched`, `groupby`, `chain`
[^7]: [[src 2026-11-30 python docs]]: reference/expressions.rst, "Yield expressions" (finalization calls `close()`); builtins/stdtypes.rst, `generator.close()`

> [!lesson-nav] Python · 20 of 54
> [[Python Dataclasses and Protocols|← Previous]] · [[_Python|Topic map]] · [[Python Exceptions and Context Managers|Next → Exceptions and Context Managers]]
