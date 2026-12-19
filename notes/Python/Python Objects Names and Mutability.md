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
aliases: [Python data model, names and objects, is vs ==, mutable vs immutable, Python references, shallow copy, deep copy, mutable default argument]
tags: [enriched, python, data-model, fundamentals]
---

# Python Objects Names and Mutability

> [!abstract] In one breath
> Every value in Python is an **object** with an identity, a type and a value. Variables are **names** bound to objects: assignment never copies, it just adds another name. Whether a change through one name shows up through another depends only on whether the object is **mutable**.

## The story

The scraper keeps a raw job dict, `raw`, and a helper "makes a copy" with `same = raw` to clean the title. After cleaning, the **original** raw record has the cleaned title too, and the test that compares before/after passes when it shouldn't.
Later, `dict(raw)` "fixes" it, until someone appends a tag and both dicts get it.
Nothing is broken in Python. The mental model is: names are labels, not boxes.

## The picture

```mermaid
flowchart LR
  subgraph names["Names (in a namespace)"]
    R["raw"]
    S["same"]
    C["shallow"]
  end
  subgraph objects["Objects (in memory)"]
    D1["dict #1<br/>title: 'Senior Dev'"]
    D2["dict #2<br/>title: 'X'"]
    L["list<br/>['python', 'django']"]
  end
  R --> D1
  S --> D1
  C --> D2
  D1 -->|"'tags'"| L
  D2 -->|"'tags'"| L
```
*`same = raw` adds a second name for dict #1. `dict(raw)` makes a new dict #2, but its `tags` still points at the same list.*[^1][^2]

## How it works

### 1. Every object has identity, type and value
"Objects are Python's abstraction for data. All data in a Python program is represented by objects or by relations between objects. Even code is represented by objects."[^1]

| Part | Changes? | Ask with |
|---|---|---|
| **identity** | never: "you may think of it as the object's address in memory" | `id(x)`, `x is y` |
| **type** | never | `type(x)`, `isinstance(x, T)` |
| **value** | only if the type is **mutable** | `x == y` |
[^1]

Real 3.15.2 output: functions, types and ints are objects too.
```python
type(raw), type(type(raw)), type(len), type(42)
# (<class 'dict'>, <class 'type'>, <class 'builtin_function_or_method'>, <class 'int'>)
```

### 2. Names bind to objects; assignment never copies
A **name** refers to an object; assignment, `def`, `class`, `import`, `for` and `with … as` all *bind* names.[^3] "Assignment statements in Python do not copy objects, they create bindings between a target and an object."[^2]

**Pattern**
```python
a = [1]
b = a          # b and a are two names for ONE list
b.append(2)    # mutate the object → visible through both names
b = [9]        # rebind b to a NEW list → a is unaffected
```

**In the job board** (`scripts/scrape/src/scrape/clean.py`, the bug from the story)
```python
raw = {"title": "Dev", "tags": ["python"]}
same = raw                      # not a copy: a second label on the same dict
same["title"] = "Senior Dev"
raw["title"], same is raw       # ('Senior Dev', True)   real output
```
That's why `clean()` never edits `raw`: it reads it and builds a **new** `Job`.

### 3. `is` vs `==`
`is` compares identity (same object?); `==` compares value (equal contents?).[^1]
```python
a = [1]; b = [1]
a == b, a is b                  # (True, False): equal lists, two objects
x is None                       # the right way to test for None: there is only one None object
```

> [!warning] Never use `is` for numbers or strings
> For immutable types Python *may* reuse an existing object: "after `a = 1; b = 1`, *a* and *b* may or may not refer to the same object… This behaviour depends on the implementation used, so should not be relied upon".[^1] Use `==`.

### 4. Mutable vs immutable
"An object's mutability is determined by its type; for instance, numbers, strings and tuples are immutable, while dictionaries and lists are mutable."[^1] An immutable object "cannot be altered. A new object has to be created if a different value has to be stored."[^4]

| Immutable | Mutable |
|---|---|
| `int`, `float`, `bool`, `str`, `bytes`, `tuple`, `frozenset`, `frozendict` (3.15), `None` | `list`, `dict`, `set`, `bytearray`, most class instances |

```python
s = "Senior Dev"
s[0] = "s"          # TypeError: 'str' object does not support item assignment
s.lower(), s        # ('senior dev', 'Senior Dev'): methods return NEW strings
```

`+=` shows the difference. "When possible, the actual operation is performed *in-place*".[^5]
```python
tags = ["python"]; alias = tags
tags += ["sql"]          # list: mutated in place
alias                    # ['python', 'sql']  → alias sees it

t = ("python",); t_alias = t
t += ("sql",)            # tuple can't change: builds a new tuple, rebinds t
t_alias, t               # (('python',), ('python', 'sql'))
```

> [!tip] Immutable ≠ "nothing inside can change"
> A tuple holding a list is still immutable (it always holds *that* list), but its value changes if the list does.[^1] That's why the `Job` dataclass stores `tags` as a `tuple[str, ...]`, not a list.

### 5. Copies: shallow vs deep
"A *shallow copy* constructs a new compound object and then (to the extent possible) inserts *references* into it to the objects found in the original." A **deep copy** copies the inner objects too, recursively.[^2]

**In the job board**
```python
import copy
shallow = dict(raw)                   # also: raw.copy(), copy.copy(raw)
shallow["title"] = "X"                # own top level: raw keeps 'Senior Dev'
shallow["tags"].append("django")      # shared inner list!
raw["tags"]                           # ['python', 'django']

deep = copy.deepcopy(raw)
deep["tags"].append("flask")
raw["tags"], deep["tags"]             # (['python', 'django'], ['python', 'django', 'flask'])
```

### 6. Function arguments are names too
Arguments are "passed using *call by value* (where the *value* is always an object *reference*, not the value of the object)".[^6] The parameter is a new name for the caller's object.

```python
def add_tag(job: dict[str, list[str]], tag: str) -> None:
    job["tags"].append(tag)       # mutates the caller's object

def reset(job: dict[str, list[str]]) -> None:
    job = {"tags": []}            # rebinds the LOCAL name; the caller never sees it

j = {"tags": ["python"]}
add_tag(j, "aws"); reset(j)
j                                 # {'tags': ['python', 'aws']}   real output
```

### 7. The mutable default trap
"Default parameter values are evaluated from left to right when the function definition is executed. This means that the expression is evaluated once".[^7] A mutable default is shared by every call.

```python
def remember(url: str, seen: list[str] = []) -> list[str]:   # ONE list, made at def time
    seen.append(url)
    return seen
remember("a"), remember("b")      # (['a', 'b'], ['a', 'b'])  both calls share it

def remember_ok(url: str, seen: list[str] | None = None) -> list[str]:
    if seen is None:              # the docs' fix: None as "not given", build a fresh list per call
        seen = []
    seen.append(url)
    return seen
remember_ok("a"), remember_ok("b")   # (['a'], ['b'])
```

### 8. Hashable: what can be a dict key or set member
An object is **hashable** "if it has a hash value which never changes during its lifetime"; hashable objects that compare equal must have the same hash.[^4] Immutable built-ins are hashable; lists and dicts aren't; a tuple is hashable only if everything in it is.[^4]
```python
{("python", ["django"]): 1}
# TypeError: cannot use 'tuple' as a dict key (unhashable type: 'list')   real 3.15.2 message
```
Making your own classes hashable is in [[Python Classes and Dunder Methods]].

### 9. When objects go away
"Objects are never explicitly destroyed; however, when they become unreachable they may be garbage-collected." CPython uses reference counting plus a cycle collector, but you shouldn't depend on immediate cleanup: "you should always close files explicitly".[^1] `del name` only removes the **name**; the object lives on while other names refer to it.
```python
del same
raw["title"]       # 'Senior Dev': the dict is still reachable through raw
same               # NameError: name 'same' is not defined
```
The tool for "always close it" is `with`: see [[Python Exceptions and Context Managers]].

## Gotchas

> [!warning] `b = a` is not a copy
> Use `a.copy()`, `list(a)`, `dict(a)` or `copy.copy(a)` for a shallow copy, `copy.deepcopy(a)` when there are mutable things inside.[^2]

> [!warning] `[[]] * 3` repeats the same inner list
> "Items in the sequence *s* are not copied; they are referenced multiple times." So `lists = [[]] * 3; lists[0].append(3)` gives `[[3], [3], [3]]`.[^8] Build separate lists with a comprehension: `[[] for _ in range(3)]`.

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Loops and Lists]]
> Predict the result of `rows = [[]] * 2` followed by `rows[0].append("API")`. Both rows show API because repetition copied a reference.
>
> Create independent buckets with `[[] for _ in range(2)]`. Check row identity as well as contents.

## Check yourself

> [!question]- `a = [1, 2]; b = a; b += [3]`. What is `a`?
> `[1, 2, 3]`. `b` names the same list, and `+=` on a list mutates it in place.

> [!question]- Why is `def f(x, seen=[])` a bug?
> The default list is created once, when `def` runs, and shared by every call that doesn't pass `seen`. Use `None` and create the list inside.

> [!question]- Can a tuple be a dict key?
> Only if everything inside it is hashable. `("python", "django")` can; `("python", ["django"])` can't.

> [!ai] Verified (2026-11-30, CPython 3.15.2)
> Every output shown (the alias bug, `type()` results, `is`/`==`, `+=` on list vs tuple, shallow vs deep copy, `add_tag`/`reset`, both `remember` versions, `[[]] * 3`, the unhashable-key and item-assignment `TypeError` messages, `del` and `NameError`) was printed by `uv run python` on 3.15.2.

## Related

← [[Python Overview]] · → [[Python Built-in Types and Comprehensions]] · [[Python Functions Closures and Decorators]] · [[Python Dataclasses and Protocols]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: reference/datamodel.rst, "Objects, values and types"
[^2]: [[src 2026-11-30 python docs]]: library/copy.rst (intro, shallow vs deep)
[^3]: [[src 2026-11-30 python docs]]: reference/executionmodel.rst, "Binding of names"
[^4]: [[src 2026-11-30 python docs]]: glossary.rst, "immutable", "hashable"
[^5]: [[src 2026-11-30 python docs]]: reference/simple_stmts.rst, "Augmented assignment statements"
[^6]: [[src 2026-11-30 python docs]]: tutorial/controlflow.rst, "Defining Functions"
[^7]: [[src 2026-11-30 python docs]]: reference/compound_stmts.rst, "Function definitions"
[^8]: [[src 2026-11-30 python docs]]: builtins/stdtypes.rst, "Common Sequence Operations" (note on `s * n`)

> [!lesson-nav] Python · 12 of 54
> [[Python Overview|← Previous]] · [[_Python|Topic map]] · [[Python Built-in Types and Comprehensions|Next → Built-in Types and Comprehensions]]
