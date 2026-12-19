---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python Decimal Money

> [!abstract] Two teams disagree on the displayed hourly rate. Write the rounding rule down and test a half-cent tie.[^1]

## The pattern

Binary floating point approximates many decimal fractions. Construct Decimal from the original text. Quantize to the exponent of a reference amount and choose a rounding mode explicitly.[^1]

## Run it

Save `decimal_money.py` beside `pyproject.toml`. Predict the output, then run `uv run python decimal_money.py`.

```python
from decimal import Decimal, ROUND_HALF_EVEN, ROUND_HALF_UP
rate = Decimal("12.345")
cent = Decimal("0.01")
for mode in [ROUND_HALF_EVEN, ROUND_HALF_UP]:
    print(rate.quantize(cent, rounding=mode))
print(Decimal(0.1) == Decimal("0.1"))  # inspect the input boundary
```

You see 12.34, 12.35 and False. The first tie goes to an even final digit. The second rounds away from zero. Converting a float exactly preserves its earlier approximation.[^1]

## Change one thing #level/mid

Compare rounding three copies separately with rounding their sum once. Half-even gives 37.02 versus 37.04. Put that example in a test for whichever policy the contract specifies.

## Where it breaks #level/senior

Store a currency alongside every amount. Validate finiteness with `is_finite()` and check the allowed scale. Rounding can hide excess input precision. Integer minor units work when the scale is fixed and fractional intermediate values have a documented policy.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Does constructing Decimal from a float recover the typed amount?
> No. Parse the original string before any float conversion.

> [!question]- Why specify rounding on the operation?
> A surrounding decimal context can otherwise change a tie result.

## Related

[[Python Regular Expressions]] · [[Python Built-in Types and Comprehensions]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — decimal, floating-point tutorial and quantize.

> [!lesson-nav] Python · 16 of 54
> [[Python Regular Expressions|← Previous]] · [[_Python|Topic map]] · [[Python Functions Closures and Decorators|Next → Functions Closures and Decorators]]
