---
type: howto
status: draft
sources: ["[[src 2026-11-29 go docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [go test, table-driven tests, httptest, Go benchmarks, b.Loop, go vet, gofmt, go fix, race detector, synctest]
tags: [go, golang, testing, tooling]
---

# Go Testing and Tooling

> [!abstract] In one breath
> Go ships its own test runner (`go test`), linter (`go vet`), formatter (`gofmt`) and code modernizer (`go fix`). Tests are plain functions in `_test.go` files, usually **table-driven**. `net/http/httptest` tests handlers without a real port, and `b.Loop()` writes honest benchmarks.

## The story

Before `jobfeed` goes live you want proof that bad seniority gives a 422, unknown JSON keys give a 400, the feed timeout really fires, and nothing races.
You don't want a test framework, an assertion library and a mock generator to get there. The toolchain has all of it.

## The picture

```mermaid
flowchart TB
  E["edit code"] --> F["gofmt -w .<br/>(editor does it on save)"]
  F --> V["go vet ./..."]
  V --> T["go test -race ./..."]
  T --> B["go test -bench . -benchmem<br/>(when speed matters)"]
  T -->|"fail"| E
  V -->|"report"| E
  X["go fix ./...<br/>(after a Go upgrade)"] -.-> E
```
*The everyday loop. `go test` also runs a fast subset of vet checks on its own, and refuses to run tests if they fail.*[^1]

## How it works

### 1. A test is a function
"You write a test by creating a file with a name ending in `_test.go` that contains functions named `TestXXX` with signature `func (t *testing.T)`."[^2]

| Call | Effect |
|---|---|
| `t.Errorf(...)` | mark failed, **keep going** (see every broken case) |
| `t.Fatalf(...)` | mark failed, **stop this test** (later lines would crash) |
| `t.Run(name, f)` | a named subtest; filter with `go test -run 'TestValidate/bad_level'` |
| `t.Helper()` | failures point at the caller's line, not the helper's |
| `t.Cleanup(f)` | run `f` when the test ends |
| `t.Context()` | a context cancelled just before cleanup (Go 1.24+) |

### 2. Table-driven tests
One slice of cases, one loop, one subtest per row.[^3]

**In jobfeed** (`internal/job/job_test.go`)
```go
func TestValidate(t *testing.T) {
	tests := []struct {
		name    string
		job     Job
		wantErr string // "" means valid
	}{
		{"valid", Job{Title: "Go Dev", Seniority: Mid}, ""},
		{"missing title", Job{Seniority: Mid}, "title: is required"},
		{"bad level", Job{Title: "Go Dev", Seniority: "guru"}, `seniority: "guru" is not a level`},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) { // shows as TestValidate/bad_level
			err := tt.job.Validate()
			if tt.wantErr == "" {
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				return
			}
			if err == nil || err.Error() != tt.wantErr {
				t.Errorf("Validate() = %v, want %q", err, tt.wantErr)
			}
		})
	}
}
```
Adding a case is one line. That's why this is the house style in Go.

### 3. Testing HTTP handlers: `httptest`
| Tool | What it is | Use when |
|---|---|---|
| `httptest.NewRecorder()` | a fake `ResponseWriter`; call `h.ServeHTTP(rec, req)` directly | one handler, fastest |
| `httptest.NewServer(h)` | a real server on a random local port + `ts.Client()` | the full stack: mux, middleware, real HTTP |

**In jobfeed** (`internal/httpapi/server_test.go`)
```go
func newTestServer(t *testing.T) *httptest.Server {
	t.Helper()
	store := job.NewMemStore()
	_ = store.Save(t.Context(), job.Job{ID: "j1", Title: "Go Developer", Seniority: job.Mid})
	ts := httptest.NewServer(New(store, slog.New(slog.DiscardHandler)).Routes()) // logs off
	t.Cleanup(ts.Close)
	return ts
}

// one row per behaviour of the API
{"GET", "/jobs/nope", "", 404, `"job not found"`},
{"DELETE", "/jobs/j1", "", 405, ""},
{"POST", "/jobs", `{"id":"j2","titel":"x"}`, 400, `unknown field \"titel\"`},
{"POST", "/jobs", `{"id":"j2","seniority":"guru"}`, 422, `"title: is required"`},
```
Fakes are just types that satisfy an interface ([[Go Methods and Interfaces]]). No mocking library is needed.

### 4. Testing time and concurrency: `testing/synctest`
`synctest.Test` runs code in a "bubble" with a **fake clock**. Time only moves when every goroutine in the bubble is blocked, so a 2-second timeout passes instantly.[^4]

**In jobfeed** (`internal/feed/feed_test.go`)
```go
func TestFetchAll(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		sources := []Source{
			fakeSource{name: "acme", delay: 100 * time.Millisecond, jobs: []job.Job{{ID: "1"}}},
			fakeSource{name: "globex", delay: 200 * time.Millisecond, err: errDown},
			fakeSource{name: "slowcorp", delay: time.Hour}, // never answers in time
		}
		jobs, err := FetchAll(context.Background(), sources)
		// want: 1 job; err wraps errDown AND context.DeadlineExceeded
	})
}
```
Go 1.27 adds `synctest.Sleep` and `httptest.NewTestServer`, an HTTP test server on an in-memory network that works inside a bubble.[^5]

### 5. Benchmarks with `b.Loop`
**Pattern**
```go
func BenchmarkX(b *testing.B) {
	setup()             // runs once, not timed
	for b.Loop() {      // Go 1.24+: replaces for i := 0; i < b.N; i++
		codeToMeasure()
	}
}
```
`b.N`-style loops made "easy mistakes … that would silently result in bogus benchmark results". `b.Loop` keeps call arguments and results alive, so the compiler can't optimise the work away.[^6]

**In jobfeed**
```go
func BenchmarkPaginate(b *testing.B) {
	jobs := make([]Job, 1000)
	for b.Loop() {
		sink = Paginate(jobs, 500, 20)
	}
}
// go test -run '^$' -bench . -benchmem ./internal/job/
// BenchmarkPaginate-12   1000000000   0.7775 ns/op   0 B/op   0 allocs/op
```
`-run '^$'` skips the tests, and `-benchmem` adds allocations. The number is from one laptop run, so compare numbers only on the same machine.

### 6. The tools
| Command | Does | Real example from jobfeed |
|---|---|---|
| `gofmt -l .` / `gofmt -w .` | list / rewrite unformatted files; tabs for indent, spaces for alignment[^7] | re-aligned comments in `feed.go` and `server.go` |
| `go vet ./...` | static checks for likely bugs; "guidance only, not … a firm indicator of program correctness"[^8] | *"Get passes lock by value"*, *"%w wants operand of error type NotFound, not pointer type \*NotFound"* |
| `go test -race ./...` | runs tests with the data race detector | *"WARNING: DATA RACE"* on an unguarded map |
| `go test -cover ./...` | statement coverage | `feed` 90.0%, `httpapi` 83.3% |
| `go fix -diff ./...` | **modernizers** (Go 1.26+): rewrite old idioms to current ones[^9] | `interface{}` → `any`, `wg.Add/Done` → `wg.Go`, `for i := 0; i < 3; i++` → `for i := range 3` |

`go test` runs "a high-confidence subset" of vet checks automatically: atomic, bools, buildtag, directive, errorsas, ifaceassert, nilfunc, printf, stdversion, stringintconv and tests. Go 1.27 added `stdversion` to that list.[^1]

> [!tip] Beyond the toolchain
> `gopls` (the Go language server, *no topic yet*) runs these analyzers in your editor. `golangci-lint` (*no topic yet*) bundles many more linters. Compare with [[_Code Quality|Code Quality]].

## Gotchas

> [!warning] `t.Fatal` from another goroutine
> "FailNow must be called from the goroutine running the test or benchmark function, not from other goroutines created during the test."[^3] `t.Fatal` calls it. From a goroutine you started, use `t.Error` and return, or send the error back over a channel.

> [!warning] A `go 1.27` feature in a test still needs `go 1.27` in go.mod
> The language version applies to `_test.go` files too. See [[Go Packages and Modules]].

## Check yourself

> [!question]- `t.Errorf` or `t.Fatalf` after `err := dec.Decode(&j)` fails?
> `t.Fatalf`. The rest of the test reads `j`, which is meaningless after a failed decode.

> [!question]- Why does `TestFetchAll` finish in milliseconds despite a 2-second timeout?
> It runs inside `synctest.Test`, whose fake clock jumps ahead whenever every goroutine in the bubble is blocked.

> [!question]- What should you run after upgrading Go?
> `go fix ./...` (modernizers), then `go vet ./...` and `go test -race ./...`.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> Every test shown passes with `go test -race ./...`. The subtest filter, coverage numbers, benchmark line, gofmt changes, vet messages and the `go fix -diff` rewrite are all real output from this scratch module.
> The coverage and benchmark numbers are from one machine (i5-12400), so treat them as examples.

## Related

[[Go HTTP Server]] · [[Go Goroutines and Channels]] · [[Go Errors]] · [[Go Packages and Modules]] · [[_Code Quality|Code Quality]]

[^1]: [[src 2026-11-29 go docs]]: cmd/go (Test packages: vet subset); doc/go1.27 (go test runs stdversion)
[^2]: [[src 2026-11-29 go docs]]: doc/code.html (Testing)
[^3]: [[src 2026-11-29 go docs]]: testing package doc (Subtests and Sub-benchmarks, table-driven; T.FailNow)
[^4]: [[src 2026-11-29 go docs]]: testing/synctest package doc (Time, bubbles)
[^5]: [[src 2026-11-29 go docs]]: doc/go1.27 (testing/synctest Sleep, net/http/httptest NewTestServer)
[^6]: [[src 2026-11-29 go docs]]: blog testing-b-loop; doc/go1.26 (B.Loop no longer prevents inlining); testing.B.Loop package doc
[^7]: [[src 2026-11-29 go docs]]: cmd/gofmt
[^8]: [[src 2026-11-29 go docs]]: cmd/vet
[^9]: [[src 2026-11-29 go docs]]: doc/go1.26 (go fix revamped as the home of modernizers)

> [!lesson-nav] Go · 12 of 12
> [[Go HTTP Server|← Previous]] · [[_Go|Topic map]] · [[_Python|Next → Python]]
