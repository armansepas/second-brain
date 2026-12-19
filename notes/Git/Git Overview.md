---
type: concept
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [What is Git, Git mental model, Git 3.0]
tags: [git, version-control]
---

# Git Overview

> [!abstract] In one breath
> Git is a **database of snapshots**: every commit stores the whole project, named by a hash of its content, and linked to its parent commits. Branches, tags and `HEAD` are just **names pointing into that graph**, so nearly every command either adds objects or moves a name.

## The story

You and Sam are building the **job-board monorepo** (`apps/web`, `apps/api`, `packages/validators`). You're adding a salary filter while Sam fixes the README, and a hotfix lands on `main` mid-week.
Without a model of what Git stores, every surprise ("detached HEAD", "rejected (fetch first)", "my commits vanished after reset") looks like magic.
With the model, each one is one sentence: *a name moved* or *an object became unreachable*.

## The picture

```mermaid
flowchart TB
  WT["Working tree<br/>(files you edit)"] -- "git add" --> IX["Index<br/>(the next commit, staged)"]
  IX -- "git commit" --> OBJ[("Object database<br/>blobs · trees · commits · tags")]
  OBJ -- "git switch / restore" --> WT
  REFS["Refs<br/>main · feat/salary-filter · v1.0.0 · HEAD"] -. "point at" .-> OBJ
  OBJ <-- "git fetch / git push" --> REM[("origin<br/>(another repository)")]
```
*Four kinds of local data: objects, refs, the index and reflogs. Remotes are just other repositories with their own.*[^1]

## How it works

### 1. Snapshots, not diffs
Git "thinks about its data more like a *stream of snapshots*".[^2] A commit records the full tree of files, and `git show` computes the diff from the parent on the fly.[^1]
Unchanged files aren't copied: a commit that touches 2 of 1000 files makes 2 new blobs and reuses the other 998.[^1] See [[Git Object Model]].

### 2. Everything is named by its content
Every object's ID is "a cryptographic hash of its type and contents", and objects "never change after they're created".[^1]
So "editing" history (amend, rebase) always **creates new commits**. The old ones still exist until nothing points at them. See [[Git Undoing Things]].

### 3. Names are cheap pointers
"A branch in Git is simply a lightweight movable pointer to one of these commits."[^3] `HEAD` says which branch you're on. See [[Git Refs and HEAD]].

### 4. Almost everything is local
Commits, logs, diffs and branches live in your `.git/` directory, so "Nearly Every Operation Is Local".[^2] Only the transfer commands (`clone`, `fetch`, `pull`, `push`, `ls-remote`) talk to another repository. See [[Git Remotes]].

### 5. The commands, sorted by what they touch

| They touch… | Commands | Note |
|---|---|---|
| the three areas | `add`, `restore`, `commit`, `status`, `diff` | [[Git Three Areas]] |
| the graph (read) | `log`, `show`, `diff A B`, `blame` | [[Git History]] |
| refs (move names) | `switch`, `branch`, `merge`, `rebase`, `reset`, `tag` | [[Git Branching and Merging]] · [[Git Rebase]] |
| other repositories | `clone`, `fetch`, `pull`, `push` | [[Git Remotes]] |

## Git right now (as of 2026-11, Git 2.56.1)

- **Latest release: 2.56.1**, a security release.[^4] `master` is already called 2.98.0, "meant to be the antepenultimate release to prepare for … Git 3.0".[^4]
- **Git 3.0 has no date yet.**[^5] It plans these default changes for *new* repositories:

| Today (2.56.1) | Planned for Git 3.0 |
|---|---|
| initial branch `master`, with a hint to pick a name | `main`[^5] |
| object hash SHA-1 (SHA-256 is opt-in) | SHA-256; SHA-1 is not deprecated[^5] |
| ref storage `files` (reftable is opt-in) | `reftable`[^5] |
| Rust optional (on by default since 2.55) | Rust required to build Git[^5] |

- **New since 2.52:** `git last-modified` and `git repo` (2.52), experimental `git history` (2.54+), `git add --resolved`, `git branch --delete-merged` and `git bisect --reset-when-found` (2.56).[^4] Each is shown in the note where it belongs.

> [!tip] `git switch` / `git restore` vs `git checkout`
> `switch` (change branch) and `restore` (restore files) split `checkout`'s two jobs. The Git project decided "all three commands will stay".[^5] These notes use `switch` and `restore`.

## Check yourself

> [!question]- Does a commit store a diff?
> No. It stores a whole snapshot (a tree). Diffs are computed when you ask for one.

> [!question]- Why does `git commit --amend` give the commit a new ID?
> The ID is a hash of the content, and the content (message, tree or time) changed. Objects can't be edited, so Git writes a new commit.

> [!ai] Verified (2026-11-30, git 2.56.1)
> `git init` without config printed the real hint "Using 'master' as the name for the initial branch. This default branch name will change to "main" in Git 3.0." `git rev-parse --show-object-format --show-ref-format` printed `sha1` / `files` for a default repo, and `sha256` / `reftable` for `git init --object-format=sha256 --ref-format=reftable`.

## Related

[[_Git|Git]] · [[Git Object Model]] · [[Git Three Areas]] · [[Git Refs and HEAD]]

[^1]: [[src 2026-11-30 git docs]]: gitdatamodel(7), Objects and Description
[^2]: [[src 2026-11-30 git docs]]: Pro Git ch1, What is Git
[^3]: [[src 2026-11-30 git docs]]: Pro Git ch3, Branches in a Nutshell
[^4]: [[src 2026-11-30 git docs]]: release notes 2.52.0–2.56.1 and 2.98.0
[^5]: [[src 2026-11-30 git docs]]: BreakingChanges, Git 3.0

> [!lesson-nav] Git · 1 of 13
> [[_Git|← Previous]] · [[_Git|Topic map]] · [[Git Object Model|Next → Object Model]]
