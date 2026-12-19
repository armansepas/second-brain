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
aliases: [git clone, git fetch, git pull, git push, remote-tracking branch, upstream, tracking branch, force-with-lease, force-if-includes, refspec, origin]
tags: [git, version-control]
---

# Git Remotes

> [!abstract] In one breath
> A **remote** is another repository you exchange objects and refs with. `git fetch` downloads their commits and updates your **remote-tracking branches** (`origin/main`) without touching your work, `git pull` = fetch + integrate, and `git push` asks the remote to move *its* branch, which it only allows as a fast-forward unless you force. Use `--force-with-lease` (plus `--force-if-includes`) when you must rewrite.

## The story

You (Ada) and Sam both clone the job board from GitHub. Sam pushes a health check, you commit a README change, and your `git pull` refuses with "divergent branches".
Later you amend a commit on your PR branch after Sam pushed a review fix to it, and you need to force-push without deleting Sam's work.

## The picture

```mermaid
sequenceDiagram
  participant WT as Your branch (main)
  participant RT as origin/main (your copy)
  participant O as origin (GitHub)
  O->>RT: git fetch: download objects, move origin/main
  RT->>WT: git merge / rebase (the "integrate" half of pull)
  WT->>O: git push: ask origin to move ITS main (fast-forward only)
  O-->>WT: rejected if origin has commits you don't
```
*`origin/main` is only your last-known snapshot of the remote. Nothing changes it except fetch, pull and push.*[^1]

## How it works

### 1. Clone = init + remote + fetch + checkout
```sh
$ git clone origin.git ada
$ cd ada && git branch -a
* main
  remotes/origin/HEAD -> origin/main      # the remote's default branch
  remotes/origin/main                     # remote-tracking branch
$ sed -n '/\[remote/,$p' .git/config
[remote "origin"]
	url = …/origin.git
	fetch = +refs/heads/*:refs/remotes/origin/*    # refspec: their branches → my origin/*
[branch "main"]
	remote = origin                                # main's upstream is origin/main
	merge = refs/heads/main
```
The **refspec** `+refs/heads/*:refs/remotes/origin/*` is the whole trick: their `main` lands in your `refs/remotes/origin/main`, never in your `main`. "you don't automatically have local, editable copies of them."[^2]

### 2. Upstream (tracking) branches
A branch's **upstream** is the remote-tracking branch it compares against and pulls from. `git branch -vv` and `git status -sb` show it with ahead/behind counts.[^2]
```sh
$ git fetch
   9ebe66a..fb6c551  main       -> origin/main
$ git status -sb
## main...origin/main [behind 1]
$ git log --oneline main..origin/main      # what fetch brought in: read it before integrating
fb6c551 feat(api): add health check
```
Set one with `git push -u origin feat/salary-filter` (real: "branch 'feat/salary-filter' set up to track 'origin/feat/salary-filter'.").

### 3. Fetch vs pull
`git fetch` gets "refs … along with the objects necessary to complete their histories" and updates remote-tracking branches.[^3] It's always safe.
`git pull` "runs `git fetch` … Then it integrates that branch into the current branch."[^4]

| `git pull …` | Integrates with | Config |
|---|---|---|
| `--ff-only` | fast-forward only, "it fails if your local branch has diverged… This is the default."[^4] | `pull.ff=only` |
| `--rebase` | rebase your local commits on top | `pull.rebase=true` |
| `--no-rebase` | a merge commit | `pull.rebase=false` |

**In the job board:** you and Sam diverged (real output):
```sh
$ git status -sb
## main...origin/main [ahead 1, behind 1]
$ git pull
hint: You have divergent branches and need to specify how to reconcile them.
hint:   git config pull.rebase false  # merge
hint:   git config pull.rebase true   # rebase
hint:   git config pull.ff only       # fast-forward only
fatal: Need to specify how to reconcile divergent branches.
$ git pull --rebase
Successfully rebased and updated refs/heads/main.
$ git push
   fb6c551..369260e  main -> main
```
For a personal working branch, `pull.rebase=true` keeps history linear. Rebasing only your unpushed commits obeys the golden rule ([[Git Rebase]]).

### 4. Push and the fast-forward rule
`git push` with the default `push.default=simple` pushes "the current branch with the same name on the remote".[^5] The remote accepts it only if its branch is an ancestor of what you send.
```sh
$ git push
 ! [rejected]        feat/salary-filter -> feat/salary-filter (fetch first)
hint: Updates were rejected because the remote contains work that you do not
hint: have locally.
```

### 5. Force-pushing safely: lease + includes
After a rebase or amend you *must* overwrite the remote branch. Plain `--force` "will lose their work" if someone pushed meanwhile.[^6]
`--force-with-lease` only overwrites if the remote ref still equals your `origin/<branch>`: "like taking a "lease" on the ref without explicitly locking it".[^6]

```mermaid
flowchart TD
  P["git push --force-with-lease --force-if-includes"] --> L{"remote tip ==<br/>my origin/feat?"}
  L -- "no" --> R1["rejected (stale info)"]
  L -- "yes" --> I{"is that tip in my<br/>branch's reflog?"}
  I -- "no" --> R2["rejected (remote ref updated since checkout)"]
  I -- "yes" --> OK["forced update"]
```
*The lease checks the remote hasn't moved since your last fetch. `--force-if-includes` checks you actually integrated what you fetched.*[^6]

**In the job board** (real output). Sam pushed a docs commit to your PR branch, and you amended yours:
```sh
$ git push --force-with-lease          # haven't fetched: origin/feat is stale
 ! [rejected]        feat/salary-filter -> feat/salary-filter (stale info)
$ git fetch                            # e.g. your editor auto-fetches in the background
$ git push --force-with-lease --force-if-includes
 ! [rejected]        feat/salary-filter -> feat/salary-filter (remote ref updated since checkout)
```
Without `--force-if-includes`, the same push after that background fetch **succeeded** and replaced Sam's commit (tested on a throwaway copy: `+ ace4bb1...a6f3f6d (forced update)`).
The fix is to integrate first:
```sh
$ git pull --rebase                    # replay my amended commit on top of Sam's
$ git push                             # now a plain fast-forward
   ace4bb1..6269a7b  feat/salary-filter -> feat/salary-filter
```

> [!tip] Make the safe version the default
> `git config --global alias.pushf "push --force-with-lease --force-if-includes"`, or set `push.useForceIfIncludes=true`, which "is equivalent to specifying `--force-if-includes`".[^8]

### 6. Cleaning up
```sh
git push origin --delete feat/salary-filter   # delete the remote branch
git fetch --prune                             # drop origin/* refs whose branch is gone
git branch -vv                                # local branches show ": gone]"
```
New in 2.56: `git branch --delete-merged <pattern>` deletes local branches "whose configured upstream matches _<pattern>_, but only when their tip is reachable from that upstream".[^7]
It skips branches whose upstream no longer exists, and branches whose own push would update that upstream.[^7] So it fits branches that track `origin/main`, not ones tracking `origin/<same-name>`:
```sh
$ git switch -c fix/typo --track origin/main      # upstream = origin/main
$ # … commit, land it on main, fetch …
$ git branch --dry-run --delete-merged origin
Would delete branch fix/typo (was 43659e1).
```

## Check yourself

> [!question]- Does `git fetch` change your files or your `main`?
> No. It adds objects and moves `origin/*` refs only. Pull or merge is what changes your branch.

> [!question]- When does `--force-with-lease` *not* protect you?
> When something fetched after the teammate's push (an IDE auto-fetch), so your `origin/<branch>` already matches the remote. `--force-if-includes` catches that case.

> [!question]- `git pull` says "Need to specify how to reconcile divergent branches". What happened?
> Both you and the remote have new commits, and the default only fast-forwards. Choose `--rebase` or `--no-rebase` (or set `pull.rebase`).

> [!ai] Verified (2026-11-30, git 2.56.1)
> Run against a local bare repo with two clones (Ada and Sam): clone layout and refspec, fetch/status ahead-behind, the divergent `git pull` hint, `pull --rebase`, the fast-forward rejection, both lease rejections, plain lease succeeding after a background fetch, `pull --rebase` + push recovery, `fetch --prune` ("gone"), and `branch --delete-merged --dry-run`. Paths are shortened; everything else is verbatim.

## Related

[[Git Refs and HEAD]] · [[Git Rebase]] · [[Git SSH Authentication]] · [[Git Workflows and Commit Messages]]

[^1]: [[src 2026-11-30 git docs]]: gitdatamodel(7), Remote-tracking branches
[^2]: [[src 2026-11-30 git docs]]: Pro Git ch3, Remote Branches (Tracking Branches)
[^3]: [[src 2026-11-30 git docs]]: git-fetch(1), Description
[^4]: [[src 2026-11-30 git docs]]: git-pull(1), Description
[^5]: [[src 2026-11-30 git docs]]: config `push.default` (simple)
[^6]: [[src 2026-11-30 git docs]]: git-push(1), `--force-with-lease` and `--force-if-includes`
[^7]: [[src 2026-11-30 git docs]]: git-branch(1), `--delete-merged`
[^8]: [[src 2026-11-30 git docs]]: config `push.useForceIfIncludes`

> [!lesson-nav] Git · 9 of 13
> [[Git Rebase|← Previous]] · [[_Git|Topic map]] · [[Git Undoing Things|Next → Undoing Things]]
