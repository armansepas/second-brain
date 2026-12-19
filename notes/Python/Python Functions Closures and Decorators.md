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
aliases: [Python functions, LEGB, Python scope, nonlocal, global, Python closures, Python decorators, functools.wraps, args and kwargs, keyword-only arguments]
tags: [enriched, python, functions, closures, decorators, fundamentals]
---

# Python Functions Closures and Decorators

> [!abstract] In one breath
> A `def` statement creates a **function object** and binds a name to it, so functions can be stored, passed and returned like any value. Names inside are looked up **L**ocal → **E**nclosing → **G**lobal → **B**uilt-in; an inner function that keeps using an outer variable is a **closure**; and a **decorator** is just a function that takes a function and returns a wrapped one.

## The story

The scraper's HTTP calls fail now and then with a timeout, and every fetch function grows the same `for attempt in range(3): try … except` block. Timing code (`start = time.perf_counter()`) is pasted into five steps too.
You want to write the retry and timing logic **once** and attach it to any function with one line: `@retry(times=3)`.
That one line rests on three ideas: functions are objects, scopes, and closures.

## The picture

```mermaid
flowchart LR
  U["name used inside a function"] --> L{"Local?<br/>(assigned in this function)"}
  L -->|yes| LV["local variable"]
  L -->|no| E{"Enclosing function<br/>defines it?"}
  E -->|yes| EV["closure variable"]
  E -->|no| G{"Module global?"}
  G -->|yes| GV["global"]
  G -->|no| B{"Built-in?<br/>(len, print, ValueError)"}
  B -->|yes| BV["built-in"]
  B -->|no| X["NameError"]
```
*LEGB: the order Python searches scopes for a name. Assigning to a name anywhere in a function makes it local for the whole function.*[^1][^2]

## How it works

### 1. Functions are objects
"A function definition is an executable statement. Its execution binds the function name in the current local namespace to a function object".[^3] The body runs only when called. "Functions are first-class objects": they can be returned or passed around.[^3]

**In the job board** (real 3.15.2 output)
```python
from scrape.clean import normalize_seniority
type(normalize_seniority), normalize_seniority.__module__   # (<class 'function'>, 'scrape.clean')
steps = {"seniority": normalize_seniority, "title": str.strip}   # functions as dict values
steps["title"]("  Dev "), steps["seniority"]("Sr.")          # ('Dev', <Seniority.SENIOR: 'senior'>)
```

### 2. Parameters: positional, keyword, `*args`, `**kwargs`
`/` and `*` in a signature say how arguments may be passed: before `/` is positional-only, after `*` is keyword-only.[^4] `*args` collects extra positional arguments into a tuple; `**kwargs` collects extra keyword arguments into a dict.[^3]

**Pattern**
```python
def f(pos1, pos2, /, pos_or_kwd, *, kwd1, kwd2): ...   # the docs' own layout
```

**In the job board** (a fetch helper's signature: the URL always comes first, and options must be named so call sites read clearly)
```python
def fetch(url: str, /, *, timeout: float = 10.0, retries: int = 3) -> str: ...

fetch("https://x", timeout=2)       # ok
fetch(url="https://x")              # TypeError: fetch() got some positional-only arguments passed as keyword arguments: 'url'
fetch("https://x", 2)               # TypeError: fetch() takes 1 positional argument but 2 were given
```
```python
def log_event(event: str, *args: object, **fields: object) -> str:
    return f"{event} args={args} fields={fields}"
log_event("skip", 1, 2, row=4, field="salary")   # "skip args=(1, 2) fields={'row': 4, 'field': 'salary'}"
fetch("https://y", **{"timeout": 1.0})           # ** at the CALL site spreads a dict into keywords
```

> [!warning] Defaults are evaluated once
> "Default parameter values are evaluated from left to right when the function definition is executed."[^3] A mutable default (`seen=[]`) is shared across calls: see [[Python Objects Names and Mutability]].

### 3. Scope: LEGB, `global`, `nonlocal`
"At any time during execution, there are 3 or 4 nested scopes": the local names first, then "the scopes of any enclosing functions", then "the current module's global names", and last "the namespace containing built-in names".[^1]

The rule that surprises everyone: "If a name binding operation occurs anywhere within a code block, all uses of the name within the block are treated as references to the current block."[^2]
```python
skipped = 0
def count_bad() -> None:
    skipped += 1        # assignment → skipped is LOCAL here, read before it's set
count_bad()
# UnboundLocalError: cannot access local variable 'skipped' where it is not associated with a value
```
`global skipped` makes the name refer to the module's variable; `nonlocal x` refers to "previously bound variables in the nearest enclosing function scope".[^2]

> [!tip] Prefer returning values over `global`
> A function that returns a count is testable; one that bumps a global isn't. The job board uses `global` only in throwaway demos.

### 4. Closures
A **closure variable** is "a free variable referenced from a nested scope that is defined in an outer scope".[^5] The inner function keeps the outer variables alive after the outer function returns.

**Pattern**
```python
def outer():
    x = 0
    def inner():
        nonlocal x      # write access to the enclosing x
        x += 1
        return x
    return inner        # inner carries x with it
```

**In the job board** (`scripts/scrape/src/scrape/counters.py`: counts skipped rows per field without a global, so the pipeline can report them at the end)
```python
def make_counter() -> Callable[[str], int]:
    counts: dict[str, int] = {}
    total = 0
    def record(field: str) -> int:
        nonlocal total                       # rebinding needs nonlocal
        total += 1
        counts[field] = counts.get(field, 0) + 1   # mutating the dict doesn't: no rebinding
        return total
    return record

record_skip = make_counter()
record_skip("salary"); record_skip("remote")
record_skip("salary")                         # 3
record_skip.__code__.co_freevars              # ('counts', 'total')
[c.cell_contents for c in record_skip.__closure__]   # [{'salary': 2, 'remote': 1}, 3]
```
The values live in **cells** on `__closure__`, which is how each counter keeps its own state.

> [!warning] Closures see the variable, not its value at creation
> `[lambda: i for i in range(3)]` gives three functions that all return `2`: the variable "is accessed when the lambda is called — not when it is defined".[^6] Bind the current value with a default: `lambda i=i: i` → `[0, 1, 2]` (both real output).

### 5. `lambda`
`lambda params: expression` makes a small anonymous function; "they are just syntactic sugar for a normal function definition", restricted to one expression.[^7] Its main home is `key=`:
```python
sorted(rows, key=lambda r: r["salary_max"] or 0, reverse=True)   # best-paid first; None counts as 0
```

### 6. Decorators
`@d` above a `def` is shorthand: `@f1(arg)` then `@f2` above `def func()` is "roughly equivalent to" `func = f1(arg)(f2(func))`.[^8] So decorators apply **bottom-up**, nearest first.

```python
@tag("outer")
@tag("inner")
def hello() -> str: return "hi"
hello()      # 'outer(inner(hi))'   real output
```

**Pattern: a decorator is a closure over the wrapped function**
```python
def deco(fn):
    @functools.wraps(fn)            # copy fn's name, docs, etc. onto wrapper
    def wrapper(*args, **kwargs):   # accept anything, pass it all through
        ...                         # before
        result = fn(*args, **kwargs)
        ...                         # after
        return result
    return wrapper
```
`functools.wraps` makes the wrapper "look like the wrapped function" (copies `__module__`, `__name__`, `__qualname__`, `__annotations__`, `__type_params__`, `__doc__`) and adds `__wrapped__`.[^9] Without it, the decorated function reports `__name__ == 'wrapper'` and `__doc__ is None` (real output), which ruins logs and tracebacks.

**In the job board** (`scripts/scrape/src/scrape/decorators.py`: shared by every step that times or retries, so the policy lives in one file)
```python
def timed[**P, R](fn: Callable[P, R]) -> Callable[P, R]:   # P = fn's parameters, R = its return type
    @functools.wraps(fn)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        start = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:                       # log even when fn raises
            log.info("%s took %.3fs", fn.__name__, time.perf_counter() - start)
    return wrapper
```
`[**P, R]` declares type parameters (a `ParamSpec` and a type variable), so type checkers know the decorated function keeps its exact signature.[^10] More in [[Python Type Hints and Type Checkers]].

### 7. Decorators with arguments: a decorator factory
`@retry(times=3)` first **calls** `retry(times=3)`, which returns the real decorator. That's one more level of nesting.

```python
def retry[**P, R](
    times: int = 3,
    on: tuple[type[Exception], ...] = (TimeoutError, ConnectionError),
    delay: float = 0.5,
) -> Callable[[Callable[P, R]], Callable[P, R]]:
    def decorate(fn: Callable[P, R]) -> Callable[P, R]:      # the actual decorator
        @functools.wraps(fn)
        def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except on as exc:          # only the listed, transient errors
                    if attempt == times:
                        raise              # out of attempts: re-raise the last error
                    log.warning("%s failed (%s), retry %d/%d", fn.__name__, exc, attempt, times - 1)
                    time.sleep(delay * attempt)   # wait a bit longer each time
            raise AssertionError("unreachable")   # only if times < 1
        return wrapper
    return decorate
```
Real run with a function that times out twice, then succeeds:
```text
WARNING flaky_get failed (read timed out), retry 1/2
WARNING flaky_get failed (read timed out), retry 2/2
200 OK https://realpython.github.io/fake-jobs/
```
A `ValueError` (bad input, not a network blip) is raised at once, with no retries. Real backoff with jitter and `Retry-After` is in [[Web Scraping Retries and Backoff]].

### 8. Ready-made decorators in `functools`
`@functools.cache` is a "simple lightweight unbounded function cache", the same as `lru_cache(maxsize=None)`.[^11] Use it only on pure functions with hashable arguments.
```python
@functools.cache
def slug(company: str) -> str:
    return company.lower().replace(",", "").replace(" ", "-")
slug("Payne, Roberts and Davis"); slug("Payne, Roberts and Davis")
slug.cache_info()      # CacheInfo(hits=1, misses=1, maxsize=None, currsize=1)
```
Other built-in decorators you'll meet: `@property`, `@classmethod`, `@staticmethod` ([[Python Classes and Dunder Methods]]), `@dataclass` ([[Python Dataclasses and Protocols]]), `@contextmanager` ([[Python Exceptions and Context Managers]]).

## Gotchas

> [!warning] `retry` without parentheses
> `@retry` (no call) passes your function in as `times`, so `get` silently becomes the inner `decorate` function and `get("x")` returns a wrapper instead of a result (real output). mypy and pyright both flag it ("Argument 1 to "retry" has incompatible type…"). A decorator factory must be called: `@retry()` or `@retry(times=3)`.

> [!warning] Retrying non-idempotent calls
> Retrying a `POST` that half-succeeded can create two records. Retry only calls that are safe to repeat; the default `on=` here lists network errors only.

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Dispatch and Class Hooks]]
> Build callbacks with `[lambda: i for i in range(3)]`. Invoke them after the loop and all three return 2. Each looks up the shared binding at call time.
>
> Use `lambda i=i: i` to evaluate a default at definition time. It binds the object and does not deep-copy mutable contents.

## Check yourself

> [!question]- Why does `x += 1` inside a function raise `UnboundLocalError` when `x` is a global?
> The assignment makes `x` local to the whole function, so the read in `x + 1` finds an unbound local. Use `global x`, or better, return the new value.

> [!question]- What does `@functools.wraps(fn)` fix?
> The wrapper's metadata: without it, the decorated function's `__name__`, `__doc__` and annotations are the wrapper's, not the original's.

> [!question]- `@a` above `@b` above `def f`. Which runs first when you call `f()`?
> `a`'s wrapper: `f = a(b(f))`, so `a`'s code runs on the outside, then `b`'s, then `f`.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `decorators.py` and `counters.py` pass `mypy --strict` and `pyright` with 0 errors; both checkers infer the decorated `flaky_get` as `(url: str) -> str`, so the signature survives. All outputs shown (the `TypeError` and `UnboundLocalError` messages, closure cells, the lambda late-binding results, decorator order, the retry log lines, `wraps` vs no `wraps`, `cache_info()`) were printed by `uv run python` on 3.15.2.

## Related

← [[Python Built-in Types and Comprehensions]] · → [[Python Classes and Dunder Methods]] · [[Python Objects Names and Mutability]] · [[Python Type Hints and Type Checkers]] · [[Web Scraping Retries and Backoff]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: tutorial/classes.rst, "Python Scopes and Namespaces"
[^2]: [[src 2026-11-30 python docs]]: reference/executionmodel.rst, "Resolution of names"
[^3]: [[src 2026-11-30 python docs]]: reference/compound_stmts.rst, "Function definitions"
[^4]: [[src 2026-11-30 python docs]]: tutorial/controlflow.rst, "Special parameters"
[^5]: [[src 2026-11-30 python docs]]: glossary.rst, "closure variable", "free variable"
[^6]: [[src 2026-11-30 python docs]]: faq/programming.rst, "Why do lambdas defined in a loop with different values all return the same result?"
[^7]: [[src 2026-11-30 python docs]]: tutorial/controlflow.rst, "Lambda Expressions"
[^8]: [[src 2026-11-30 python docs]]: reference/compound_stmts.rst, "Function definitions" (decorators); glossary.rst, "decorator"
[^9]: [[src 2026-11-30 python docs]]: library/functools.rst, `update_wrapper` and `wraps`
[^10]: [[src 2026-11-30 python docs]]: library/typing.rst, "Annotating callable objects" (`ParamSpec`)
[^11]: [[src 2026-11-30 python docs]]: library/functools.rst, `cache`

> [!lesson-nav] Python · 17 of 54
> [[Python Decimal Money|← Previous]] · [[_Python|Topic map]] · [[Python Classes and Dunder Methods|Next → Classes and Dunder Methods]]
