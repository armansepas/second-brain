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
aliases: [Python dataclass, dataclasses, typing.Protocol, structural typing, Python ABC, frozen dataclass]
tags: [enriched, python, classes, dataclasses, typing]
---

# Python Dataclasses and Protocols

> [!abstract] In one breath
> `@dataclass` writes the boring dunder methods (`__init__`, `__repr__`, `__eq__`, and with `frozen=True` a `__hash__`) from a list of annotated fields. A `Protocol` describes "anything that has these methods" so a type checker can accept classes that never inherit from it: static duck typing.

## The story

[[Python Classes and Dunder Methods]] wrote `SalaryRange` by hand: four dunders, each easy to get subtly wrong (forget `__hash__`, compare the wrong fields).
The job board's `Job` record has **eleven** fields. Writing its `__init__`, `__repr__` and `__eq__` by hand is pure busywork.
And jobs arrive from two places, a JSON Lines file and (in tests) an in-memory fake API. The cleaner should accept *either* without caring which.

## The picture

```mermaid
flowchart LR
  subgraph you["You write"]
    A["@dataclass(frozen=True, slots=True)<br/>class Job:<br/>title: str<br/>…<br/>tags: tuple = ()"]
  end
  subgraph gen["@dataclass generates"]
    B["__init__(title, …, tags=())"]
    C["__repr__"]
    D["__eq__ (field by field)"]
    E["__hash__ (eq + frozen)"]
    F["__setattr__ that raises<br/>FrozenInstanceError"]
    G["__slots__ (no __dict__)"]
  end
  A --> B & C & D & E & F & G
  B --> H["__post_init__()<br/>your validation"]
```
*You list fields with type annotations; the decorator turns them into methods, in field order. `__post_init__` is your hook after `__init__`.*[^1]

## How it works

### 1. Fields in, methods out
A **field** is a class variable with a type annotation. Apart from two special cases, `@dataclass` does not look at the type itself; the annotation just marks "this is a field".[^1]
The generated methods use the fields in the order they're written.[^1]

**Pattern**
```python
from dataclasses import dataclass

@dataclass
class InventoryItem:
    name: str
    unit_price: float
    quantity_on_hand: int = 0      # a default makes the __init__ parameter optional
```

**In the job board** (`scripts/scrape/src/scrape/jobs.py`: the cleaned record every later step passes around; it uses the [[_Job Board|Job Board]]'s `Job` field names)
```python
from dataclasses import dataclass, field
from datetime import date
from enum import StrEnum

class Seniority(StrEnum):           # members are real str values: Seniority.SENIOR == "senior"
    JUNIOR = "junior"
    MID = "mid"
    SENIOR = "senior"
    LEAD = "lead"

@dataclass(frozen=True, slots=True)
class Job:
    title: str
    company_name: str
    location: str
    remote: bool
    seniority: Seniority | None
    salary_min: int | None
    salary_max: int | None
    currency: str | None
    posted_at: date
    source_url: str
    tags: tuple[str, ...] = field(default=())   # immutable default: safe to share

    def __post_init__(self) -> None:
        # runs right after the generated __init__: reject impossible combinations
        if self.salary_min is not None and self.salary_max is not None and self.salary_min > self.salary_max:
            raise ValueError(f"salary_min {self.salary_min} > salary_max {self.salary_max}")
```
Web Scraping's smaller `ScrapedJob` (in [[Web Scraping Parsing HTML]]) is the raw shape; `Job` is what the cleaner in `clean.py` produces from it.

### 2. The options that matter

| Option | What it adds | Use it when |
|---|---|---|
| `frozen=True` | assignment raises `FrozenInstanceError`; with `eq` also generates `__hash__` | records that shouldn't change after cleaning (usable in sets, as dict keys) |
| `slots=True` | generates `__slots__`: no per-instance `__dict__`, a new class is returned | many small records; typos like `job.titel = …` fail: `AttributeError: 'A' object has no attribute 'titel' and no __dict__ for setting new attributes` (real 3.15.2 output; without slots the typo is silently stored) |
| `order=True` | `<`, `<=`, `>`, `>=` comparing fields as a tuple | natural ordering (versions, dates) |
| `kw_only=True` | every `__init__` parameter must be passed by name | many fields of the same type, easy to swap |
| `eq=False` | keeps identity equality | objects with identity (connections, caches) |
[^2]

Hash rules: `eq` + `frozen` → a `__hash__` is generated; `eq` without `frozen` → `__hash__` is set to `None` (unhashable, "which it is, since it is mutable").[^2] Same rule as hand-written classes.

Real 3.15.2 output with the `Job` above:
```python
from dataclasses import replace, asdict
j2 = replace(j, remote=False)        # a NEW Job; frozen objects are "edited" by copying
j == j2                              # False: field-by-field comparison
j == replace(j2, remote=True)        # True, and the hashes match too
j.remote = False                     # FrozenInstanceError: cannot assign to field 'remote'
replace(j, salary_min=90_000)        # ValueError: salary_min 90000 > salary_max 70000  (replace calls __init__, so __post_init__ runs)
asdict(j)["posted_at"]               # datetime.date(2021, 4, 8): asdict recurses into containers, other values are deep-copied
hasattr(j, "__dict__")               # False: slots=True
```
`replace()` builds the new object through `__init__`, which is why validation in `__post_init__` also guards edits.[^3]

> [!warning] "Frozen" is emulated, not absolute
> The docs: "It is not possible to create truly immutable Python objects." `frozen=True` adds a `__setattr__` that raises. A frozen `Job` holding a *list* could still have that list mutated, which is why `tags` is a `tuple`.[^4]

### 3. Mutable defaults need `default_factory`
A default is evaluated **once**, at class creation, and shared by every instance (the same trap as mutable default arguments in [[Python Functions Closures and Decorators]]).[^5]
`@dataclass` refuses unhashable defaults (it assumes unhashable means mutable) and points you at the fix.[^5]

```python
@dataclass
class Bad:
    tags: list[str] = []
# ValueError: mutable default <class 'list'> for field tags is not allowed: use default_factory

@dataclass
class Good:
    tags: list[str] = field(default_factory=list)   # list() is called per instance
a, b = Good(), Good(); a.tags.append("x")
a.tags, b.tags                                       # (['x'], [])
```
`Job.tags` sidesteps this by being a tuple, which is immutable and hashable.

### 4. Protocols: "has these methods" instead of "inherits from"
**Duck typing** means using an object for what it can do, not what class it is.[^6] A `Protocol` writes that expectation down for type checkers: a class matches if it has the listed members, with no inheritance needed (**structural subtyping**).[^7]

**Pattern**
```python
from typing import Protocol

class Proto(Protocol):
    def meth(self) -> int: ...       # the body is just "..."

class C:                             # never mentions Proto
    def meth(self) -> int:
        return 0

def func(x: Proto) -> int:
    return x.meth()

func(C())                            # passes the static type check
```

**In the job board** (`scripts/scrape/src/scrape/sources.py`: where raw jobs come from; the cleaner only sees "a source")
```python
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import Protocol, runtime_checkable

from scrape.jsonl import read_jsonl        # a generator, see Python Iterators and Generators

@runtime_checkable                          # also allow isinstance() checks (presence only)
class JobSource(Protocol):
    name: str
    def raw_jobs(self) -> Iterable[dict[str, str]]: ...

class JsonlSource:                          # does NOT inherit from JobSource
    def __init__(self, path: Path) -> None:
        self.path = path
        self.name = f"jsonl:{path.name}"
    def raw_jobs(self) -> Iterator[dict[str, str]]:
        return read_jsonl(self.path)

class FakeApiSource:                        # in-memory stand-in, used by the tests
    def __init__(self, records: list[dict[str, str]]) -> None:
        self.name = "fake-api"
        self._records = records
    def raw_jobs(self) -> list[dict[str, str]]:
        return list(self._records)

def count_raw(sources: Iterable[JobSource]) -> dict[str, int]:
    return {s.name: sum(1 for _ in s.raw_jobs()) for s in sources}
```
`count_raw([JsonlSource(Path("data/raw/jobs.jsonl")), FakeApiSource([{"title": "x"}])])` → `{'jsonl:jobs.jsonl': 4, 'fake-api': 1}` (real output).

A class with the wrong method name is caught **before running** (real messages):
```text
mypy:    error: List item 0 has incompatible type "CsvSource"; expected "JobSource"  [list-item]
         note: "CsvSource" is missing following "JobSource" protocol member:
         note:     raw_jobs
pyright: "CsvSource" is incompatible with protocol "JobSource"
           "raw_jobs" is not present (reportArgumentType)
```
How type checkers read annotations is in [[Python Type Hints and Type Checkers]].

### 5. Protocol or ABC?
An **ABC** (abstract base class, from `abc`) is the nominal alternative: subclasses must inherit from it, and a class with unimplemented `@abstractmethod`s can't be instantiated.[^8]

| | `Protocol` | `ABC` + `@abstractmethod` |
|---|---|---|
| Matching | by shape (structural) | by inheritance (nominal) |
| Checked | by the type checker; `isinstance` only with `@runtime_checkable` | at runtime, when you instantiate |
| Third-party classes | match without changes | must be subclassed or `register()`ed |
| Shared code | none (it's a description) | can carry real methods subclasses reuse |
| Error example | see the mypy output above | `TypeError: Can't instantiate abstract class Half without an implementation for abstract method 'raw_jobs'` (real 3.15.2) |

The job board uses a Protocol: `JsonlSource` and `FakeApiSource` share no code, and a future source from another package shouldn't need to import `scrape` just to subclass something.

## Gotchas

> [!warning] `@runtime_checkable` checks names, not types
> `isinstance(x, JobSource)` only checks that `name` and `raw_jobs` *exist*, not their signatures.[^7] Treat it as a sanity check; the type checker does the real work.

> [!warning] Runtime checkability isn't inherited (and 3.15 deprecates relying on it)
> A Protocol subclass of a runtime-checkable Protocol must be decorated again. Using `isinstance` on such an undecorated subclass is deprecated in 3.15 and will raise `TypeError` in 3.20.[^7]

> [!warning] `kw_only` and `order` change the API
> `Opts(5)` on a `kw_only=True` dataclass fails with `TypeError: Opts.__init__() takes 1 positional argument but 2 were given` (real). With `order=True`, field order becomes sort order, so reordering fields silently changes sorting.[^2]

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Enums and Exhaustive Matching]]
> A frozen dataclass containing a list still permits appending to that list. Freezing stops assignment to the field. Hashing can still fail on the list.
>
> Use a tuple of immutable tags if the object must serve as a key. Verify equal objects have equal hashes.

## Check yourself

> [!question]- Why can a frozen `Job` be put in a `set`, but a plain `@dataclass` can't?
> `eq=True` + `frozen=True` generates `__hash__`. With `eq=True` and not frozen, `__hash__` is set to `None` because a mutable object's hash could change.

> [!question]- How do you "change" the salary on a frozen `Job`?
> `dataclasses.replace(job, salary_min=…)`: it builds a new `Job` through `__init__`, so `__post_init__` validation runs again.

> [!question]- `JsonlSource` never inherits from `JobSource`. Why does the type checker accept it?
> `JobSource` is a `Protocol`: matching is structural. `JsonlSource` has a `name` attribute and a compatible `raw_jobs()`, so it fits.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `jobs.py`, `jsonl.py` and `sources.py` pass `mypy --strict` and `pyright` (0 errors). The `replace`/`==`/`hash`, `FrozenInstanceError`, `__post_init__` `ValueError`, `asdict`, no-`__dict__`, mutable-default `ValueError`, `default_factory`, `order=True` sort, `kw_only` `TypeError`, `count_raw` output, `isinstance` checks and the ABC `TypeError` were all printed by `uv run python` on 3.15.2. The mypy and pyright messages are from checking a deliberately wrong `CsvSource`.

## Related

← [[Python Classes and Dunder Methods]] · → [[Python Iterators and Generators]] · [[Python Type Hints and Type Checkers]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: library/dataclasses.rst, intro and "Module contents" (`@dataclass`)
[^2]: [[src 2026-11-30 python docs]]: library/dataclasses.rst, `@dataclass` parameters (*eq*, *order*, *unsafe_hash* hash rules, *frozen*, *kw_only*, *slots*)
[^3]: [[src 2026-11-30 python docs]]: library/dataclasses.rst, `replace()`, `asdict()`, "Post-init processing"
[^4]: [[src 2026-11-30 python docs]]: library/dataclasses.rst, "Frozen instances"
[^5]: [[src 2026-11-30 python docs]]: library/dataclasses.rst, "Mutable default values" and `field()` (*default_factory*)
[^6]: [[src 2026-11-30 python docs]]: glossary.rst, "duck-typing"
[^7]: [[src 2026-11-30 python docs]]: library/typing.rst, `Protocol` and `@runtime_checkable`
[^8]: [[src 2026-11-30 python docs]]: library/abc.rst, `ABC` and `@abstractmethod`

> [!lesson-nav] Python · 19 of 54
> [[Python Classes and Dunder Methods|← Previous]] · [[_Python|Topic map]] · [[Python Iterators and Generators|Next → Iterators and Generators]]
