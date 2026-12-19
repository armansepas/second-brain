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

# Python Decisions and Indentation

> [!abstract] A job may be invalid, closed, or ready to publish. Order the checks so exactly one message appears.[^1]

## The pattern

Each `if` asks a true-or-false question. A colon opens a block and indentation groups its lines. Use four spaces. An `elif` tests another case only if earlier checks failed. The optional `else` catches everything left.[^1]

```mermaid
flowchart LR
  A["Check count"] --> B["Choose first matching branch"] --> C["Print one status"]
```
*Check count → Choose first matching branch → Print one status.*[^1]

## Run it

Save `decisions_and_indentation.py` beside `pyproject.toml`. Predict the output, then run `uv run python decisions_and_indentation.py`.

```python
count = 0
approved = True
if count < 0:
    message = "invalid"
elif count == 0:
    message = "closed"
elif approved and count > 0:  # both conditions must hold
    message = "publish"
else:
    message = "review"
print(message)  # back at the outer indentation
```

Only `closed` prints. Python skips the remaining branches and resumes at the unindented line. `and` stops on the first false value, `or` on the first true value, and `not` reverses truth.[^1]

## Change one thing

Change the count to 2 and approval to False. Expect review. Put `elif not approved` first after the negative check and try zero again. The earlier branch can change the outcome.

## Where it breaks

Two independent `if` statements can both run. Use independent checks for two different warnings, a single chain for one status. Test −1, 0 and 1 with both approval values.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Does an approved negative count publish?
> No. The first condition wins.

> [!question]- What changes if print is inside else?
> Only the review case displays anything.

## Related

[[Python Values and Input]] · [[Python Loops and Lists]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial control flow and language reference, Boolean operations.

> [!lesson-nav] Python · 4 of 54
> [[Python Values and Input|← Previous]] · [[_Python|Topic map]] · [[Python Loops and Lists|Next → Loops and Lists]]
