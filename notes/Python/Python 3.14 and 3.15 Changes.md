---
type: concept
status: draft
sources: ["[[src 2026-11-30 python docs]]"]
created: 2026-11-30
updated: 2026-12-16
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [What's new in Python 3.15, What's new in Python 3.14, Python 3.15, Python 3.14, t-strings, template strings, lazy imports, free-threading status, Python JIT status]
tags: [enriched, python, release-notes, migration]
---

# Python 3.14 and 3.15 Changes

> [!abstract] In one breath
> 3.14 (7 Oct 2025) brought **template strings**, **lazy annotations**, an officially supported **free-threaded** build and stdlib subinterpreters. 3.15 (9 Oct 2026) brought **`lazy import`**, **`frozendict`** and **`sentinel`** builtins, **UTF-8 by default**, **unpacking in comprehensions** and a faster but still **experimental JIT**. This note is the "what actually shipped" cheatsheet, as of 3.15.2.

## The story

You open a two-year-old Python tutorial and it says "annotations are evaluated at definition time", "the GIL means threads can't run in parallel" and "`open()` uses your locale's encoding". All three are now wrong, or only half right.
Before you trust old code or old answers, check them against this list.

## The picture

```mermaid
timeline
  title What shipped, release by release
  3.13 : experimental free-threaded build
  3.14 (Oct 2025) : t-strings (PEP 750) : deferred annotations (PEP 649/749) : free-threading officially supported (PEP 779) : concurrent.interpreters (PEP 734) : except A, B without brackets (PEP 758) : experimental JIT in macOS/Windows binaries
  3.14.5 : incremental GC reverted to the 3.13 generational GC
  3.15 (Oct 2026) : lazy import (PEP 810) : frozendict (PEP 814), sentinel (PEP 661) : UTF-8 default (PEP 686) : [*x for x in …] (PEP 798) : JIT upgraded, still experimental : profiling package + Tachyon (PEP 799)
```
*The language moves once a year, in October; patch releases can still change behaviour, as 3.14.5's GC revert shows.*[^1][^2][^3]

## How it works

### 1. The cheatsheet

| Change | Version | What it means for you | Full lesson |
|---|---|---|---|
| Template strings `t"…"` | 3.14 | a `Template` object instead of a `str`: safe HTML/SQL/logging | below |
| Deferred annotations | 3.14 | annotations are evaluated only when asked for; forward refs need no quotes | [[Python Type Hints and Type Checkers]] |
| `except A, B:` without brackets | 3.14 | allowed when there's no `as` | [[Python Exceptions and Context Managers]] |
| `return`/`break`/`continue` leaving `finally` | 3.14 | now a `SyntaxWarning` | [[Python Exceptions and Context Managers]] |
| Free-threaded build supported | 3.14 | `python3.14t`/`3.15t`: no GIL, still optional | [[Python Overview]] |
| `concurrent.interpreters` | 3.14 | isolated interpreters in one process, "threads but with opt-in sharing" | *not covered yet* |
| `compression.zstd` | 3.14 | Zstandard in the stdlib | [[Python Standard Library Highlights]] |
| `lazy import x` | 3.15 | load a module on first use, not at the import line | [[Python Modules Packages and Imports]] |
| `frozendict`, `sentinel` builtins | 3.15 | immutable hashable dict; unique "missing" markers | [[Python Built-in Types and Comprehensions]], below |
| UTF-8 default encoding | 3.15 | `open()` without `encoding=` is UTF-8 everywhere | below |
| `[*x for x in …]`, `{**d for d in …}` | 3.15 | flatten/merge in one comprehension | [[Python Built-in Types and Comprehensions]] |
| `asyncio.TaskGroup.cancel()` | 3.15 | stop a task group early, without a fake exception | [[Python Async with asyncio]] |
| `profiling` package, Tachyon sampler | 3.15 | attach a low-overhead profiler to a running process | [[Python Standard Library Highlights]] |
| `TypedDict(closed=…, extra_items=…)`, `TypeForm` | 3.15 | stricter dict types; typed "type arguments" | [[Python Type Hints and Type Checkers]] |
[^1][^2]

### 2. Template strings (3.14)
A t-string has f-string syntax but returns a `string.templatelib.Template` holding the static text and the **interpolations** separately, "*before* they are combined".[^4] Your code decides how to combine them.

**Pattern**
```python
from string.templatelib import Interpolation, Template

def render(template: Template) -> str:
    out = []
    for part in template:                     # parts come in order: str, Interpolation, str…
        if isinstance(part, Interpolation):
            out.append(transform(part.value)) # only the dynamic parts get transformed
        else:
            out.append(part)                  # static text, written by you, trusted
    return "".join(out)
```

**In the job board** (`scripts/scrape/src/scrape/report_html.py`: renders scraped titles into an HTML report; a title is untrusted text and could contain markup)
```python
from html import escape

title = "<script>alert(1)</script> Dev"           # untrusted text from a scraped page
tpl = t"<h2>{title}</h2>"
list(tpl)  # ['<h2>', Interpolation('<script>alert(1)</script> Dev', 'title', None, ''), '</h2>']
html(tpl)  # '<h2>&lt;script&gt;alert(1)&lt;/script&gt; Dev</h2>'   escaped
f"<h2>{title}</h2>"                               # '<h2><script>alert(1)</script> Dev</h2>'   not escaped
```
`html()` is `render()` with `escape` as the transform. The docs point at exactly this: sanitising HTML, SQL and shell input.[^4]

### 3. Deferred annotations (3.14)
"The annotations on functions, classes, and modules are no longer evaluated eagerly"; they're stored in annotate functions and evaluated only when needed.[^5] `annotationlib.get_annotations()` reads them in three formats.[^5]
```python
def clean(raw: RawJob) -> Job: ...       # RawJob and Job aren't defined yet: no error at def time
get_annotations(clean, format=Format.STRING)   # {'raw': 'RawJob', 'return': 'Job'}
get_annotations(clean, format=Format.VALUE)    # NameError: name 'RawJob' is not defined
# … after the classes are defined:
get_annotations(clean)                         # {'raw': <class '__main__.RawJob'>, 'return': <class '__main__.Job'>}
```
`from __future__ import annotations` "is now deprecated", but won't be removed until after 3.13's end of life in 2029.[^6]

### 4. `lazy import` (3.15)
`lazy import json` binds a lightweight proxy; the module loads "when you first access the name".[^7] Only allowed at module scope, not in functions or `try` blocks.[^7] Real 3.15.2 run:
```python
lazy import json
"json" in sys.modules             # False: not loaded yet
type(globals()["json"]).__name__  # 'lazy_import'
json.dumps({})                    # first use → real import
"json" in sys.modules             # True
```
On 3.14 the same line is a `SyntaxError: invalid syntax`. Libraries that must support older versions can list module names in `__lazy_modules__` instead.[^7] Full lesson: [[Python Modules Packages and Imports]].

### 5. `sentinel` (3.15)
`sentinel("MISSING")` creates a unique marker with a readable repr. Sentinels "are truthy and compare equal only to themselves", are meant to be compared with `is`, and can be used in type hints with `|`.[^8]
```python
MISSING = sentinel("MISSING")
def get_salary(raw: dict[str, str], default: str | MISSING = MISSING) -> str:
    if (v := raw.get("salary")) is not None:
        return v
    if default is MISSING:          # "no default given", distinct from default=""
        raise KeyError("salary")
    return default
get_salary({}, "")                  # '': an explicit empty default is honoured
```
It replaces the old `_MISSING = object()` trick, whose repr was `<object object at 0x…>`.

### 6. UTF-8 is the default encoding (3.15)
"I/O operations without an explicit encoding, for example, `open('flying-circus.txt')`, will use UTF-8", whatever the system locale.[^9] `PYTHONUTF8=0` or `-X utf8=0` restore the old behaviour.[^9]
```bash
LC_ALL=C python3.15 -c "print(open('/dev/null').encoding)"               # utf-8
LC_ALL=C PYTHONUTF8=0 python3.15 -c "print(open('/dev/null').encoding)"  # ANSI_X3.4-1968 (ASCII, the C locale)
```
The docs still advise passing `encoding=` explicitly "for best compatibility between versions of Python".[^9]

### 7. Better error messages (3.14, 3.15)
3.15 suggests the Python name when you use another language's method, and looks one attribute deeper.[^10] Real tracebacks on 3.15.2:
```text
AttributeError: 'list' object has no attribute 'push'. Did you mean '.append'?
AttributeError: 'dict' object has no attribute 'put'. Use d[k] = v.
AttributeError: 'tuple' object has no attribute 'append'. Did you mean to use a 'list' object?
AttributeError: 'Job' object has no attribute 'low'. Did you mean '.salary.low' instead of '.low'?
```
The hint is added by the traceback display: `str(e)` is still just `'list' object has no attribute 'push'` (real output).

### 8. Performance: free-threading, the JIT, the GC

| Feature | Status as of 3.15.2 | Source says |
|---|---|---|
| Free-threaded build | supported, optional (phase II); single-thread penalty "roughly 5-10%" (3.14 figure) | default or sole build is "still undecided"[^11] |
| JIT | **experimental**; 3.15: 7–8% geometric-mean speedup on x86-64 Linux, 11–12% on AArch64 macOS, range "roughly 15% slowdown to over 100% speedup" | 3.14: "**not** recommended for production use"[^3][^12] |
| JIT + free-threading | 3.14: "Free-threaded builds do not support JIT compilation" | on the uv 3.15.2t build `sys._jit.is_available()` is `False` (real output)[^12] |
| Cycle GC | 3.14.0–3.14.4: incremental; **3.14.5+: back to the 3.13 generational GC** after memory-pressure reports | [^13] |
| Tail-calling interpreter | 3.14: 3–5% faster with newer compilers; 3.15: used by the official Windows 64-bit binaries | [^1][^2] |

> [!warning] Old advice about threads is half wrong now
> "Use processes, threads can't use more than one core" is true on the default build and false on `python3.15t`, where 4 CPU-bound threads ran 3.9× faster than serial in [[Python Overview]]'s test. C extensions that aren't ready "will re-enable the GIL".[^14]

### 9. Removed or deprecated (the ones you'll hit)

| What | Change |
|---|---|
| `from __future__ import annotations` | deprecated (3.14), removal not before 2029[^6] |
| `profile` module | deprecated (3.15), removed in 3.17; `cProfile` stays as an alias of `profiling.tracing`[^15] |
| `module.__cached__` | no longer set (3.15); use `__spec__.cached`[^9] |
| `.pth` files' `import` lines | silently deprecated in favour of `.start` files (3.15)[^16] |

## Gotchas

> [!warning] Type checkers trail new syntax
> mypy 2.4.1 and pyright 1.1.414 accept t-strings, `sentinel`, bracketless `except` and `lazy import`. pyright rejects 3.15's comprehension unpacking and mis-types `frozendict(...)` calls; mypy rejects `TypedDict(extra_items=…)` (all real checker output, see [[Python Built-in Types and Comprehensions]] and [[Python Type Hints and Type Checkers]]).

> [!warning] Tutorials from before October 2026 assume 3.14 or older
> Check for `lazy`, `frozendict`, `sentinel` and the UTF-8 default before porting snippets *back* to 3.14: they're `SyntaxError`/`NameError` there.

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python What Is New]]
> A feature can exist in the 3.15 grammar while a production worker still parses with 3.14. A runtime branch cannot hide unsupported syntax in the same module.
>
> Run the minimum supported interpreter in CI. Keep incompatible syntax in a separate module imported only on supported releases.

## Check yourself

> [!question]- Why is a t-string safer than an f-string for building HTML?
> An f-string has already merged the untrusted value into the text. A t-string keeps the interpolations separate, so the renderer can escape exactly those parts.

> [!question]- Is the JIT on by default in 3.15?
> No. It's still experimental; on builds that include it you turn it on with `PYTHON_JIT=1`.

> [!question]- Which GC does 3.14.10 use?
> The generational GC from 3.13. The incremental GC shipped only in 3.14.0–3.14.4 and was reverted in 3.14.5.

> [!ai] Verified (2026-11-30, CPython 3.15.2 and 3.14.10, mypy 2.4.1, pyright 1.1.414)
> Run on 3.15.2: the t-string parts and escaping (`report_html.py` passes `mypy --strict` and `pyright`), `annotationlib` in all three formats, bracketless `except`, the `finally` `SyntaxWarning` ("'return' in a 'finally' block"), `sentinel`, `lazy import` with `sys.modules` before/after, the UTF-8 checks with and without `PYTHONUTF8=0`, and the four `AttributeError` tracebacks. `lazy import json` on the system 3.14.10 gave `SyntaxError: invalid syntax`. The checker results come from running both checkers on these snippets. Benchmark percentages are quoted from the release notes, not measured here.

## Related

← [[Python Testing with pytest]] · [[Python Overview]] · [[Python Modules Packages and Imports]] · [[Python Type Hints and Type Checkers]] · [[Python Async with asyncio]] · [[pandas 3 Changes and Copy-on-Write]] (the same idea for pandas) · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "Summary – Release highlights"
[^2]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "Summary – Release highlights"
[^3]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "Upgraded experimental JIT compiler"
[^4]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "PEP 750: Template string literals"; library/string.templatelib.rst
[^5]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "PEP 649 & PEP 749: Deferred evaluation of annotations"
[^6]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "Porting to Python 3.14" → "`from __future__ import annotations`"
[^7]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "PEP 810: Explicit lazy imports"
[^8]: [[src 2026-11-30 python docs]]: builtins/functions.rst, `sentinel`; whatsnew/3.15.rst, "PEP 661"
[^9]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "Other language changes"
[^10]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "Improved error messages"
[^11]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "Free-threaded mode improvements" and "Free-threaded Python is officially supported"
[^12]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "Binary releases for the experimental just-in-time compiler"
[^13]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "Garbage collection"
[^14]: [[src 2026-11-30 python docs]]: howto/free-threading-python.rst (intro)
[^15]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "PEP 799: A dedicated profiling package"
[^16]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "PEP 829: Package startup configuration files"

> [!lesson-nav] Python · 28 of 54
> [[Python Testing with pytest|← Previous]] · [[_Python|Topic map]] · [[Python Sorting and Ranking|Next → Sorting and Ranking]]
