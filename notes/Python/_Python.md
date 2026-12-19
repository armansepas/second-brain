---
type: map
status: draft
sources: ["[[src 2026-12-16 python libraries]]", "[[src 2026-12-16 python and uv]]", "[[src 2026-11-30 python docs]]"]
created: 2026-11-30
updated: 2026-12-16
verified:
review_after: 2027-05-30
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
aliases: [Python, Python map]
levels: [junior, mid, senior]
tags: [python, enriched]
---

# Python

> [!abstract] Start with a blank terminal
> Build a listing, turn a feed into a typed scraper, then serve jobs from an API. The December path uses Python 3.15.3 and uv 0.13.16. See [[Python What Is New]] for the upgrade and the older lessons’ recorded baselines.

## Start here

1. **First session** · [[Python Setup with uv]] → [[Python First File and REPL]] → [[Python Values and Input]]. Can you run a saved file and explain why adding text gives 22?
2. **Control flow** · [[Python Decisions and Indentation]] → [[Python Loops and Lists]] → [[Python Slicing and Unpacking]] → [[Python Dictionaries and Missing Values]] → [[Python Functions from Scratch]] → [[Python Tracebacks and Debugging]] → [[Python First Importable Module]]. Skip a blank vacancy and diagnose a bad count without discarding the rest.
3. **Language** · Follow the original sequence below. After built-ins, try [[Python Unicode and Encodings]] → [[Python Regular Expressions]] → [[Python Decimal Money]].
4. **Algorithms** · [[Python Sorting and Ranking]] → [[Python Heaps and Binary Search]] → [[Python Queues and Dependency Graphs]]. Can you make ties repeatable and detect a dependency cycle?
5. **Extension points** · [[Python Enums and Exhaustive Matching]] → [[Python Dispatch and Class Hooks]]. Add a state and a new feed without weakening existing checks.

```mermaid
flowchart LR
 A["Python Setup with uv"] --> B["Python First File and REPL"] --> C["Python Values and Input"]
 C --> D["Python Decisions and Indentation"] --> E["Python Loops and Lists"]
 E --> H["Python Slicing and Unpacking"] --> I["Python Dictionaries and Missing Values"]
 I --> J["Python Functions from Scratch"] --> F["Python Tracebacks and Debugging"]
 F --> K["Python First Importable Module"] --> G["Python Overview"]
 class A,B,C,D,E,F,G,H,I,J,K internal-link
```
*Run each example before following the next link.*

## Coverage

2026-12-16 · [[Python What Is New]] · [[src 2026-12-16 python and uv]] · The 15 original chapters retain their November measurements and add diagnostic exercises.

## The running example

You own `scripts/scrape/` in the [[_Job Board|Job Board]] monorepo: the Python package that [[_Web Scraping|Web Scraping]] fills with a crawler and [[_pandas|pandas]] analyses.
This topic builds its core, `scripts/scrape/src/scrape/`: the `Job` dataclass, `clean()` turning raw scraped dicts like `{"salary": "€50k–70k", "tags": "python, django ,Python"}` into typed records, `@retry`, a `JobSource` protocol, generator pipelines, error groups, an async fetcher, a CLI, and the tests. Each note adds one module.

## The journey

```mermaid
flowchart LR
  subgraph why["Why"]
    A["Python Overview"]
  end
  subgraph core["How the language works"]
    B["Python Objects Names and Mutability"] --> C["Python Built-in Types and Comprehensions"] --> D["Python Functions Closures and Decorators"]
  end
  subgraph oop["Your own types"]
    E["Python Classes and Dunder Methods"] --> F["Python Dataclasses and Protocols"]
  end
  subgraph flow["Control flow"]
    G["Python Iterators and Generators"] --> H["Python Exceptions and Context Managers"]
  end
  subgraph scale["Bigger programs"]
    I["Python Modules Packages and Imports"] --> J["Python Type Hints and Type Checkers"] --> K["Python Async with asyncio"]
  end
  subgraph tools["Toolbox"]
    L["Python Standard Library Highlights"] --> M["Python Projects with uv"] --> N["Python Testing with pytest"]
  end
  subgraph now["What's new"]
    O["Python 3.14 and 3.15 Changes"]
  end
  A --> B
  D --> E
  F --> G
  H --> I
  K --> L
  N --> O
  class A,B,C,D,E,F,G,H,I,J,K,L,M,N,O internal-link
```
*Click a box to open that note. Read left to right; the first four are the foundation everything else stands on.*

## Original scraper sequence

| # | Note | You'll learn | The scraper package gets… |
|---|---|---|---|
| 1 | [[Python Overview]] | what Python is, bytecode and the VM, versions, GIL vs free-threaded, setup | the plan and the folder layout |
| 2 | [[Python Objects Names and Mutability]] | identity/type/value, names vs objects, `is` vs `==`, copies, mutable defaults, hashable | the rule that `clean()` never edits its input |
| 3 | [[Python Built-in Types and Comprehensions]] | numbers, `str`/`bytes`, list/tuple/dict/set/`frozendict`, truthiness, comprehensions (incl. 3.15 unpacking), `match` | `parse_salary`, `split_tags` |
| 4 | [[Python Functions Closures and Decorators]] | parameters, LEGB, `nonlocal`, closures, decorators, `functools.wraps`, `cache` | `decorators.py` (`@timed`, `@retry`), `counters.py` |
| 5 | [[Python Classes and Dunder Methods]] | classes, `self`, attribute lookup, dunders, `__eq__`/`__hash__`, inheritance, MRO, descriptors | `salary.py` (`SalaryRange`) |
| 6 | [[Python Dataclasses and Protocols]] | `@dataclass` options, `default_factory`, `__post_init__`, Protocol vs ABC | the `Job` dataclass, `sources.py` (`JobSource`) |
| 7 | [[Python Iterators and Generators]] | the iterator protocol, generators, pipelines, `itertools` | `jsonl.py`, `pipeline.py` |
| 8 | [[Python Exceptions and Context Managers]] | try/except/else/finally, custom errors, `raise from`, `ExceptionGroup`, `with`, `contextlib` | `errors.py`, `load.py`, `files.py` |
| 9 | [[Python Modules Packages and Imports]] | modules as objects, `sys.path`, packages, `__main__`, circular imports, 3.15 `lazy import` | `__main__.py` (`python -m scrape`) |
| 10 | [[Python Type Hints and Type Checkers]] | annotations, generics, `TypedDict`, narrowing, lazy annotations, mypy vs pyright | `typed.py` (`RawJob`) |
| 11 | [[Python Async with asyncio]] | coroutines, the event loop, `TaskGroup`, semaphores, timeouts, `to_thread` | `fetch.py` |
| 12 | [[Python Standard Library Highlights]] | which stdlib module for which job, argparse, `Counter`, profiling | `cli.py` (`scrape stats`) |
| 13 | [[Python Projects with uv]] | `uv init`, `pyproject.toml`, `uv.lock`, `uv run`, scripts, tools | `pyproject.toml`, `uv.lock` |
| 14 | [[Python Testing with pytest]] | discovery, `assert`, parametrize, fixtures, `tmp_path`, `monkeypatch`, config | `tests/` |
| 15 | [[Python 3.14 and 3.15 Changes]] | t-strings, lazy imports, free-threading and JIT status, what's deprecated | `report_html.py` (t-strings) |

> [!note] `src/scrape/` here, `scrape/` in Web Scraping
> uv 0.12+ makes a `src/` layout by default, so this topic uses `scripts/scrape/src/scrape/`. The [[_Web Scraping|Web Scraping]] notes show the flat `scripts/scrape/scrape/`. Same package, same imports; see [[Python Projects with uv]].

## Build the importer and API

- **Store data** · [[Python Paths and Atomic Files]] → [[Python CSV and JSON Lines]] → [[Python Dates and Time Zones]] → [[Python SQLite Transactions]]. Preserve a quoted comma and distinguish two repeated local times.
- **Run reliably** · [[Python Subprocesses and Exit Codes]] → [[Python Threads Processes and Interpreters]] → [[Python Async Queues and Backpressure]] → [[Python Logging and Diagnostics]]. Bound queued work and explain what happens when a worker fails.
- **Ship a package** · [[Python Ruff and Type Checks]] → [[Python pytest Isolation]] → [[Python Wheels and Publishing]] → [[Python uv Workspaces]]. Run a wheel from a clean environment and prove the fixture cannot leak.
- **Collect feeds** · [[Python Requests and HTTP Status]] → [[Python HTTPX Clients and Transports]] → [[Python Beautiful Soup Selectors]]. Test bad HTTP responses and missing links without network access.
- **Operate the pipeline** · [[Python Typer Commands]] → [[Python Rich Terminal Reports]] → [[Python NumPy Arrays and Broadcasting]] → [[Python pandas Join Checks]] → [[Python Redis Cache Expiry]]. Reject an accidental many-to-many join and explain a stale cache fill.

Then follow [[_Pydantic|Pydantic]] → [[_SQLAlchemy|SQLAlchemy]] → [[_FastAPI|FastAPI]]. Build the multi-agent support service in [[FastAPI RAG Local Lab]] with [[_LangChain|LangChain]] and [[_LangGraph|LangGraph]]. The original [[FastAPI Local Lab|Job Board]] is a separate reference. See [[src 2026-12-16 python libraries]] for dependency versions.

## Practice

| Kind | Note | Trains |
|---|---|---|
| Interview | [[_Python Interview\|Python interview bank]] | 120 questions, easy → expert |

Start with [[Python Interview - First Programs#Easy|the opening questions]]. After the exercises try [[Python Interview - Files and Failures#Medium|a debugging round]]. Finish with [[Python Interview - Data Pipelines#Expert|the design review]].

## November tool versions

| Tool | Role | Topic |
|---|---|---|
| CPython 3.15.2 (and 3.15.2t) | the interpreter | here |
| uv 0.13.10 | Python installs, projects, lockfile, running | here ([[Python Projects with uv]]) |
| pytest 9.2.0 | tests | here ([[Python Testing with pytest]]) |
| mypy 2.4.1, pyright 1.1.414 | static type checkers | here ([[Python Type Hints and Type Checkers]]) |
| ty | another type checker, only mentioned | *no topic yet* |
| httpx, Beautiful Soup, Playwright | HTTP and parsing | [[_Web Scraping\|Web Scraping]] |
| pandas | tables | [[_pandas\|pandas]] |

## Related topics

- [[_Programming Fundamentals|Programming Fundamentals]]: the language-independent ideas (values, scope, recursion) under this topic
- [[_Web Scraping|Web Scraping]] and [[_pandas|pandas]]: the two topics built on this one
- [[_JavaScript|JavaScript]] and [[_Go|Go]]: the same ideas in other languages (closures, iterators, async, packages)
- [[_TypeScript|TypeScript]]: compare gradual typing with mypy/pyright
- [[_Git|Git]]: versioning the project

## Not covered yet

- `concurrent.interpreters` (3.14 subinterpreters), `threading` and `multiprocessing` in depth, writing free-threading-safe code
- Descriptors, metaclasses and `__init_subclass__` beyond the basics
- C extensions, the stable ABI (`abi3t` in 3.15), Cython
- The 3.14 remote debugger interface
- Pre-commit hooks for Python
- The 3.16 changes (in alpha as of 2026-11)

Source: [[src 2026-11-30 python docs]]

> [!lesson-nav] Python
> [[Go Testing and Tooling|← Previous]] · [[index|All topics]] · [[Python Setup with uv|Next → Setup with uv]]
