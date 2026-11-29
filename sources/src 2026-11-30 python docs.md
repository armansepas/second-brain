---
type: source
status: draft
sources: []
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Python docs, uv docs, pytest docs]
tags: [python, uv, pytest, mypy, pyright]
---

# Python docs

## Origin

All fetched on **2026-11-30** as raw source files from GitHub, at the release tags below.

| Docs | Repo path | Version at capture | Released |
|---|---|---|---|
| **Python** (language reference, tutorial, library, howtos, glossary, FAQ, What's New 3.14 and 3.15) | `python/cpython` → `Doc/` at tag `v3.15.2` | **CPython 3.15.2** (latest stable; 3.14.10 previous, 3.16.0a2 in development) | tag 2026-10-25; 3.15.0 on 2026-10-09 |
| Python release phases | `python/devguide` → `versions.rst` (main, last change 2026-05-27) | n/a | n/a |
| **uv** | `astral-sh/uv` → `docs/` + `CHANGELOG.md` at tag `0.13.10` | **uv 0.13.10** | 2026-11-24 |
| **pytest** | `pytest-dev/pytest` → `doc/en/` at tag `9.2.0` | **pytest 9.2.0** | 2026-10-27 |
| mypy | `python/mypy` → `docs/source/` (getting_started, command_line) at `v2.4.1` | **mypy 2.4.1** (PyPI latest) | n/a |
| pyright | `microsoft/pyright` → `docs/` (mypy-comparison, configuration) at `1.1.414` | **pyright 1.1.414** (PyPI latest) | n/a |

- **Sites:** https://docs.python.org/3.15/ · https://docs.astral.sh/uv/ · https://docs.pytest.org/ · https://mypy.readthedocs.io/ · https://microsoft.github.io/pyright/
- **Authors:** the Python Software Foundation and CPython contributors (What's New 3.15 edited by Hugo van Kemenade); Astral (uv); the pytest-dev team; the mypy and pyright teams.
- **Raw copy:** `raw/2026-11-30 python-docs/` with subfolders `cpython/` (files named with `_` for `/`, e.g. `reference_datamodel.rst`), `uv/`, `pytest/`, `typecheckers/`. Safe to delete; the quotes below hold the key claims.
- **Tools used to verify the notes:** CPython 3.15.2 and 3.15.2 free-threaded (uv-managed builds), CPython 3.14.10 (system), uv 0.13.10 (downloaded release binary; the system uv on this machine is 0.6.16), mypy 2.4.1, pyright 1.1.414, pytest 9.2.0.

## Summary

Python 3.15 (9 Oct 2026) is the current release: everything is an object with identity, type and value; names bind to objects; scopes resolve local → enclosing → global → built-in; classes plug into syntax through special methods.
3.14 added template strings, deferred annotations and an officially supported free-threaded build. 3.15 added `lazy import`, `frozendict`, `sentinel`, UTF-8 by default and unpacking in comprehensions; the JIT is faster but still experimental.
uv 0.13 manages Pythons, projects (src layout + `uv_build` by default since 0.12), `uv.lock` and `uv run`; pytest 9 uses plain `assert`, fixtures, parametrize and native TOML config.

## Key quotes

**Data model and execution**
- "Objects are Python's abstraction for data. All data in a Python program is represented by objects or by relations between objects. Even code is represented by objects." (reference/datamodel.rst, Objects, values and types)
- "Every object has an identity, a type and a value. An object's *identity* never changes once it has been created; you may think of it as the object's address in memory." (same)
- "An object's mutability is determined by its type; for instance, numbers, strings and tuples are immutable, while dictionaries and lists are mutable." (same)
- "after `a = 1; b = 1`, *a* and *b* may or may not refer to the same object with the value one, depending on the implementation." (same)
- "Objects are never explicitly destroyed; however, when they become unreachable they may be garbage-collected." (same)
- "Assignment statements in Python do not copy objects, they create bindings between a target and an object." (library/copy.rst)
- "arguments are passed using *call by value* (where the *value* is always an object *reference*, not the value of the object)." (tutorial/controlflow.rst, Defining Functions)
- "Default parameter values are evaluated from left to right when the function definition is executed. This means that the expression is evaluated once" (reference/compound_stmts.rst, Function definitions)
- "If a name binding operation occurs anywhere within a code block, all uses of the name within the block are treated as references to the current block." (reference/executionmodel.rst, Resolution of names)
- "the innermost scope, which is searched first, contains the local names … the outermost scope (searched last) is the namespace containing built-in names" (tutorial/classes.rst, Python Scopes and Namespaces)
- "Python source code is compiled into bytecode, the internal representation of a Python program in the CPython interpreter." (glossary.rst, bytecode)
- "Leading whitespace (spaces and tabs) at the beginning of a logical line is used to compute the indentation level of the line" (reference/lexical_analysis.rst, Indentation)

**Types, functions, classes**
- "Integers have unlimited precision." (builtins/stdtypes.rst, Numeric Types)
- "Dictionary order is guaranteed to be insertion order." (builtins/stdtypes.rst, Mapping types)
- "Note that items in the sequence *s* are not copied; they are referenced multiple times." (builtins/stdtypes.rst, Common Sequence Operations)
- "the comprehension is executed in a separate implicitly nested scope." (reference/expressions.rst, Comprehensions)
- "Functions are first-class objects." (reference/compound_stmts.rst, Function definitions)
- Stacked decorators `@f1(arg)` `@f2` on `def func(): pass` are "roughly equivalent to" `func = f1(arg)(f2(func))`, "except that the original function is not temporarily bound to the name `func`." (reference/compound_stmts.rst, Function definitions)
- "Update a *wrapper* function to look like the *wrapped* function." (library/functools.rst, update_wrapper)
- "A class that overrides `__eq__` and does not define `__hash__` will have its `__hash__` implicitly set to `None`." (reference/datamodel.rst, object.__hash__)
- "For custom classes, implicit invocations of special methods are only guaranteed to work correctly if defined on an object's type, not in the object's instance dictionary." (reference/datamodel.rst, Special method lookup)
- "It is not possible to create truly immutable Python objects." (library/dataclasses.rst, Frozen instances)
- "`@runtime_checkable` will check only the presence of the required methods or attributes, not their type signatures or types." (library/typing.rst, runtime_checkable)

**Iteration, errors, imports**
- "Generators are a special class of functions that simplify the task of writing iterators." (howto/functional.rst, Generators)
- "programmers are encouraged to derive new exceptions from the `Exception` class or one of its subclasses, and not from `BaseException`." (builtins/exceptions.rst)
- "The first place checked during import search is `sys.modules`." (reference/import.rst, The module cache)
- "Lazy imports are only permitted at module scope" (reference/simple_stmts.rst, Lazy imports)

**Types and async**
- "The Python runtime does not enforce function and variable type annotations." (library/typing.rst)
- "By default, mypy will **not** type check dynamically typed functions." (mypy getting_started.rst)
- "By default, pyright performs type checking for all code regardless of whether it contains type annotations." (pyright mypy-comparison.md)
- "*TaskGroup* will, while *gather* will not, cancel the remaining scheduled tasks." (library/asyncio-task.rst, gather)
- "Cancel the task group. This is a non-exceptional, early exit of the task group's lifetime" (library/asyncio-task.rst, TaskGroup.cancel, new in 3.15)

**What's new**
- "Python 3.15 was released on 9 October 2026." / "Python 3.14 was released on 7 October 2025." (whatsnew/3.15.rst, whatsnew/3.14.rst)
- "The annotations on functions, classes, and modules are no longer evaluated eagerly." (whatsnew/3.14.rst, PEP 649 & 749)
- "Template strings are a new mechanism for custom string processing." (whatsnew/3.14.rst, PEP 750)
- "The free-threaded build of Python is now supported and no longer experimental." (whatsnew/3.14.rst, PEP 779)
- "The performance penalty on single-threaded code in free-threaded mode is now roughly 5-10%" (whatsnew/3.14.rst, Free-threaded mode improvements)
- "Although it is **not** recommended for production use, it can be tested by setting `PYTHON_JIT=1`" … "Free-threaded builds do not support JIT compilation." (whatsnew/3.14.rst, JIT binaries)
- "Python 3.14.0-3.14.4 shipped with a new incremental GC. However, due to a number of reports of significant memory pressure in production environments, it has been reverted back to the generational GC from 3.13." (whatsnew/3.14.rst, Garbage collection)
- "When you mark an import as lazy, Python defers the actual module loading until the imported name is first used." (whatsnew/3.15.rst, PEP 810)
- "A `frozendict` is not a subclass of `dict`; it inherits directly from `object`." (whatsnew/3.15.rst, PEP 814)
- "Sentinel objects are truthy and compare equal only to themselves. They are intended to be compared with the `is` operator." (builtins/functions.rst, sentinel)
- "Python now uses UTF-8 as the default encoding, independent of the system's environment." (whatsnew/3.15.rst, Other language changes)
- "a 7-8% geometric mean performance improvement for the JIT over the standard CPython interpreter built with all optimizations enabled on x86-64 Linux" (whatsnew/3.15.rst, Upgraded experimental JIT compiler)
- "Once a version has been fully released, bug fixes and security fixes are accepted. New binaries are built and released roughly every two months." … "Five years after a release, support ends." (devguide versions.rst, Status key)

**uv and pytest**
- "Prior to v0.12, uv did not define a build system for applications by default." (uv concepts/projects/init.md)
- "`uv.lock` is a cross-platform lockfile that contains exact information about your project's dependencies." (uv guides/projects.md)
- "Prior to every `uv run` invocation, uv will verify that the lockfile is up-to-date with the `pyproject.toml`" (uv guides/projects.md, Running commands)
- "Use `[tool.pytest]` to leverage native TOML types (supported since pytest 9.0)" (pytest reference/customize.rst)
- "For new projects, we recommend to use `importlib` import mode" (pytest explanation/goodpractices.rst)
- "The `indirect`, `ids` and `scope` arguments of `Metafunc.parametrize()` … are now keyword-only." (pytest changelog.rst, 9.2.0)

## Notes created

[[_Python|Python]] (entry) · [[Python Overview]] · [[Python Objects Names and Mutability]] · [[Python Built-in Types and Comprehensions]] · [[Python Functions Closures and Decorators]] · [[Python Classes and Dunder Methods]] · [[Python Dataclasses and Protocols]] · [[Python Iterators and Generators]] · [[Python Exceptions and Context Managers]] · [[Python Modules Packages and Imports]] · [[Python Type Hints and Type Checkers]] · [[Python Async with asyncio]] · [[Python Standard Library Highlights]] · [[Python Projects with uv]] · [[Python Testing with pytest]] · [[Python 3.14 and 3.15 Changes]]

## Not captured yet (fetched or available, not turned into notes)

`concurrent.interpreters` · `threading`/free-threading safety (builtins/threadsafety.rst) · descriptor howto beyond the basics · `enum` · uv workspaces, build and publish · pytest plugins and `capture-warnings` · the 3.16 alphas
