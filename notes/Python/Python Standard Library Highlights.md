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
aliases: [Python stdlib, standard library, batteries included, argparse, pathlib, collections Counter]
tags: [enriched, python, stdlib]
---

# Python Standard Library Highlights

> [!abstract] In one breath
> Python ships with a large standard library ("batteries included"): files, JSON, CSV, dates, regex, logging, CLIs, SQLite, subprocesses, compression and profiling, all without installing anything.
> Before reaching for a package, check here. This note maps everyday jobs to modules, then builds the scraper's `scrape stats` command with five of them.

## The story

You want a quick command, `scrape stats data/raw/jobs.jsonl`, that prints how many jobs per seniority, the top tags and the lowest salary per currency.
The temptation is to add pandas, click and loguru. You need none of them for this: everything is already installed with Python.

## The picture

```mermaid
flowchart TB
  ARGS["argv<br/>stats data/raw/jobs.jsonl"] --> AP["argparse<br/>parse the command"]
  AP --> PL["pathlib<br/>open the file"]
  PL --> JS["json<br/>one dict per line"]
  JS --> CL["clean()<br/>(our code)"]
  CL -->|"CleanError"| LG["logging<br/>warn, skip line"]
  CL --> CO["collections<br/>Counter, defaultdict"]
  CO --> OUT["json.dumps<br/>print the summary"]
```
*Each box is a standard-library module, except `clean()`. Bad lines go to the logger instead of crashing the run.*[^1]

## The map: which module for which job

| You need to… | Module | One-line example |
|---|---|---|
| work with paths and files | `pathlib` | `Path("data") / "raw" / "jobs.jsonl"` |
| read/write JSON | `json` | `json.loads(line)`, `json.dumps(obj, indent=2)` |
| read/write CSV | `csv` | `csv.DictReader(f)` (pandas for analysis: [[_pandas\|pandas]]) |
| count, group, default values | `collections` | `Counter`, `defaultdict(list)`, `deque` |
| combine iterators | `itertools` | `batched(urls, 4)`, `groupby`, `chain` |
| cache, partial functions | `functools` | `@cache`, `partial`, `reduce` |
| dates, times, time zones | `datetime`, `zoneinfo` | `dt.astimezone(ZoneInfo("Europe/Berlin"))` |
| text patterns | `re` | `re.fullmatch(r"€(\d+)k", s)` |
| log what happened | `logging` | `log = logging.getLogger(__name__)` |
| command-line arguments | `argparse` | subcommands, `--help` for free |
| run another program | `subprocess` | `subprocess.run([...], check=True)` |
| read config (`pyproject.toml`) | `tomllib` | read-only; TOML 1.1.0 since 3.15[^2] |
| a small SQL database in a file | `sqlite3` | `with con:` commits or rolls back[^3] |
| threads or processes for a batch | `concurrent.futures` | `ThreadPoolExecutor`, `ProcessPoolExecutor`[^4] |
| async I/O | `asyncio` | see [[Python Async with asyncio]] |
| compress data | `compression.zstd` (3.14) | `zstd.compress(data)`[^5] |
| find what's slow | `profiling.sampling` (3.15) | `python -m profiling.sampling run script.py`[^6] |
| test | `unittest` | the scraper uses pytest: [[Python Testing with pytest]] |

The tutorial: "Python has a 'batteries included' philosophy."[^7]

## How it works

### 1. A CLI with argparse
**Pattern:** a parser, subcommands, typed arguments.
```python
parser = argparse.ArgumentParser(prog="scrape")
sub = parser.add_subparsers(dest="command", required=True)   # `scrape <command>`
p = sub.add_parser("stats", help="summarise a raw jobs.jsonl file")
p.add_argument("path", type=Path)                              # converted to a Path for you
args = parser.parse_args(argv)                                 # argv=None → sys.argv[1:]
```
You get `--help` and error messages without writing them. Real output of `scrape stats` with no path: `scrape stats: error: the following arguments are required: path` (exit code 2).

### 2. Counting with collections
`Counter` "is a dict subclass for counting hashable objects".[^8] `defaultdict(list)` creates the empty list the first time a key is used, so there's no `if key not in d` dance.[^8]

**Pattern**
```python
from collections import Counter, defaultdict
tags = Counter()                   # missing keys count as 0
tags.update(["python", "django"])  # count every item
salaries = defaultdict(list)       # missing keys start as []
salaries["EUR"].append(50_000)
```

### 3. The whole command
**In the job board** (`scripts/scrape/src/scrape/cli.py`: the command-line face of the package; the logic stays in `clean.py`)
```python
log = logging.getLogger(__name__)              # "scrape.cli": one logger per module

def read_jobs(path: Path) -> Iterator[Job]:
    """Yield cleaned jobs; log and skip lines that don't clean."""
    with path.open(encoding="utf-8") as f:     # explicit encoding: same result on every OS
        for lineno, line in enumerate(f, start=1):
            try:
                yield clean(json.loads(line))
            except CleanError as e:
                log.warning("line %d skipped: %s", lineno, e)   # %-args: formatted only if logged

def stats(jobs: Iterator[Job]) -> dict[str, object]:
    by_seniority: Counter[str] = Counter()
    tags: Counter[str] = Counter()
    salaries: defaultdict[str, list[int]] = defaultdict(list)   # currency -> lower bounds
    for job in jobs:
        by_seniority[job.seniority or "unknown"] += 1
        tags.update(job.tags)
        if job.salary_min is not None and job.currency is not None:
            salaries[job.currency].append(job.salary_min)
    return {
        "jobs": by_seniority.total(),
        "by_seniority": dict(by_seniority.most_common()),
        "top_tags": dict(tags.most_common(3)),
        "min_salary": {cur: min(v) for cur, v in salaries.items()},
    }
```
`read_jobs` is a generator, so a 1 GB file is never in memory at once (see [[Python Iterators and Generators]]).

> [!example]- `scripts/scrape/src/scrape/cli.py`: `main()` and a real run
> ```python
> def main(argv: Sequence[str] | None = None) -> int:
>     parser = argparse.ArgumentParser(prog="scrape", description="Job board scraper tools")
>     sub = parser.add_subparsers(dest="command", required=True)
>     p_stats = sub.add_parser("stats", help="summarise a raw jobs.jsonl file")
>     p_stats.add_argument("path", type=Path)
>     p_stats.add_argument("-v", "--verbose", action="store_true", help="log skipped lines")
>     args = parser.parse_args(argv)
>
>     logging.basicConfig(level=logging.INFO if args.verbose else logging.ERROR,
>                         format="%(levelname)s %(name)s: %(message)s")
>     print(json.dumps(stats(read_jobs(args.path)), indent=2, ensure_ascii=False))
>     return 0
> ```
> Wired up as the `scrape` command in `pyproject.toml` (see [[Python Projects with uv]]). Real output of `uv run scrape stats data/raw/jobs.jsonl -v` on the 4-line sample:
> ```text
> WARNING scrape.cli: line 4 skipped: salary: cannot clean 'lots'
> {
>   "jobs": 3,
>   "by_seniority": {"senior": 1, "mid": 1, "lead": 1},
>   "top_tags": {"python": 1, "django": 1, "law": 1},
>   "min_salary": {"EUR": 50000, "USD": 90000}
> }
> ```
> (The nested objects are printed one key per line; shown compact here.)

### 4. Small tools worth knowing (real outputs)
```python
from datetime import datetime, UTC
from zoneinfo import ZoneInfo
scraped = datetime(2026, 11, 30, 23, 30, tzinfo=UTC)        # always store aware UTC datetimes
scraped.astimezone(ZoneInfo("Europe/Berlin")).isoformat()  # '2026-12-01T00:30:00+01:00'

from itertools import batched
[len(b) for b in batched(urls, 4)]                         # [4, 4, 2]: 10 URLs in chunks of 4

from functools import cache
@cache                                                     # remembers results per argument
def slug(title: str) -> str: ...
slug.cache_info()                                          # CacheInfo(hits=1, misses=1, maxsize=None, currsize=1)

import tomllib
with open("pyproject.toml", "rb") as f:                    # tomllib wants binary mode
    tomllib.load(f)["project"]["requires-python"]          # '>=3.15'

from compression import zstd                               # new in 3.14
len(zstd.compress(raw))                                    # 56550 bytes of repeated JSONL -> 479
```
`zoneinfo` uses "the IANA time zone database" (the system's copy when there is one).[^9]

### 5. SQLite and subprocess in two lines each
```python
con = sqlite3.connect("jobs.db")
with con:                                       # commits if the block succeeds, rolls back if it raises
    con.executemany("insert into job values (?, ?)", rows)   # ? placeholders: never f-strings in SQL

r = subprocess.run(["git", "--version"], capture_output=True, text=True, check=True)
r.stdout                                        # 'git version 2.56.1\n'; check=True raises on a non-zero exit
```
For real SQL modelling, see [[_SQL|SQL]].

### 6. Find what's slow: the sampling profiler (3.15)
3.15 adds a `profiling` package; `profiling.sampling` (nicknamed Tachyon) periodically captures stack traces, with "virtually zero overhead".[^6] `cProfile` stays as an alias of `profiling.tracing`.[^6]
```bash
uv run python -m profiling.sampling run --pstats busy.py         # or --flamegraph -o profile.html
```
Real excerpt, cleaning 60 000 lines:
```text
nsamples   sample%  ...  filename:lineno(function)
   14/18      16.9  ...  clean.py:55(clean)
   13/22      15.7  ...  clean.py:40(split_tags)
```
`attach <pid>` profiles an already-running process, with no restart.[^6]

## Gotchas

> [!warning] `tomllib` only reads
> "This module does not support writing TOML."[^2] To change `pyproject.toml`, use `uv add` or edit it by hand.

> [!warning] Unconfigured logging hides `info` and `debug`
> "The root logger is created with level `WARNING`", so `log.info(...)` prints nothing until you configure it.[^10] Call `logging.basicConfig(...)` once, in `main()` (as the docs' `myapp.py` does); library modules only call `logging.getLogger(__name__)`.[^10]

> [!warning] `groupby` only groups neighbours
> It "generates a break or new group every time the value of the key function changes", so "the iterable needs to already be sorted on the same key function".[^11] Real output on sorted words: `{'d': ['django'], 'g': ['go'], 'p': ['python', 'pandas']}`.

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Decimal Money]]
> A source supplies both an hourly rate and a closing time. Choose the representation before computing a summary.
>
> Keep the original rate text for Decimal and use an aware datetime for the instant. Reject absent units and offsets at the boundary.

## Check yourself

> [!question]- You need to count tags across 10 000 jobs. Which structure?
> `collections.Counter`: `tags.update(job.tags)` per job, then `tags.most_common(10)`.

> [!question]- Why does `read_jobs` log and continue instead of raising?
> One bad line shouldn't stop a nightly run. `log.warning` records which line was skipped and why, and the summary covers the rest.

> [!question]- Which stdlib module finds the slowest function in a running scraper without restarting it?
> `profiling.sampling` (3.15): `python -m profiling.sampling attach <pid>`.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `cli.py` passes `mypy --strict` and `pyright`. The `stats` output, the argparse error, and every value in section 4 are real outputs. The SQLite snippet ran against an in-memory DB; `subprocess.run(["git", "--version"], ...)` returned the output shown. `profiling.sampling run --pstats` ran on a 60 000-line cleaning loop.

## Related

[[Python Async with asyncio]] · [[Python Projects with uv]] · [[Python Iterators and Generators]] · [[Python Exceptions and Context Managers]] · [[Web Scraping Storing Results]] (csv and JSON Lines in depth) · [[_pandas|pandas]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: library/argparse.rst, library/pathlib.rst, library/json.rst, library/logging.rst, library/collections.rst (intros)
[^2]: [[src 2026-11-30 python docs]]: library/tomllib.rst (intro); whatsnew/3.15.rst, tomllib
[^3]: [[src 2026-11-30 python docs]]: library/sqlite3.rst, "How to use the connection context manager"
[^4]: [[src 2026-11-30 python docs]]: library/concurrent.futures.rst (intro)
[^5]: [[src 2026-11-30 python docs]]: whatsnew/3.14.rst, "PEP 784: Zstandard support in the standard library"
[^6]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "PEP 799: A dedicated profiling package" and "Tachyon"; library/profiling.sampling.rst (CLI examples)
[^7]: [[src 2026-11-30 python docs]]: tutorial/stdlib.rst, "Batteries included"
[^8]: [[src 2026-11-30 python docs]]: library/collections.rst, `Counter`, `defaultdict`
[^9]: [[src 2026-11-30 python docs]]: library/zoneinfo.rst (intro)
[^10]: [[src 2026-11-30 python docs]]: library/logging.rst, `Logger.setLevel` and the module intro example (`myapp.py` / `mylib.py`)
[^11]: [[src 2026-11-30 python docs]]: library/itertools.rst, `groupby`

> [!lesson-nav] Python · 25 of 54
> [[Python Async with asyncio|← Previous]] · [[_Python|Topic map]] · [[Python Projects with uv|Next → Projects with uv]]
