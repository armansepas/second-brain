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

# Python Loops and Lists

> [!abstract] The scraper hands you several titles. Walk them once, skip blanks and stop when the preview is full.[^1]

## The pattern

A list stores ordered values inside brackets. Positions start at zero. `for name in values` binds the next item each time. The indented body runs once per visited item. `append` adds one item to the end.[^1]

## Run it

Save `loops_and_lists.py` beside `pyproject.toml`. Predict the output, then run `uv run python loops_and_lists.py`.

```python
titles = [" Developer ", "", "Analyst", "Writer"]
preview: list[str] = []  # an empty list of text
for number, raw in enumerate(titles, start=1):
    title = raw.strip()
    if not title:
        continue  # skip the rest of this turn
    preview.append(title)
    print(number, title)
    if len(preview) == 2:
        break  # leave this loop
print(preview[0], preview[-1])
```

Rows 1 and 3 print, followed by `Developer Analyst`. `enumerate` supplies both a counter and a value. The counter labels source rows. `len` counts accepted rows. A negative index counts backward from the end.[^1]

## Change one thing

Try all blanks. The final line raises `IndexError`. Indent it under `if preview:`. To repeat a known number of times use `for page in range(1, 4): print(page)`. This visits 1, 2 and 3.

## Where it breaks

For an unknown stopping point use `while`. Start with `remaining = 3`, then write `while remaining > 0:` with `remaining -= 1` indented below. A continue before the decrement can leave the condition true forever.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why is Writer absent?
> The second valid item triggers break.

> [!question]- Does assigning the result of append back to preview work?
> No. It mutates the list and returns None. Keep the original name.

## Related

[[Python Decisions and Indentation]] · [[Python Tracebacks and Debugging]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial introduction, control flow, data structures and built-in enumerate.

> [!lesson-nav] Python · 5 of 54
> [[Python Decisions and Indentation|← Previous]] · [[_Python|Topic map]] · [[Python Slicing and Unpacking|Next → Slicing and Unpacking]]
