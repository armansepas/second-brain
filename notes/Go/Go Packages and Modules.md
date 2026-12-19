---
type: concept
status: draft
sources: ["[[src 2026-11-29 go docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [go.mod, Go modules, Go packages, internal directory]
tags: [go, golang, tooling]
---

# Go Packages and Modules

> [!abstract] In one breath
> A **package** is one folder of `.go` files that compile together. A **module** is a tree of packages with a `go.mod` file at its root, which names the module and pins its Go version and dependencies. Capitalised names are exported; everything else stays private to its package.

## The story

`jobfeed` will have a `Job` type, a feed fetcher, an HTTP layer and a `main`. Put it all in `main.go` and it's 600 lines nobody can test in parts.
Split it into packages and each one gets a small public surface. Put them under `internal/` and no other module can import them, so you can refactor freely.

## The picture

```mermaid
flowchart TB
  subgraph mod["module example.com/jobfeed (go.mod)"]
    MAIN["cmd/jobfeed<br/>package main"]
    API["internal/httpapi<br/>package httpapi"]
    FEED["internal/feed<br/>package feed"]
    JOB["internal/job<br/>package job"]
  end
  MAIN --> API --> JOB
  MAIN --> JOB
  FEED --> JOB
  OTHER["another module"] -. "import blocked:<br/>internal/" .-> JOB
```
*Arrows are imports. Go forbids import cycles, so `job` (the domain) imports nothing of ours. Code outside the module can't import `internal/` packages.*[^1]

## How it works

### 1. Create the module
**Pattern**
```bash
go mod init example.com/jobfeed   # module path = how others would import it; usually the repo URL
```
This writes `go.mod`:
```text
module example.com/jobfeed

go 1.27.4
```
The `go` line is the **language version** for this module. Features newer than it don't compile.[^2]

> [!conflict] What `go mod init` writes
> [[src 2026-11-29 go docs]] (Go 1.26 notes) says a `1.N.X` toolchain writes `go 1.(N-1).0`. Here, go1.27.4 wrote `go 1.27.4` (observed 2026-11-29). Check the line after running it.
> It matters: with `go 1.26.0`, the generic method in [[Go Generics]] fails with *"generic method requires go1.27 or later (-lang was set to go1.26; check go.mod)"* (real output). Raise it with `go get go@1.27`.

### 2. Lay out the packages
The official guide: commands in `cmd/<name>/`, helper packages in `internal/`.[^1]

**In jobfeed:**
```text
jobfeed/
├─ go.mod
├─ cmd/jobfeed/main.go          # package main: wires everything, starts the server
└─ internal/
   ├─ job/job.go, store.go, page.go   # package job: Job type, Store, generic Page
   ├─ feed/feed.go                     # package feed: concurrent partner-feed fetching
   └─ httpapi/server.go                # package httpapi: routes, handlers, JSON
```
| Choice | Why | The alternative, and why it lost |
|---|---|---|
| `internal/` | other modules can't import it, so the API can change | top-level `job/`: it becomes a public API you must keep stable |
| `cmd/jobfeed/` | room for a second binary later (`cmd/jobfeed-import`) | `main.go` at the root: fine for one binary, cramped for two |
| one package per concern | each has a small surface and its own tests | one big package: no boundaries, everything sees everything |

### 3. Package clause, imports, exported names
Every file in a folder starts with the same `package` line. An identifier is **exported** (visible to importers) when it starts with an uppercase letter.[^3]

**In jobfeed** (`internal/httpapi/server.go`)
```go
package httpapi                           // same name in every file of this folder

import (
	"log/slog"                         // standard library: no module needed

	"example.com/jobfeed/internal/job" // our package: module path + folder
)

type Server struct { // exported: main can use httpapi.Server
	store job.Store  // unexported field: only httpapi sees it
	log   *slog.Logger
}

// New is the exported constructor, the usual way to build a Server from outside.
func New(store job.Store, log *slog.Logger) *Server {
	return &Server{store: store, log: log}
}
```

### 4. Dependencies
`go get` adds or upgrades a module and records it in `go.mod` (versions) and `go.sum` (checksums).[^4]
```bash
go get golang.org/x/sync@latest   # add errgroup's module (jobfeed doesn't need it; example only)
go mod tidy                       # add what's imported, drop what isn't
```
`jobfeed` uses only the standard library, so its `go.mod` has no `require` lines.

> [!tip] Go 1.27 `go mod tidy`
> With `go 1.27` or later in `go.mod`, `go mod tidy` merges scattered `require` blocks into at most two: direct and indirect.[^2]

### 5. The everyday commands
| Command | Does |
|---|---|
| `go run ./cmd/jobfeed` | compile and run, no binary left behind |
| `go build ./...` | compile every package (`./...` = this folder and all below) |
| `go install ./cmd/jobfeed` | build and put the binary in `$GOBIN` (default `$GOPATH/bin`, here `~/go/bin`) |
| `go test ./...` | run every package's tests ([[Go Testing and Tooling]]) |
| `go doc net/http.ServeMux` | print package docs in the terminal |

## Gotchas

> [!warning] Import cycles don't compile
> If `job` imports `httpapi` and `httpapi` imports `job`, the build fails. Keep the domain package (`job`) at the bottom and let the outer layers import it.

> [!warning] Unused imports and variables are errors
> Go refuses to compile an unused import or local variable. Delete it, or assign it to `_` while you're still writing code.

## Check yourself

> [!question]- What makes `job.Store` visible outside package `job`, and `store` not?
> The first letter: uppercase identifiers are exported, lowercase ones are package-private.

> [!question]- Why does jobfeed put its packages under `internal/`?
> Other modules can't import them, so their APIs can change without breaking anyone.

> [!question]- Your code uses a Go 1.27 feature and fails with "-lang was set to go1.26". Why?
> The `go` line in `go.mod` sets the language version. Raise it (`go get go@1.27`).

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> The layout above is a real scratch module that builds, vets and tests clean. `go mod init` output, the "-lang was set to go1.26" error and the internal-package rule match what the toolchain did.
> The import-cycle and unused-import rules are standard compiler behaviour I added. They weren't quoted from the fetched pages.

## Related

[[Go Overview]] · [[Go Types and Structs]] · [[Go Testing and Tooling]] · [[_Project Architectures|Project Architectures]] · [[_Turborepo|Turborepo]] (the JS monorepo's equivalent of workspace structure)

[^1]: [[src 2026-11-29 go docs]]: doc/modules/layout (Package or command with supporting packages, internal)
[^2]: [[src 2026-11-29 go docs]]: doc/go1.26 (go mod init) and doc/go1.27 (go mod tidy)
[^3]: [[src 2026-11-29 go docs]]: spec (Exported identifiers), doc/code.html
[^4]: [[src 2026-11-29 go docs]]: doc/modules/managing-dependencies

> [!lesson-nav] Go · 2 of 12
> [[Go Overview|← Previous]] · [[_Go|Topic map]] · [[Go Types and Structs|Next → Types and Structs]]
