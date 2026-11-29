---
type: map
status: draft
sources: ["[[src 2026-11-30 python docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Python, Python map]
tags: [python]
---

# Python

> [!abstract] What this topic is
> How modern Python really works (CPython 3.15.2, 2026-11): objects and names, built-in types, functions and closures, classes and the data model, iterators, exceptions, imports, type hints, asyncio, plus the tools around it (uv 0.13.10, pytest 9.2.0, mypy 2.4.1, pyright 1.1.414).
> By the end you can read any Python code and predict what it does, and build, type-check and test the job board's scraper package from scratch.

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

## Reading order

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

## Practice

*Coming next: a scenario and a capstone for this topic.*

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Tools in this topic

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
- `enum` in depth, `functools.singledispatch`, `operator`
- Packaging and publishing to PyPI (`uv build`, `uv publish`), workspaces
- C extensions, the stable ABI (`abi3t` in 3.15), Cython
- Debugging with `pdb` and the 3.14 remote debugger interface
- Linting and formatting (Ruff), pre-commit hooks for Python
- The 3.16 changes (in alpha as of 2026-11)

Source: [[src 2026-11-30 python docs]]
