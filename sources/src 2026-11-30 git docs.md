---
type: source
status: draft
sources: []
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Git docs, Pro Git, ssh_config docs]
tags: [git, version-control, ssh]
---

# Git docs

## Origin

- **What:** the official Git reference manual and guides, the Pro Git book, Git's release notes and breaking-changes plan, OpenSSH's `ssh_config(5)`, GitHub's "GitHub flow" and SSH pages, and the trunk-based development site.
- **Fetched:** 2026-11-30, all as raw files from their source repositories.

| Source | Where | Version at capture |
|---|---|---|
| Git manual pages (primary) | `git/git` → `Documentation/` at tag **v2.56.1** (commit `03b41523c5`, 2026-10-23); same pages at https://git-scm.com/docs | Git **2.56.1**, the latest release; matches the installed `git version 2.56.1` |
| Git manual pages (upcoming) | `git/git` `master` (commit `acba8bf975`, 2026-11-25): `gitmergeconflicts(7)`, `BreakingChanges`, `RelNotes/2.98.0` | master = **2.98.0 in development** ("meant to be the antepenultimate release to prepare for … Git 3.0") |
| Release notes | `Documentation/RelNotes/2.52.0` … `2.56.1`, `2.98.0` | 2.52.0 to 2.56.1 |
| Pro Git, 2nd edition | `progit/progit2` `main` (commit `a013e3230a`, 2026-05-25): chapters 1, 2, 3, 4, 5, 7, 10 | book source as of 2026-05-25 |
| OpenSSH `ssh_config(5)` | `openssh/openssh-portable` `master` (commit `69e2d5d1b1`, man page dated 2026-11-29) | OpenSSH **10.6** (local client `OpenSSH_10.6p2`) |
| GitHub docs | `github/docs` `main` (commit `6dd875c27b`, 2026-11-27): `github-flow.md`, `connecting-to-github-with-ssh/*` | as of 2026-11-27 |
| Trunk Based Development | https://trunkbaseddevelopment.com/ (intro + short-lived feature branches), site build SHA `44abf38fc1` | as of 2026-11-30 |

- **Authors:** the Git project (Junio C Hamano, maintainer, and contributors) · Scott Chacon and Ben Straub (Pro Git) · the OpenBSD/OpenSSH developers · GitHub · Paul Hammant and contributors (trunkbaseddevelopment.com).
- **Raw copy:** `raw/2026-11-30 git-docs/` (`VERSIONS.txt` lists the commits). Safe to delete: the quotes below hold the key claims.

## Summary

Git stores **immutable objects** (blobs, trees, commits, annotated tags) named by the hash of their content, plus **refs** (names that point at commits) and `HEAD` (which ref you're on). A commit is a full snapshot, and a branch is a movable pointer.
Every everyday command moves data between three places, the working tree, the index and `HEAD`, or moves refs around a commit graph: merge joins histories, rebase replays them, reset moves a branch, and the reflog remembers where refs used to point.
Git 3.0 (no date yet) plans `main` as the default branch, SHA-256 and reftable as defaults, and mandatory Rust. As of 2.56.1 the defaults are still `master` (with a hint), SHA-1 and the `files` ref backend.

## Key quotes

### Data model (gitdatamodel(7), v2.56.1)
- "Git's core operations use 4 kinds of data: 1. Objects: commits, trees, blobs, and tag objects 2. References: branches, tags, remote-tracking branches, etc 3. The index, also known as the staging area 4. Reflogs: logs of changes to references"
- "Git objects never change after they're created, and every object has an ID"
- "an *ID* (aka "object name"), which is a cryptographic hash of its type and contents."
- "Git does not store the diff for a commit: when you ask Git to show the commit with git-show[1], it calculates the diff from its parent on the fly."
- "if you have a commit that changes 2 files in a repository with 1000 files, that commit will create 2 new blobs, and use the previous blob ID for the other 998 files."
- "For example, "amending" a commit with `git commit --amend` creates a new commit with the same parent."
- "`HEAD` can either be: 1. A symbolic reference to your current branch, for example `ref: refs/heads/main` … 2. A direct reference to a commit ID. In this case there is no current branch. This is called "detached HEAD state""
- "A remote-tracking branch refers to a commit ID. It's how Git stores the last-known state of a branch in a remote repository. `git fetch` updates remote-tracking branches."
- "Git may delete objects that aren't "reachable" from any reference or reflog." · "Reachable objects will never be deleted."
- "Unlike a tree, the index is a flat list of files. When you commit, Git converts the list of files in the index to a directory tree"
- "The *stage number*, either 0, 1, 2, or 3. This is normally 0, but if there's a merge conflict there can be multiple versions of the same filename in the index."
- "Reflogs only log changes made in your local repository. They are not shared with remotes."

### Pro Git (progit2)
- "Git thinks about its data more like a *stream of snapshots*." (ch1, What is Git)
- "Everything in Git is checksummed before it is stored and is then referred to by that checksum." (ch1)
- "Git has three main states that your files can reside in: _modified_, _staged_, and _committed_" (ch1)
- "Git is a content-addressable filesystem. … at the core of Git is a simple key-value data store." (ch10, Git Objects)
- "Git first constructs a header which starts by identifying the type of object -- in this case, a blob. To that first part of the header, Git adds a space followed by the size in bytes of the content, and adding a final null byte" (ch10)
- "Git compresses the new content with zlib" · "the first two characters of the SHA-1 value being the subdirectory name, and the last 38 characters being the filename within that directory" (ch10)
- "A branch in Git is simply a lightweight movable pointer to one of these commits." (ch3, Branches in a Nutshell)
- "Usually the HEAD file is a symbolic reference to the branch you're currently on." (ch10, Git References)
- HEAD = "Last commit snapshot, next parent" · Index = "Proposed next commit snapshot" · Working Directory = "Sandbox" (ch7, Reset Demystified)
- "The `reset` command overwrites these three trees in a specific order, stopping when you tell it to: 1. Move the branch HEAD points to _(stop here if `--soft`)_. 2. Make the index look like HEAD _(stop here unless `--hard`)_. 3. Make the working directory look like the index." (ch7)
- "*Do not rebase commits that exist outside your repository and that people may have based work on.*" (ch3, Rebasing)
- "You can get the best of both worlds: rebase local changes before pushing to clean up your work, but never rebase anything that you've pushed somewhere." (ch3)
- "Remote-tracking branches are references to the state of remote branches." (ch3)

### Commands (manual pages, v2.56.1)
- git-merge: "the `HEAD` (along with the index) is updated to point at the named commit, without creating an extra merge commit. This behavior can be suppressed with the `--no-ff` option."
- git-merge-base: "finds the best common ancestor(s) between two commits to use in a three-way merge."
- git-merge: "`git show :1:filename` shows the common ancestor, `git show :2:filename` shows the `HEAD` version, and `git show :3:filename` shows the `MERGE_HEAD` version." · "`git diff AUTO_MERGE` will show what changes you've made so far to resolve textual conflicts."
- git-add: "`--resolved` Update the index for unmerged paths matching _<pathspec>_ where no conflict markers remain in the working tree. … any path with leftover conflict markers causes the command to refuse to stage any files."
- merge.conflictStyle: "The default is "merge" … An alternate style, "diff3", adds a `|||||||` marker and the original text before the `=======` marker."
- git-rebase: "Transplant a series of commits onto a different starting point." · steps: "Make a list of all commits on your current branch since it branched off from `<upstream>` that do not have an equivalent commit in `<upstream>`. … Replay the commits, one by one, in order. This is similar to running `git cherry-pick <commit>` for each commit."
- git-rebase: "`git rebase --onto master next topic`" (transplant a topic forked from `next` onto `master`)
- git-rebase `--autosquash`: "If a commit message starts with "squash! ", "fixup! " or "amend! ", the remainder of the title is taken as a commit specifier"
- git-rebase `--update-refs`: "Automatically force-update any branches that point to commits that are being rebased."
- git-rebase: "Rebasing (or any other form of rewriting) a branch that others have based work on is a bad idea"
- git-history: "EXPERIMENTAL: Rewrite history" · "by default updates all branches that are descendants of the original commit" · "does not support operations that can result in merge conflicts."
- git-fetch: "Fetch branches and/or tags (collectively, "refs") from one or more other repositories, along with the objects necessary to complete their histories."
- git-pull: "First, `git pull` runs `git fetch` … Then it integrates that branch into the current branch." · "`git pull --ff-only` will only do "fast-forward" updates: it fails if your local branch has diverged from the remote branch. This is the default."
- git-push `--force-with-lease`: "It is like taking a "lease" on the ref without explicitly locking it, and the remote ref is updated only if the "lease" is still valid." · "`--force-with-lease` alone … will protect all remote refs that are going to be updated by requiring their current value to be the same as the remote-tracking branch we have for them."
- git-push `--force-if-includes`: "Force an update only if the tip of the remote-tracking ref has been integrated locally."
- push.default `simple`: "push the current branch with the same name on the remote. … This mode is the default since Git 2.0"
- git-branch `--delete-merged <pattern>` (new in 2.56): "Delete local branches whose configured upstream matches _<pattern>_, but only when their tip is reachable from that upstream." Not deleted when "its configured upstream ref no longer exists" or when "pushing it to the remote … would update its upstream".
- git (Reset, restore and revert): "git-revert[1] is about making a new commit that reverts the changes made by other commits." · "git-restore[1] is about restoring files in the working tree from either the index or another commit. This command does not update your branch." · "git-reset[1] is about updating your branch, moving the tip in order to add or remove commits from the branch."
- git-reset: "Before the operation, `ORIG_HEAD` is set to the tip of the current branch." · `--hard`: "Overwrite all files and directories with the version from _<commit>_, and may overwrite untracked files."
- git-reflog: "`HEAD@{2}` means "where HEAD used to be two moves ago""
- gc.reflogExpire: "defaults to 90 days" · gc.reflogExpireUnreachable: "defaults to 30 days" · gc.pruneExpire: "'git prune --expire 2.weeks.ago'"
- gitrevisions: "'{caret}<n>' means the <n>th parent" · "'<rev>{tilde}3' is equivalent to '<rev>{caret}{caret}{caret}'" · "'r1..r2'": "commits that are reachable from r2 excluding those that are reachable from r1" · "'r1\...r2' … the set of commits that are reachable from either one of 'r1' (left side) or 'r2' (right side) but not from both."
- git-diff: "`git diff A...B` is equivalent to `git diff $(git merge-base A B) B`."
- git-stash: "The latest stash you created is stored in `refs/stash`; older stashes are found in the reflog of this reference"
- git-worktree: "A git repository can support multiple working trees, allowing you to check out more than one branch at a time."
- git-bisect run: "exit with code 0 if the current source code is good/old, and exit with a code between 1 and 127 (inclusive), except 125, if the current source code is bad/new." · "The special exit code 125 should be used when the current source code cannot be tested."
- git-bisect `--reset-when-found[=<where>]` (new in 2.56): "Once the first bad commit is found, report it and clean up the bisection state."
- gitignore: "A `gitignore` file specifies intentionally untracked files that Git should ignore. Files already tracked by Git are not affected" · "It is not possible to re-include a file if a parent directory of that file is excluded." · "To stop tracking a file that is currently tracked, use 'git rm --cached'"
- gitattributes: "When `text` is set to "auto", Git decides by itself whether the file is text or binary." · "The built-in macro attribute "binary" is equivalent to: [attr]binary -diff -merge -text"
- includeIf `gitdir`: "If the location of the .git directory matches the pattern, the include condition is met."
- core.sshCommand: "`git fetch` and `git push` will use the specified command instead of `ssh`"
- git-commit DISCUSSION: "it's a good idea to begin the commit message with a single short (no more than 50 characters) line summarizing the change, followed by a blank line and then a more thorough description."
- SubmittingPatches: "The goal of your log message is to convey the _why_ behind your change" · "Describe your changes in imperative mood"
- gitworkflows: "you should try to split your changes into small logical steps, and commit each of them."
- gitfaq (multiple SSH accounts): "a single key pair uniquely identifies a user. Therefore, to use multiple accounts, it's necessary to create a key pair for each account." · "you can set up multiple aliases in SSH to make it clear which key pair to use."

### Release notes and Git 3.0 plan
- BreakingChanges (Git 3.0): "There is no planned release date for this breaking version yet."
- "The default hash function for new repositories will be changed from "sha1" to "sha256"." · "There is no plan to deprecate the "sha1" object format at this point in time."
- "The default storage format for references in newly created repositories will be changed from "files" to "reftable"."
- "In new repositories, the default branch name will be `main`."
- "Git will require Rust as a mandatory part of the build process." · "The Git project will declare the last version before Git 3.0 to be a long-term support release."
- "The features git-checkout(1) offers are covered by the pair of commands git-restore(1) and git-switch(1). … all three commands will stay."
- 2.52.0: "Declare that "git init" that is not otherwise configured uses 'main' as the initial branch, not 'master', starting Git 3.0." · "A new command "git last-modified" has been added" · "A new subcommand "git repo" gives users a way to grab various repository characteristics."
- 2.54.0: ""git history" history rewriting (experimental) command has been added." · "Hook commands are now allowed to be defined (possibly centrally) in the configuration files"
- 2.55.0: ""git history" learned "fixup" command." · "Rust support is enabled by default (but still allows opting out); in Git version 3.0, Rust will become mandatory."
- 2.56.0: "The experimental 'git history' command has been taught a new 'drop' subcommand" · "'git add' has been taught a new '--resolved' option" · "The 'git bisect' command has been taught a '--reset-when-found[=<where>]' option" · "The 'git branch' command has been taught the '--delete-merged' option"
- 2.56.1: security release merging fixes for "CVE-2026-111760, CVE-2026-113408, CVE-2026-114466, CVE-2026-114467, CVE-2026-114469 and CVE-2026-105437".
- 2.98.0 (in development): "The experimental 'git history' command has been taught a new 'squash' subcommand" · ""git status" now suggests to use 'git merge --continue', not 'git commit', when done with conflicts"

### gitmergeconflicts(7) (master only, not in 2.56.1)
- "Merge conflicts can happen during a `git merge`, `git rebase`, `git cherry-pick`, `git pull`, `git revert`, or any other command that does a merge. All of those commands use the same merge algorithm"
- ""Ours" and "theirs" are both commits: "ours" is the current `HEAD` commit, and "theirs" is the other side being merged." · "During a rebase, it can seem "upside down" because the "ours" commit is from the branch you're rebasing on"
- "it's possible to end up with code that doesn't work. … This is called a "semantic merge conflict"."

### OpenSSH ssh_config(5), OpenSSH 10.6
- "Unless noted otherwise, for each configuration directive, the first specified value will be used." · "more host-specific declarations should be given near the beginning of the file, and general defaults at the end."
- `Host`: "Restricts the following declarations (up to the next Host or Match keyword) to be only for those hosts that match one of the patterns given after the keyword."
- `Hostname`: "Specifies the real host name to log into. This can be used to specify nicknames or abbreviations for hosts."
- `IdentityFile`: "Multiple IdentityFile directives will add to the list of identities tried (this behaviour differs from that of other configuration directives)." · "any identities represented by the authentication agent will be used for authentication unless IdentitiesOnly is set."
- `IdentitiesOnly`: "ssh(1) should only use the configured authentication identity and certificate files … even if ssh-agent(1) … offers more identities."
- `StrictHostKeyChecking`: "If this flag is set to ask (the default), new host keys will be added to the user known host files only after the user has confirmed"

### GitHub docs and trunk-based development
- GitHub flow: "a lightweight, branch-based workflow." Steps: create a branch, make changes, create a pull request, address review comments, merge your pull request, delete your branch.
- GitHub flow: "Ideally, each commit contains an isolated, complete change."
- GitHub SSH: `ssh-keygen -t ed25519 -C "your_email@example.com"` · test with `ssh -T git@github.com` → "Hi USERNAME! You've successfully authenticated, but GitHub does not provide shell access."
- trunkbaseddevelopment.com: "A source-control branching model, where developers collaborate on code in a single branch called 'trunk' and resist any pressure to create other long-lived development branches"
- trunkbaseddevelopment.com: "Simply put, the branch should only last a couple of days. Any longer than two days, and there is a risk of the branch becoming a long-lived feature branch"

## Notes created

[[_Git|Git]] (entry) · [[Git Overview]] · [[Git Object Model]] · [[Git Refs and HEAD]] · [[Git Three Areas]] · [[Git History]] · [[Git Branching and Merging]] · [[Git Merge Conflicts]] · [[Git Rebase]] · [[Git Remotes]] · [[Git Undoing Things]] · [[Git Stash Worktrees and Bisect]] · [[Git Workflows and Commit Messages]] · [[Git SSH Authentication]]

## Not captured yet (still in the docs)

submodules and subtrees · sparse-checkout and partial clone · `git replay` · rerere · hooks beyond what Code Quality covers · signing commits (GPG/SSH) · `git maintenance` and packfiles in depth · credential helpers for HTTPS · the reftable file format itself
