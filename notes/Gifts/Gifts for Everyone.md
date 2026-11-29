---
type: list
status: verified
sources: [me]
state: idea
occasion: TBD
created: 2026-11-29
updated: 2026-11-29
verified: 2026-11-29
review_after:
aliases: [Gift for everyone]
tags: [gift]
---

# Gifts for Everyone

> [!abstract] The plan
> "i want to buy a gift for everyone"

## Open questions

- **Who is "everyone"?** TBD
- **What's the occasion?** TBD
- **Budget:** TBD, per person or in total

## Who's on the list

| Person | Gift idea | State |
|---|---|---|
| TBD | TBD | — |

Each person gets a person note, and each concrete idea becomes its own gift note (`for: "[[Person]]"`). Then it shows up below and on the [[Gifts]] board.

## Gift notes so far

```base
filters:
  and:
    - type == "gift"
views:
  - type: table
    name: All gifts
    order:
      - file.name
      - for
      - state
      - occasion
      - price
```

> [!ai] A simple way to do this for many people (my suggestion, not from you)
> 1. **List everyone first**, before thinking about gifts. It's easier to fill a list than to remember people.
> 2. **Set a budget** per person, or a total and divide it.
> 3. **One line per person** on what they're into lately. That line usually suggests the gift.
> 4. **Buy early.** Shipping near holidays gets slow, and items sell out.
> 5. **Track state** (idea → bought → given), so nobody is forgotten or gets two gifts.

## History

- (2026-11-29) plan captured
