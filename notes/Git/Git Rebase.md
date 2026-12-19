---
type: concept
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [git rebase, rebase --onto, interactive rebase, autosquash, fixup commit, update-refs, rebase vs merge, git history]
tags: [git, version-control]
---

# Git Rebase

> [!abstract] In one breath
> Rebase **replays** your commits one by one on top of a new base, creating new commits with new IDs and then moving your branch to the last one. `--onto` picks exactly which commits move where, interactive mode (`-i`) lets you reorder, squash, reword or drop them, and the golden rule is: never rebase commits other people have built on.

## The story

`feat/salary-filter` branched from `main` two days ago. Since then `main` got a README commit, and your branch has a "wip" commit and a typo you fixed later.
Before the pull request you want: your work on top of current `main`, the typo folded into its original commit, the "wip" gone, and the stacked `feat/salary-ui` branch to follow along.

## The picture

```mermaid
gitGraph
  commit id: "9ebe66a job title"
  branch feat/salary-filter
  commit id: "738144b salaryMin"
  commit id: "50541a0 api filter"
  checkout main
  commit id: "98e71de readme"
  branch rebased
  commit id: "50cf0b7 salaryMin'"
  commit id: "b9afd1c api filter'"
```
*After `git rebase main`, the branch name moves to `b9afd1c` (drawn here as `rebased`). The originals `738144b` and `50541a0` still exist, unreferenced except by the reflog and `ORIG_HEAD`.*[^1]

## How it works

### 1. What `git rebase <upstream>` does
The docs' four steps:[^1]
1. List your commits since you branched off `<upstream>` that "do not have an equivalent commit in `<upstream>`".
2. Check out `<upstream>` (detached).
3. Replay the commits one by one, "similar to running `git cherry-pick <commit>` for each commit".
4. Point your branch at the last new commit.

**In the job board** (real output):
```sh
$ git switch feat/salary-filter
$ git rebase main
Successfully rebased and updated refs/heads/feat/salary-filter.
$ git log --oneline --graph --all
* b9afd1c feat(api): filter jobs by salaryMin        # same change, new ID
* 50cf0b7 feat(validators): add salaryMin
* 98e71de docs: describe the repo
* 9ebe66a feat(validators): add job title
```
The old tip `50541a0` is still a valid commit (`git cat-file -t 50541a0` → `commit`) and `ORIG_HEAD` points at it, so a bad rebase is undone with `git reset --hard ORIG_HEAD`.[^1]

### 2. `--onto`: move exactly these commits there
**Pattern:** `git rebase --onto <newbase> <upstream> <branch>` replays `upstream..branch` onto `newbase`. The docs' example is `git rebase --onto master next topic`.[^2]

**In the job board:** `feat/salary-ui` was stacked on `feat/salary-filter`. The filter got **squash-merged** into `main` as `68f70fc`, and review renamed `salaryMin` to `minSalary`.
```sh
$ git log --oneline main..feat/salary-ui        # a naive rebase would replay all three
1eae917 feat(web): salary filter UI
b9afd1c feat(api): filter jobs by salaryMin      # already in main (squashed, then edited)
50cf0b7 feat(validators): add salaryMin
$ git rebase main feat/salary-ui
CONFLICT (content): Merge conflict in packages/validators/job.ts
error: could not apply 50cf0b7... feat(validators): add salaryMin
$ git rebase --abort
$ git rebase --onto main feat/salary-filter feat/salary-ui   # only the UI commit moves
Successfully rebased and updated refs/heads/feat/salary-ui.
$ git log --oneline -3
7fcd3b3 feat(web): salary filter UI
68f70fc feat: salary filter (#12)
98e71de docs: describe the repo
```

```mermaid
flowchart LR
  subgraph before["Before"]
    M1["main: 68f70fc (squash)"]
    F["feat/salary-filter: 50cf0b7, b9afd1c"] --> U["feat/salary-ui: 1eae917"]
  end
  subgraph after["git rebase --onto main feat/salary-filter feat/salary-ui"]
    M2["main: 68f70fc"] --> U2["feat/salary-ui: 7fcd3b3"]
  end
  before --> after
```
*`--onto` says "everything after `feat/salary-filter`, placed on `main`", so the already-squashed commits are left behind.*[^2]

### 3. Interactive rebase: edit the list
`git rebase -i <base>` opens a **todo list**, one line per commit, oldest first. You edit the list, save, and Git executes it top to bottom. Commands (from the real todo help):

| Command | Effect |
|---|---|
| `pick` | keep the commit |
| `reword` | keep it, edit the message |
| `edit` | stop after it so you can amend or split it |
| `squash` | meld into the previous commit, combine messages |
| `fixup` | meld into the previous commit, keep the previous message |
| `drop` | remove the commit |
| `exec` | run a shell command (e.g. tests) at that point |

The help text warns: "If you remove a line here THAT COMMIT WILL BE LOST."

### 4. Autosquash: mark the fix now, fold it later
Make the fixup commit point at its target, then let rebase reorder:
```sh
git commit -a --fixup=":/add salaryMin"          # message becomes "fixup! feat(validators): add salaryMin"
git rebase -i --autosquash main                  # or set rebase.autoSquash=true
```
"If a commit message starts with "squash! ", "fixup! " or "amend! ", the remainder of the title is taken as a commit specifier".[^3] The todo Git generated (real):
```text
pick 738144b # feat(validators): add salaryMin
fixup 61c29b8 # fixup! feat(validators): add salaryMin    ← moved up and changed to fixup
pick 50541a0 # feat(api): filter jobs by salaryMin
pick 91c7132 # wip                                        ← changed to "drop" before saving
```
Result: two clean commits, `c80bfae feat(validators): add salaryMin` (with the fix) and `00874cc feat(api): …`.

### 5. `--update-refs`: stacked branches move together
"Automatically force-update any branches that point to commits that are being rebased."[^3]
```sh
$ git switch feat/salary-ui            # stacked on feat/salary-filter
$ git rebase --update-refs main
Successfully rebased and updated refs/heads/feat/salary-ui.
Updated the following refs with --update-refs:
	refs/heads/feat/salary-filter
```
Set `rebase.updateRefs=true` to make it the default.[^3]

## Rebase vs merge

| | Merge | Rebase |
|---|---|---|
| History | true record, with merge commits | linear "story of how your project was made"[^4] |
| Commit IDs | unchanged | all replayed commits get new IDs |
| Conflicts | resolved once, in the merge commit | possibly once per replayed commit |
| Safe on shared branches | yes | no |

Pro Git: "rebase local changes before pushing to clean up your work, but never rebase anything that you've pushed somewhere."[^4] The golden rule: "*Do not rebase commits that exist outside your repository and that people may have based work on.*"[^4]
On your own pushed PR branch it's normal to rebase, then push with `--force-with-lease` ([[Git Remotes]]).

> [!tip] New and experimental: `git history`
> Git 2.54–2.56 added `git history reword | split | fixup | drop <commit>`.[^5] It rewrites one commit and replays descendants, "by default updates all branches that are descendants", but refuses anything that would conflict.[^6] Real: `git history drop HEAD~1` removed the salaryMin commit and rebuilt both `feat/salary-filter` and the stacked `feat/salary-ui`. A `squash` subcommand is in the 2.98 development notes.[^5]

## Check yourself

> [!question]- After `git rebase main`, are your old commits deleted?
> No. They're unreferenced but intact: `ORIG_HEAD` and `git reflog` still point at them until garbage collection.

> [!question]- Your branch is stacked on a branch that was squash-merged. Which command?
> `git rebase --onto main <old-parent-branch> <your-branch>`: replay only the commits after the old parent.

> [!question]- What's the one-line rule for when not to rebase?
> Never rewrite commits others have based work on (shared branches like `main`).

> [!ai] Verified (2026-11-30, git 2.56.1)
> Scripted in scratch repos: the plain rebase (new IDs, `ORIG_HEAD`), the naive rebase conflicting and `--onto` succeeding after a squash-merge, the real autosquash todo list (captured with `GIT_SEQUENCE_EDITOR=cat`) and the `drop` edit via `sed`, `--update-refs` output, the todo help text, and `git history drop` updating a descendant branch.

## Related

[[Git Branching and Merging]] · [[Git Merge Conflicts]] · [[Git Remotes]] · [[Git Undoing Things]]

[^1]: [[src 2026-11-30 git docs]]: git-rebase(1), Description
[^2]: [[src 2026-11-30 git docs]]: git-rebase(1), Transplanting a topic branch with --onto
[^3]: [[src 2026-11-30 git docs]]: git-rebase(1), `--autosquash` and `--update-refs`
[^4]: [[src 2026-11-30 git docs]]: Pro Git ch3, Rebasing (The Perils of Rebasing, Rebase vs. Merge)
[^5]: [[src 2026-11-30 git docs]]: release notes 2.54.0, 2.55.0, 2.56.0, 2.98.0
[^6]: [[src 2026-11-30 git docs]]: git-history(1)

> [!lesson-nav] Git · 8 of 13
> [[Git Merge Conflicts|← Previous]] · [[_Git|Topic map]] · [[Git Remotes|Next → Remotes]]
