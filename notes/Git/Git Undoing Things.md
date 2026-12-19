---
type: howto
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [git reset, reset soft mixed hard, git restore, git revert, git reflog, recover lost commits, ORIG_HEAD, commit --amend, undo a commit]
tags: [git, version-control]
---

# Git Undoing Things

> [!abstract] In one breath
> Three commands, three jobs: **`restore`** puts file contents back (doesn't touch branches), **`reset`** moves your branch to another commit (and optionally the index and files), **`revert`** adds a *new* commit that undoes an old one. Because commits are immutable and the **reflog** remembers every branch move for months, almost any "lost" commit can be found again.

## The story

A bad afternoon on `feat/salary-filter`:
1. You broke `server.ts` and want the committed version back.
2. You forgot to add `config.ts` to the last commit.
3. You ran `git reset --hard HEAD~2` and your two salary commits vanished from `git log`.
4. A merged change broke production, and `main` is shared, so you can't rewrite it.

## The picture

```mermaid
flowchart TD
  Q{"What do you want to undo?"} -->|"uncommitted edits to a file"| R["git restore path"]
  Q -->|"staging (keep the edit)"| RS["git restore --staged path"]
  Q -->|"the last commit, not pushed"| A{"Fix it or remove it?"}
  A -->|"fix"| AM["git commit --amend"]
  A -->|"remove"| RE["git reset --soft / --mixed / --hard HEAD~1"]
  Q -->|"a commit already shared"| RV["git revert commit"]
  Q -->|"I lost commits"| RL["git reflog → git branch rescue id"]
```
*Rewrite only what's private. Anything others may have pulled gets a `revert`.*[^1]

The official one-liners: revert "is about making a new commit that reverts the changes made by other commits"; restore "is about restoring files in the working tree … This command does not update your branch"; reset "is about updating your branch, moving the tip".[^1]

## How it works

### 1. `restore`: files only
```sh
git restore apps/api/server.ts                           # working tree ← index (discards the edit!)
git restore --staged apps/api/server.ts                  # index ← HEAD (unstage, keep the edit)
git restore --source=HEAD~2 packages/validators/job.ts   # working tree ← an older commit
```
Real: after the last command, `job.ts` read `export const Job = { title: "string" }` and showed as ` M`. Your branch didn't move.[^2]

### 2. `commit --amend`: replace the last commit
```sh
$ git add apps/api/config.ts
$ git commit --amend --no-edit       # same message, new tree
$ # HEAD was 50541a0, now a2a25d6 (same parent 738144b)
```
"amending" "creates a new commit with the same parent".[^3] The old one isn't edited, so a pushed commit that you amend needs a force-push ([[Git Remotes]]).

### 3. `reset`: move the branch, then maybe the index and files
Pro Git's rule: reset "overwrites these three trees in a specific order, stopping when you tell it to":[^4]
1. Move the branch HEAD points to (stop here if `--soft`).
2. Make the index look like HEAD (stop here unless `--hard`).
3. Make the working directory look like the index.

```mermaid
flowchart LR
  S["--soft"] --> B["1 · move branch"]
  M["--mixed (default)"] --> B --> I["2 · reset index"]
  H["--hard"] --> B --> I --> W["3 · reset working tree"]
```
*Each mode does the steps to its right: `--soft` 1, `--mixed` 1–2, `--hard` 1–3.*[^4]

**In the job board:** from the same starting point (last commit adds `config.ts` and edits `server.ts`; `README.md` has an unstaged edit), real output:
```sh
$ git reset --soft HEAD~1      # branch moved; the undone commit is still STAGED
 M README.md
A  apps/api/config.ts
M  apps/api/server.ts
$ git reset --mixed HEAD~1     # branch + index moved; changes kept as unstaged edits
 M README.md
 M apps/api/server.ts
?? apps/api/config.ts
$ git reset --hard HEAD~1      # branch + index + files: README's edit is gone too
$                              # (nothing: clean)
```

| Mode | Branch | Index | Working tree | Typical use |
|---|---|---|---|---|
| `--soft` | moved | kept | kept | squash the last N commits: `reset --soft HEAD~5; git commit`[^2] |
| `--mixed` | moved | reset | kept | "uncommit", then restage differently |
| `--hard` | moved | reset | reset | throw it all away; "may overwrite untracked files"[^2] |

> [!warning] `--hard` deletes uncommitted work for real
> Committed work survives in the reflog. Edits that were never committed or stashed don't. Run `git stash` first if unsure ([[Git Stash Worktrees and Bisect]]).

### 4. `revert`: undo by adding a commit
```sh
$ git revert --no-edit HEAD~1
[feat/salary-filter 6231bf9] Revert "feat(api): filter jobs by salaryMin"
$ git log -1 --format=%b
This reverts commit a2a25d607ac8bf53599f9d8e8d48b2c78104cd16.
```
Reverting a **merge** needs `-m <parent-number>` to say which side is "the mainline" (`-m 1` = the branch you merged into), or Git refuses (real):[^5]
```sh
$ git revert HEAD
error: commit b288a102… is a merge but no -m option was given.
$ git revert -m 1 HEAD
[main 142dbd2] Revert "Merge branch 'feat/salary-filter'"
```
Revert "requires your working tree to be clean" and can conflict like any merge.[^5]

> [!warning] A reverted merge can't simply be merged again
> "Reverting a merge commit declares that you will never want the tree changes brought in by the merge." Later merges of that branch only bring commits made *after* it, so to re-land the feature you revert the revert (a "revert of the revert").[^5][^8]

### 5. The reflog: your undo history
"Every time a branch, remote-tracking branch, or HEAD is updated, Git updates a log called a "reflog""; it's local only, never pushed.[^3] `HEAD@{2}` "means "where HEAD used to be two moves ago"".[^6]

**In the job board** after `git reset --hard HEAD~2` (real output):
```sh
$ git log --oneline                  # the salary commits are "gone"
9ebe66a feat(validators): add job title
05dea22 chore: scaffold monorepo
$ git reflog
9ebe66a HEAD@{0}: reset: moving to HEAD~2
50541a0 HEAD@{1}: commit: feat(api): filter jobs by salaryMin     # ← the lost tip
738144b HEAD@{2}: commit: feat(validators): add salaryMin
9ebe66a HEAD@{3}: checkout: moving from main to feat/salary-filter
$ git reset --hard HEAD@{1}          # or: git reset --hard ORIG_HEAD
HEAD is now at 50541a0 feat(api): filter jobs by salaryMin
```
Even a **deleted branch** is recoverable from `HEAD`'s reflog:
```sh
$ git branch -D feat/salary-filter
Deleted branch feat/salary-filter (was 50541a0).     # Git prints the ID: write it down
$ git branch feat/salary-filter 50541a0              # or HEAD@{1}, from git reflog
```

### 6. How long "lost" commits last
"Reachable objects will never be deleted."[^3] A commit that only the reflog remembers survives until its reflog entry expires and `gc` prunes it:

| Setting | Default |
|---|---|
| `gc.reflogExpire` (entries still reachable) | 90 days[^7] |
| `gc.reflogExpireUnreachable` (entries no longer reachable from the tip) | 30 days[^7] |
| `gc.pruneExpire` (grace period for unreachable objects) | 2 weeks[^7] |

Never-referenced commits (an old stash, a detached-HEAD commit you didn't log) can still be found with `git fsck --unreachable --no-reflogs | grep commit` (real output listed `50541a0`, `a2a25d6`, `738144b`).

## Check yourself

> [!question]- You committed to `main` by mistake (not pushed). Move the commit to a new branch.
> `git branch feat/x` (keeps the commit), then `git reset --hard HEAD~1` on `main`.

> [!question]- Difference between `git reset --soft HEAD~1` and `--mixed HEAD~1`?
> Both move the branch back one commit. `--soft` leaves the changes staged; `--mixed` unstages them.

> [!question]- A bad commit is on shared `main`. Reset or revert?
> Revert. It adds a commit, so nobody's history is rewritten.

> [!ai] Verified (2026-11-30, git 2.56.1)
> Scripted in scratch repos: `restore` (all three forms), `--amend` changing the ID, each reset mode from an identical start (status output above), `revert` of a normal commit and a merge (with and without `-m 1`), the reflog listing and `HEAD@{1}`/`ORIG_HEAD` recovery, branch-deletion recovery, and `fsck --unreachable --no-reflogs`.

## Related

[[Git Three Areas]] · [[Git Refs and HEAD]] · [[Git Rebase]] · [[Git Stash Worktrees and Bisect]]

[^1]: [[src 2026-11-30 git docs]]: git(1), Reset, restore and revert
[^2]: [[src 2026-11-30 git docs]]: git-restore(1) and git-reset(1)
[^3]: [[src 2026-11-30 git docs]]: gitdatamodel(7), commit and Reflogs
[^4]: [[src 2026-11-30 git docs]]: Pro Git ch7, Reset Demystified
[^5]: [[src 2026-11-30 git docs]]: git-revert(1)
[^6]: [[src 2026-11-30 git docs]]: git-reflog(1)
[^7]: [[src 2026-11-30 git docs]]: config `gc.reflogExpire`, `gc.reflogExpireUnreachable`, `gc.pruneExpire`
[^8]: [[src 2026-11-30 git docs]]: howto revert-a-faulty-merge

> [!lesson-nav] Git · 10 of 13
> [[Git Remotes|← Previous]] · [[_Git|Topic map]] · [[Git Stash Worktrees and Bisect|Next → Stash Worktrees and Bisect]]
