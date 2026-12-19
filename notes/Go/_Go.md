---
type: map
status: draft
sources: ["[[src 2026-11-29 go docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Go, Golang, Go map]
tags: [go, golang, backend]
---

# Go

> [!abstract] What this topic is
> Go is a compiled, statically typed language for servers and tools, with concurrency and a big standard library built in (as of 2026-11, go1.27.4).
> By the end you can build, test and ship a small concurrent JSON API using only the standard library.

## The running example

You're building **`jobfeed`**, a small Go service for the [[_Job Board|Job Board]]. It pulls job listings from several partner feeds **at the same time**, keeps them in memory, and serves `GET /jobs`, `GET /jobs/{id}` and `POST /jobs` as JSON, using the job board's `Job` field names.
Each note adds one piece: the module layout, the `Job` struct, the `Store` interface, error mapping, a generic `Page[T]`, the concurrent fetcher, the HTTP layer and its tests.

## The journey

```mermaid
flowchart LR
  subgraph start["Start"]
    A["Go Overview"] --> B["Go Packages and Modules"]
  end
  subgraph lang["The language"]
    C["Go Types and Structs"] --> D["Go Slices and Maps"] --> E["Go Methods and Interfaces"] --> F["Go Errors"] --> G["Go Generics"]
  end
  subgraph conc["Concurrency"]
    H["Go Goroutines and Channels"] --> I["Go Sync and Context"]
  end
  subgraph web["The service"]
    J["Go JSON"] --> K["Go HTTP Server"] --> L["Go Testing and Tooling"]
  end
  B --> C
  G --> H
  I --> J
  class A,B,C,D,E,F,G,H,I,J,K,L internal-link
```
*Click a box to open that note. Read left to right; each column builds on the one before.*

## Reading order

| # | Note | You'll learn | jobfeed gets… |
|---|---|---|---|
| 1 | [[Go Overview]] | what Go is for, what's new in 1.27 | the plan for the service |
| 2 | [[Go Packages and Modules]] | modules, packages, `internal/`, exported names | its `go.mod` and folder layout |
| 3 | [[Go Types and Structs]] | zero values, defined types, structs, embedding, pointers | the `Job` and `Salary` types |
| 4 | [[Go Slices and Maps]] | slices, aliasing, maps, `slices`/`maps`, iterators | sorted job lists and tag counts |
| 5 | [[Go Methods and Interfaces]] | receivers, implicit interfaces, type switches, embedding | the `Store` interface |
| 6 | [[Go Errors]] | sentinels, error types, `%w`, `Is`/`AsType`, `Join` | 404/422/500 mapping |
| 7 | [[Go Generics]] | type parameters, constraints, generic methods (1.27) | `Page[T]`, `Average`, `MaxBy` |
| 8 | [[Go Goroutines and Channels]] | goroutines, channels, `select`, fan-out, leaks | concurrent feed fetching |
| 9 | [[Go Sync and Context]] | `WaitGroup.Go`, mutexes, `context`, graceful shutdown | a race-free store and timeouts |
| 10 | [[Go JSON]] | struct tags, `omitzero`, `Decoder`, `json/v2` | strict request decoding |
| 11 | [[Go HTTP Server]] | handlers, `ServeMux` patterns, middleware, `http.Server` | its four routes |
| 12 | [[Go Testing and Tooling]] | table tests, `httptest`, `synctest`, `b.Loop`, vet, gofmt, fix | a test suite that runs with `-race` |

## Practice

*Coming next.*

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Related topics

- [[_Hono|Hono]] and [[_Node Backend|Node Backend]]: the job board's TypeScript API, the same job done in another stack
- [[_PostgreSQL|PostgreSQL]] and [[_SQL|SQL]]: where `Store` goes after `MemStore`
- [[_TypeScript|TypeScript]]: structural typing and generics, compared
- [[_OpenTelemetry|OpenTelemetry]] · [[_Sentry|Sentry]]: tracing and error reporting for a Go service
- [[_System Design|System Design]] · [[_Networking|Networking]] · [[_Web Platform|Web Platform]]
- Tools with no topic yet: Docker, `gopls`, `golangci-lint`, `errgroup` (`golang.org/x/sync`), router libraries (chi, gin)

## Not covered yet

`database/sql` and Postgres drivers · `log/slog` in depth · writing your own iterators (`iter.Seq`) · fuzzing · profiling with `pprof` and the goroutine leak profile · the memory model · workspaces (`go work`) · `embed` · cgo · the new `uuid` and `simd` packages · `encoding/json/v2` options and `jsontext` in depth · deploying (Docker images, cross-compiling)

Source: [[src 2026-11-29 go docs]]

> [!lesson-nav] Go
> [[Elasticsearch Shards Replicas and Scaling|← Previous]] · [[index|All topics]] · [[Go Overview|Next → Overview]]
