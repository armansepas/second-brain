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

# Python Values and Input

> [!abstract] A vacancy count arrives as text. Convert it before doing arithmetic or two openings can turn into twenty-two.[^1]

## The pattern

A value has a type. `"2"` is text, `2` is a whole number (`int`), `2.5` a floating-point number and `True` a Boolean. A name on the left of `=` receives the value computed on the right. `==` asks a question.[^1]

## Run it

Save `values_and_input.py` beside `pyproject.toml`. Predict the output, then run `uv run python values_and_input.py`.

```python
raw = " 2 "  # simulate text typed into the terminal
clean = raw.strip()
count = int(clean)
print(clean + clean, count + count)
print(type(raw).__name__, count == 2)
print(5 / count, 5 // count, 5 % count)
```

You get `22 4`, then `str True`, then `2.5 2 1`. Addition joins strings or adds numbers. Division gives a quotient, floor division rounds down and remainder tells you how many are left.[^1]

## Change one thing

Replace the first line with `raw = input("Openings? ")`. Enter 2, then rerun and enter two. The latter raises `ValueError` because input returns a string and those letters do not spell an integer literal.

## Where it breaks

Empty text and zero mean different things. Ask again for a missing count. Preserve zero so the next step can report a closed job. `bool("0")` is true because the string is nonempty.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- What does `"3" * 2` produce?
> The string `"33"`. Repetition acts on text.

> [!question]- How do you test whether a converted count is zero?
> Use `count == 0`. Assignment would change the value.

## Related

[[Python First File and REPL]] · [[Python Decisions and Indentation]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial introduction, built-in functions int, input and bool, standard types.

> [!lesson-nav] Python · 3 of 54
> [[Python First File and REPL|← Previous]] · [[_Python|Topic map]] · [[Python Decisions and Indentation|Next → Decisions and Indentation]]
