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
aliases: [goroutine, Go channels, select, fan-out, buffered channel, goroutine leak]
tags: [go, golang, concurrency]
---

# Go Goroutines and Channels

> [!abstract] In one breath
> A **goroutine** is a function running concurrently, started with `go f()`. It's cheap enough to start thousands. A **channel** is a typed pipe goroutines use to hand values to each other, and **`select`** waits on several channel operations at once, like "a result **or** a timeout".

## The story

`jobfeed` pulls from three partners: Acme answers in 100 ms, Globex fails after 200 ms, and SlowCorp sometimes hangs for minutes.
Fetched one after another, one hang blocks everything. You want all three fetched **at once**, every result collected, and a hard stop at 2 seconds.

## The picture

```mermaid
sequenceDiagram
  participant M as FetchAll
  participant A as goroutine: acme
  participant G as goroutine: globex
  participant S as goroutine: slowcorp
  M->>A: go Fetch(ctx)
  M->>G: go Fetch(ctx)
  M->>S: go Fetch(ctx)
  A-->>M: results <- {jobs} (100 ms)
  G-->>M: results <- {err: partner down} (200 ms)
  Note over M: select: next result or ctx.Done()
  Note over M,S: 2 s timeout fires → ctx.Done()
  M-->>S: ctx cancelled (S returns ctx.Err(), its send fits the buffer)
  M->>M: return 1 job + joined errors
```
*Fan-out: one goroutine per source, one channel collecting results, and `select` racing each result against the deadline.*[^1]

## How it works

### 1. Start a goroutine
"A "go" statement starts the execution of a function call as an independent concurrent thread of control, or goroutine, within the same address space."[^2]
```go
go fetch(src)              // runs concurrently; the caller doesn't wait
go func() { ... }()        // a closure is the common form
```
`main` returning ends the program, running goroutines included. Something must **wait**: a channel receive, or a `WaitGroup` ([[Go Sync and Context]]).

### 2. Channels: send, receive, close
**Pattern**
```go
ch := make(chan T)        // unbuffered: a send waits until someone receives
ch := make(chan T, n)     // buffered: sends don't wait until n values are queued
ch <- v                   // send
v := <-ch                 // receive
v, ok := <-ch             // ok is false once ch is closed and empty
close(ch)                 // "no more values"; only the sender closes
for v := range ch { }     // receive until closed
```
"If the capacity is zero or absent, the channel is unbuffered and communication succeeds only when both a sender and receiver are ready."[^3]

**In jobfeed:** a producer streams job IDs, the consumer ranges until `close`.
```go
ch := make(chan string)
go func() {
	for _, id := range []string{"j1", "j2", "j3"} {
		ch <- id          // waits for the receiver each time
	}
	close(ch)             // ends the range below
}()
for id := range ch {
	fmt.Print(id, " ")    // j1 j2 j3
}
```

### 3. `select`: wait on several things
`select` blocks until one of its cases can proceed. With a `default` case, it never blocks.[^2]
```go
select {
case r := <-results:      // a feed answered
	use(r)
case <-ctx.Done():        // deadline hit or caller cancelled
	return ctx.Err()      // context deadline exceeded
}

select {
case queue <- job:        // enqueue if there's room
default:                  // otherwise drop it now, don't wait
	log.Println("queue full")
}
```

### 4. The fan-out in jobfeed
`internal/feed/feed.go` (full file below)
```go
results := make(chan result, len(sources)) // buffered: every sender can finish even if we stop listening
for _, src := range sources {
	go func() {                            // Go 1.22+: each iteration has its own src
		jobs, err := src.Fetch(ctx)
		results <- result{src.Name(), jobs, err}
	}()
}
for range len(sources) {                   // exactly one result per source
	select {
	case r := <-results:
		// collect jobs, or wrap r.err as "feed <name>: <err>"
	case <-ctx.Done():
		errs = append(errs, ctx.Err())
		return all, errors.Join(errs...)   // early return: the buffer keeps late senders from leaking
	}
}
```
Real test result: 1 job, plus `feed globex: partner down` and `context deadline exceeded` in one joined error.

| Decision | Why | The alternative, and why it lost |
|---|---|---|
| buffer = number of sources | a late goroutine can still send and exit after we return | unbuffered: SlowCorp's goroutine would block on send forever, a **goroutine leak** |
| errors joined, not first-error-wins | one bad partner shouldn't hide the good results | stop at the first error: lose Acme's jobs because Globex is down |

> [!example]- `internal/feed/feed.go`: concurrent fetching (channel version)
> ```go
> package feed
>
> import (
> 	"context"
> 	"errors"
> 	"fmt"
> 	"time"
>
> 	"example.com/jobfeed/internal/job"
> )
>
> // Source is one partner feed. Tests pass a fake; production passes an HTTP client.
> type Source interface {
> 	Name() string
> 	Fetch(ctx context.Context) ([]job.Job, error)
> }
>
> type result struct {
> 	source string
> 	jobs   []job.Job
> 	err    error
> }
>
> // FetchAll asks every source at once and waits for all of them, or for ctx to end.
> func FetchAll(ctx context.Context, sources []Source) ([]job.Job, error) {
> 	ctx, cancel := context.WithTimeout(ctx, 2*time.Second) // a hard ceiling for the whole fan-out
> 	defer cancel()                                         // always release the timer
>
> 	results := make(chan result, len(sources)) // buffered: senders never block, so no goroutine leaks
> 	for _, src := range sources {
> 		go func() {
> 			jobs, err := src.Fetch(ctx)
> 			results <- result{src.Name(), jobs, err}
> 		}()
> 	}
>
> 	var all []job.Job
> 	var errs []error
> 	for range len(sources) {
> 		select {
> 		case r := <-results:
> 			if r.err != nil {
> 				errs = append(errs, fmt.Errorf("feed %s: %w", r.source, r.err))
> 				continue
> 			}
> 			all = append(all, r.jobs...)
> 		case <-ctx.Done():
> 			errs = append(errs, ctx.Err())
> 			return all, errors.Join(errs...)
> 		}
> 	}
> 	return all, errors.Join(errs...)
> }
> ```

## Gotchas

> [!warning] Deadlock: nobody on the other end
> `ch := make(chan string); ch <- "j1"` with no receiver: *"fatal error: all goroutines are asleep - deadlock!"* (real output). The runtime only catches this when **every** goroutine is stuck. A single stuck goroutine just leaks silently.

> [!warning] Goroutine leaks
> A goroutine blocked forever on a channel nobody will touch is never freed. Go 1.27 makes the **`goroutineleak`** profile generally available. It's in `runtime/pprof` and at `/debug/pprof/goroutineleak` via `net/http/pprof`, and it finds goroutines that "cannot possibly become unblocked".[^4]

> [!warning] Closing is the sender's job
> "A send on a closed channel proceeds by causing a run-time panic."[^2] Close only from the sending side, and only when no more sends can happen.

## Check yourself

> [!question]- Why is `results` buffered with `len(sources)`?
> If `FetchAll` returns early on timeout, late goroutines can still send into the buffer and exit. Unbuffered, they'd block forever (a leak).

> [!question]- What does `select` do when two cases are ready?
> It picks one at random. With a `default` case and nothing ready, it runs `default` immediately.

> [!question]- What's the difference between `make(chan int)` and `make(chan int, 1)`?
> The first is unbuffered: a send waits for a receiver. The second queues one value, so the first send returns immediately.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> `FetchAll` is tested with fake sources inside `testing/synctest`, a fake clock, so the 2 s timeout passes instantly. The test passes under `go test -race` and logs the joined error shown above. The producer/range, closed-channel receive (`"" false`), `select` with timeout and `default` snippets all ran.
> The deadlock message is real output. The spec confirms the random choice among ready cases ("chosen via a uniform pseudo-random selection") and the panic on a send to a closed channel.

## Related

[[Go Sync and Context]] · [[Go Errors]] · [[Go Testing and Tooling]] · [[_Node Backend|Node Backend]] (the event loop and `Promise.all` do the same job there) · [[_System Design|System Design]]

[^1]: [[src 2026-11-29 go docs]]: blog pipelines (fan-out, fan-in) and the jobfeed test run
[^2]: [[src 2026-11-29 go docs]]: spec (Go statements, Select statements, Send statements)
[^3]: [[src 2026-11-29 go docs]]: spec (Channel types)
[^4]: [[src 2026-11-29 go docs]]: doc/go1.27 (Goroutine leak profile)

> [!lesson-nav] Go · 8 of 12
> [[Go Generics|← Previous]] · [[_Go|Topic map]] · [[Go Sync and Context|Next → Sync and Context]]
