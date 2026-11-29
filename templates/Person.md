---
type: person
status: verified
sources: [me]
relation:
birthday:
created: {{date}}
updated: {{date}}
verified: {{date}}
review_after:
generated_by:         # "<model id> · <effort> · <harness>", see AGENTS.md
aliases: []
tags: [person]
---

# {{title}}

> [!abstract] Who
> How I know them, in one line.

## Likes and dislikes

- 

## Facts to remember

- (YYYY-MM-DD) sizes, allergies, important dates, anything they mentioned

## Gift ideas

```base
filters:
  and:
    - type == "gift"
    - file.hasLink(this.file)
views:
  - type: table
    name: Gifts
    order:
      - file.name
      - state
      - occasion
      - price
```
