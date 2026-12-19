---
type: concept
status: draft
sources: ["[[src 2026-11-30 python docs]]"]
created: 2026-11-30
updated: 2026-12-16
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Python classes, dunder methods, special methods, Python MRO, __eq__ and __hash__, Python property]
tags: [enriched, python, classes, data-model]
---

# Python Classes and Dunder Methods

> [!abstract] In one breath
> A class is an object that makes objects. Its methods are plain functions that receive the instance as `self`. **Dunder methods** (`__eq__`, `__lt__`, `__contains__`…) are how your objects plug into Python's own syntax: `==`, `sorted()`, `in`, `if x:`.

## The story

The cleaner in `scripts/scrape/` turns `"€50k–70k"` into three loose values: `(50000, 70000, "EUR")`. Every caller then re-does the same work: "is 60k inside this range?", "sort jobs by pay", "are these two the same salary?".
A tuple can't answer those questions, and a bare dict can't be a set member.
You want one `SalaryRange` object that *behaves like a value*: compares with `==`, sorts, hashes, and answers `60_000 in salary`.

## The picture

```mermaid
flowchart TD
  A["a.x"] --> B{"type(a) or its bases has a<br/>data descriptor 'x'?<br/>(e.g. a property)"}
  B -->|yes| C["call its __get__: property wins"]
  B -->|no| D{"'x' in a.__dict__?"}
  D -->|yes| E["the instance's own value"]
  D -->|no| F{"'x' in the class, then bases,<br/>in __mro__ order?"}
  F -->|"a function"| G["bound method: self = a"]
  F -->|"plain value"| H["the class attribute"]
  F -->|"not found"| I["__getattr__ if defined,<br/>else AttributeError"]
```
*Reading `a.x` checks data descriptors first, then the instance, then the class chain. Methods are found on the class, not the instance.*[^1]

## How it works

### 1. A class, an instance, `self`
A **class** is a template; calling it (`SalaryRange(...)`) creates an **instance** and runs `__init__` on it. A **method** is a function defined in the class body.
`x.f()` is exactly `MyClass.f(x)`: the instance is passed as the first argument, which by convention is called `self`.[^2]

**Pattern**
```python
class Thing:
    kind = "shared"                 # class attribute: one value, read by every instance
    def __init__(self, name: str) -> None:
        self.name = name            # instance attribute: stored in this object's __dict__
    def greet(self) -> str:         # method: self is the instance
        return f"hi {self.name}"
```

**In the job board** (`scripts/scrape/src/scrape/salary.py`: the one place that knows what a salary range is, so `clean.py` and the pandas report can share it)
```python
class SalaryRange:
    def __init__(self, low: int, high: int, currency: str = "EUR") -> None:
        if low > high:                            # validate once, at construction
            raise ValueError(f"low {low} > high {high}")
        self.low = low                            # instance attributes → self.__dict__
        self.high = high
        self.currency = currency
```
`SalaryRange(50_000, 70_000).__dict__` is `{'low': 50000, 'high': 70000, 'currency': 'EUR'}` (real output). Attributes are just entries in that dict.

> [!warning] Mutable class attributes are shared
> `tricks = []` in a class body is **one** list for all instances: appending through one instance shows up in every other. Create mutable state in `__init__` instead.[^2]

### 2. Alternative constructors and computed attributes
`@classmethod` makes a method receive the **class** instead of an instance, which is the standard way to add a second constructor.[^3]
`@property` turns a method into a read-only attribute that is computed on each read.[^3]

```python
from typing import Self                    # top of salary.py; Self = "the class this is called on"

class SalaryRange:
    ...
    @classmethod
    def parse(cls, text: str) -> Self:     # cls is SalaryRange (or a subclass), so subclasses get their own type back
        m = _RANGE.fullmatch(text.strip())
        if m is None:
            raise ValueError(f"not a salary range: {text!r}")
        return cls(int(m["lo"]) * 1000, int(m["hi"]) * 1000, _SYMBOLS[m["cur"]])

    @property
    def midpoint(self) -> int:             # salary.midpoint, no parentheses
        return (self.low + self.high) // 2
```
`SalaryRange.parse("€50k–70k").midpoint` → `60000`. Assigning `a.midpoint = 1` fails: `AttributeError: property 'midpoint' of 'SalaryRange' object has no setter` (real 3.15.2 message).

### 3. Dunder methods: plug into the syntax
Defining a method with a special name is Python's form of **operator overloading**. `x[i]` is roughly `type(x).__getitem__(x, i)`, and the method is looked up on the **type**, not the instance.[^4]

| You write | Python calls | Default without it |
|---|---|---|
| `repr(x)`, the REPL | `__repr__` | `<SalaryRange object at 0x…>` |
| `str(x)`, `print(x)`, `f"{x}"` | `__str__` | falls back to `__repr__` |
| `x == y` | `__eq__` | identity (`x is y`) |
| `hash(x)`, `{x}`, dict key | `__hash__` | identity-based hash |
| `x < y`, `sorted()` | `__lt__` | `TypeError` |
| `v in x` | `__contains__` | iterates `x` if it can |
| `if x:`, `bool(x)` | `__bool__`, then `__len__` | always `True` |
[^4][^5]

**In the job board**
```python
    def __repr__(self) -> str:        # for developers: looks like the constructor call
        return f"SalaryRange({self.low}, {self.high}, {self.currency!r})"

    def __str__(self) -> str:         # for humans
        return f"{self.currency} {self.low:,}–{self.high:,}"

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, SalaryRange):
            return NotImplemented     # "not my type": Python tries other.__eq__, then falls back
        return (self.low, self.high, self.currency) == (other.low, other.high, other.currency)

    def __hash__(self) -> int:        # equal objects must hash equal → hash the same fields
        return hash((self.low, self.high, self.currency))

    def __lt__(self, other: object) -> bool:
        if not isinstance(other, SalaryRange):
            return NotImplemented
        return self.midpoint < other.midpoint

    def __contains__(self, amount: int) -> bool:   # 60_000 in salary
        return self.low <= amount <= self.high

    def __bool__(self) -> bool:       # a 0–0 range means "no salary given"
        return self.high > 0
```

Real output on 3.15.2:
```python
a, b = SalaryRange.parse("€50k–70k"), SalaryRange(50_000, 70_000)
a == b, a is b              # (True, False): equal value, two objects
len({a, b})                 # 1: same hash and equal, so the set keeps one
60_000 in a                 # True
sorted([SalaryRange.parse("$90k-120k"), a])   # [SalaryRange(50000, 70000, 'EUR'), SalaryRange(90000, 120000, 'USD')]
a == "€50k–70k"             # False: both sides returned NotImplemented, so == falls back to identity
a < "x"                     # TypeError: '<' not supported between instances of 'SalaryRange' and 'str'
```

> [!ai] Why `__lt__` alone is enough for `sorted()`
> `sorted()` and `list.sort()` only use `<`. For `<=`, `>`, `>=` you'd define them too, or let `@functools.total_ordering` fill them in from `__eq__` and one ordering method.[^5] Sorting different currencies by midpoint is a simplification of this example; real code would convert first.

### 4. `__eq__` and `__hash__` travel together
The one rule: **objects that compare equal must have the same hash**.[^6] Python enforces half of it for you.

| You define | Result |
|---|---|
| neither | identity equality, identity hash: every instance is unique |
| `__eq__` only | `__hash__` is set to `None` → unhashable, can't be a dict key or set member |
| both, on immutable data | a proper value object |
| both, on **mutable** data | a bug waiting: change a field and the object sits in the wrong hash bucket |
[^6]

Real 3.15.2 output for a class with only `__eq__`: `{EqOnly()}` raises `TypeError: cannot use 'EqOnly' as a set element (unhashable type: 'EqOnly')`.
`SalaryRange` is mutable (nothing stops `a.low = 0`), so treat it as read-only by convention, or make it a frozen dataclass: see [[Python Dataclasses and Protocols]].

### 5. Inheritance, `super()` and the MRO
A subclass lists its base in parentheses. Lookups that miss the subclass continue into the base. `super()` returns a proxy that calls the **next** class in the method resolution order.[^7]
The **MRO** (method resolution order) is the order in which classes are searched for an attribute; it's stored on `Class.__mro__`.[^8]

**In the job board** (same file): some listings quote hourly rates.
```python
class HourlyRange(SalaryRange):
    HOURS_PER_YEAR = 1_760                       # class attribute, read via self.HOURS_PER_YEAR

    def __init__(self, low: int, high: int, currency: str = "EUR") -> None:
        # convert, then let the parent do validation and storage
        super().__init__(low * self.HOURS_PER_YEAR, high * self.HOURS_PER_YEAR, currency)

    def __repr__(self) -> str:                   # override: the subclass's version wins
        return f"HourlyRange(yearly={self.low}–{self.high}, {self.currency!r})"
```
```python
h = HourlyRange(30, 40)
print(h)                  # EUR 52,800–70,400   (__str__ inherited from SalaryRange)
HourlyRange.__mro__       # (HourlyRange, SalaryRange, object)
isinstance(h, SalaryRange)  # True
```

With multiple inheritance the MRO keeps each class's left-to-right base order, visits every class once, and never puts a parent before its child (the C3 linearisation).[^8]

> [!tip] Prefer composition for "has-a"
> `HourlyRange` *is a* salary range, so inheritance fits. A `Job` *has a* salary range: store it as a field, don't subclass.

### 6. Under the hood: descriptors
A **descriptor** is a class attribute with `__get__` (and maybe `__set__`/`__delete__`). Properties, methods, `classmethod` and `staticmethod` are all descriptors.[^1]
Functions are *non-data* descriptors that return bound methods; that's why `a.parse` prints `<bound method SalaryRange.parse of <class 'scrape.salary.SalaryRange'>>`.[^1]
Precedence: data descriptors beat instance variables, which beat non-data descriptors, which beat plain class variables, then `__getattr__`.[^1] That's the diagram above.

## Gotchas

> [!warning] Dunders on the instance are ignored
> `c.__len__ = lambda: 5` works for `c.__len__()` but `len(c)` still raises `TypeError: object of type 'C' has no len()` (real output). Implicit calls look the special method up on the **type**.[^4]

> [!warning] Return `NotImplemented`, don't raise or return `False`
> Returning `False` from `__eq__` for a foreign type stops Python from asking the other object. `NotImplemented` lets it try the reflected method first.[^5]

> [!warning] `__x` is name-mangled
> `self.__secret` inside class `C` becomes `self._C__secret`. It avoids clashes with subclasses; it is not privacy. A single `_x` is the "internal" convention.[^2]

## Diagnose it in the Job Board

> [!ai] Exercise · [[Python Dispatch and Class Hooks]]
> A property and an instance field compete for the same name. A property is a data descriptor, so reads still use the getter even if the instance dictionary contains that key.
>
> Put the underlying amount in a different field such as _amount. Reading self.amount inside its own getter would recurse.

## Check yourself

> [!question]- You define `__eq__` on a class and forget `__hash__`. What breaks?
> Python sets `__hash__ = None`, so instances can't go into a `set` or be dict keys (`TypeError: … unhashable type`).

> [!question]- Why does `len(obj)` ignore an `obj.__len__` you assigned on the instance?
> Implicit special-method calls look on `type(obj)`, not the instance dict.

> [!question]- What does `super().__init__(...)` call in `HourlyRange`?
> The next class after `HourlyRange` in `HourlyRange.__mro__`, here `SalaryRange.__init__`.

> [!ai] Verified (2026-11-30, CPython 3.15.2, mypy 2.4.1, pyright 1.1.414)
> `salary.py` passes `mypy --strict` and `pyright` with 0 errors. Every output shown (repr/str, `==`/`is`, set size, `in`, `sorted`, `NotImplemented` fallback, the `TypeError` and `AttributeError` messages, `__dict__`, `__mro__`, bound method repr, the instance-`__len__` gotcha) was printed by `uv run python` on 3.15.2.

## Related

← [[Python Functions Closures and Decorators]] · → [[Python Dataclasses and Protocols]] · [[Python Objects Names and Mutability]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 python docs]]: howto/descriptor.rst, "Technical Tutorial" (Overview of descriptor invocation, Invocation from an instance) and "Functions and methods"; reference/datamodel.rst, "Invoking Descriptors"
[^2]: [[src 2026-11-30 python docs]]: tutorial/classes.rst, "Method Objects", "Class and Instance Variables", "Private Variables"
[^3]: [[src 2026-11-30 python docs]]: builtins/functions.rst, `classmethod` and `property`
[^4]: [[src 2026-11-30 python docs]]: reference/datamodel.rst, "Special method names" and "Special method lookup"
[^5]: [[src 2026-11-30 python docs]]: reference/datamodel.rst, "Basic customization" (`__repr__`, rich comparison methods, `__bool__`)
[^6]: [[src 2026-11-30 python docs]]: reference/datamodel.rst, "Basic customization" (`object.__hash__`)
[^7]: [[src 2026-11-30 python docs]]: builtins/functions.rst, `super`
[^8]: [[src 2026-11-30 python docs]]: tutorial/classes.rst, "Multiple Inheritance"; glossary.rst, "method resolution order"

> [!lesson-nav] Python · 18 of 54
> [[Python Functions Closures and Decorators|← Previous]] · [[_Python|Topic map]] · [[Python Dataclasses and Protocols|Next → Dataclasses and Protocols]]
