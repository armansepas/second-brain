---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-scraping docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [save scraped data, CSV, JSON Lines, JSONL, dedupe]
tags: [web-scraping, python, csv, json]
---

# Web Scraping Storing Results

> [!abstract] In one breath
> Save scraped records in a shape the next tool can read: **CSV** for spreadsheets and pandas, **JSON Lines** (one JSON object per line) for code and streaming. Give every record a stable **key** (`source_url`) and dedupe on it before saving.

## The story

The crawl returns 100 `ScrapedJob`s, then the script ends and they're gone. The job board needs them in two places:
- the **pandas** analysis in `scripts/scrape/` (salary stats, trending locations), which loves a CSV;
- the **DB seeding** step that loads `Job` rows into PostgreSQL, which wants typed records it can stream.

So the script writes both, from the same deduped list.

## The picture

```mermaid
flowchart LR
  C["crawl_pages() / parse_listing()<br/>ScrapedJob stream"] --> D["dedupe by source_url"]
  D --> CSV["data/jobs.csv<br/>header + 100 rows"]
  D --> JL["data/jobs.jsonl<br/>100 lines"]
  CSV --> PD["pandas<br/>pd.read_csv"]
  JL --> DB["DB seed script<br/>Drizzle / PostgreSQL"]
  JL --> RB["read_jsonl()<br/>back to ScrapedJob"]
```
*One clean list, two formats, each picked for the tool that reads it.*

## How it works

### 1. Pick the format
| Format | Best for | Watch out |
|---|---|---|
| **CSV** | spreadsheets, pandas, quick looks | flat only; everything becomes text; quoting rules |
| **JSON Lines** (`.jsonl`) | code, streaming, appending, nested fields | not one valid JSON document; one record per line |
| **JSON** (one array) | small results, APIs | must load the whole file to read one record |
| **Database** | the real app, queries, updates | that's another slice: [[_PostgreSQL\|PostgreSQL]], [[_Drizzle ORM\|Drizzle ORM]] |

### 2. Dedupe on a stable key
Pages shift and retries repeat, so the same job can arrive twice. Keep the first one per `source_url`:
```python
def dedupe(jobs: Iterable[ScrapedJob]) -> list[ScrapedJob]:
    by_url: dict[str, ScrapedJob] = {}
    for job in jobs:
        by_url.setdefault(job.source_url, job)   # first one wins
    return list(by_url.values())                 # dicts keep insertion order → page order survives
# dedupe(jobs + jobs) → 100
```

### 3. CSV with `csv.DictWriter`
**In the job board** (`scripts/scrape/scrape/store.py`: the only module that knows file formats)
```python
FIELDNAMES = [f.name for f in fields(ScrapedJob)]    # column order = dataclass field order

def write_csv(jobs: Iterable[ScrapedJob], path: Path) -> None:
    with path.open("w", newline="", encoding="utf-8") as f:   # newline="" is required, see below
        writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
        writer.writeheader()
        writer.writerows(asdict(job) for job in jobs)
```
Real first rows: the comma in the company name is quoted for you.
```text
title,company_name,location,posted_at,source_url
Senior Python Developer,"Payne, Roberts and Davis","Stewartbury, AA",2021-04-08,https://realpython.github.io/fake-jobs/jobs/senior-python-developer-0.html
```
Without `newline=""`, "newlines embedded inside quoted fields will not be interpreted correctly", and Windows gets an extra `\r` per row.[^1]

### 4. JSON Lines with `json.dumps`
```python
def write_jsonl(jobs: Iterable[ScrapedJob], path: Path) -> None:
    with path.open("w", encoding="utf-8") as f:
        for job in jobs:                                         # one object per line
            f.write(json.dumps(asdict(job), ensure_ascii=False) + "\n")

def read_jsonl(path: Path) -> list[ScrapedJob]:
    with path.open(encoding="utf-8") as f:
        return [ScrapedJob(**json.loads(line)) for line in f if line.strip()]
```
`ensure_ascii` defaults to `True`, which escapes non-ASCII: `"Zürich"`. With `False` the file stays readable: `"Zürich"`.[^2]

Because `write_jsonl` takes any iterable, you can pass the crawl generator straight in and each job hits the disk as its page arrives:
```python
write_jsonl(crawl_pages(client, start_url), Path("data/crawl.jsonl"))   # 100 lines, written page by page
```

### 5. Read it back in pandas
```python
pd.read_csv("data/jobs.csv").shape                  # (100, 5)
pd.read_json("data/jobs.jsonl", lines=True).shape   # (100, 5): lines=True reads JSON Lines
```
The analysis itself belongs to [[_pandas|pandas]].

## Real implementation

> [!example]- `scripts/scrape/fake_jobs.py`: the whole running example, start to finish
> ```python
> """scripts/scrape/fake_jobs.py: collect the Fake Python sandbox jobs into data/jobs.{csv,jsonl}."""
> from pathlib import Path
>
> from scrape.http import make_client
> from scrape.parse import parse_listing
> from scrape.polite import allowed, load_robots
> from scrape.retry import get_with_retry
> from scrape.store import dedupe, write_csv, write_jsonl
>
> START_URL = "https://realpython.github.io/fake-jobs/"
> OUT = Path("data")
>
> def main() -> None:
>     OUT.mkdir(exist_ok=True)
>     with make_client() as client:                     # closes the connection pool at the end
>         robots = load_robots(client, START_URL)       # 404 on this host → no rules
>         if not allowed(robots, START_URL):
>             raise SystemExit(f"robots.txt disallows {START_URL}")
>         html = get_with_retry(client, START_URL).text
>     jobs = dedupe(parse_listing(html, base_url=START_URL))
>     write_csv(jobs, OUT / "jobs.csv")
>     write_jsonl(jobs, OUT / "jobs.jsonl")
>     print(f"saved {len(jobs)} jobs; first: {jobs[0]}")
>
> if __name__ == "__main__":
>     main()
> ```
> Run it from `scripts/scrape/` with `uv run python fake_jobs.py`. Output: `saved 100 jobs; first: ScrapedJob(title='Senior Python Developer', …)`.

> [!example]- `scripts/scrape/scrape/store.py`: full file
> ```python
> import csv
> import json
> from collections.abc import Iterable
> from dataclasses import asdict, fields
> from pathlib import Path
>
> from scrape.models import ScrapedJob
>
> FIELDNAMES = [f.name for f in fields(ScrapedJob)]
>
> def dedupe(jobs: Iterable[ScrapedJob]) -> list[ScrapedJob]:
>     by_url: dict[str, ScrapedJob] = {}
>     for job in jobs:
>         by_url.setdefault(job.source_url, job)
>     return list(by_url.values())
>
> def write_csv(jobs: Iterable[ScrapedJob], path: Path) -> None:
>     with path.open("w", newline="", encoding="utf-8") as f:
>         writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
>         writer.writeheader()
>         writer.writerows(asdict(job) for job in jobs)
>
> def write_jsonl(jobs: Iterable[ScrapedJob], path: Path) -> None:
>     with path.open("w", encoding="utf-8") as f:
>         for job in jobs:
>             f.write(json.dumps(asdict(job), ensure_ascii=False) + "\n")
>
> def read_jsonl(path: Path) -> list[ScrapedJob]:
>     with path.open(encoding="utf-8") as f:
>         return [ScrapedJob(**json.loads(line)) for line in f if line.strip()]
> ```

## Gotchas

> [!warning] CSV turns everything into text
> `posted_at` comes back from `csv.DictReader` as the string `"2021-04-08"`, and an empty field as `""`, not `None`. Parse types when you read (pandas does some of this for you), or use JSON Lines when types matter.

> [!warning] Mapping to the Job Board model is a later step
> `ScrapedJob` uses the `Job` names (`title`, `location`, `postedAt` as `posted_at`) plus `company_name` and `source_url`. Turning `company_name` into a `Company` row and a `companyId` belongs to the DB slice ([[_Drizzle ORM|Drizzle ORM]]), not the scraper.

## Check yourself

> [!question]- Why open the CSV file with `newline=""`?
> The csv module handles line endings itself; without it, quoted newlines break and Windows gets extra `\r` characters.

> [!question]- CSV or JSON Lines for a crawl that might crash halfway?
> JSON Lines: each line is a complete record, so everything written before the crash is still valid and you can append more.

> [!question]- What's the dedupe key here, and why that one?
> `source_url`: it's unique per job and doesn't change between runs, unlike list position.

> [!ai] Verified (2026-11-29, Python 3.14.10 `csv`/`json`, pandas 3.1.1)
> `store.py` and `fake_jobs.py` pass `mypy --strict` and `pyright`. Real output: the CSV header and first row shown, 100 JSONL lines, `read_jsonl` giving back 100 `ScrapedJob`s, `dedupe(jobs + jobs)` = 100, the `ensure_ascii` comparison, both pandas shapes `(100, 5)`, and the streamed crawl writing 100 lines.

## Related

[[Web Scraping Pagination]] · [[Web Scraping Parsing HTML]] · [[_pandas|pandas]] · [[_PostgreSQL|PostgreSQL]] · [[_Drizzle ORM|Drizzle ORM]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 web-scraping docs]]: Python 3.14 `csv` (DictWriter, footnote 1 on `newline=''`)
[^2]: [[src 2026-11-29 web-scraping docs]]: Python 3.14 `json` (`ensure_ascii`)

> [!lesson-nav] Web Scraping · 10 of 10
> [[Web Scraping Use an API Instead|← Previous]] · [[_Web Scraping|Topic map]] · [[_pandas|Next → pandas]]
