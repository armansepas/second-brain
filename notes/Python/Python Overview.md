---
type: concept
status: draft
sources: ["[[src 2026-11-30 python docs]]"]
created: 2026-11-30
updated: 2026-12-16
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [Python, CPython, how Python runs, Python versions, free-threaded Python]
tags: [enriched, python, overview]
---

# Python Overview

> [!abstract] In one breath
> Python is a very-high-level, interpreted language: CPython compiles your `.py` file to bytecode and runs it on a virtual machine, top to bottom. The December baseline is **3.15.3** (see [[Python What Is New]]) (3.15 came out on 9 October 2026), and this topic teaches how the language really works, using the job board's scraper package as the running example.

## History

The November table and measured outputs below retain their original 3.15.2 baseline.

## The story

You own `scripts/scrape/` in the [[_Job Board|Job Board]] monorepo. [[_Web Scraping|Web Scraping]] fills it with a crawler and [[_pandas|pandas]] turns the output into stats, but both *assume* Python.
Then the bugs that matter show up: a list that changes "by itself", a default argument that remembers old calls, a decorator that hides a function's name, an import that works in one folder and not another.
Each one is a gap in the model of how Python works underneath. This topic fills that model in, one piece of `scripts/scrape/src/scrape/` at a time.

## The picture

```mermaid
flowchart TB
  A["clean.py<br/>(source text)"] --> B["compiler<br/>parse → bytecode"]
  B --> C["__pycache__/<br/>clean.cpython-315.pyc"]
  B --> D["CPython virtual machine<br/>runs bytecode"]
  C -.->|"next run: skip recompiling"| D
  D --> E["objects in memory<br/>(ints, dicts, functions, modules)"]
  D -.->|"optional, experimental"| F["JIT: PYTHON_JIT=1"]
```
*Python is "interpreted", but there is a compile step: source becomes bytecode, which is cached in `.pyc` files and run by the virtual machine.*[^1]

## How it works

### 1. What kind of language it is
The tutorial calls Python a *very-high-level language* with "high-level data types built in, such as flexible arrays and dictionaries", and a large standard library of modules.[^2]
It is **interpreted**: you run source files directly, without building an executable first. The glossary adds that "the distinction can be blurry because of the presence of the bytecode compiler".[^1]

| Property | What it means here | Where it's explained |
|---|---|---|
| Everything is an object | ints, functions, classes and modules all have an identity, a type and a value | [[Python Objects Names and Mutability]] |
| Dynamic typing | names have no type; **objects** do, and a name can point at anything | [[Python Objects Names and Mutability]] |
| Strong typing | no implicit string concatenation with numbers: `"Payne" + 1` raises `TypeError: can only concatenate str (not "int") to str` (real 3.15.2 output) | [[Python Built-in Types and Comprehensions]] |
| Optional static types | annotations are hints; a separate checker (mypy, pyright) reads them | [[Python Type Hints and Type Checkers]] |
| Indentation is syntax | leading whitespace groups statements; ambiguous mixtures of tabs and spaces raise `TabError` | below |

### 2. A file runs top to bottom
Running `python clean.py` executes the module's statements in order. `def`, `class` and `import` are statements too: they run and **bind a name** when execution reaches them.[^3]
Blocks are grouped by indentation, not braces: "Leading whitespace (spaces and tabs) at the beginning of a logical line is used to compute the indentation level of the line, which in turn is used to determine the grouping of statements."[^4]

**Pattern**
```python
def midpoint(lo: int, hi: int) -> int:   # runs once: creates a function object, binds the name "midpoint"
    return (lo + hi) // 2                 # the body runs only when midpoint() is called

print(midpoint(50_000, 70_000))           # 60000
```

You can look at the bytecode the compiler made with the `dis` module. Real 3.15.2 output for the function above:
```text
  2           RESUME                   0
  3           LOAD_FAST_BORROW_LOAD_FAST_BORROW 1 (lo, hi)
              BINARY_OP                0 (+)
              LOAD_SMALL_INT           2
              BINARY_OP                2 (//)
              RETURN_VALUE
```
Bytecode is an internal detail: it is "not expected to work between different Python virtual machines, nor to be stable between Python releases".[^1]

### 3. Versions and how long they live
A new minor version (3.14, 3.15…) comes out every year: 3.14 on 7 October 2025, 3.15 on 9 October 2026.[^5] Patch releases (3.15.1, 3.15.2) fix bugs.
Each version goes through phases: *bugfix* (binaries "roughly every two months") for two years, then *security* fixes only, and support ends five years after release.[^6]

| As of 2026-11-30 | Version | Status |
|---|---|---|
| latest stable | **3.15.2** (tagged 2026-10-25) | bugfix |
| previous | 3.14.10 | bugfix |
| in development | 3.16.0a2 | alpha, the `main` branch |
[^7]

What changed in the last two releases is collected in [[Python 3.14 and 3.15 Changes]].

### 4. One language, two builds
CPython has a **global interpreter lock** (GIL): "only one thread executes Python bytecode at a time".[^8] Since 3.13 there is also a **free-threaded build** (named `python3.15t`) with the GIL disabled, and since 3.14 it is "officially supported but still optional".[^9]

Real run on this machine: four threads doing pure-Python arithmetic.
```text
python3.15   gil=True  serial=0.81s 4-threads=0.81s   # threads take turns
python3.15t  gil=False serial=0.81s 4-threads=0.21s   # threads run in parallel
```
Check which one you have: `python -VV` prints "free-threading build", and `sys._is_gil_enabled()` says whether the GIL is actually off.[^10]

> [!warning] The JIT is still experimental
> Since 3.14 the official macOS and Windows binaries include an experimental JIT, off unless you set `PYTHON_JIT=1`; it is "**not** recommended for production use".[^11] 3.15 upgraded it (7–8% faster on average on x86-64 Linux), but it's still labelled experimental.[^5]
> On the uv-managed 3.15.2 build here, `sys._jit.is_available()` is `True` on the default build and `False` on the free-threaded one (real output).

### 5. Get it running
The vault uses **uv** to install Python and manage projects (the full story is in [[Python Projects with uv]]).
```bash
uv python install 3.15          # a managed CPython, separate from the system one
uv run python -VV               # Python 3.15.2 (main, Nov 24 2026, 17:00:04) [Clang 23.1.3 ]
uv run python                   # the REPL: read–eval–print loop, for trying things
```
The **REPL** ("read–eval–print loop") is the interactive prompt.[^1] Paste any example from these notes into it.

### 6. The running example
Every note adds one module to the scraper package. The finished package:

```text
job-board/scripts/scrape/
├─ pyproject.toml          # the uv project (Python Projects with uv)
├─ data/raw/jobs.jsonl     # 4 raw jobs from the scraper; the 4th is deliberately broken
├─ src/scrape/
│  ├─ jobs.py              # Seniority enum + the Job dataclass
│  ├─ clean.py             # raw dict → Job: parse_salary, normalize_seniority, split_tags
│  ├─ errors.py            # CleanError
│  ├─ decorators.py        # @timed, @retry
│  ├─ counters.py          # a closure that counts skipped rows
│  ├─ salary.py            # SalaryRange value class
│  ├─ sources.py           # the JobSource protocol
│  ├─ jsonl.py             # read_jsonl generator
│  ├─ pipeline.py          # generators: read → clean → filter
│  ├─ files.py, load.py    # context managers, error groups
│  ├─ typed.py             # RawJob TypedDict and generic helpers
│  ├─ fetch.py             # asyncio: fetch detail pages concurrently
│  ├─ stats.py, cli.py     # `scrape stats`
│  ├─ __main__.py          # `python -m scrape`
│  └─ report_html.py       # t-strings: safe HTML
└─ tests/                  # pytest
```
The raw input looks like this (one line of `data/raw/jobs.jsonl`):
```json
{"title": " Senior Python Developer ", "company": "Payne, Roberts and Davis", "location": "Stewartbury, AA", "remote": "yes", "seniority": "Sr.", "salary": "€50k–70k", "tags": "python, django ,Python", "posted": "2021-04-08", "url": "https://realpython.github.io/fake-jobs/jobs/senior-python-developer-0.html"}
```
`clean()` turns it into `Job(title='Senior Python Developer', …, seniority=<Seniority.SENIOR: 'senior'>, salary_min=50000, salary_max=70000, currency='EUR', …, tags=('python', 'django'))` (real output).

> [!note] `src/scrape/` here, `scrape/` in Web Scraping
> uv 0.12+ creates a `src/` layout by default; the [[_Web Scraping|Web Scraping]] notes show a flat `scripts/scrape/scrape/`. The package and its imports (`from scrape.clean import clean`) are the same. Why `src/` is the default: [[Python Projects with uv]].

## Use it when / skip it when

> [!ai] Added context, not from a source
> | Use Python when | Reach for something else when |
> |---|---|
> | scripts, data work, scraping, glue code, ML, quick CLIs | a hot loop must be as fast as C, Rust or Go and can't be pushed into a C-backed library |
> | the libraries you need are Python-first (pandas, httpx, Playwright) | you need one static binary to ship (see [[_Go\|Go]]) |
> | a team wants readable code fast | the code runs in a browser (see [[_JavaScript\|JavaScript]]) |

## Gotchas

> [!warning] `python` might not be the Python you think
> The system `python3` (3.14.10 on this machine) and a uv-managed 3.15.2 can live side by side. `uv run python` always uses the project's interpreter; check with `python -VV` when in doubt.

> [!warning] Tabs and spaces
> A block indented with a tab on one line and spaces on the next raises `TabError: inconsistent use of tabs and spaces in indentation` (real output).[^4] Let your editor insert 4 spaces.

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Setup with uv]]
> Separate the interpreter path from the language version. Two environments can report the same version and import different packages.
>
> Print both sys.executable and sys.version in each environment before debugging imports.

## Check yourself

> [!question]- Python is "interpreted". Is there a compile step?
> Yes. Source is compiled to bytecode (cached in `__pycache__/*.pyc`), which the CPython virtual machine runs.

> [!question]- What does the free-threaded build change?
> It disables the GIL, so threads run Python bytecode in parallel on several cores. It's a separate, optional build (`python3.15t`).

> [!question]- When does the body of a `def` run?
> Only when the function is called. The `def` statement itself runs when execution reaches it, creating the function object and binding its name.

> [!ai] Verified (2026-11-30, CPython 3.15.2 and 3.15.2 free-threaded via uv 0.13.10)
> `python -VV` for both builds, the `dis` output, `sys._is_gil_enabled()`, `sys._jit.is_available()` / `is_enabled()` with and without `PYTHON_JIT=1`, the `TabError` and `TypeError` messages, the `.pyc` names, and the `clean()` output were all printed by these interpreters. The thread timings come from one run on a 24-core machine; your numbers will differ.

## Related

→ [[Python Objects Names and Mutability]] · [[_Python|Python]] · [[_Programming Fundamentals|Programming Fundamentals]] · [[Python 3.14 and 3.15 Changes]] · [[Python Projects with uv]]

[^1]: [[src 2026-11-30 python docs]]: glossary.rst, "bytecode", "interpreted", "CPython", "REPL"
[^2]: [[src 2026-11-30 python docs]]: tutorial/appetite.rst, "Whetting Your Appetite"
[^3]: [[src 2026-11-30 python docs]]: reference/executionmodel.rst, "Binding of names"
[^4]: [[src 2026-11-30 python docs]]: reference/lexical_analysis.rst, "Indentation"
[^5]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst (intro, "Upgraded experimental JIT compiler"); whatsnew/3.14.rst (intro)
[^6]: [[src 2026-11-30 python docs]]: devguide versions.rst, "Status key"
[^7]: [[src 2026-11-30 python docs]]: python/cpython tags on GitHub (v3.15.2, v3.14.10, v3.16.0a2), checked 2026-11-30
[^8]: [[src 2026-11-30 python docs]]: glossary.rst, "global interpreter lock"
[^9]: [[src 2026-11-30 python docs]]: howto/free-threading-python.rst (intro); whatsnew/3.14.rst, "Free-threaded Python is officially supported"
[^10]: [[src 2026-11-30 python docs]]: howto/free-threading-python.rst, "Identifying free-threaded Python"
[^11]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "Binary releases for the experimental just-in-time compiler"

> [!lesson-nav] Python · 11 of 54
> [[Python First Importable Module|← Previous]] · [[_Python|Topic map]] · [[Python Objects Names and Mutability|Next → Objects Names and Mutability]]
