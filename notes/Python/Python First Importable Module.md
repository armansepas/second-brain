---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [enriched, python]
---

# Python First Importable Module

> [!abstract] A second script needs the same title cleanup. Save the rule in one file so both scripts use the same definition.[^1]

## The pattern

A module is an importable unit of code. Here it is a file ending in .py. The file name supplies its import name. A guard lets the same file work as a script without printing a demo every time it is imported.[^1]

## Run it

Save `first_importable_module.py` beside `pyproject.toml`. Predict the output, then run `uv run python first_importable_module.py`.

```python
def clean_title(raw: str) -> str:
    return raw.strip() or "Untitled"

if __name__ == "__main__":  # only the direct run prints this demo
    print(clean_title(" QA "))
```

The direct run prints QA. Now save the following caller as preview.py in the same directory. Run `uv run python preview.py`. You should see API alone because the imported module does not execute the guarded demo.[^1]

## Change one thing

Save the caller shown below. Then temporarily remove the guard and leave its print at the top level. Restart the caller and watch the unwanted QA line appear before API.

```python
from first_importable_module import clean_title
print(clean_title(" API "))  # use the shared rule
```

## Where it breaks

Keep file names distinct from standard modules. A local file named json.py can accidentally intercept an import intended for the standard library. Inspect the imported module’s file location when a familiar function seems to disappear.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- What is the module name in the import?
> first_importable_module, without the .py extension.

> [!question]- Does importing skip all code?
> No. Top-level definitions and statements execute. The guard excludes the demonstration here.

## Related

[[Python Functions from Scratch]] · [[Python Modules Packages and Imports]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial modules, executing modules as scripts and module search path.

> [!lesson-nav] Python · 10 of 54
> [[Python Tracebacks and Debugging|← Previous]] · [[_Python|Topic map]] · [[Python Overview|Next → Overview]]
