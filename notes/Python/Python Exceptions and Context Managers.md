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
aliases: [Python exceptions, try except, raise from, ExceptionGroup, except*, with statement, context manager, contextlib]
tags: [enriched, python, exceptions, context-managers]
---

# Python Exceptions and Context Managers

> [!abstract] In one breath
> Errors in Python are **exception objects** that travel up the call stack until a matching `except` catches them; `else` runs on success, `finally` always. A **context manager** (`with …:`) packages "set up, then always clean up" into one reusable object, and `contextlib` lets you write one as a tiny generator.

## The story

The nightly clean of `data/raw/jobs.jsonl` meets real data: a salary of `"lots"`, a seniority of `"boss"`.
Two needs pull in opposite directions. The nightly run should **skip** bad rows and keep going; a one-off import should **fail loudly, listing every bad row at once**, not just the first.
And when the run crashes halfway through writing `data/processed/jobs.jsonl`, the web app must never read half a file.

## The picture

```mermaid
flowchart TD
  T["try: body"] -->|"no exception"| E["else: success-only code"]
  T -->|"exception raised"| M{"an except clause<br/>matches its type?"}
  M -->|yes| H["except: handle it<br/>(or raise a new one)"]
  M -->|no| P["propagate to the caller"]
  E --> F["finally: always runs"]
  H --> F
  P --> F
  F --> N["next statement<br/>(or keep propagating)"]
```
*`else` only runs if the body raised nothing; `finally` runs on every path, including an exception nobody here catches.*[^1]

## How it works

### 1. `try` / `except` / `else` / `finally`
`except SomeError as e` catches that class **and its subclasses**. Put only the risky call in `try`: code that should run on success goes in `else`, so you don't accidentally catch an exception it raises.[^1]
**EAFP** ("easier to ask forgiveness than permission") is the Python style: try the operation and catch the failure, rather than pre-checking everything (LBYL).[^2]

**Pattern**
```python
try:
    value = risky()            # only the line that can fail
except ValueError as e:        # this class and its subclasses
    handle(e)
else:
    use(value)                 # success-only code, outside the try
finally:
    cleanup()                  # every path, even an uncaught exception
```

**In the job board** (real output on 3.15.2)
```python
def demo(text: str) -> None:
    try:
        s = normalize_seniority(text)        # from scripts/scrape/src/scrape/clean.py
    except CleanError as e:
        print("bad:", e, "| field =", e.field)
    else:
        print("ok:", s)
    finally:
        print("  (finally always runs)")

demo("Sr.")    # ok: senior            /  (finally always runs)
demo("boss")   # bad: seniority: cannot clean 'boss' | field = seniority  /  (finally always runs)
```

### 2. Your own exception classes
Derive from `Exception` (or a subclass), never `BaseException`, keep them simple, give them attributes handlers need, and end the name in `Error`.[^3][^4]

**In the job board** (`scripts/scrape/src/scrape/errors.py`: one place for the scraper's error types)
```python
class CleanError(ValueError):          # a ValueError, so generic `except ValueError` still catches it
    """One raw field could not be cleaned."""

    def __init__(self, field: str, value: object) -> None:
        super().__init__(f"{field}: cannot clean {value!r}")   # the message str(e) shows
        self.field = field             # what handlers need: which field, which value
        self.value = value
```

| Base class | Catches… | Use for |
|---|---|---|
| `BaseException` | everything, incl. `KeyboardInterrupt`, `SystemExit` | almost never: Ctrl-C would stop working |
| `Exception` | all normal errors | a top-level "log and continue" handler |
| `ValueError` → `CleanError` | right type, wrong value | the cleaner's input problems |
[^4]

### 3. Chaining: `raise … from`
Raising inside an `except` attaches the original exception automatically ("During handling of the above exception, another exception occurred"). `raise New(...) from exc` says the new error is a **direct consequence** of `exc`; `from None` hides the original.[^5]

**In the job board**
```python
def parse_posted(text: str) -> date:
    try:
        return date.fromisoformat(text)
    except ValueError as e:
        raise CleanError("posted", text) from e   # keep the low-level cause in the traceback
```
```python
parse_posted("08/04/2021")   # CleanError; e.__cause__ = ValueError("Invalid isoformat string: '08/04/2021'")
```
`clean.py`'s `normalize_seniority` uses `raise CleanError("seniority", text) from None`: the `KeyError` from the alias dict is an implementation detail. Real 3.15.2 attributes: `__cause__` is `None`, `__suppress_context__` is `True`, and `__context__` still holds `KeyError('boss')` for debuggers.

### 4. Many errors at once: `ExceptionGroup` and `except*`
An `ExceptionGroup` wraps a list of exceptions so they can be raised together; it's an exception itself.[^6] `except*` pulls out only the members of a matching type and lets the rest propagate.[^6]
`e.add_note("…")` attaches extra context after the fact; tracebacks print notes after the message.[^7]

**In the job board** (`scripts/scrape/src/scrape/load.py`: the strict, "tell me everything" import)
```python
def load_strict(rows: Iterable[dict[str, str]]) -> list[Job]:
    jobs: list[Job] = []
    errors: list[CleanError] = []
    for n, row in enumerate(rows, start=1):
        try:
            job = clean(row)
        except CleanError as e:
            e.add_note(f"row {n}: {row.get('url', '?')}")   # context the raiser didn't have
            errors.append(e)
        else:
            jobs.append(job)
    if errors:
        raise ExceptionGroup(f"{len(errors)} bad row(s)", errors)
    return jobs
```
```python
try:
    load_strict(rows)              # the 4 sample rows + one copy with seniority "boss"
except* CleanError as eg:          # eg is an ExceptionGroup holding only the CleanErrors
    for e in eg.exceptions:
        print("-", e, e.__notes__)
# - salary: cannot clean 'lots' ['row 4: https://realpython.github.io/fake-jobs/jobs/fitness-centre-manager-3.html']
# - seniority: cannot clean 'boss' ['row 5: https://realpython.github.io/fake-jobs/jobs/senior-python-developer-0.html']
```
The nightly run uses the lenient `clean_all()` generator instead, which skips and records bad rows (see [[Python Iterators and Generators]]).

### 5. Newer syntax (3.14+)
- **Brackets optional** for several types when there's no `as`: `except KeyError, IndexError:` works. With `as`, 3.15.2 says `SyntaxError: multiple exception types must be parenthesized when using 'as'` (real).[^8]
- **`return`/`break`/`continue` leaving a `finally`** now emit a `SyntaxWarning` at compile time, because they silently swallow the in-flight exception. Real 3.15.2: `SyntaxWarning: 'return' in a 'finally' block`.[^9]

### 6. Context managers: `with`
A **context manager** defines what happens on entry to and exit from a `with` block: `__enter__` runs first (its return value is bound by `as`), and `__exit__` always runs. If `__exit__` returns a true value, the exception is swallowed.[^10]
`with EXPR as T: BODY` is equivalent to a `try`/`except`/`finally` that calls `exit(*sys.exc_info())` on error and `exit(None, None, None)` otherwise.[^11]

```mermaid
sequenceDiagram
  participant W as with Timer("clean") as t
  participant M as Timer object
  W->>M: __enter__()
  M-->>W: self → bound to t
  W->>W: run the block
  alt block finished
    W->>M: __exit__(None, None, None)
  else block raised
    W->>M: __exit__(exc_type, exc, tb)
    M-->>W: falsy → exception keeps propagating
  end
```
*Entry and exit are paired by the language, so cleanup can't be forgotten.*[^10][^11]

**In the job board** (`scripts/scrape/src/scrape/files.py`: safe output, used by every step that writes to `data/processed/`)
```python
class Timer:
    def __init__(self, label: str) -> None:
        self.label = label
    def __enter__(self) -> Self:
        self._start = time.perf_counter()
        return self                                # what `as t` receives
    def __exit__(self, exc_type: type[BaseException] | None,
                 exc: BaseException | None, tb: TracebackType | None) -> None:
        self.seconds = time.perf_counter() - self._start
        print(f"{self.label}: {'failed' if exc_type else 'ok'} in {self.seconds:.3f}s")
        # returns None (falsy): never swallow the error
```
Real output: `with Timer("clean"): …` prints `clean: ok in 0.000s`; when the block raises a `CleanError` it prints `clean-all: failed in 0.000s` and the error still propagates.

### 7. `contextlib`: context managers without a class
`@contextmanager` turns a generator into a context manager factory: code before `yield` is `__enter__`, the yielded value goes to `as`, and code after is `__exit__`.[^12]

```python
@contextmanager
def atomic_write(path: Path) -> Iterator[IO[str]]:
    """Write to path.tmp, then rename over path. Readers never see half a file."""
    tmp = path.with_name(path.name + ".tmp")
    f = tmp.open("w", encoding="utf-8")
    try:
        yield f                    # the with-block body runs here
    except BaseException:
        f.close()
        tmp.unlink()               # failed: throw the partial file away
        raise                      # and let the error continue
    else:
        f.close()
        os.replace(tmp, path)      # success: swap the finished file in
```
Real output: a crash inside `with atomic_write(out) as f:` left the previous 3-line `jobs.jsonl` untouched and no `.tmp` behind.

| Tool | Does | In the job board |
|---|---|---|
| `contextmanager` | generator → context manager | `atomic_write`, above |
| `suppress(*excs)` | ignore those exceptions, continue after the block | `with suppress(FileNotFoundError): old.unlink()` |
| `ExitStack()` | enter a **variable** number of context managers, exit them all | one `atomic_write` per seniority, decided by the data |
| `closing(obj)` | call `obj.close()` on exit | close an abandoned generator early |
[^12]

```python
with ExitStack() as stack:          # however many seniorities the data has
    files = {s: stack.enter_context(atomic_write(Path(f"data/processed/{s}.jsonl")))
             for s in {j.seniority for j in cleaned}}
    for j in cleaned:
        files[j.seniority].write(j.title + "\n")
# → lead.jsonl, mid.jsonl, senior.jsonl, all committed together at the end of the block
```

## Gotchas

> [!warning] A bare `except:` or `except BaseException` eats Ctrl-C
> Catch the narrowest class you can handle. `atomic_write` catches `BaseException` only to clean up and then **re-raises** with a bare `raise`.

> [!warning] Don't rely on garbage collection to close things
> CPython usually frees objects promptly, but the language doesn't promise when; files, sockets and locks should be closed explicitly, with `with`.[^13]

> [!warning] `except*` always hands you a group
> Inside `except* CleanError as eg`, `eg` is an `ExceptionGroup`, not a `CleanError`; loop over `eg.exceptions`. You can't mix `except` and `except*` in one `try`.[^6]

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Tracebacks and Debugging]]
> Returning from a finally clause can discard a pending error. This turns a failed import into an apparent success and can trigger a SyntaxWarning.
>
> Use finally for resource cleanup. Return the successful result after the block and test a failing conversion.

## Check yourself

> [!question]- Why put success-only code in `else` instead of at the end of `try`?
> So an exception raised by that code isn't accidentally caught by the `except` meant for the risky call.

> [!question]- `raise CleanError(...) from e` vs `from None`: what's the difference?
> `from e` records `e` as the cause and shows both tracebacks. `from None` suppresses the context, so only the new error is shown.

> [!question]- What makes `atomic_write` safe when the block crashes?
> The exception is re-raised at the `yield`, so the `except` branch closes and deletes the temp file; the real file is only replaced (`os.replace`) on success.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `errors.py`, `load.py` and `files.py` pass `mypy --strict` and `pyright` (0 errors). All outputs shown were printed by `uv run python` on 3.15.2: `try`/`else`/`finally`, `__cause__`/`__context__`/`__suppress_context__`, `except*` with notes, bracketless `except`, the `as` `SyntaxError`, the `finally` `SyntaxWarning`, `Timer`, the crash-safe `atomic_write`, `suppress` and `ExitStack`. `parse_posted` is a teaching example, not in `clean.py`.

## Related

← [[Python Iterators and Generators]] · → [[Python Modules Packages and Imports]] · [[Python Async with asyncio]] (`async with`, `TaskGroup` raises groups) · [[Web Scraping Retries and Backoff]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: tutorial/errors.rst, "Handling Exceptions" and "Defining Clean-up Actions"
[^2]: [[src 2026-11-30 python docs]]: glossary.rst, "EAFP" and "LBYL"
[^3]: [[src 2026-11-30 python docs]]: tutorial/errors.rst, "User-defined Exceptions"
[^4]: [[src 2026-11-30 python docs]]: builtins/exceptions.rst, intro, `BaseException`, `Exception`, "Exception hierarchy"
[^5]: [[src 2026-11-30 python docs]]: tutorial/errors.rst, "Exception Chaining"
[^6]: [[src 2026-11-30 python docs]]: tutorial/errors.rst, "Raising and Handling Multiple Unrelated Exceptions"; reference/compound_stmts.rst, "except* clause"
[^7]: [[src 2026-11-30 python docs]]: tutorial/errors.rst, "Enriching Exceptions with Notes"
[^8]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "PEP 758: Allow except and except* expressions without brackets"
[^9]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "PEP 765: Control flow in finally blocks"
[^10]: [[src 2026-11-30 python docs]]: reference/datamodel.rst, "With Statement Context Managers"
[^11]: [[src 2026-11-30 python docs]]: reference/compound_stmts.rst, "The with statement"
[^12]: [[src 2026-11-30 python docs]]: library/contextlib.rst, `contextmanager`, `suppress`, `ExitStack`, `closing`
[^13]: [[src 2026-11-30 python docs]]: reference/datamodel.rst, "Objects, values and types"; tutorial/errors.rst, "Predefined Clean-up Actions"

> [!lesson-nav] Python · 21 of 54
> [[Python Iterators and Generators|← Previous]] · [[_Python|Topic map]] · [[Python Modules Packages and Imports|Next → Modules Packages and Imports]]
