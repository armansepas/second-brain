---
type: map
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Git, Git map]
tags: [git, version-control]
---

# Git

> [!abstract] What this topic is
> Git from the model up: immutable objects named by their hash, refs that point at them, and the three areas every command moves data between (Git 2.56.1, as of 2026-11).
> By the end you can predict what any command does to the graph, untangle conflicts and rebases, force-push without losing a teammate's work, recover "lost" commits, and run several GitHub accounts over SSH.

## The running example

You and Sam work on **the job-board monorepo** (`apps/web`, `apps/api`, `packages/validators`, see [[_Job Board|Job Board]]). You build a salary filter on `feat/salary-filter` while Sam pushes fixes to `main`.
Each note adds one situation: the first commits, a merge, a conflict on `job.ts`, a rebase of a stacked branch, a force-push, a bad reset, a bisect for a salary bug, and a second GitHub account.

## The journey

```mermaid
flowchart TB
  subgraph model["The model"]
    A["Git Overview"] --> B["Git Object Model"] --> C["Git Refs and HEAD"] --> D["Git Three Areas"]
  end
  subgraph history["Working with history"]
    E["Git History"] --> F["Git Branching and Merging"] --> G["Git Merge Conflicts"] --> H["Git Rebase"]
  end
  subgraph team["Sharing and recovering"]
    I["Git Remotes"] --> J["Git Undoing Things"] --> K["Git Stash Worktrees and Bisect"]
  end
  subgraph practice["Team practice"]
    L["Git Workflows and Commit Messages"] --> M["Git SSH Authentication"]
  end
  D --> E
  H --> I
  K --> L
  class A,B,C,D,E,F,G,H,I,J,K,L,M internal-link
```
*Click a box to open that note. Read left to right, top to bottom: the first four notes are the model the rest builds on.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Git Overview]] | snapshots, content addressing, what Git 3.0 changes | the mental model |
| 2 | [[Git Object Model]] | blobs, trees, commits, tags, `.git/`, packs, SHA-256 | its first two commits, inspected byte by byte |
| 3 | [[Git Refs and HEAD]] | branches as pointers, HEAD, detached HEAD, tags, revision syntax, reftable | `feat/salary-filter` and the `v0.1.0` tag |
| 4 | [[Git Three Areas]] | working tree, index, HEAD; status, diff, restore; `.gitignore`, `.gitattributes` | startup logging, a `.env` that must never be committed |
| 5 | [[Git History]] | `log`, ranges (`..`, `...`), `diff`, `show`, `blame`, `last-modified` | "what will my PR contain?" |
| 6 | [[Git Branching and Merging]] | fast-forward vs three-way, merge base, `--no-ff`, `--ff-only`, `--squash` | the salary filter and README fix merged |
| 7 | [[Git Merge Conflicts]] | markers, ours/theirs, `zdiff3`, index stages, `add --resolved`, `--abort` | a `currency` vs `salaryMin` conflict resolved |
| 8 | [[Git Rebase]] | replaying commits, `--onto`, interactive, autosquash, `--update-refs`, rebase vs merge | a clean PR branch and a rescued stacked branch |
| 9 | [[Git Remotes]] | clone, fetch vs pull, upstreams, push, `--force-with-lease` + `--force-if-includes` | Ada and Sam sharing one branch safely |
| 10 | [[Git Undoing Things]] | restore vs reset vs revert, reset modes, reflog recovery | a bad afternoon, fully undone |
| 11 | [[Git Stash Worktrees and Bisect]] | parking work, two checkouts, binary-searching a bug | a hotfix next to WIP, and the commit that broke the filter |
| 12 | [[Git Workflows and Commit Messages]] | trunk-based development, GitHub flow, commit message shape | a team agreement for `main` |
| 13 | [[Git SSH Authentication]] | keys, `~/.ssh/config` Host aliases, `IdentitiesOnly`, per-folder identity | personal and work GitHub accounts on one laptop |

## Practice

*Coming next: a scenario and a capstone haven't been written yet.*

| Kind | Note | Trains |
|---|---|---|
| Scenario | *(coming next)* | |
| Capstone | *(coming next)* | the whole topic, in one project |

## Used by

- [[_Code Quality|Code Quality]]: Git hooks (Husky, lint-staged) and commitlint build on commits and the index: [[Code Quality Git Hooks]] · [[Code Quality Commit Messages]]

## Not covered yet

Submodules and subtrees · sparse-checkout and partial clone (`--filter=blob:none`) · `git replay` · rerere · cherry-pick in depth · signing commits and tags (GPG or SSH) · `git maintenance` and packfiles in depth · HTTPS credential helpers · hooks beyond [[Code Quality Git Hooks]] · large files (Git LFS, *no topic yet*) · GitHub-specific features (protected branches, merge queues; GitHub, *no topic yet*)

Source: [[src 2026-11-30 git docs]]

> [!lesson-nav] Git
> [[Programming Fundamentals Testing Basics|← Previous]] · [[index|All topics]] · [[Git Overview|Next → Overview]]
