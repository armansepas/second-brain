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
aliases: [pytest, fixtures, parametrize, conftest.py, tmp_path, monkeypatch]
tags: [enriched, python, testing, pytest]
---

# Python Testing with pytest

> [!abstract] In one breath
> pytest finds `test_*.py` files, runs every `test_*` function, and turns a plain `assert` into a detailed diff when it fails. **Fixtures** hand each test what it needs (a temp file, a fresh record) by argument name; **parametrize** runs one test over many inputs (pytest 9.2.0, as of 2026-11).

## The story

`clean.py` parses salaries like `€50k–70k` and `$90k-120k`. Last week someone "fixed" the regex for the dollar case and broke the euro one: the en dash stopped matching, and 40 jobs lost their salary overnight.
You want every salary shape you've ever seen pinned down by a test that runs in a fraction of a second, on every commit.

## The picture

```mermaid
sequenceDiagram
  participant P as pytest
  participant F as fixture jobs_file
  participant T as test_stats_skips_bad_lines
  P->>P: collect tests/test_*.py, functions test_*
  P->>F: test asks for "jobs_file": run fixture
  F->>F: write 2 lines into tmp_path
  F-->>T: yield path
  T->>T: call code, assert
  T-->>F: test finished (pass or fail)
  F->>F: code after yield = teardown
  P->>P: report: dots, or a diff per failure
```
*A test names the fixtures it wants as arguments; pytest runs each fixture up to its `yield`, runs the test, then runs the teardown in reverse order.*[^1][^2]

## How it works

### 1. Discovery and plain `assert`
pytest "will run all files of the form `test_*.py` or `*_test.py` in the current directory and its subdirectories".[^3] Inside them, it runs functions named `test_*`. No classes or base types required.

**Pattern**
```python
def test_split_tags_dedupes_case_insensitively() -> None:
    assert split_tags("python, django ,Python") == ("python", "django")   # just assert
```
pytest rewrites `assert` statements so a failure shows the values, not just `AssertionError`.[^4] Real output when the expectation was wrong:
```text
>       assert split_tags("Python, Django") == ("Python", "Django")
E       AssertionError: assert ('python', 'django') == ('Python', 'Django')
E         At index 0 diff: 'python' != 'Python'
```

### 2. Where the tests live
**In the job board:** tests sit beside `src/`, never inside the package.
```text
scripts/scrape/
├─ pyproject.toml        # [tool.pytest] config lives here
├─ src/scrape/           # the code (installed editable into .venv by uv)
└─ tests/
   ├─ conftest.py        # fixtures every test file can use, no import needed
   ├─ test_clean.py      # unit tests: one function in, one value out
   ├─ test_cli.py        # `scrape stats` end to end, on a temp file
   └─ test_live.py       # marked network: hits the real sandbox, skipped in CI
```
With the src layout, tests import the **installed** package (`from scrape.clean import …`), the same way users do. uv installs the project into `.venv` for you ([[Python Projects with uv]]).[^5]

### 3. Configuration in `pyproject.toml`
pytest 9 reads a native TOML table, `[tool.pytest]` ("supported since pytest 9.0"); the older `[tool.pytest.ini_options]` still works.[^6]

**In the job board** (`scripts/scrape/pyproject.toml`)
```toml
[tool.pytest]
minversion = "9.0"
testpaths = ["tests"]                               # where to look when you run plain `pytest`
addopts = ["--import-mode=importlib", "-ra"]        # importlib: recommended for new projects; -ra: summary of non-passes
strict = true                                       # all strictness options at once
markers = ["network: hits a real website (deselect with -m \"not network\")"]
```
"For new projects, we recommend to use `importlib` import mode."[^5] `strict = true` turns on every strictness option, including future ones, so the docs advise it only with a pinned pytest (uv.lock pins it).[^5]

Run it: `uv run pytest`. Real header: `configfile: pyproject.toml` · `testpaths: tests` · `12 passed in 0.04s`.

### 4. Parametrize: one test, many inputs
**Pattern**
```python
@pytest.mark.parametrize(("a", "b"), [(1, 2), (3, 4)], ids=["small", "big"])
def test_x(a, b): ...
```

**In the job board** (`scripts/scrape/tests/test_clean.py`): every salary shape ever seen in the wild
```python
@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("€50k–70k", (50_000, 70_000, "EUR")),     # the en dash that broke last week
        ("$90k-120k", (90_000, 120_000, "USD")),
        ("  ", (None, None, None)),
    ],
    ids=["euro-en-dash", "dollar-hyphen", "blank"],  # readable names in the report
)
def test_parse_salary(text: str, expected: tuple[int | None, int | None, str | None]) -> None:
    assert parse_salary(text) == expected
```
Real `pytest -v` lines: `test_parse_salary[euro-en-dash] PASSED`, `test_parse_salary[dollar-hyphen] PASSED`, `test_parse_salary[blank] PASSED`. Without `ids`, pytest builds them from the values: `test_senior_aliases[Sr.]`, `test_senior_aliases[ SENIOR ]`.

> [!warning] pytest 9.2: `ids`, `indirect` and `scope` are keyword-only
> `parametrize("n", [1, 2], ["one", "two"])` now fails at collection. Real error: `TypeError: Metafunc.parametrize() takes 3 positional arguments but 4 positional arguments (and 1 keyword-only argument) were given`. Write `ids=[...]`.[^7]

### 5. Testing errors with `pytest.raises`
```python
def test_parse_salary_rejects_garbage() -> None:
    with pytest.raises(CleanError, match=r"salary: cannot clean 'lots'"):   # match = re.search on str(error)
        parse_salary("lots")

def test_clean_reports_the_bad_field(raw_job: dict[str, str]) -> None:
    raw_job["remote"] = "maybe"
    with pytest.raises(CleanError) as excinfo:
        clean(raw_job)
    assert excinfo.value.field == "remote"            # .value is the exception object itself
```
`pytest.raises` "will match the exception type or any subclasses", like `except`.[^4] `CleanError` is defined in [[Python Exceptions and Context Managers]].

### 6. Fixtures: what each test needs
"Test functions request fixtures they require by declaring them as arguments."[^1] Put shared ones in `conftest.py`, and every test file in that directory can use them.[^1]

**In the job board** (`scripts/scrape/tests/conftest.py`)
```python
GOOD = {"title": " Senior Python Developer ", "company": "Payne, Roberts and Davis",
        "remote": "yes", "seniority": "Sr.", "salary": "€50k–70k", ...}   # one realistic raw line

@pytest.fixture
def raw_job() -> dict[str, str]:
    """A fresh copy per test, so one test's edits can't leak into another."""
    return dict(GOOD)

@pytest.fixture
def jobs_file(tmp_path: Path) -> Iterator[Path]:
    """A 2-line jobs.jsonl in a per-test temp dir: one good line, one bad."""
    path = tmp_path / "jobs.jsonl"                      # tmp_path: a pathlib.Path unique to this test
    bad = GOOD | {"salary": "lots"}
    path.write_text(f"{json.dumps(GOOD)}\n{json.dumps(bad)}\n", encoding="utf-8")
    yield path                                          # the test runs here
    print("teardown: done with", path.name)             # code after yield = teardown
```
`yield` fixtures are the recommended style: setup before the `yield`, teardown after it.[^2] `tmp_path` is a built-in fixture: "a temporary directory unique to each test function".[^8]

| Scope | Fixture is destroyed… |
|---|---|
| `function` (default) | at the end of each test |
| `class` / `module` / `package` | after the last test in that class / file / package |
| `session` | at the end of the whole run |

Use `@pytest.fixture(scope="session")` for something expensive and read-only (a parsed 10 MB fixture file). Keep anything a test mutates at function scope.[^2]

### 7. Built-in fixtures: output, logs, patches
**In the job board** (`scripts/scrape/tests/test_cli.py`)
```python
def test_stats_skips_bad_lines(jobs_file: Path, capsys: pytest.CaptureFixture[str],
                               caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.WARNING):              # capture log records
        assert cli.main(["stats", str(jobs_file)]) == 0
    summary = json.loads(capsys.readouterr().out)       # capture what was printed
    assert summary["jobs"] == 1
    assert "line 2 skipped" in caplog.text

def test_stats_with_fake_clean(jobs_file: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    def boom(raw: dict[str, str]) -> None:
        raise RuntimeError("clean() must not be called")
    monkeypatch.setattr(cli, "clean", boom)             # patch the name cli.py looks up; undone after the test
    with pytest.raises(RuntimeError, match="must not be called"):
        cli.main(["stats", str(jobs_file)])
```
`monkeypatch` can "safely set/delete an attribute, dictionary item or environment variable"; every change is undone when the test ends.[^9]

> [!tip] Patch where it's looked up
> `cli.py` does `from scrape.clean import clean`, so the name to patch is `cli.clean`, not `scrape.clean.clean`. Why: [[Python Modules Packages and Imports]].

### 8. Marks: select and skip
```python
@pytest.mark.network                                    # registered in [tool.pytest] markers
def test_sandbox_lists_jobs() -> None:
    with urllib.request.urlopen("https://realpython.github.io/fake-jobs/", timeout=10) as resp:
        assert b"card-content" in resp.read()
```
`uv run pytest -m "not network"` → real: `12 passed, 1 deselected`. With `strict = true`, an unregistered mark is an error: `'network' not found in \`markers\` configuration option`.[^10]

## Gotchas

> [!warning] Shared mutable fixture data leaks between tests
> If `raw_job` returned `GOOD` itself, `raw_job["remote"] = "maybe"` would change it for every later test. Return a copy (`dict(GOOD)`), or build the object inside the fixture.

> [!warning] Teardown output is hidden by default
> pytest captures `print` output, so a passing run shows only dots. Real: the `teardown: done with jobs.jsonl` lines appeared only with `pytest -s` (no capturing).

> [!warning] Type-check tests together with `src`
> `mypy --strict tests` alone says `Skipping analyzing "scrape": module is installed, but missing library stubs or py.typed marker`. Run `mypy --strict src tests` (passes), or add `py.typed` (see [[Python Type Hints and Type Checkers]]).

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Tracebacks and Debugging]]
> A mutable fixture scoped to the module can carry changes from one test to another. Run each test separately and then both together to expose state leakage.
>
> Keep mutable examples function-scoped or construct fresh values from a shared immutable seed.

## Check yourself

> [!question]- A test needs a temp file with two JSON lines. Where do you create it, and who deletes it?
> In a fixture that uses `tmp_path` (a per-test directory pytest manages) and `yield`s the path. Put it in `conftest.py` if several test files need it.

> [!question]- How do you run one test over 3 salary formats and see which one failed?
> `@pytest.mark.parametrize(("text", "expected"), [...], ids=[...])`. Each case is its own test, e.g. `test_parse_salary[euro-en-dash]`.

> [!question]- How do you keep a test that hits the real website out of CI?
> Mark it (`@pytest.mark.network`), register the marker in `[tool.pytest]`, and run `pytest -m "not network"` in CI.

> [!ai] Verified (2026-11-30, CPython 3.15.2, pytest 9.2.0, uv 0.13.10, mypy 2.4.1, pyright 1.1.414)
> The scratch `scripts/scrape` project ran `uv run pytest` → `12 passed`; `-m "not network"` → `12 passed, 1 deselected`; `-v` ids, the assertion diff, the positional-`ids` `TypeError`, the unregistered-marker error and the `-s` teardown lines are real outputs. `mypy --strict src tests` and `pyright src tests` pass. The `network` test itself wasn't run (no direct internet from the sandbox).

## Related

[[Python Projects with uv]] · [[Python Exceptions and Context Managers]] · [[Python Standard Library Highlights]] (the `stats` command under test) · [[Python Modules Packages and Imports]] · [[Go Testing and Tooling]] (table tests, the Go way) · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: pytest doc/en/how-to/fixtures.rst, "Requesting fixtures" and `conftest.py` sharing
[^2]: [[src 2026-11-30 python docs]]: pytest doc/en/how-to/fixtures.rst, "Fixture scopes" and "Teardown/Cleanup: yield fixtures (recommended)"
[^3]: [[src 2026-11-30 python docs]]: pytest doc/en/getting-started.rst, "Run multiple tests"
[^4]: [[src 2026-11-30 python docs]]: pytest doc/en/how-to/assert.rst, "Asserting with the assert statement", "Assertions about expected exceptions"
[^5]: [[src 2026-11-30 python docs]]: pytest doc/en/explanation/goodpractices.rst, install into a virtual environment, import mode, src layout, "Using pytest's strict mode"
[^6]: [[src 2026-11-30 python docs]]: pytest doc/en/reference/customize.rst, "pyproject.toml"
[^7]: [[src 2026-11-30 python docs]]: pytest doc/en/changelog.rst, 9.2.0 (#8593: `indirect`, `ids`, `scope` keyword-only)
[^8]: [[src 2026-11-30 python docs]]: pytest doc/en/how-to/tmp_path.rst, "The tmp_path fixture"
[^9]: [[src 2026-11-30 python docs]]: pytest doc/en/how-to/monkeypatch.rst (intro)
[^10]: [[src 2026-11-30 python docs]]: pytest doc/en/how-to/mark.rst, "Registering marks"

> [!lesson-nav] Python · 27 of 54
> [[Python Projects with uv|← Previous]] · [[_Python|Topic map]] · [[Python 3.14 and 3.15 Changes|Next → 3.14 and 3.15 Changes]]
