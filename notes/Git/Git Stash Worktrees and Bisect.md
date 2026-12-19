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
aliases: [git stash, git worktree, git bisect, bisect run, stash pop vs apply, linked worktree]
tags: [git, version-control]
---

# Git Stash Worktrees and Bisect

> [!abstract] In one breath
> Three tools for interruptions and detective work. **`stash`** parks uncommitted changes as hidden commits so you can switch away. **`worktree`** checks out a second branch in another folder, sharing one repository. **`bisect`** binary-searches history for the commit that broke something, automatically with `bisect run`.

## The story

You're halfway through the salary filter when production breaks: candidates with *exactly* the minimum salary disappear from search.
You need to (1) park your work, (2) build a hotfix without wrecking your half-done branch, and (3) find which commit since the `v1.0.0` release caused the bug.

## The picture

```mermaid
flowchart LR
  W["Half-done work on<br/>feat/salary-filter"] -->|"quick switch, minutes"| S["git stash push -u"]
  W -->|"parallel work, hours"| T["git worktree add ../job-board-hotfix"]
  B["Bug: which commit?"] --> BI["git bisect start bad good<br/>git bisect run test"]
```
*Stash for a short detour, a worktree when both branches need to stay open, bisect when the question is "when did this break?".*

## Stash: park changes as commits

"Use `git stash` when you want to record the current state of the working directory and the index, but want to go back to a clean working directory."[^1]

**In the job board** (real output):
```sh
$ git status --short
 M packages/validators/job.ts
?? apps/api/salary.ts
$ git stash push -u -m "salary filter WIP"      # -u: include untracked files
Saved working directory and index state On feat/salary-filter: salary filter WIP
$ git stash list
stash@{0}: On feat/salary-filter: salary filter WIP
$ git stash show --include-untracked --stat
 apps/api/salary.ts         | 1 +
 packages/validators/job.ts | 2 +-
$ git stash pop                                 # apply, then drop if it applied cleanly
Dropped refs/stash@{0} (b2607a376bf0dd9a8137e438ccc1f100ed29b2bc)
```
**How it works:** a stash is a commit on `refs/stash`, and "older stashes are found in the reflog of this reference".[^1] It's a merge-shaped commit whose parents hold the index and the untracked files:
```text
*-.   b2607a3 On feat/salary-filter: salary filter WIP        ← working tree
|\ \
| | * 0b6d137 untracked files on feat/salary-filter: 9ebe66a …
| * 7dafb39 index on feat/salary-filter: 9ebe66a …
|/
* 9ebe66a feat(validators): add job title                     ← HEAD when you stashed
```

| Command | Effect |
|---|---|
| `git stash push -u -m "msg"` | save tracked + untracked changes with a label |
| `git stash apply stash@{1}` | re-apply, keep the stash |
| `git stash pop` | re-apply, drop on success |
| `git stash branch fix/x stash@{0}` | new branch at the stash's base, then apply it there |
| `git stash drop` / `clear` | delete one / all |

> [!warning] Plain `git stash` leaves untracked files behind
> New files stay in the working tree and follow you to the next branch. Add `-u`. With `-a`, "All ignored and untracked files are also stashed" (think `node_modules`: rarely what you want).[^1]

> [!tip] A stash is a short-term tool
> A dropped stash is only findable with `git fsck --unreachable`. For anything you'd hate to lose, commit to a branch instead.

## Worktrees: two branches checked out at once

"A git repository can support multiple working trees, allowing you to check out more than one branch at a time."[^2] Every worktree shares the same objects and refs, so a commit in one is instantly visible in the other.

**In the job board:** keep your branch open and fix production next to it (real output, paths shortened):
```sh
$ git worktree add -b hotfix/salary-min ../job-board-hotfix main
Preparing worktree (new branch 'hotfix/salary-min')
$ git worktree list
job-board        33ed38b [feat/salary-filter]
job-board-hotfix 9ebe66a [hotfix/salary-min]
$ cat ../job-board-hotfix/.git            # a FILE pointing back to the main repo
gitdir: job-board/.git/worktrees/job-board-hotfix
$ git switch hotfix/salary-min           # from the main worktree
fatal: 'hotfix/salary-min' is already used by worktree at 'job-board-hotfix'
$ git worktree remove ../job-board-hotfix   # after the fix is committed and pushed
```
By default `worktree add` also "refuses to create a new worktree when _<commit-ish>_ is a branch name and is already checked out by another worktree".[^2] One branch, one worktree.

| Stash | Worktree |
|---|---|
| one folder, so your editor and dev server stay put | a second folder: separate `node_modules`, build output and dev server |
| fine for minutes | fine for hours or days (a long review, a release branch) |

## Bisect: binary search for the breaking commit

`git bisect` asks you for a "bad" commit and a "good" one, then checks out the middle until it finds "the exact commit that introduced the change".[^3] Each test halves the range: the run below tested 3 of the 8 candidate commits.

**In the job board:** the bug is that `bySalary(jobs, 50000)` drops a job paying exactly 50000. First, a Node script ([[_Node Backend|Node Backend]]) that exits 0 for good and 1 for bad, kept **outside** the repo so every checkout has it:
```js
// ../check-filter.mjs: exit 0 = good, 1 = bad
import { pathToFileURL } from "node:url"
const { bySalary } = await import(pathToFileURL(`${process.cwd()}/apps/api/filter.mjs`))  // the version checked out right now
const kept = bySalary([{ salaryMin: 50000 }], 50000)
process.exit(kept.length === 1 ? 0 : 1)        // a job at exactly the minimum must be kept
```
Then (real output, over the 8 commits since `v1.0.0`):
```sh
$ git bisect start HEAD v1.0.0                # bad = now, good = the last release
Bisecting: 3 revisions left to test after this (roughly 2 steps)
$ git bisect run node ../check-filter.mjs
running 'node' '../check-filter.mjs'
…
114eae33f72ecafe4404a274e8c54c2fd6972148 is the first 'bad' commit
    refactor(api): tidy filter
 apps/api/filter.mjs | 3 ++-
$ git bisect reset                            # back to where you started
```
The "tidy" refactor had changed `>= min` to `> min`.

**Exit codes for `bisect run`:** 0 = good; 1–127 except 125 = bad; **125 = "cannot be tested", skip it**; anything else aborts.[^3] So a build step goes first: `npm run build || exit 125`.

**New in 2.56:** `--reset-when-found[=original|found]` on `start` or `run` cleans up automatically once the culprit is found, returning to where you were (`original`, the default) or staying on the bad commit (`found`).[^3][^4] Real: after `git bisect start --reset-when-found HEAD v1.0.0` + `run`, `git status` said `On branch main`.

## Check yourself

> [!question]- You `git stash`, switch branch, and your new file is still there. Why?
> It's untracked, and plain `stash` only saves tracked changes. Use `git stash push -u`.

> [!question]- Why can't you `git switch` to a branch that's open in another worktree?
> One branch may be checked out in only one worktree, or two folders would fight over moving the same ref.

> [!question]- Your bisect script hits a commit that doesn't compile. What should it return?
> 125, so bisect skips that commit instead of marking it bad.

> [!ai] Verified (2026-11-30, git 2.56.1, Node 26.13.1)
> Scripted in scratch repos: the stash push/list/show/pop output and the stash commit graph, `worktree add/list/remove`, the `.git` file and the "already used by worktree" refusal, and a full `bisect run` with the Node test script over 8 commits, plus `--reset-when-found`. Paths are shortened to the folder names; the output is otherwise verbatim.

## Related

[[Git Undoing Things]] · [[Git History]] · [[Git Three Areas]]

[^1]: [[src 2026-11-30 git docs]]: git-stash(1), Description
[^2]: [[src 2026-11-30 git docs]]: git-worktree(1), Description
[^3]: [[src 2026-11-30 git docs]]: git-bisect(1), Description, bisect run, `--reset-when-found`
[^4]: [[src 2026-11-30 git docs]]: release notes 2.56.0

> [!lesson-nav] Git · 11 of 13
> [[Git Undoing Things|← Previous]] · [[_Git|Topic map]] · [[Git Workflows and Commit Messages|Next → Workflows and Commit Messages]]
