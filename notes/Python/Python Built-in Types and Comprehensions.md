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
aliases: [Python built-in types, list comprehension, dict comprehension, Python truthiness, Python unpacking, frozendict, Python match statement]
tags: [enriched, python, types, comprehensions, fundamentals]
---

# Python Built-in Types and Comprehensions

> [!abstract] In one breath
> A handful of built-in types do almost all the work: numbers, `str`, `bytes`, `list`, `tuple`, `dict`, `set` (plus `frozendict`, new in 3.15). Pick by two questions: *ordered or keyed?* and *mutable or not?* Then build new collections with **comprehensions** instead of `for` + `append`.

## The story

`clean()` receives one raw job as a dict of strings: `"€50k–70k"`, `"python, django ,Python"`, `"yes"`.
It has to trim text, split tags, drop duplicate tags without losing their order, turn `"50"` into `50_000`, and decide what counts as "empty".
Every one of those steps is a built-in type's method or a comprehension. Knowing which type fits saves both bugs and code.

## The picture

```mermaid
flowchart TD
  Q{"What are you storing?"} -->|"one value"| N["int · float · bool · str · bytes · None"]
  Q -->|"many, by position"| P{"Will it change?"}
  P -->|"yes"| L["list"]
  P -->|"no / fixed record"| T["tuple"]
  Q -->|"many, by key"| K{"Will it change?"}
  K -->|"yes"| D["dict"]
  K -->|"no / must be hashable"| FD["frozendict (3.15)"]
  Q -->|"unique items,<br/>fast 'x in'"| S{"Will it change?"}
  S -->|"yes"| SE["set"]
  S -->|"no"| FS["frozenset"]
```
*Each collection comes in a mutable and an immutable flavour; the immutable one can be a dict key or set member.*[^1][^2]

## How it works

### 1. Numbers
"There are three distinct numeric types: integers, floating-point numbers, and complex numbers… Booleans are a subtype of integers. Integers have unlimited precision."[^3] `//` is floor division, "always rounded towards minus infinity".[^3]

```python
2**100            # 1267650600228229401496703205376   no overflow, ever
7 / 2, 7 // 2, -7 // 2, 7 % 3    # (3.5, 3, -4, 1)
0.1 + 0.2         # 0.30000000000000004   floats are binary approximations
Decimal("0.1") + Decimal("0.2")  # Decimal('0.3')   from decimal import Decimal
round(2.5), round(3.5)           # (2, 4): ties round to the even choice
True + True       # 2: bool is an int subclass
```
`round()` rounds ties "toward the even choice".[^4] In the job board, salaries are `int` (whole currency units), so none of the float issues reach the data.

**In the job board** (`scripts/scrape/src/scrape/clean.py`, inside `parse_salary`)
```python
int(m["lo"]) * 1000        # "50" → 50000: int() parses text, never guesses
f"{1234567:,}", f"{0.4567:.1%}"   # ('1,234,567', '45.7%'): format specs for reports
```

### 2. Text: `str` and `bytes`
"Strings are immutable sequences of Unicode code points."[^5] Every method returns a **new** string.

```python
t = "  Senior Python Developer  ".strip()
t.lower(), t.split(), t[:6], t[-9:]    # ('senior python developer', ['Senior', 'Python', 'Developer'], 'Senior', 'Developer')
"python" in t.lower(), t.startswith("Senior")   # (True, True)
```
**Slicing** `s[start:stop:step]` works on every sequence: `stop` is excluded, negatives count from the end.

`bytes` is raw binary data; `str.encode()` and `bytes.decode()` convert, UTF-8 by default:
```python
salary = "€50k–70k"
len(salary), len(salary.encode())   # (8, 12): € and – take 3 bytes each in UTF-8
salary.encode()                     # b'\xe2\x82\xac50k\xe2\x80\x9370k'
```
Since 3.15, `open()` without `encoding=` also uses UTF-8 everywhere ([[Python 3.14 and 3.15 Changes]]).

### 3. `list` and `tuple`, and unpacking
A list is a mutable sequence. "Tuples are immutable sequences, typically used to store collections of heterogeneous data".[^6] That's why `parse_salary` returns a tuple: a fixed-shape record of three different things.

**Pattern**
```python
point = 50_000, 70_000      # the comma makes the tuple, not the parentheses
(1,), type((1))             # ((1,), <class 'int'>): one-element tuples need the comma
first, *rest = ["Payne", "Stewartbury, AA", "€50k–70k"]   # star collects the rest into a list
```

**In the job board** (`clean.py`, `clean()`)
```python
lo, hi, currency = parse_salary(raw.get("salary", ""))   # unpack the 3-tuple into 3 names
```

| Operation | `list` cost | Why it matters |
|---|---|---|
| `l[i]`, `l.append(x)`, `len(l)` | O(1) | the fast, common case |
| `x in l` | O(n) | scans every item: use a `set` for repeated lookups |
| `l.insert(0, x)`, `l.pop(0)` | O(n) | everything shifts: use `collections.deque` for queues |
[^7]

### 4. `dict`: keyed, ordered by insertion
"Dictionary order is guaranteed to be insertion order."[^8] Lookups and `key in d` are O(1).[^7]

```python
job = {"title": "Dev", "remote": False}
job.get("salary"), job.get("salary", "n/a")   # (None, 'n/a'): no KeyError
job | {"remote": True, "tags": []}            # a NEW merged dict; right side wins
counts: dict[str, int] = {}
for tag in ["python", "sql", "python"]:
    counts[tag] = counts.get(tag, 0) + 1      # {'python': 2, 'sql': 1}
```
For counting, `collections.Counter` does this in one call ([[Python Standard Library Highlights]]).

### 5. `set`, `frozenset`, `frozendict`
"A set object is an unordered collection of distinct hashable objects. Common uses include membership testing, removing duplicates from a sequence, and computing mathematical operations such as intersection, union, difference".[^2]

```python
seen = {"https://a", "https://b"}
"https://a" in seen                     # True, O(1)
seen & {"https://b", "https://c"}       # {'https://b'}   intersection
```

**In the job board** (`clean.py`, `split_tags`): dedupe tags but **keep their order**. A set would lose the order; `dict.fromkeys` keeps the first occurrence of each key.
```python
def split_tags(text: str) -> tuple[str, ...]:
    """'python, django ,Python' → ('python', 'django')"""
    return tuple(dict.fromkeys(t.strip().lower() for t in text.split(",") if t.strip()))
```

`frozendict` (3.15) is an immutable, hashable dict. It "is not a subclass of `dict`", and comparison ignores order.[^9]
```python
fd = frozendict(currency="EUR", unit="year")
fd["unit"] = "hour"         # TypeError: 'frozendict' object does not support item assignment
isinstance(fd, dict)        # False → accept both with collections.abc.Mapping
```

### 6. Truthiness and `and` / `or`
Every object has a truth value. False are: `None`, `False`, zeros (`0`, `0.0`…), and empty collections (`''`, `()`, `[]`, `{}`, `set()`, `range(0)`); everything else is true by default.[^10] `and`/`or` "always return one of their operands", not `True`/`False`.[^10]

```python
[bool(x) for x in (0, "", [], {}, None, "0", [0], -1)]
# [False, False, False, False, False, True, True, True]   "0" and [0] are NOT empty
"" or "Remote"              # 'Remote': a default for empty text
```

> [!warning] `if not salary_min:` treats `0` like "missing"
> When `0` is a real value, test `is None` instead. `clean()` uses `None` to mean "no salary given", so a stated salary of 0 would stay distinct.

### 7. Comprehensions
A **comprehension** builds a list, set or dict from an iterable in one expression: `[expr for x in items if cond]`. It runs "in a separate implicitly nested scope", so its loop variable doesn't leak.[^11]

**Pattern**
```python
[f(x) for x in xs if keep(x)]      # list
{f(x) for x in xs}                 # set
{k(x): v(x) for x in xs}           # dict
(f(x) for x in xs)                 # generator expression: lazy, see Iterators and Generators
```

**In the job board** (cleaned rows, real output)
```python
[r["title"] for r in rows if r["salary_max"]]          # ['A', 'C']: only jobs with a salary
{r["title"]: r["salary_max"] or 0 for r in rows}       # {'A': 70000, 'B': 0, 'C': 120000}
[t for r in rows for t in r["tags"]]                   # ['python', 'django', 'law']: nested, outer loop first
sum(r["salary_max"] or 0 for r in rows)                # 190000: a generator straight into sum()
```

**New in 3.15: unpacking in comprehensions.** A starred expression is unpacked into the result, which flattens without a second `for`.[^12]
```python
[*r["tags"] for r in rows]         # ['python', 'django', 'law']  same as the nested version
{*r["tags"] for r in rows}         # {'python', 'django', 'law'}
{**d for d in [{"currency": "EUR"}, {"remote": False}, {"currency": "USD"}]}
# {'currency': 'USD', 'remote': False}   later dicts win, like {**a, **b}
```

> [!warning] Type checkers lag behind this syntax
> mypy 2.4.1 accepts `[*xs for xs in …]`; pyright 1.1.414 rejects it ("Unpack operation not allowed in comprehension"), real output. Use the nested form in code that pyright checks.

### 8. `match`: destructure a dict by shape
The `match` statement compares a value against **patterns**; a mapping pattern like `{"salary": str(s)}` matches any dict with that key and binds the value.[^13] `clean.parse_bool` uses `match` with `|` alternatives.

```python
def describe(raw: dict[str, object]) -> str:
    match raw:
        case {"salary": str(s)} if s:           # key present, value is a str, guard: non-empty
            return f"paid: {s}"
        case {"title": str(t), "remote": True}:
            return f"remote: {t}"
        case _:                                  # wildcard: matches anything
            return "other"
describe({"salary": "€50k–70k"}), describe({"title": "Dev", "remote": True}), describe({})
# ('paid: €50k–70k', 'remote: Dev', 'other')
```

## Gotchas

> [!warning] Mixed-value dicts type-check as `dict[str, object]`
> A list of dicts with ints, `None` and lists inside is inferred as `dict[str, object]`, and mypy then rejects `r["tags"]` ("Value of type "object" is not indexable", real output). Give records a real type: a dataclass ([[Python Dataclasses and Protocols]]) or a `TypedDict` ([[Python Type Hints and Type Checkers]]).

> [!warning] `sorted()` returns a new list; `list.sort()` returns `None`
> `jobs = jobs.sort()` throws your list away: `sort()` works in place and "does not return the sorted sequence".[^14] Use `sorted(jobs, key=lambda r: r["salary_max"] or 0, reverse=True)` when you want the result.

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Sorting and Ranking]]
> A feed repeats an ID with a corrected title. A dict comprehension keeps the last value but the first insertion position.
>
> For a first-wins policy use setdefault in a loop. Check both order and values with input IDs 4, 8, 4.

## Check yourself

> [!question]- You need "seen this URL before?" checks inside a loop over 10,000 jobs. `list` or `set`?
> `set`: `x in s` is O(1), `x in l` is O(n).

> [!question]- Why does `split_tags` use `dict.fromkeys` and not `set`?
> A set removes duplicates but has no order. Dicts keep insertion order, so the first spelling of each tag stays first.

> [!question]- What does `[*tags for tags in rows]` do, and since when?
> Flattens the inner iterables into one list (3.15, PEP 798). Same as `[t for tags in rows for t in tags]`.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> Every output shown was printed by `uv run python` on 3.15.2, including the 3.15 comprehension unpacking, `frozendict`, and the `match` example. `clean.py` (with `split_tags`) passes `mypy --strict` and `pyright`. The checker behaviour on 3.15 syntax (mypy accepts, pyright rejects) and the `dict[str, object]` error are real checker output.

## Related

← [[Python Objects Names and Mutability]] · → [[Python Functions Closures and Decorators]] · [[Python Iterators and Generators]] · [[pandas Series and DataFrame]] (the same cleaning, a whole column at a time) · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: reference/datamodel.rst, "Objects, values and types" (mutability by type); glossary.rst, "hashable"
[^2]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Set Types — set, frozenset"
[^3]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Numeric Types — int, float, complex"
[^4]: [[src 2026-11-30 python docs]]: builtins/functions.rst, `round`
[^5]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Text Sequence Type — str"
[^6]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Tuples"
[^7]: [[src 2026-11-30 python docs]]: builtins/time-complexity.rst, `list`, `dict`, `set` tables
[^8]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Mapping types — dict, frozendict"
[^9]: [[src 2026-11-30 python docs]]: whatsnew/3.15.rst, "PEP 814: Add frozendict built-in type"
[^10]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Truth Value Testing" and "Boolean Operations"
[^11]: [[src 2026-11-30 python docs]]: reference/expressions.rst, "Comprehensions"
[^12]: [[src 2026-11-30 python docs]]: reference/expressions.rst, "Unpacking in comprehensions"; whatsnew/3.15.rst, "PEP 798"
[^13]: [[src 2026-11-30 python docs]]: reference/compound_stmts.rst, "The match statement", "Mapping Patterns"
[^14]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Lists" (`list.sort`)

> [!lesson-nav] Python · 13 of 54
> [[Python Objects Names and Mutability|← Previous]] · [[_Python|Topic map]] · [[Python Unicode and Encodings|Next → Unicode and Encodings]]
