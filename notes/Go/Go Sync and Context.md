---
type: concept
status: draft
sources: ["[[src 2026-11-29 go docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [sync.WaitGroup, sync.Mutex, RWMutex, context.Context, WithTimeout, cancellation, data race]
tags: [go, golang, concurrency]
---

# Go Sync and Context

> [!abstract] In one breath
> The `sync` package covers what channels don't: **wait** for a group of goroutines (`WaitGroup`), **guard** shared data (`Mutex`, `RWMutex`) and **run once** (`OnceValue`).
> The `context` package carries a **deadline and a cancel signal** down every call, so work stops as soon as nobody needs it.

## The story

Every HTTP request to `jobfeed` runs in its own goroutine, and they all read and write one map of jobs. Without a lock, that's a data race that corrupts the map.
And when a user closes the tab mid-request, or the server is shutting down, the feed fetches and store calls below should **stop** instead of finishing work nobody will read.

## The picture

```mermaid
flowchart TB
  BG["context.Background()"] --> SIG["signal.NotifyContext<br/>cancelled on Ctrl-C / SIGTERM"]
  BG --> REQ["r.Context()<br/>cancelled when the client disconnects"]
  REQ --> TO["context.WithTimeout(ctx, 2s)<br/>inside FetchAll"]
  TO --> F1["acme.Fetch(ctx)"]
  TO --> F2["globex.Fetch(ctx)"]
  TO --> F3["slowcorp.Fetch(ctx)"]
```
*Contexts form a tree. Cancelling a parent cancels everything derived from it, so one timeout stops all three fetches.*[^1]

## How it works

### 1. `WaitGroup.Go`: wait for a batch
`wg.Go(f)` (Go 1.25+) starts `f` in a goroutine and tracks it. `wg.Wait()` blocks until all of them return.[^2]
```go
var wg sync.WaitGroup
for _, src := range sources {
	wg.Go(func() {              // replaces wg.Add(1); go func(){ defer wg.Done(); … }()
		jobs, err := src.Fetch(ctx)
		// ... record jobs or err (under a mutex, below)
	})
}
wg.Wait()                      // every Fetch has returned
```
The function passed to `Go` "must not panic".[^2] Use it when you just need "all done". Use a channel ([[Go Goroutines and Channels]]) when results stream back or you need `select`.

### 2. `Mutex` and `RWMutex`: guard shared data
**Pattern**
```go
mu.Lock()
defer mu.Unlock()   // unlock on every return path, even a panic
// touch the shared data
```

**In jobfeed** (`internal/job/store.go`)
```go
type MemStore struct {
	mu   sync.RWMutex   // many readers OR one writer
	jobs map[string]Job // only touched while holding mu
}

func (s *MemStore) Get(ctx context.Context, id string) (Job, error) {
	s.mu.RLock()        // shared lock: Gets run in parallel
	defer s.mu.RUnlock()
	// ...
}

func (s *MemStore) Save(ctx context.Context, j Job) error {
	s.mu.Lock()         // exclusive lock: waits for readers to leave
	defer s.mu.Unlock()
	// ...
}
```
| Decision | Why | The alternative, and why it lost |
|---|---|---|
| `RWMutex` | `GET /jobs` traffic is mostly reads, and readers don't block each other | `Mutex`: simpler, but reads queue behind each other |
| mutex, not a channel-owned map | the critical section is tiny and synchronous | an "owner goroutine" with request channels: more code for no gain here |

"Do not communicate by sharing memory; instead, share memory by communicating."[^3] That's the default, but guarding a map is exactly the job a mutex does best.

### 3. Small helpers
| Need | Use |
|---|---|
| a counter many goroutines bump | `var hits atomic.Int64; hits.Add(1)` (`sync/atomic`) |
| load config lazily, once | `var cfg = sync.OnceValue(func() Config { … })`, then call `cfg()` |
| collect errors from a group and cancel the rest on first failure | `errgroup` from `golang.org/x/sync` (*no topic yet*) |

### 4. `context`: deadlines and cancellation
**Rules from the package docs:**[^1]
- "Incoming requests to a server should create a Context, and outgoing calls to servers should accept a Context."
- "The Context should be the first parameter, typically named ctx".
- "Do not store Contexts inside a struct type".

**Pattern**
```go
ctx, cancel := context.WithTimeout(parent, 2*time.Second)
defer cancel()               // always: releases the timer; go vet checks you call it

select {
case <-ctx.Done():           // closed when cancelled or the deadline passes
	return ctx.Err()         // context.Canceled or context.DeadlineExceeded
case r := <-work:
	return use(r)
}
```

**In jobfeed:** the request's context flows into the store.
```go
func (s *Server) listJobs(w http.ResponseWriter, r *http.Request) {
	jobs, err := s.store.List(r.Context()) // cancelled if the client disconnects
	// ...
}

func (s *MemStore) Save(ctx context.Context, j Job) error {
	if err := ctx.Err(); err != nil { // already cancelled? don't start
		return err
	}
	// ...
}
```
For incoming server requests, the context "is canceled when the client's connection closes, the request is canceled (with HTTP/2), or when the ServeHTTP method returns."[^4]

### 5. Say *why* it was cancelled
`WithCancelCause` lets the canceller attach an error, and `context.Cause` reads it back.[^1]
```go
var errShutdown = errors.New("server shutting down")
parent, cancel := context.WithCancelCause(context.Background())
// ... later, from shutdown code:
cancel(errShutdown)
// in a fetch: fmt.Errorf("%s: %w", name, context.Cause(ctx)) → "acme: server shutting down"
```

### 6. Graceful shutdown in `main`
```go
ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
defer stop()
go srv.ListenAndServe()            // see Go HTTP Server for the error check
<-ctx.Done()                       // wait for Ctrl-C or SIGTERM
shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
defer cancel()
srv.Shutdown(shutdownCtx)          // stop accepting, finish in-flight requests
```

## Gotchas

> [!warning] Data races: run tests with `-race`
> Two goroutines writing `views["j1"]++` with no lock: `go run -race` prints *"WARNING: DATA RACE"* (real output). Without `-race` it may "work" for months, then corrupt the map or crash.

> [!warning] Never copy a mutex
> A value receiver on a struct with a `sync.Mutex` copies the lock. `go vet` reports *"Get passes lock by value"* (real output). Use pointer receivers.

> [!warning] Forgetting `cancel()` leaks
> "Failing to call the CancelFunc leaks the child and its children until the parent is canceled."[^1] Always `defer cancel()` right after `WithTimeout`/`WithCancel`.

## Check yourself

> [!question]- Why `RWMutex` in `MemStore` instead of `Mutex`?
> Most requests only read. `RLock` lets reads run in parallel and makes only writes exclusive.

> [!question]- A handler starts a slow DB query and the user closes the tab. What stops the query?
> `r.Context()` is cancelled when the client's connection closes. If the query takes that `ctx`, it returns with `context.Canceled`.

> [!question]- `wg.Go` or a channel for the feed fan-out?
> `wg.Go` + mutex when you only need "wait until all finish". A channel + `select` when you also need to stop early on a deadline or stream results.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> `FetchAllWG` (WaitGroup + Mutex) and `MemStore` pass their tests under `go test -race`. A cause demo printed `acme: server shutting down true context canceled`. A 100-goroutine `atomic.Int64` counter printed `100` under `-race`, and `OnceValue` ran its function once.
> Graceful shutdown was run for real: the binary served requests, then exited cleanly on SIGINT. The race report and the copylocks vet message are real output.

## Related

[[Go Goroutines and Channels]] · [[Go HTTP Server]] · [[Go Slices and Maps]] · [[Go Testing and Tooling]] · [[_Node Backend|Node Backend]] (`AbortController` is the closest JS equivalent of context) · [[_OpenTelemetry|OpenTelemetry]] (trace spans also travel in a Go `ctx`)

[^1]: [[src 2026-11-29 go docs]]: context package doc (overview, WithCancelCause, Cause, CancelFunc)
[^2]: [[src 2026-11-29 go docs]]: sync.WaitGroup.Go package doc
[^3]: [[src 2026-11-29 go docs]]: effective_go (Concurrency, Share by communicating)
[^4]: [[src 2026-11-29 go docs]]: net/http Request.Context package doc

> [!lesson-nav] Go · 9 of 12
> [[Go Goroutines and Channels|← Previous]] · [[_Go|Topic map]] · [[Go JSON|Next → JSON]]
