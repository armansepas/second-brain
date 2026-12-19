---
type: concept
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2028-11-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [git merge, fast-forward, three-way merge, merge base, merge commit, --no-ff, --ff-only, git switch -c, git branch -d]
tags: [git, version-control]
---

# Git Branching and Merging

> [!abstract] In one breath
> A merge joins two lines of history. If your branch tip is an ancestor of the other, Git just **fast-forwards** the name. Otherwise it does a **three-way merge**: it compares both tips against their **merge base** (best common ancestor) and records a **merge commit** with two parents.

## The story

`feat/salary-filter` is done. Merging it into `main` sometimes prints "Fast-forward" and sometimes "Merge made by the 'ort' strategy", and the graph looks different each time.
Meanwhile `fix/readme` and a health-check commit landed on `main` independently. Which merge happens when, and which do you want?

## The picture

**Fast-forward:** `main` hasn't moved since you branched, so it can simply slide forward.
```mermaid
gitGraph
  commit id: "9ebe66a job title"
  branch feat/salary-filter
  commit id: "738144b salaryMin"
  commit id: "50541a0 api filter"
  checkout main
  merge feat/salary-filter type: HIGHLIGHT
```
*Drawn as a merge for clarity, but a real fast-forward creates no commit: `main` now points at `50541a0`.*[^1]

**Three-way:** both sides moved, so Git needs a merge commit.
```mermaid
gitGraph
  commit id: "9ebe66a job title"
  branch fix/readme
  commit id: "b0780ae readme"
  checkout main
  commit id: "a6c5727 health check"
  merge fix/readme id: "064b505 merge"
```
*The merge base is `9ebe66a`. The merge commit `064b505` has two parents: `a6c5727` (first, `main`) and `b0780ae` (second).*[^2]

## How it works

### 1. Branches: create, switch, list
```sh
git switch -c feat/salary-filter     # create from HEAD and switch to it
git switch main                      # move HEAD to another branch
git branch -vv                       # list, with each branch's tip and upstream
git branch --merged                  # branches whose tip is already in HEAD
git branch -d fix/readme             # delete, only if merged; -D forces
```
A branch is only a ref, so creating one copies nothing. See [[Git Refs and HEAD]].

### 2. Fast-forward: move the name
"Often the current branch head is an ancestor of the named commit. … In this case, a new commit is not needed to store the combined history; instead, the `HEAD` (along with the index) is updated to point at the named commit".[^1]

**In the job board** (real output):
```sh
$ git merge-base main feat/salary-filter     # merge base == main's tip → fast-forward possible
9ebe66a
$ git merge feat/salary-filter
Updating 9ebe66a..50541a0
Fast-forward
 apps/api/server.ts         | 1 +
 packages/validators/job.ts | 2 +-
```

### 3. Three-way merge: base, ours, theirs
`git merge-base` "finds the best common ancestor(s) between two commits to use in a three-way merge."[^3] For each file, Git takes the changes from base→ours and base→theirs and combines them.

```mermaid
flowchart LR
  B["merge base<br/>9ebe66a"] --> O["ours (main)<br/>+ health.ts"]
  B --> T["theirs (fix/readme)<br/>README edited"]
  O --> M["merge commit 064b505<br/>both changes"]
  T --> M
```
*Changes to different places combine cleanly. Changes to the same lines conflict: see [[Git Merge Conflicts]].*[^4]

```sh
$ git merge --ff-only fix/readme             # refuse anything but a fast-forward
hint: Diverging branches can't be fast-forwarded, you need to either:
hint: 	git merge --no-ff
hint: or:
hint: 	git rebase
fatal: Not possible to fast-forward, aborting.
$ git merge -m "Merge branch 'fix/readme'" fix/readme
Merge made by the 'ort' strategy.
 README.md | 2 ++
$ git cat-file -p HEAD | head -3
tree f72d3fcf9fd5dce1d696ffdaa566453c750a6128
parent a6c572780c7503ab48f03ddc68f7b83dbd0fa83d     # HEAD^1: where main was
parent b0780aea61a9fe80fd49884cdab75f885e3ba5c6     # HEAD^2: the merged branch
```
`ort` "is the default merge strategy when pulling or merging one branch".[^5] `HEAD^2` is the second parent, while `HEAD~2` is the grandparent along first parents: the difference only shows at merges.

### 4. Choosing the merge shape
| Flag | Result | Use when |
|---|---|---|
| (none) | fast-forward if possible, else a merge commit | default |
| `--no-ff` | always a merge commit, even when a fast-forward is possible[^1] | you want the branch visible as a group in history |
| `--ff-only` | fast-forward or fail | keeping `main` strictly linear; `git pull` behaves this way by default ([[Git Remotes]]) |
| `--squash` | stages the combined change but doesn't "make a commit, move the `HEAD`, or record `$GIT_DIR/MERGE_HEAD`"[^6]; you commit it as one normal commit | one commit per feature; the branch then looks unmerged to Git |

Real `--no-ff` result:
```text
*   92a0143 Merge branch 'feat/salary-filter'
|\
| * 50541a0 feat(api): filter jobs by salaryMin
| * 738144b feat(validators): add salaryMin
|/
* 9ebe66a feat(validators): add job title
```

> [!warning] After `--squash`, `git branch -d` refuses
> The squash commit has one parent, so the branch's own commits aren't reachable from `main` and Git says "the branch '…' is not fully merged". That's expected: use `-D` once you've checked the squash landed.

## Merge vs rebase, in one line

Merge keeps what happened (two parents, a true record). Rebase rewrites your commits on top of the new base (linear, new IDs). The trade-off is in [[Git Rebase]].

## Check yourself

> [!question]- `git merge feat` printed "Fast-forward". How many new commits exist?
> Zero. `main` just moved to `feat`'s tip.

> [!question]- What decides fast-forward vs three-way?
> Whether the current tip is an ancestor of the other, i.e. whether `git merge-base HEAD other` equals `HEAD`.

> [!question]- In a merge commit, what's the difference between `HEAD^2` and `HEAD~2`?
> `HEAD^2` is the second parent (the merged branch). `HEAD~2` is the first parent's first parent.

> [!ai] Verified (2026-11-30, git 2.56.1)
> Scripted in a scratch repo: the fast-forward output, `--no-ff` graph, `--ff-only` refusal text, the three-way merge with `ort`, the two `parent` lines and `HEAD^1`/`HEAD^2`, `git branch --merged`, and `branch -d` refusing both an unmerged and a squash-merged branch are real output.

## Related

[[Git Merge Conflicts]] · [[Git Rebase]] · [[Git History]] · [[Git Workflows and Commit Messages]]

[^1]: [[src 2026-11-30 git docs]]: git-merge(1), Fast-forward merge
[^2]: [[src 2026-11-30 git docs]]: git-merge(1), True merge, and gitdatamodel(7), commit (parents)
[^3]: [[src 2026-11-30 git docs]]: git-merge-base(1)
[^4]: [[src 2026-11-30 git docs]]: git-merge(1), How conflicts are presented
[^5]: [[src 2026-11-30 git docs]]: merge strategies (`ort`)
[^6]: [[src 2026-11-30 git docs]]: merge options (`--squash`)

> [!lesson-nav] Git · 6 of 13
> [[Git History|← Previous]] · [[_Git|Topic map]] · [[Git Merge Conflicts|Next → Merge Conflicts]]
