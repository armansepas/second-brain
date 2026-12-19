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
aliases: [Python imports, Python modules, Python packages, sys.path, sys.modules, __main__, relative imports, lazy import, circular import]
tags: [enriched, python, modules, imports]
---

# Python Modules Packages and Imports

> [!abstract] In one breath
> A **module** is a `.py` file that becomes an object when imported; its top-level code runs **once**, then it's cached in `sys.modules`. A **package** is a folder of modules (a module with a `__path__`). `import` searches `sys.path`, and Python 3.15 adds `lazy import` to defer loading until a name is first used.

## The story

`scripts/scrape/` started as one file. Now it has `jobs.py`, `clean.py`, `errors.py`, `jsonl.py`, `pipeline.py`, `cli.py`…
You want to run it as `python -m scrape stats data/raw/jobs.jsonl`, have the tests import `scrape.clean`, and stop hitting baffling errors: "attempted relative import with no known parent package", "partially initialized module".
And `scrape stats` shouldn't wait for the heavy report libraries that only `scrape report` needs.

## The picture

```mermaid
flowchart TD
  I["import scrape.clean"] --> C{"'scrape.clean' in<br/>sys.modules?"}
  C -->|yes| B["bind the cached module object<br/>(no code runs)"]
  C -->|no| P["import parent 'scrape' first<br/>(runs scrape/__init__.py)"]
  P --> F["finders search:<br/>built-ins → frozen → sys.path / scrape.__path__"]
  F -->|"not found"| E["ModuleNotFoundError"]
  F -->|found| S["create module object,<br/>put it in sys.modules"]
  S --> X["loader executes clean.py<br/>top to bottom (once)"]
  X --> B
```
*The cache is checked first; a module is registered in `sys.modules` before its code runs, which is what makes circular imports half-work.*[^1]

## How it works

### 1. A module is an object with a namespace
A module is a file of definitions and statements; the file name minus `.py` is the module name, available inside as `__name__`.[^2] Importing it creates a **module object** whose attributes are the file's global names.[^1]
Each module has its own private global namespace, so `clean.py`'s `SALARY` can't collide with another module's `SALARY`.[^2]

Real output on 3.15.2 from `scripts/scrape/`:
```python
import sys, scrape.clean as c
type(c), c.__name__            # (<class 'module'>, 'scrape.clean')
c.__file__                     # '…/scripts/scrape/src/scrape/clean.py'
sys.modules["scrape.clean"] is c, "scrape" in sys.modules   # (True, True): the parent package was imported too
sorted(k for k in vars(c) if not k.startswith("__"))[:4]     # ['CURRENCIES', 'CleanError', 'Job', 'SALARY']
```
`CleanError` and `Job` show up in `clean`'s namespace because `from … import` **binds names** in the importing module; it doesn't copy code.[^1]

### 2. Top-level code runs once
A module's statements run only the **first** time it's imported (and when it's run as a script).[^2] Later imports just bind the cached object from `sys.modules`.[^1]

**Pattern** (real output)
```python
# settings.py
print("running settings.py top-level code")
TIMEOUT = 10

# app.py
import settings          # prints once…
import settings          # …cached: nothing printed
from settings import TIMEOUT
print(TIMEOUT, __name__) # 10 __main__
```
So keep module top levels cheap: define functions, classes and constants. Do the work inside `main()`.

### 3. Where Python looks: `sys.path`
Python first checks built-in modules, then searches the directories in `sys.path`: the script's directory, `PYTHONPATH`, then the installation default including `site-packages`.[^3]
What goes first depends on how you start Python:[^4]

| You run | `sys.path[0]` | Consequence |
|---|---|---|
| `python script.py` | the script's folder | a local `json.py` there would shadow the stdlib `json` |
| `python -m pkg.mod` | the current directory | run from the project root |
| `python -c …` / REPL | `''` (current dir) | same |
| `python -P …` | nothing prepended | the safe option |

A uv project's `.venv` puts your installed package and its dependencies in `site-packages`, which is how `import scrape` works from anywhere inside it ([[Python Projects with uv]]).

### 4. Packages and `__init__.py`
A **package** is a module that has a `__path__`; think of it as a folder of modules, written with dotted names (`scrape.clean`).[^5]
A regular package needs `__init__.py`; it runs when the package is first imported and can be empty.[^6] Real check: `hasattr(scrape, "__path__")` → `True`, `hasattr(scrape.clean, "__path__")` → `False`.

**In the job board** (`scripts/scrape/`: the layout `uv init` creates since uv 0.12, with a `src/` folder)
```text
scripts/scrape/
├─ pyproject.toml
├─ data/raw/jobs.jsonl
├─ src/
│  └─ scrape/            # the package: `import scrape`
│     ├─ __init__.py     # runs on first `import scrape`; keep it small
│     ├─ __main__.py     # runs on `python -m scrape`
│     ├─ cli.py          # argparse front end
│     ├─ jobs.py · clean.py · errors.py
│     └─ jsonl.py · pipeline.py · sources.py · files.py
└─ tests/
```

| Choice | Why it won | The alternative, and why it lost |
|---|---|---|
| `src/scrape/` | the package is only importable once **installed** into the venv, so tests run against what you'd ship | `scrape/` next to `pyproject.toml` (flat): works, but `python` started in the project root imports the raw folder by accident |
| one package, many small modules | one import name, each file has one job | many top-level modules: their names compete with everything else on `sys.path` |
[^7]

> [!note] Web Scraping uses the flat layout
> [[_Web Scraping|Web Scraping]] writes `scripts/scrape/scrape/models.py` etc. (no `src/`). Same package, same imports (`from scrape.models import ScrapedJob`); only the folder differs. uv's own docs: before v0.12, `uv init` didn't define a build system for applications.[^7]

Real proof that `src/` isolates the code: from `scripts/scrape/`, a Python **outside** the venv gets `ModuleNotFoundError: No module named 'scrape'`, while `uv run python -c "import scrape"` works.

### 5. Absolute vs relative imports
**Absolute** imports name the full path (`from scrape.clean import clean`). **Relative** imports use dots from the current package (`from .clean import clean`, `from ..x import y`).[^8]
Relative imports depend on the current module's package, and a file run directly as a script has none: so they fail there.[^8]

| | Absolute `from scrape.jobs import Job` | Relative `from .jobs import Job` |
|---|---|---|
| Reads as | the full address | "next to me" |
| Survives renaming the package | no | yes |
| Works in a file run as `python file.py` | yes | **no** |
| The job board uses | **this**: grep-able, works in scripts and tests | inside `__main__.py`-style package internals, if you like |

Real 3.15.2: `python pkg/run.py` with a relative import → `ImportError: attempted relative import with no known parent package`; `python -m pkg.run` works, because `-m` imports it **as part of** `pkg`.

### 6. `__name__ == "__main__"` and `python -m`
The module Python starts running is the **top-level code environment**, and its `__name__` is `"__main__"` instead of its real name.[^9]
A package's `__main__.py` runs on `python -m package`. The docs' advice: keep it short, import the real function from another module, and skip the `if __name__` guard there.[^9]

**Pattern** (any module that is also a script)
```python
def main() -> int:
    ...
    return 0

if __name__ == "__main__":     # True when run directly, False when imported (e.g. by tests)
    raise SystemExit(main())
```

**In the job board** (`scripts/scrape/src/scrape/__main__.py`: the `python -m scrape` entry; the logic stays in `cli.py`, see [[Python Standard Library Highlights]])
```python
"""`python -m scrape …` runs this file. Keep it tiny: the logic lives in cli.py."""
import sys

from scrape.cli import main

sys.exit(main())               # main() returns an int → the process exit code
```
Real run: `uv run python -m scrape stats data/raw/jobs.jsonl -v` prints `WARNING scrape.cli: line 4 skipped: salary: cannot clean 'lots'`, then the stats JSON (`"jobs": 3`, …), and exits `0`.

### 7. `lazy import` (new in 3.15)
`lazy` is a **soft keyword** (a word that's only special in one position) placed before `import` or `from`. It binds a lightweight proxy; the module is loaded on first use of the name.[^10]
Errors in a lazily imported module surface **at first use**, not at the import line.[^10]

Real output on 3.15.2:
```python
import sys, types
lazy import json
lazy from pathlib import Path
lazy import not_a_real_module           # no error yet!

"json" in sys.modules                   # False: not loaded
isinstance(globals()["json"], types.LazyImportType)   # True: a proxy
json.dumps({"ok": True})                # '{"ok": true}': loads json now
type(globals()["json"]).__name__        # 'module': the proxy was replaced by the real module
not_a_real_module.thing                 # ModuleNotFoundError: No module named 'not_a_real_module'
```

**In the job board:** `cli.py` could declare its heavy report dependencies lazily, so `scrape stats` never pays for them. A stand-in module that sleeps 0.5 s at import shows the effect (real timings):
```python
lazy import heavy_report                  # at the top, with the other imports

def main(argv: list[str]) -> str:
    if argv[0] == "report":
        return heavy_report.build()       # only this path pays the import
    return "stats done"
# python tool.py stats   → stats done 0.00s
# python tool.py report  → report built 0.50s
```

| Rule | Real 3.15.2 result |
|---|---|
| only at module scope | inside a function: `SyntaxError: lazy import not allowed inside functions` |
| not inside `try`/`except` | `SyntaxError: lazy import not allowed inside try/except blocks` |
| no `lazy from m import *`, no lazy `__future__` | `SyntaxError`[^10] |
| older Pythons | 3.14 says `SyntaxError: invalid syntax`; use `__lazy_modules__ = ["json"]` instead, which makes plain `import json` lazy on 3.15 and is ignored before |
| make **every** import lazy | `python -X lazy_imports=all` or `PYTHON_LAZY_IMPORTS=all` |
[^10][^11]

> [!ai] Lazy changes *when* side effects happen
> Not from the docs, but it follows from "loaded on first use": a module whose top-level code registers plugins or prints warnings now does so at first use, maybe never. Keep `lazy` for heavy, side-effect-free libraries.

## Gotchas

> [!warning] Circular imports: "partially initialized module"
> If `scrape/jobs.py` does `from scrape.clean import clean` and `clean.py` does `from scrape.jobs import make_job`, Python registers `jobs` in `sys.modules`, starts `clean`, which asks `jobs` for a name it hasn't defined yet. Real 3.15.2: `ImportError: cannot import name 'make_job' from partially initialized module 'circ.jobs' (most likely due to a circular import)`.[^1] Fix: move the shared piece to a third module (that's why `Job` lives in `jobs.py` and `CleanError` in `errors.py`, and only `clean.py` imports both).

> [!warning] Don't name a file after a module you import
> A `json.py` or `pandas.py` in your script's folder is found first (it's `sys.path[0]`) and shadows the real one.[^3][^4] 3.15's `ImportError` even suggests "consider renaming" the file.

> [!warning] Editing a module doesn't reload it in a running process
> Each module is imported only once per interpreter session, so restart the REPL, or use `importlib.reload(module)` for one module you're testing interactively.[^2]

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Setup with uv]]
> A local file called json.py can shadow the standard library when its directory comes first. The resulting partial import can resemble a dependency cycle.
>
> Inspect the imported module’s __file__, rename the conflicting file and start a fresh process to eliminate cached modules.

## Check yourself

> [!question]- You `import scrape.clean` twice in one process. How many times does `clean.py` run?
> Once. The second import finds `'scrape.clean'` in `sys.modules` and just binds the name.

> [!question]- Why does `from .clean import clean` fail when you run `python src/scrape/cli.py`, but work under `python -m scrape`?
> A file run directly is `__main__` with no parent package, so relative imports have nothing to be relative to. `-m` imports it as part of the `scrape` package.

> [!question]- Where does a `lazy import`'s `ModuleNotFoundError` appear?
> At the first use of the name, not on the `lazy import` line.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> Every output above was printed by CPython 3.15.2 (uv-managed): the module-object attributes, once-only execution, `sys.path[0] == ''` for `-c`, the relative-import `ImportError`, `-m pkg.run`, the circular-import message, `python -m scrape stats …` (exit 0), the src-layout `ModuleNotFoundError` outside the venv, and all `lazy import` rows (proxy type, reification, deferred `ModuleNotFoundError`, both `SyntaxError`s, `__lazy_modules__`, `-X lazy_imports=all`, `PYTHON_LAZY_IMPORTS=all`, the 0.00 s/0.50 s timings). `/usr/bin/python3.14` gave `SyntaxError: invalid syntax` on `lazy import`. `__main__.py` and a module using `lazy import` pass `mypy --strict` and `pyright`. The `heavy_report` module is a stand-in, not part of the package.

## Related

← [[Python Exceptions and Context Managers]] · → [[Python Type Hints and Type Checkers]] · [[Python Projects with uv]] · [[Python Testing with pytest]] · [[Python 3.14 and 3.15 Changes]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: reference/import.rst, intro, "The module cache", "Finders and loaders", "Loading"
[^2]: [[src 2026-11-30 python docs]]: tutorial/modules.rst, intro and "More on Modules"
[^3]: [[src 2026-11-30 python docs]]: tutorial/modules.rst, "The Module Search Path"
[^4]: [[src 2026-11-30 python docs]]: library/sys.rst, `sys.path`
[^5]: [[src 2026-11-30 python docs]]: reference/import.rst, "Packages"
[^6]: [[src 2026-11-30 python docs]]: tutorial/modules.rst, "Packages"
[^7]: [[src 2026-11-30 python docs]]: uv docs/concepts/projects/init.md, "Creating projects", "Applications", "Libraries" (uv 0.13.10)
[^8]: [[src 2026-11-30 python docs]]: tutorial/modules.rst, "Intra-package References"
[^9]: [[src 2026-11-30 python docs]]: library/__main__.rst, "What is the top-level code environment?" and "__main__.py in Python Packages" (Idiomatic Usage)
[^10]: [[src 2026-11-30 python docs]]: reference/simple_stmts.rst, "Lazy imports" and "Compatibility via __lazy_modules__"
[^11]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "PEP 810: Explicit lazy imports"

> [!lesson-nav] Python · 22 of 54
> [[Python Exceptions and Context Managers|← Previous]] · [[_Python|Topic map]] · [[Python Type Hints and Type Checkers|Next → Type Hints and Type Checkers]]
