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
aliases: [Golang, Why Go]
tags: [go, golang, backend]
---

# Go Overview

> [!abstract] In one breath
> Go is a compiled, statically typed language from Google built for servers and tools: one fast compiler, one formatter, a big standard library, and concurrency built into the language. You get a single binary you can copy to a server and run.

## The story

The job board's partners send job listings as JSON feeds. Someone has to pull those feeds every few minutes, check each job, store it and serve it to the web app.
In Node that service works, but it grows a `node_modules` folder, a bundler and a process manager. Ten slow feeds fetched one after another also take ten times as long.
You want one small program that fetches all feeds **at the same time**, serves JSON over HTTP, and ships as one file. That's the job Go was made for.

## The picture

```mermaid
flowchart LR
  SRC["*.go files<br/>packages"] --> GO["go build<br/>(compiler + linker)"]
  MOD["go.mod<br/>module + deps"] --> GO
  GO --> BIN["one static binary<br/>jobfeed"]
  BIN --> RUN["runtime inside the binary:<br/>goroutine scheduler + GC"]
```
*There's no VM to install: the garbage collector and the goroutine scheduler are compiled into the binary.*[^1]

## How it works

### 1. What you get out of the box

| Need | In Go | Where you learn it |
|---|---|---|
| dependencies | modules (`go.mod`), `go get` | [[Go Packages and Modules]] |
| data shapes | structs, slices, maps | [[Go Types and Structs]] · [[Go Slices and Maps]] |
| abstraction | methods + implicit interfaces | [[Go Methods and Interfaces]] |
| failure | `error` values, not exceptions | [[Go Errors]] |
| reuse across types | generics | [[Go Generics]] |
| concurrency | goroutines, channels, `context` | [[Go Goroutines and Channels]] · [[Go Sync and Context]] |
| web API | `net/http`, `encoding/json` | [[Go HTTP Server]] · [[Go JSON]] |
| quality | `go test`, `go vet`, `gofmt` | [[Go Testing and Tooling]] |

### 2. The smallest program

**Pattern:** every executable has `package main` and a `func main`.
```go
package main            // "main" = this package builds an executable

import "fmt"            // standard library package for formatted I/O

func main() {           // the entry point; it takes no args and returns nothing
	fmt.Println("hello, job board")
}
```
Run it with `go run .`, build a binary with `go build`.[^2]

### 3. The running example: `jobfeed`

Across this topic you build **`jobfeed`**, a small Go service for the [[_Job Board|Job Board]]. It:
1. models the board's `Job` entity as a Go struct,
2. fetches jobs from several partner feeds concurrently, with a timeout,
3. stores them in memory behind an interface,
4. serves `GET /jobs`, `GET /jobs/{id}` and `POST /jobs` as JSON,
5. is covered by table tests, HTTP tests and a benchmark.

> [!note] Where it sits in the job board
> The job board spec puts its HTTP API in `apps/api` (Hono on Node). `jobfeed` is a **separate Go service**, added only for this topic. It reuses the spec's `Job` field names so the JSON matches. Compare it with [[_Hono|Hono]] and [[_Node Backend|Node Backend]].

## What's new in Go 1.27 (as of 2026-11, go1.27.4)

- **Generic methods**: a method can declare its own type parameters. See [[Go Generics]].[^3]
- **Struct literal keys** can be promoted fields (`Job{SalaryMin: 1}` through an embedded struct). See [[Go Types and Structs]].[^3]
- **`encoding/json/v2`** is a normal package now, and `encoding/json` runs on top of it. See [[Go JSON]].[^3]
- New `uuid` package, goroutine leak profile generally available, `go test` runs the `stdversion` vet check.[^3]
- From 1.26: `new(expr)`, `errors.AsType`, the Green Tea garbage collector by default.[^4]

> [!tip] Releases and support
> A new Go release arrives every six months (1.26 in February 2026, 1.27 in August 2026).[^3] For which releases still get security fixes, see the official policy: <https://go.dev/doc/devel/release>.

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| network services, APIs, CLIs, workers | the team and code are all-in on TypeScript and the service is small |
| you want one binary and fast startup | you need a rich UI (that's the web app's job) |
| work is I/O-heavy and concurrent (many feeds, many requests) | heavy data analysis: see [[_Python|Python]] / [[_pandas|pandas]] |

> [!ai] Added context, not from a source
> The "use/skip" table is general guidance, not a claim from the Go docs. Go's own docs describe it as focusing on "simplicity, reliability, and efficiency" (Effective Go intro).

## Check yourself

> [!question]- What two pieces make a Go file an executable program?
> `package main` and a `func main()` in it.

> [!question]- Why doesn't a Go server need a runtime installed on the machine?
> The runtime (scheduler and garbage collector) is linked into the binary that `go build` produces.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> The hello program was built and run. "Latest stable is go1.27.4" was read from `https://go.dev/dl/?mode=json` and matches the installed toolchain. The release dates come from the 1.26 and 1.27 release notes and the Go 1.27 release blog post (2026-08-19).
> The diagram's claim that the runtime is inside the binary is my summary of how `go build` output runs without a separate VM. It isn't a quote from the fetched pages.

## Related

[[_Go|Go]] · [[Go Packages and Modules]] · [[_Job Board|Job Board]] · [[_Node Backend|Node Backend]] · [[_Programming Fundamentals|Programming Fundamentals]]

[^1]: [[src 2026-11-29 go docs]]: doc/code.html (go build, go install); the runtime part is labelled in the Verified callout
[^2]: [[src 2026-11-29 go docs]]: doc/code.html (Your first program)
[^3]: [[src 2026-11-29 go docs]]: doc/go1.27 and blog "Go 1.27 is released"
[^4]: [[src 2026-11-29 go docs]]: doc/go1.26 (language, errors, runtime)

> [!lesson-nav] Go · 1 of 12
> [[_Go|← Previous]] · [[_Go|Topic map]] · [[Go Packages and Modules|Next → Packages and Modules]]
