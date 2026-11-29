---
name: commit
description: Keep the vault in sync with git and GitHub. Pull (rebase) at the start of any new task that will change the vault, commit in small, scoped, conventional commits, and push when the task is done. Use after finishing any change to the vault (an ingest, an organize operation, a maintain batch, a rule or skill edit), or when the user says commit. Commit early and often.
---

# Commit

The vault is a git repo. Commits are the undo button for bad generation, so commit **early and often**. Pull before starting, commit after every step, and push when the task is done.

## Before working: pull

At the start of every new task that will change the vault:
```bash
git status --short            # dirty? commit or stash first
git pull --rebase             # get notes written elsewhere
```
On a conflict, stop and show the user the conflicting files. Note content is never merged silently.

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

## Push

- Push at the end of every task, and every few commits on long tasks: `git push`.
- Rejected? Run `git pull --rebase`, then `git push`. A conflict means stop and show the user the files.
- Never push a broken vault (dangling links, half-written notes). Finish the step, commit, then push.

## How

```bash
git status --short
git add <paths for this unit>          # never `git add -A` blindly; raw/ is ignored anyway
git commit -m "<subject>" -m "<optional body>"
git push                               # when the task (or a chunk of it) is done
```

End every commit message with any attribution trailer the session requires.
Don't commit secrets or private data the user marked sensitive.
If git isn't initialized, ask before running `git init`.
