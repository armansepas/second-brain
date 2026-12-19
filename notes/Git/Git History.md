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
aliases: [git log, git diff, git show, git blame, commit ranges, two-dot, three-dot, pickaxe, git last-modified]
tags: [git, version-control]
---

# Git History

> [!abstract] In one breath
> History is a graph you query. `git log` walks commits reachable from the names you give, **ranges** (`A..B`, `A...B`) subtract one reachable set from another, `git show` prints one object, and `git diff` compares any two snapshots. Learn the set logic once and every "what changed?" question becomes one command.

## The story

Before opening a pull request for `feat/salary-filter`, you want to answer:
1. Which commits does my branch have that `main` doesn't?
2. What did `main` gain since I branched?
3. What will the PR diff look like, and who wrote this line of `server.ts`?

## The picture

```mermaid
gitGraph
  commit id: "05dea22 scaffold"
  commit id: "9ebe66a job title"
  branch feat/salary-filter
  commit id: "738144b salaryMin"
  commit id: "50541a0 api filter"
  checkout main
  commit id: "98e71de readme"
```
*`main..feat/salary-filter` = the two feature commits. `feat/salary-filter..main` = the README commit. `main...feat/salary-filter` = all three. The merge base is `9ebe66a`.*[^1]

## How it works

### 1. `git log`: walk the graph
`git log X` lists every commit reachable from `X` by following parents.[^2] Useful shapes:
```sh
git log --oneline --graph --all              # the whole graph, one line per commit
git log --oneline -- packages/validators     # only commits touching this path
git log -S salaryMin --oneline --all         # "pickaxe": commits that add or remove the string
git log --grep=api --oneline --all           # commits whose MESSAGE matches
git log --format="%h %an %ad %s" --date=short -2   # custom columns
```
Real output of the first one:
```text
* 98e71de docs: describe the repo
| * 50541a0 feat(api): filter jobs by salaryMin
| * 738144b feat(validators): add salaryMin
|/
* 9ebe66a feat(validators): add job title
* 05dea22 chore: scaffold monorepo
```

### 2. Ranges are set subtraction
- `r1..r2`: "commits that are reachable from r2 excluding those that are reachable from r1".[^1]
- `r1...r2`: "reachable from either one of 'r1' (left side) or 'r2' (right side) but not from both".[^1]
- Omit one end and it's `HEAD`: `origin/main..` = "what did I do since I forked from origin/main?"[^1]

**In the job board** (real output):
```sh
$ git log --oneline main..feat/salary-filter         # 1. mine, not on main
50541a0 feat(api): filter jobs by salaryMin
738144b feat(validators): add salaryMin
$ git log --oneline feat/salary-filter..main         # 2. main gained since I branched
98e71de docs: describe the repo
$ git log --oneline --left-right main...feat/salary-filter   # both sides, marked < and >
< 98e71de docs: describe the repo
> 50541a0 feat(api): filter jobs by salaryMin
> 738144b feat(validators): add salaryMin
```

### 3. `git diff`: compare two snapshots
| Command | Compares |
|---|---|
| `git diff` / `--staged` / `HEAD` | the three areas ([[Git Three Areas]]) |
| `git diff A B` | tree of A vs tree of B |
| `git diff A...B` | merge base of A and B vs B: "equivalent to `git diff $(git merge-base A B) B`"[^3] |

> [!warning] Two dots and three dots mean different things in `log` and `diff`
> In `log` they're ranges of commits. In `diff`, `A..B` is just `A B`, and `A...B` diffs from the merge base. The PR view is the three-dot one.

```sh
$ git diff main feat/salary-filter --stat        # two tips: also "undoes" main's README change
 README.md                  | 2 --
 apps/api/server.ts         | 1 +
 packages/validators/job.ts | 2 +-
$ git diff main...feat/salary-filter --stat      # from the merge base: only my work (= the PR)
 apps/api/server.ts         | 1 +
 packages/validators/job.ts | 2 +-
```

### 4. `git show`: one object
```sh
git show feat/salary-filter                      # commit: header + diff vs its parent
git show --stat HEAD~1                           # just the file list
git show main:packages/validators/job.ts         # a file as it was in a commit
```
Real: `git show main:packages/validators/job.ts` → `export const Job = { title: "string" }`, while the branch's version has `salaryMin`.

### 5. Who and when: `blame` and `last-modified`
```sh
$ git blame -L1,2 feat/salary-filter -- apps/api/server.ts
^05dea22 (Ada Dev 2026-11-30 10:00:00 +0000 1) import { Job } from "@jb/validators"   # ^ = boundary commit (here, the root)
50541a0f (Ada Dev 2026-11-30 13:00:00 +0000 2) // GET /jobs?salaryMin=
$ git last-modified feat/salary-filter           # new in 2.52, EXPERIMENTAL
50541a0f5219913422f724bdf61462e2b0730ef2	apps
738144b70ef9e52a2e5ae1f969c903be4218455d	packages
05dea22be063b1b9904c287c0e4e99ea9d846883	README.md
```
`git last-modified` "Shows which commit last modified each of the relevant files and subdirectories" and is marked "EXPERIMENTAL. THE BEHAVIOR MAY CHANGE."[^4] It's the "last commit" column a forge shows next to each file.

## Gotchas

> [!warning] `git log file` loses history across renames
> Add `--follow` for a single file. 2.56 improved `--follow` on non-linear history where the path was renamed differently on different lines.[^5]

> [!warning] Merge commits in `git log -p` and `-S`
> "merge commits will not show a diff, even if a diff format like `--patch` is selected, nor will they match search options like `-S`" unless you pass a `--diff-merges` variant (`-m`, `--cc`…).[^6] `--first-parent` follows only the first parent at each merge, which reads `main` as one entry per merged branch.[^6]

## Check yourself

> [!question]- Your PR shows 2 files changed but `git diff main feat` shows 3. Why?
> `diff main feat` compares the two tips, so it includes `main`'s changes in reverse. The PR uses `main...feat` (from the merge base).

> [!question]- What does `git log origin/main..` list?
> Commits on `HEAD` that aren't on `origin/main`: what you'd push.

> [!question]- Pickaxe or grep: which finds the commit that introduced `salaryMin` in code?
> `-S salaryMin` (searches diffs). `--grep` only searches messages.

> [!ai] Verified (2026-11-30, git 2.56.1)
> Every output is real from a scripted scratch repo with fixed dates: the graph, the three range queries, `-S`, `--grep`, both `diff --stat`s, `show <rev>:<path>`, `blame -L` and `git last-modified`.

## Related

[[Git Refs and HEAD]] (revision syntax) · [[Git Branching and Merging]] · [[Git Stash Worktrees and Bisect]] (bisect: search history automatically)

[^1]: [[src 2026-11-30 git docs]]: gitrevisions(7), Specifying ranges
[^2]: [[src 2026-11-30 git docs]]: gitdatamodel(7), Branches ("start at the commit ID … look at the commit's parent(s)")
[^3]: [[src 2026-11-30 git docs]]: git-diff(1), Description
[^4]: [[src 2026-11-30 git docs]]: git-last-modified(1)
[^5]: [[src 2026-11-30 git docs]]: release notes 2.56.0
[^6]: [[src 2026-11-30 git docs]]: git-log(1), Description, and rev-list options (`--first-parent`)

> [!lesson-nav] Git · 5 of 13
> [[Git Three Areas|← Previous]] · [[_Git|Topic map]] · [[Git Branching and Merging|Next → Branching and Merging]]
