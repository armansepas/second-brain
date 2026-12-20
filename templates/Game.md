---
type: game
status: draft
sources: []          # source notes behind the lessons it draws on
topics: []           # e.g. ["[[_JavaScript|JavaScript]]"]
lessons: []          # lessons the challenges are built from
game_id:             # stable slug, never change it after release, e.g. javascript-foundations
schema_version: 1
created: {{date}}
updated: {{date}}
verified:
review_after:
generated_by:        # "<model id> · <effort> · <harness>", see AGENTS.md
levels: []           # e.g. [junior, mid]
aliases: []
tags: [game]
---

# {{title}}

> [!abstract] What you play
> One or two sentences: the topic and the encounters a player fights through.

> [!tip] How to play
> Each encounter is a turn-based fight. A correct answer hits the monster; a wrong answer costs a heart and opens the lesson to read before trying again. Beat every encounter to unlock the boss.

## Encounters

- **Encounter 1 · Coercion Gate** — values and coercion · [[JavaScript Values and Types]]

```json
{
  "schema_version": 1,
  "game_id": "javascript-foundations",
  "title": "JavaScript Foundations",
  "topic": "JavaScript",
  "encounters": [
    {
      "id": "coercion-gate",
      "title": "The Coercion Gate",
      "subtitle": "Values, coercion and defaults",
      "boss": false,
      "monster": { "name": "Loose Equal", "emoji": "👻", "taunt": "Everything equals everything… or does it?" },
      "challenges": [
        {
          "id": "jsf-01",
          "difficulty": "easy",
          "xp": 10,
          "prompt": "What does Number(\"\") evaluate to?",
          "options": ["0", "NaN", "undefined", "\"0\""],
          "answer": 0,
          "explanation": "Number trims whitespace and converts an empty string to 0. Validate the original text before converting.",
          "lesson": "JavaScript Values and Types"
        }
      ]
    }
  ]
}
```

## Related

[[_JavaScript|JavaScript]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Game · 1 of 1
> [[_JavaScript|← JavaScript]] · [[index|All topics]]
