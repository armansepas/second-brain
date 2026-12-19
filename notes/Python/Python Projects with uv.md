---
type: howto
status: draft
sources: ["[[src 2026-11-30 python docs]]"]
created: 2026-11-30
updated: 2026-12-16
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [uv, pyproject.toml, uv.lock, uv run, uvx, virtual environment, venv, inline script metadata]
tags: [enriched, python, uv, tooling, packaging]
---

# Python Projects with uv

> [!abstract] In one breath
> **uv** is one fast tool for the whole project: it installs Python, creates the `.venv`, adds dependencies to `pyproject.toml`, pins exact versions in `uv.lock`, and runs your code with `uv run` (uv 0.13.10, as of 2026-11).
> Learn five commands: `uv init`, `uv add`, `uv run`, `uv sync`, `uv lock --upgrade-package`.

> [!tip] New project in December 2026
> Start with [[Python Setup with uv]] on 0.13.16. The November examples below retain the versions used for their recorded runs.

## The story

`scripts/scrape/` needs Python 3.15, httpx, and pytest for development. On your laptop it works. On CI it fails, because CI installed a newer httpx, and your teammate's machine has Python 3.12.
You need one file that says what the project needs, one file that records exactly what was installed, and one command that makes any machine match.

## The picture

```mermaid
flowchart TB
  PY["pyproject.toml<br/>what you want<br/>httpx>=0.29.0"] -->|"uv lock"| LOCK["uv.lock<br/>exactly what resolved<br/>httpx 0.29.0 + 12 more"]
  LOCK -->|"uv sync"| VENV[".venv/<br/>installed packages"]
  VENV -->|"uv run …"| CMD["your command"]
  ADD["uv add httpx"] --> PY
  RUN["uv run"] -.->|"checks and syncs<br/>first, every time"| LOCK
```
*You edit the left side; uv keeps the rest in step. `uv run` re-checks the lockfile and environment before every command.*[^1]

## How it works

### 1. Install uv and Python
```bash
uv self update                 # upgrade uv itself to the latest release
uv python install 3.15         # downloads a managed CPython build
uv python list                 # what's installed and available
```
"Python does not publish official distributable binaries", so uv downloads builds from Astral's `python-build-standalone` project.[^2] It installs a versioned `python3.15` on your `PATH`; plain `python` only with the experimental `--default` flag.[^2]

> [!warning] The system uv here is 0.6.16
> This machine's `uv` is 0.6.16. Everything in this note was verified with **uv 0.13.10** (released 2026-11-24).[^3] Run `uv self update` first; 0.6 has a different `uv init` default (see below) and doesn't know Python 3.15.

### 2. Create the project
```bash
cd job-board/scripts
uv init scrape --python 3.15 --author-from none   # --author-from none: don't copy your git name/email in
```
Real result: the package lives in `src/`, with a build system, because uv now "prefers to define a build system and place source files in a dedicated `src/<project_name>/` directory".[^4]
```text
scripts/scrape/
├─ .python-version     # "3.15": the Python uv uses for .venv
├─ README.md
├─ pyproject.toml      # what the project needs (you edit this, or uv add does)
└─ src/
   └─ scrape/
      └─ __init__.py   # def main(): print("Hello from scrape!")
```
`uv run scrape` builds and installs the package, creates `.venv`, and prints `Hello from scrape!`. The first project command also creates `uv.lock`.[^1]

| Template | Command | You get |
|---|---|---|
| application (default) | `uv init` | `src/<name>/`, build system, a `[project.scripts]` command[^4] |
| library | `uv init --lib` | the same plus `py.typed`, for publishing[^4] |
| no build system | `uv init --no-package` | a flat `main.py`, not installed as a package[^4] |
| single script | `uv init --script x.py` | inline metadata, no project (section 7) |

> [!note] Why the Web Scraping notes show `scripts/scrape/scrape/`
> "Prior to v0.12, uv did not define a build system for applications by default."[^4] [[_Web Scraping|Web Scraping]] uses that flat layout (package next to `pyproject.toml`). This topic uses the current default, `scripts/scrape/src/scrape/`. Imports are identical either way: `from scrape.models import ScrapedJob`.

### 3. `pyproject.toml`: what you want
**In the job board** (`scripts/scrape/pyproject.toml` after the commands in section 4; real output, `description` and `readme` lines trimmed)
```toml
[project]
name = "scrape"
version = "0.1.0"
requires-python = ">=3.15"
dependencies = [
    "httpx>=0.29.0",            # uv add httpx: a lower bound, not a pin
]

[project.scripts]
scrape = "scrape.cli:main"      # `uv run scrape stats …` calls scrape/cli.py:main()

[build-system]
requires = ["uv_build>=0.13.10,<0.14.0"]
build-backend = "uv_build"

[dependency-groups]
dev = [
    "pytest>=9.2.0",            # uv add --dev pytest: not shipped, installed for you by default
]
```
`[project.scripts]` started as `scrape = "scrape:main"`; pointing it at `scrape.cli:main` makes the `stats` command from [[Python Standard Library Highlights]] the `scrape` command.

### 4. Dependencies
```bash
uv add httpx                       # adds to [project].dependencies, updates uv.lock and .venv
uv add --dev pytest mypy           # dev-only: [dependency-groups].dev (PEP 735)
uv remove httpx                    # removes it and its now-unused deps (real: - httpx, - idna)
uv lock --upgrade-package httpx    # move one package to its newest allowed version, keep the rest
uv tree                            # who needs what
```
The `dev` group is special: it's "synced by default", and `--no-dev` leaves it out (for production images).[^5]

Real `uv tree` (excerpt):
```text
scrape v0.1.0
├── httpx v0.29.0
│   ├── anyio v4.16.0
│   ├── certifi v2026.11.20
│   ...
└── pytest v9.2.0 (group: dev)
```

### 5. `uv.lock`: what you got
"`uv.lock` is a cross-platform lockfile that contains exact information about your project's dependencies."[^1] It covers every OS and Python version at once, so one file serves Linux CI and your Mac.[^6]

| File | Commit it? | Edit it? |
|---|---|---|
| `pyproject.toml` | yes | yes (or `uv add`) |
| `uv.lock` | **yes**: "should be checked into version control"[^1] | never by hand[^1] |
| `.venv/` | no: uv excludes it from git itself[^6] | never (see Gotchas) |
| `.python-version` | yes | `uv python pin 3.15` |

### 6. Run things: `uv run` and `uv sync`
"Prior to every `uv run` invocation, uv will verify that the lockfile is up-to-date with the `pyproject.toml`, and that the environment is up-to-date with the lockfile."[^1] So you never activate anything.
```bash
uv run scrape stats data/raw/jobs.jsonl    # the project's command
uv run pytest                              # dev tools from the dev group
uv run mypy --strict src                   # any command, inside .venv
uv sync --locked                           # CI: install exactly uv.lock, fail if it's stale
```
On CI, `--locked` refuses to fix a stale lockfile. Real error after editing `pyproject.toml` without locking:
```text
error: The lockfile at `uv.lock` needs to be updated, but `--locked` was provided.
  cause: Requirements for `scrape==0.1.0` differ; added: idna
```
The project itself is installed **editable**: edits in `src/` show up without re-syncing.[^7]

### 7. One-off scripts with inline metadata
Not everything is part of the package. A throwaway script can carry its own dependencies in a comment block (the "inline script metadata" standard, PEP 723).[^8]

**In the job board** (`scripts/scrape/peek_jobs.py`: a quick look at raw data, not worth adding `rich` to the project)
```python
# /// script
# requires-python = ">=3.15"
# dependencies = [
#     "rich>=15.0.0",
# ]
# ///
"""Show the raw scraped jobs as a table."""
import json, sys
from pathlib import Path
from rich.table import Table
from rich.console import Console

table = Table("title", "seniority", "salary")
for line in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
    raw = json.loads(line)
    table.add_row(raw["title"].strip(), raw["seniority"], raw["salary"] or "-")
Console(width=60).print(table)
```
```bash
uv init --script peek_jobs.py --python 3.15   # writes the empty /// script block
uv add --script peek_jobs.py rich             # fills in dependencies (real result above)
uv run peek_jobs.py data/raw/jobs.jsonl       # uv builds a throwaway env with rich, then runs
uv lock --script peek_jobs.py                 # optional: writes peek_jobs.py.lock next to it
```
Before `uv add --script`, the same run failed with `ModuleNotFoundError: No module named 'rich'`. `uv run --with rich peek_jobs.py` also works, without editing the file.[^8]

### 8. Tools: `uvx`
**Tools** are packages you run as commands (ruff, pycowsay), not import. `uvx` is "exactly equivalent" to `uv tool run`: it runs the tool in a temporary, cached environment, isolated from the project.[^9]
```bash
uvx ruff@0.15.0 --version      # real: ruff 0.15.0
uv tool install ruff           # put it on PATH permanently (rarely needed)
```
Use `uvx` for tools you don't need pinned; use `uv add --dev` for tools the project's CI relies on (pytest, mypy).

## Gotchas

> [!warning] Don't `pip install` into `.venv`
> "It is *not* recommended to modify the project environment manually, e.g., with `uv pip install`." Use `uv add`, or `uvx` / `uv run --with` for one-offs.[^6] Otherwise the next `uv sync` and your teammates won't know about it.

> [!warning] `uv init` copies your git identity into `pyproject.toml`
> Without `--author-from none`, `uv init` fills `authors = [{ name = …, email = … }]` from your git config (real behaviour in 0.13.10). Fine for private repos; check before publishing.

> [!warning] `uv run` keeps packages you removed from the lockfile
> "`uv run` does not remove extraneous packages … from the environment by default."[^1] Run `uv sync` to make `.venv` exactly match.

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Setup with uv]]
> A lockfile can be consistent while the editor uses another interpreter. Compare the path in the editor with the path printed by uv run.
>
> Run uv sync --locked from a clean checkout first. A stale lock should fail CI before tests can mutate the resolution.

## Check yourself

> [!question]- Which file pins `httpx` to exactly 0.29.0, and which only says ">=0.29.0"?
> `uv.lock` pins the exact version; `pyproject.toml` holds the range you asked for.

> [!question]- CI should install exactly what you tested and fail loudly otherwise. Which command?
> `uv sync --locked` (then `uv run pytest`). It errors if `uv.lock` is out of date instead of updating it.

> [!question]- You need `rich` for one exploratory script. Add it to the project?
> No: put it in the script's inline metadata with `uv add --script peek_jobs.py rich`, or run `uv run --with rich peek_jobs.py`.

> [!ai] Verified (2026-11-30, uv 0.13.10, CPython 3.15.2)
> In a scratch folder: `uv init scrape --python 3.15 --author-from none` (file list and `pyproject.toml` as shown), `uv run scrape` → `Hello from scrape!`, `uv add httpx` (0.29.0), `uv add --dev pytest` (9.2.0), `uv tree`, `uv lock --upgrade-package httpx`, the `uv sync --locked` error, `uv remove httpx`, `uvx ruff@0.15.0 --version`, and the `peek_jobs.py` script with `uv init --script`, `uv add --script`, `uv run --with` and `uv lock --script`. `uv run scrape stats data/raw/jobs.jsonl` ran with the entry point changed to `scrape.cli:main`. uv 0.6.16 (the system copy) was not used.

## Related

[[Python Modules Packages and Imports]] · [[Python Testing with pytest]] · [[Python Standard Library Highlights]] · [[Python Overview]] · [[pandas Overview]] (uses `uv add pandas`) · [[_Code Quality|Code Quality]] (the TS side's lint and CI) · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: uv docs/guides/projects.md, "Project structure", "`uv.lock`", "Running commands"
[^2]: [[src 2026-11-30 python docs]]: uv docs/guides/install-python.md, "Getting started"
[^3]: [[src 2026-11-30 python docs]]: uv CHANGELOG.md, 0.13.10 ("Released on 2026-11-24") and 0.13.0 ("Use Python 3.15 as the default stable version")
[^4]: [[src 2026-11-30 python docs]]: uv docs/concepts/projects/init.md, "Creating projects", "Applications", "Libraries", "Creating a project without a build system"
[^5]: [[src 2026-11-30 python docs]]: uv docs/concepts/projects/dependencies.md, "Development dependencies", "Default groups"
[^6]: [[src 2026-11-30 python docs]]: uv docs/concepts/projects/layout.md, "The project environment", "The lockfile"
[^7]: [[src 2026-11-30 python docs]]: uv docs/concepts/projects/sync.md, "Editable installation"
[^8]: [[src 2026-11-30 python docs]]: uv docs/guides/scripts.md, "Running a script with dependencies", "Creating a Python script", "Declaring script dependencies", "Locking dependencies"
[^9]: [[src 2026-11-30 python docs]]: uv docs/concepts/tools.md, "The `uv tool` interface"

> [!lesson-nav] Python · 26 of 54
> [[Python Standard Library Highlights|← Previous]] · [[_Python|Topic map]] · [[Python Testing with pytest|Next → Testing with pytest]]
