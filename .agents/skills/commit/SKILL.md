---
name: commit
description: Commit vault changes to git in small, scoped, conventional commits. Use after finishing any change to the vault (an ingest, an organize operation, a maintain batch, a rule or skill edit), or when the user says commit. Commit early and often.
---

# Commit

The vault is a git repo. Commits are the undo button for bad generation, so commit **early and often**. Commit locally only: never push unless asked.

## When

- After **each logical unit**: one ingest, one organize operation, one maintain batch, one rules or skills change.
- **Before** a risky operation (merge, split, bulk edit), so it can be reverted cleanly.
- Never mix unrelated topics in one commit. Split them with `git add <paths>`.

## Format

```
<type>(<scope>): <what changed, imperative, ≤ 60 chars>

- <file or note>: <tiny detail>        ← optional, 1–5 lines, only when useful
```

| type | for |
|---|---|
| `feat` | new knowledge: notes, topics, sources |
| `fix` | correcting wrong or stale content |
| `refactor` | structure: merge, split, move, rename, promote |
| `chore` | index, log, dashboard, maintenance, Obsidian config |
| `docs` | AGENTS.md and skills (the vault's own rules) |

**scope** is the topic folder in kebab-case (`tanstack-form`, `react`, `gifts`), or `vault`, `skills`, `index` for cross-cutting changes.

Examples:
- `feat(tanstack-form): ingest react docs into 9 notes`
- `fix(tanstack-form): useStore is deprecated, use useSelector`
- `refactor(react): promote controlled inputs from tanstack-form`
- `chore(vault): refresh 3 stale notes, delete 4 ingested raw`
- `docs(skills): add organize skill`

## How

```bash
git status --short
git add <paths for this unit>          # never `git add -A` blindly; raw/ is ignored anyway
git commit -m "<subject>" -m "<optional body>"
```

End every commit message with any attribution trailer the session requires.
Don't commit secrets or private data the user marked sensitive.
If git isn't initialized, ask before running `git init`.
