---
type: concept
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2028-11-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [blob, tree object, commit object, tag object, content addressing, .git directory, git cat-file, SHA-256 in Git]
tags: [git, version-control, internals]
---

# Git Object Model

> [!abstract] In one breath
> Git's database holds four kinds of immutable object: **blobs** (file contents), **trees** (directories), **commits** (a tree + parents + author + message) and **annotated tags**. Each is stored under the hash of its type and content, so identical content is stored once and any change produces a new ID.

## The story

The job board's first commit scaffolds the monorepo: `README.md`, `apps/api/server.ts`, `packages/validators/job.ts`.
You want to know what `git commit` actually wrote, so that later "Git lost my work" panics can be answered by looking, not guessing.
Every output below is real, from a scratch copy of that repo.

## The picture

```mermaid
flowchart TD
  C2["commit 9ebe66a<br/>feat(validators): add job title"] --> T2["tree 57bfc3c (root)"]
  C2 -- "parent" --> C1["commit 05dea22<br/>chore: scaffold monorepo"]
  C1 --> T1["tree a7c5572 (root)"]
  T1 --> R["blob 06726cb<br/>README.md"]
  T1 --> A["tree 90579e0<br/>apps"]
  T1 --> P1["tree 61ef396<br/>packages"]
  T2 --> R
  T2 --> A
  T2 --> P2["tree 6ad20bd (new)<br/>packages"]
  P1 --> V1["… blob 6f09739<br/>job.ts v1"]
  P2 --> V2["… blob 6ff124b<br/>job.ts v2"]
  TAG["tag object 0bfd9fb<br/>v0.1.0"] --> C2
```
*The second commit reuses the `README.md` blob and the whole `apps` tree. Only the changed path gets new objects.*[^1]

## How it works

### 1. An object = type + content, named by its hash
Every object has an ID ("a cryptographic hash of its type and contents"), a type, and contents.[^1]
Git hashes a header (`blob <size>\0`) plus the content, compresses it with zlib, and stores it at `.git/objects/<first 2 hex>/<rest>`.[^2]

**Pattern:** hash content without storing it
```sh
printf '# Job Board\n' | git hash-object --stdin   # the ID Git would give this content
```

**In the job board:** the same ID, computed by hand. Real output:
```sh
$ printf '# Job Board\n' | git hash-object --stdin
06726cbb31148674d2f37e690407b7276de48456
$ printf 'blob 12\0# Job Board\n' | sha1sum          # header "blob 12\0" + content
06726cbb31148674d2f37e690407b7276de48456  -
```
Same content, same ID, whatever the file name. A copy of `README.md` named `COPY.md` hashed to `06726cb…` too, so it costs nothing extra to store.

### 2. Blobs: just bytes
A blob "contains a file's contents": no name, no permissions.[^1] The name and mode live in the tree that points at it.
`git add` already writes the blobs. Real output after `git add .` and before any commit:
```sh
$ find .git/objects -type f        # 3 files staged → 3 blobs, no trees or commits yet
.git/objects/06/726cbb31148674d2f37e690407b7276de48456
.git/objects/6f/09739670d2344df785fe7d678cfbfad1552d1f
.git/objects/c5/8d0d412d7cdca7f45bf888eaa6aca4d2e31fcc
```

### 3. Trees: directories
A tree lists, for each entry, a mode, a type, an object ID and a file name.[^1] Subdirectories are trees inside trees.
```sh
$ git cat-file -p 'HEAD^{tree}'    # -p pretty-prints any object; ^{tree} = the commit's root tree
100644 blob 06726cbb31148674d2f37e690407b7276de48456	README.md
040000 tree 90579e0e14656953c768176f8270684cd165b59b	apps
040000 tree 61ef3962c49fb316e76e8665770012693b1cfb76	packages
```
Modes: `100644` regular file, `100755` executable, `120000` symlink, `040000` directory, `160000` gitlink (submodule).[^1]

### 4. Commits: a snapshot plus its story
A commit holds the root **tree**, zero or more **parents**, **author**, **committer** and the **message**.[^1] Root commits have 0 parents, normal ones 1, merges 2+.
```sh
$ git cat-file -p HEAD
tree 57bfc3c5811dd4b442ce4625b5ede18e4ed47d79
parent 05dea22be063b1b9904c287c0e4e99ea9d846883     # the previous commit
author Ada Dev <ada@example.com> 1796036400 +0000    # Unix time + timezone
committer Ada Dev <ada@example.com> 1796036400 +0000

feat(validators): add job title
```
The parent link is why history is a chain. Changing an old commit changes its ID, which changes every child's `parent` line, so the whole chain after it gets new IDs.

**Counting objects:** the first commit (3 files in 2 folders) made 9 objects: 3 blobs, 5 trees (root, `apps`, `apps/api`, `packages`, `packages/validators`) and 1 commit.
The second commit changed only `job.ts` and made **5**: 1 blob, 3 trees on its path (`validators`, `packages`, root) and 1 commit.

### 5. Annotated tags: a named, signed-able pointer
A tag object holds the target's ID and type, a tagger, a date and a message.[^1] A **lightweight** tag is only a ref with no object (see [[Git Refs and HEAD]]).
```sh
$ git tag -a v0.1.0 -m "First API release"
$ git cat-file -p v0.1.0
object 9ebe66ab3cbe72b391df85140688f1c9d965d5e4
type commit
tag v0.1.0
tagger Ada Dev <ada@example.com> 1796036400 +0000

First API release
```

### 6. The `.git` directory
"The `objects` directory stores all the content for your database, the `refs` directory stores pointers into commit objects …, the `HEAD` file points to the branch you currently have checked out, and the `index` file is where Git stores your staging area information."[^3]

```text
.git/
├─ HEAD            # "ref: refs/heads/main"
├─ config          # this repo's settings and remotes
├─ index           # the staging area (binary)
├─ objects/        # loose objects (ab/cdef…) and packs/
├─ refs/heads/     # one file per branch (files backend)
├─ refs/tags/
├─ logs/           # reflogs
└─ hooks/          # sample hook scripts
```

### 7. Packs: the storage trick
Loose objects are one zlib file each. `git gc` (or automatic maintenance) bundles them into a **packfile** with delta compression.[^2] Real output:
```sh
$ git count-objects -v | head -3
count: 15            # 15 loose objects
$ git gc -q && ls .git/objects/pack
pack-4c871e….idx  pack-4c871e….pack  pack-4c871e….rev
```
Deltas inside packs are a storage detail. Logically every commit is still a full snapshot.

## SHA-1 today, SHA-256 tomorrow

| | SHA-1 (default in 2.56.1) | SHA-256 (opt-in) |
|---|---|---|
| ID length | 40 hex characters | 64 hex characters |
| Create | `git init` | `git init --object-format=sha256` |
| Git 3.0 plan | still supported, "no plan to deprecate"[^4] | the new default[^4] |

Real output from a SHA-256 repo: `git rev-parse HEAD` → `40ae75e4a5bd762f1c92b2efde358dd4464a60cdf6d30d1f461564517ef2d246`.
Why change: practical SHA-1 collision attacks (SHAttered 2017, Shambles 2020), and the ecosystem (forges, libraries) has to be ready first.[^4]

> [!warning] A SHA-256 repo can't simply push to a SHA-1 one
> SHA1–SHA256 interoperability work only began in 2.52.[^5] Check that your host supports SHA-256 before creating one for real work.

## Check yourself

> [!question]- You rename `job.ts` to `jobs.ts` without editing it. Which new objects appear?
> No new blob: the content is identical. New trees (the folder and its parents, since an entry name changed) and a new commit.

> [!question]- Where does a file's name live: blob or tree?
> In the tree. A blob is only content, which is why identical files share one blob.

> [!question]- Why can't Git "edit" an old commit in place?
> Its ID is the hash of its content. New content means a new ID, and every descendant commit names its parent by ID, so they all get rewritten.

> [!ai] Verified (2026-11-30, git 2.56.1)
> Scripted in a scratch repo with fixed author dates: object counts (3 blobs after `add`, 9 objects after the first commit, 5 new after the second), `hash-object` vs `sha1sum` of `blob 12\0…`, `cat-file -p` of the tree, commit and tag, the `gc` pack files, and the SHA-256 commit ID are all real output.

## Related

[[Git Overview]] · [[Git Refs and HEAD]] · [[Git Three Areas]]

[^1]: [[src 2026-11-30 git docs]]: gitdatamodel(7), Objects
[^2]: [[src 2026-11-30 git docs]]: Pro Git ch10, Git Objects (Object Storage) and Packfiles
[^3]: [[src 2026-11-30 git docs]]: Pro Git ch10, Plumbing and Porcelain
[^4]: [[src 2026-11-30 git docs]]: BreakingChanges, Git 3.0 (sha256)
[^5]: [[src 2026-11-30 git docs]]: release notes 2.52.0

> [!lesson-nav] Git · 2 of 13
> [[Git Overview|← Previous]] · [[_Git|Topic map]] · [[Git Refs and HEAD|Next → Refs and HEAD]]
