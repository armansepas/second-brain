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
aliases: [type hints, typing, mypy, pyright, TypedDict, annotationlib, Python generics]
tags: [enriched, python, typing, mypy, pyright]
---

# Python Type Hints and Type Checkers

> [!abstract] In one breath
> Type hints (`x: int`, `-> Job`) are notes for tools: **Python itself never checks them**. A type checker (mypy or pyright) reads them before you run anything and finds the `None + int` crash while you're still typing.

## The story

The cleaner in `scripts/scrape/` turns raw dicts into `Job` records. One night the admin page shows nothing: `midpoint()` crashed on a job with no salary, because `salary_min` was `None`.
The field was already typed `int | None`. Nobody ran a checker, so nobody was told. This note is about making that warning impossible to miss.

## The picture

```mermaid
flowchart LR
  SRC["your .py files<br/>with hints"] --> TC{"type checker<br/>mypy / pyright"}
  TC -->|"errors"| FIX["fix before running"]
  TC -->|"clean"| RUN["python runs the code"]
  SRC --> RUN
  RUN -.->|"hints are stored,<br/>never enforced"| ANN["__annotations__ /<br/>annotationlib"]
```
*Two separate paths: the checker reads hints statically; the interpreter runs the code and only stores hints for whoever asks.*[^1][^2]

## How it works

### 1. Annotations, and what the runtime does with them
**Pattern:** a hint after a name, `->` for the return type.
```python
def add(a: int, b: int) -> int:
    return a + b

print(add("5", "0"))   # prints 50: the runtime ignores the hints (real output)
```
The docs say it plainly: "The Python runtime does not enforce function and variable type annotations."[^1] They exist for type checkers, IDEs and linters.

> [!tip] Type checker
> A program that reads your code without running it and proves the types line up. Python has several; this topic uses **mypy** and **pyright**.

### 2. The everyday vocabulary
| You want to say | Write | Note |
|---|---|---|
| "a str, or nothing" | `str \| None` | same as `Optional[str]`[^3] |
| "one of these exact strings" | `Literal["EUR", "USD"]` | checked like an enum |
| "a list of jobs" | `list[Job]` | built-in types are generic |
| "anything I can loop over" | `Iterable[Job]` | from `collections.abc`, accepts lists, generators, sets |
| "a function taking str, returning bool" | `Callable[[str], bool]` | |
| "a name for a long type" | `type SalaryRange = tuple[...]` | the `type` statement, new in 3.12[^4] |

> [!warning] "Optional" is not "has a default"
> `Optional[X]` means `X | None`. "This is not the same concept as an optional argument, which is one that has a default."[^3] Prefer `X | None`: it says what it means.

### 3. Generics with type parameters
A **generic** function works for many types while keeping them linked: "whatever goes in comes out". Since 3.12 you write the type parameters in square brackets after the name.[^4]

**Pattern** (from the typing docs)
```python
def first[T](l: Sequence[T]) -> T:   # T is decided at each call site
    return l[0]
```

**In the job board** (`scripts/scrape/src/scrape/typed.py`: the small typing helpers every step shares)
```python
from collections.abc import Callable, Hashable, Iterable
from typing import Literal

type Currency = Literal["EUR", "USD", "GBP"]           # only these three strings
type SalaryRange = tuple[int | None, int | None, Currency | None]

def dedupe_by[T, K: Hashable](items: Iterable[T], key: Callable[[T], K]) -> list[T]:
    """Keep the first item for each key, in order."""
    seen: dict[K, T] = {}                               # K: Hashable, so it can be a dict key
    for item in items:
        seen.setdefault(key(item), item)
    return list(seen.values())
```
`K: Hashable` is a **bound**: K can be any type, as long as it's hashable. Calling `dedupe_by(jobs, key=lambda j: j.source_url)` makes both checkers infer `list[Job]` (real `reveal_type` output: mypy `"list[scrape.jobs.Job]"`, pyright `"list[Job]"`).

### 4. TypedDict: types for the raw dicts
`json.loads` returns `Any`, so a raw line is untyped. A **TypedDict** describes the keys a dict must have. At runtime it's still a plain `dict`: "This expectation is not checked at runtime but is only enforced by type checkers."[^5]

**In the job board** (`scripts/scrape/src/scrape/typed.py`, continued)
```python
from typing import NotRequired, TypedDict

class RawJob(TypedDict):
    """One line of data/raw/jobs.jsonl, before cleaning."""
    title: str
    company: str
    location: str
    posted: str
    url: str
    remote: NotRequired[str]       # the key may be missing
    seniority: NotRequired[str]
    salary: NotRequired[str]
    tags: NotRequired[str]
```
Python 3.15 adds `closed=True` (no extra keys allowed) and `extra_items=T` (extra keys allowed, values of type T).[^6] See the checker gap in the gotchas below.

### 5. Narrowing: how the `None` crash gets fixed
**Narrowing** means the checker shrinks a type after a test. After `if x is None: return`, it knows `x` is `int` below.

**In the job board** (`scripts/scrape/src/scrape/stats.py`)
```python
def midpoint(job: Job) -> float | None:
    if job.salary_min is None or job.salary_max is None:
        return None                       # below here both are int
    return (job.salary_min + job.salary_max) / 2
```
Without the `if`, both checkers reject the line. Real output:
```text
mypy:    error: Unsupported operand types for + ("int" and "None")  [operator]
pyright: error: Operator "+" not supported for types "int | None" and "int | None"
```
And at runtime, on the job with no salary: `TypeError: unsupported operand type(s) for +: 'NoneType' and 'NoneType'`. The checker found it first.

### 6. Escape hatches
| Tool | What it does at runtime | Use when |
|---|---|---|
| `cast(T, x)` | returns `x` unchanged, checks nothing[^7] | you know more than the checker |
| `assert_type(x, T)` | nothing; the checker errors if wrong[^7] | testing your types |
| `reveal_type(x)` | prints the runtime type; the checker prints its inferred type[^7] | debugging inference |
| `if TYPE_CHECKING:` | the block never runs (`False` at runtime)[^8] | imports used only in hints |

### 7. Annotations are lazy since 3.14
Annotations are no longer evaluated when the function is defined. They are "stored in special-purpose annotate functions and evaluated only when necessary".[^2] So a hint can name a class defined later, without quotes.

**Pattern:** read them with `annotationlib` (real output)
```python
from annotationlib import get_annotations, Format

def score(job: Job) -> float: ...          # Job isn't defined anywhere: still no error

get_annotations(score, format=Format.STRING)      # {'job': 'Job', 'return': 'float'}
get_annotations(score, format=Format.FORWARDREF)  # {'job': ForwardRef('Job', owner=...), 'return': <class 'float'>}
get_annotations(score)                            # NameError: name 'Job' is not defined
```
Code that reads hints at runtime (for example `dataclasses`, which builds `__init__` from them) relies on this. Your own code rarely needs to.

## mypy vs pyright

| | mypy 2.4.1 | pyright 1.1.414 |
|---|---|---|
| Unannotated functions | skipped by default ("dynamically typed")[^9] | checked by default[^10] |
| Missing return type | treated as `Any`[^10] | inferred from the `return`s[^10] |
| Strict mode | `--strict` turns on a set of extra checks[^11] | `"typeCheckingMode": "strict"` (default is `"standard"`)[^12] |
| Design | multi-pass, top to bottom[^10] | "lazy" evaluator built to back a language server (editor hovers, completions); "3x to 5x faster than mypy" on large code bases, per its own docs[^10] |
| PEP 728 `extra_items` (3.15) | not supported yet (real error below) | supported |

**The difference, on real code:**
```python
def salary_label():                      # no annotations at all
    lowest = 50_000
    return "from " + lowest // 1000 + "k"   # str + int: a bug
```
`mypy` (default) says `Success: no issues found`. `pyright` says `Operator "+" not supported for types "Literal['from ']" and "Literal[50]"`. `mypy --strict` instead complains `Function is missing a type annotation [no-untyped-def]`, which forces you to annotate it.

> [!tip] Pick one, run it in CI
> For the scraper: `uv run mypy --strict src` or `uv run pyright`, both as dev dependencies (see [[Python Projects with uv]]). Strict mode is worth it on new code: it refuses untyped functions, so nothing slips through as `Any`.

> [!ai] Added context, not from a source
> Astral (the makers of uv) also build a type checker called **ty** (*no topic yet*). It wasn't part of the fetched docs, so nothing here describes it.

## Gotchas

> [!warning] A TypedDict is not a `dict[str, str]`
> Passing a `RawJob` to `def clean(raw: dict[str, str])` fails in both checkers. Real pyright hint: "Consider switching from "dict" to "Mapping" which is covariant in the value type". A TypedDict only promises its listed keys, so the checker sees its values as `object`.

> [!warning] mypy doesn't know `extra_items` yet
> On `class Extra(TypedDict, extra_items=str)`, mypy 2.4.1 reports `Unexpected keyword argument "extra_items" for "__init_subclass__" of "TypedDict"`, and treats a `closed=True` TypedDict like an open one. Pyright 1.1.414 handles both. Python 3.15 runs either fine.

> [!warning] Your own package needs `py.typed` to be checked from outside
> Checking a file *outside* `src/` that imports `scrape`, mypy said: `Skipping analyzing "scrape.jobs": module is installed, but missing library stubs or py.typed marker`. Check `src/` itself, or add an empty `src/scrape/py.typed` (what `uv init --lib` creates, see [[Python Projects with uv]]).

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Enums and Exhaustive Matching]]
> A cast tells a checker to accept a claimed type. It leaves the runtime value untouched. A string ID can therefore survive a cast to int.
>
> Parse external data before narrowing. Use isinstance for a runtime branch and a checker to confirm both paths.

## Check yourself

> [!question]- `add("5", "0")` on `def add(a: int, b: int) -> int` — what happens at runtime?
> It returns `"50"`. Python stores hints but never checks them; only a type checker would flag the call.

> [!question]- Why does `midpoint` need `if job.salary_min is None ... return None` before adding?
> The fields are `int | None`. The `is None` test narrows them to `int` for the lines after it, so `+` is safe, and both checkers accept it.

> [!question]- mypy says "no issues" on a function with an obvious bug. Why might that be?
> The function has no annotations, and mypy skips unannotated functions by default. Use `--strict` (or pyright, which checks them).

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `typed.py` and `stats.py` pass `mypy --strict src` and `pyright src`. The `reveal_type`, operator errors, `salary_label` results, `extra_items`/`closed` behaviour, TypedDict-to-dict error, `py.typed` message, `annotationlib` outputs and `add("5", "0")` → `50` are all real outputs from these versions.

## Related

[[Python Modules Packages and Imports]] · [[Python Async with asyncio]] · [[Python Dataclasses and Protocols]] (structural typing with `Protocol`) · [[_TypeScript|TypeScript]] (the same idea for JavaScript, but there the compiler refuses to build) · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: library/typing.rst, intro note
[^2]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "PEP 649 & PEP 749: Deferred evaluation of annotations"
[^3]: [[src 2026-11-30 python docs]]: library/typing.rst, `Optional`
[^4]: [[src 2026-11-30 python docs]]: library/typing.rst, "Type aliases" and "Generics"; reference/compound_stmts.rst, function definitions ("Type parameter lists are new in Python 3.12")
[^5]: [[src 2026-11-30 python docs]]: library/typing.rst, `TypedDict`
[^6]: [[src 2026-11-30 python docs]]: library/typing.rst, `TypedDict` (closed, extra_items); whatsnew/3.15.rst, typing (PEP 728)
[^7]: [[src 2026-11-30 python docs]]: library/typing.rst, "Functions and decorators" (`cast`, `assert_type`, `reveal_type`)
[^8]: [[src 2026-11-30 python docs]]: library/typing.rst, `TYPE_CHECKING`
[^9]: [[src 2026-11-30 python docs]]: mypy docs (v2.4.1) getting_started.rst, "Dynamic vs static typing"
[^10]: [[src 2026-11-30 python docs]]: pyright docs (1.1.414) mypy-comparison.md, "Design Goals", "Type Checking Unannotated Code", "Inferred Return Types"
[^11]: [[src 2026-11-30 python docs]]: mypy docs (v2.4.1) command_line.rst, `--strict`
[^12]: [[src 2026-11-30 python docs]]: pyright docs (1.1.414) configuration.md, `typeCheckingMode`

> [!lesson-nav] Python · 23 of 54
> [[Python Modules Packages and Imports|← Previous]] · [[_Python|Topic map]] · [[Python Async with asyncio|Next → Async with asyncio]]
