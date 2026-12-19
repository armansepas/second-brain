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

# Python Unicode and Encodings

> [!abstract] Two visually identical company names become two groups. Separate display text, comparison keys and the bytes sent over a connection.[^1]

## The pattern

Decode bytes once at the boundary. A Python string is a sequence of Unicode code points. A single visible character can contain several. NFC normalization combines equivalent sequences where possible. Case folding removes case distinctions for comparison.[^1]

## Run it

Save `unicode_and_encodings.py` beside `pyproject.toml`. Predict the output, then run `uv run python unicode_and_encodings.py`.

```python
from unicodedata import normalize
left = "Café"
right = "CAFE\u0301"  # E followed by a combining accent
def key(name: str) -> str:
    return normalize("NFC", name.casefold())
print(left == right, key(left) == key(right))
print(len(left), len(left.encode("utf-8")))
print(left.encode().decode() == left)
```

Expect `False True`, `4 5`, then `True`. UTF-8 represents é with two bytes. Slicing encoded text at four bytes leaves an incomplete sequence here.[^1]

## Change one thing #level/mid

Try `left.encode()[:4].decode()`. The decoding error exposes a byte limit. Truncate on a valid boundary and remeasure the encoded result. Preserve the original spelling for display.

## Where it breaks #level/senior

Matching keys are candidates for deduplication. Two employers can share a name. Keep a stable source ID, record collisions and review the normalization policy before changing keys in an existing index.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why does lowercasing alone miss this pair?
> The combining mark and precomposed letter still have different representations.

> [!question]- Can len enforce a byte budget?
> Measure the encoded bytes using the destination encoding.

## Related

[[Python Built-in Types and Comprehensions]] · [[Python Regular Expressions]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — Unicode HOWTO, unicodedata and str.casefold.

> [!lesson-nav] Python · 14 of 54
> [[Python Built-in Types and Comprehensions|← Previous]] · [[_Python|Topic map]] · [[Python Regular Expressions|Next → Regular Expressions]]
