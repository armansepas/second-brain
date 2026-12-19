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

# Python Dictionaries and Missing Values

> [!abstract] A list can store several titles. A dictionary lets you give each part of one job a name, so a reader never has to guess whether position two means city or salary.[^1]

## The pattern

Write a pair as key followed by a colon and value, then wrap the pairs in braces. Use brackets for a required key. Use get with a default for a key that may be missing. The expression key in mapping checks presence.[^1]

## Run it

Save `dictionaries_and_missing_values.py` beside `pyproject.toml`. Predict the output, then run `uv run python dictionaries_and_missing_values.py`.

```python
job = {"title": "API", "city": None, "openings": 0}
print(job["title"])  # required by our feed contract
print(job.get("remote", False))
print(job.get("city", "unknown"))
print("openings" in job, bool(job["openings"]))
for field, value in job.items():
    print(field, value)
```

The first lines show API, False, None and True False. The city exists with value None. That value represents an explicit absence. The get fallback applies only when a key is missing. The loop unpacks each pair into two names.[^1]

## Change one thing

Delete the city pair and rerun. Now you see unknown. Change the first lookup to job["missing"] and read the KeyError. Restore the required title lookup, then add `job["city"] = "Tehran"` before the loop.

## Where it breaks

Using `value or fallback` also replaces zero, False and empty text. It can change a real count into an invented one. For patch requests test membership before assigning the supplied value.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- What does iterating over job directly produce?
> Keys. Use items when you want both the key and its value.

> [!question]- Why does the fallback leave the city as None?
> The key exists. Its value is returned unchanged.

## Related

[[Python Loops and Lists]] · [[Python Functions from Scratch]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial data structures, dictionaries and standard mapping operations.

> [!lesson-nav] Python · 7 of 54
> [[Python Slicing and Unpacking|← Previous]] · [[_Python|Topic map]] · [[Python Functions from Scratch|Next → Functions from Scratch]]
