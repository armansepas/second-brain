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

# Python Functions from Scratch

> [!abstract] Both the scraper and the preview need to clean a title. Give the rule one name and let two callers reuse it.[^1]

## The pattern

def starts a function definition. A parameter is the local name in parentheses. An argument is the actual value supplied at a call. A colon and indentation mark the body. Return sends a result back and stops this call.[^1]

## Run it

Save `functions_from_scratch.py` beside `pyproject.toml`. Predict the output, then run `uv run python functions_from_scratch.py`.

```python
def clean_title(raw: str) -> str:
    title = raw.strip()  # remove whitespace at both ends
    if not title:
        return "Untitled"
    return title

first = clean_title(" QA ")
second = clean_title(raw="   ")  # name the argument explicitly
print(first, second)
print(clean_title(first) == first)
```

The output is QA Untitled followed by True. The part after raw describes the expected text input. The arrow describes the result. Both calls have independent local names. The final expression applies the same rule twice without changing the already clean value.[^1]

## Change one thing

Replace the final return inside the function with print(title). You see QA while the call runs but first receives None. Restore return. Move the last print outside the function if you accidentally indented it.

## Where it breaks

A default such as Untitled is a product decision. A preview may display a placeholder while an importer must reject missing data. If those policies differ, return the trimmed text and let each caller handle emptiness explicitly.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- What is the difference between clean_title and clean_title(first)?
> One is the function object. The other calls it and produces a result.

> [!question]- Can the caller use the local name title?
> No. It receives the returned value under whichever name it chooses.

## Related

[[Python Dictionaries and Missing Values]] · [[Python Functions Closures and Decorators]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial defining functions, keyword arguments and return.

> [!lesson-nav] Python · 8 of 54
> [[Python Dictionaries and Missing Values|← Previous]] · [[_Python|Topic map]] · [[Python Tracebacks and Debugging|Next → Tracebacks and Debugging]]
