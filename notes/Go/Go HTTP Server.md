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
aliases: [net/http, ServeMux, Go routing, PathValue, Go middleware, http.Handler]
tags: [go, golang, http, backend]
---

# Go HTTP Server

> [!abstract] In one breath
> `net/http` is a production HTTP server in the standard library. A **handler** is anything with `ServeHTTP(w, r)`, and **`ServeMux`** routes requests to handlers by patterns like `"GET /jobs/{id}"`. Method matching and path wildcards are built in since Go 1.22, so a router library is optional.

## The story

`jobfeed` needs four endpoints for the job board: list jobs, get one, create one, and a health check for the load balancer.
Older Go tutorials reach for a third-party router because the old mux couldn't match methods or read `{id}`. Today's standard mux can do both, which means one less dependency.

## The picture

```mermaid
sequenceDiagram
  participant C as client
  participant S as http.Server
  participant L as logRequests (middleware)
  participant M as ServeMux
  participant H as getJob handler
  participant DB as job.Store
  C->>S: GET /jobs/j1
  S->>L: ServeHTTP(w, r) in a new goroutine
  L->>M: next.ServeHTTP(rec, r)
  M->>M: match "GET /jobs/{id}", set r.PathValue("id") = "j1"
  M->>H: getJob(rec, r)
  H->>DB: Get(r.Context(), "j1")
  DB-->>H: Job
  H-->>C: 200 {"id":"j1",…}
  L->>L: log method, pattern, status, duration
```
*Every request gets its own goroutine. The middleware wraps the mux, and the mux picks the most specific matching pattern.*[^1]

## How it works

### 1. Handlers
**Pattern**
```go
type Handler interface {
	ServeHTTP(w http.ResponseWriter, r *http.Request) // w: write the response; r: the request
}
func hello(w http.ResponseWriter, r *http.Request) { ... }
mux.HandleFunc("GET /hello", hello) // a plain function becomes a handler via http.HandlerFunc
```

### 2. Patterns: `[METHOD ][HOST]/[PATH]`
"In general, a pattern looks like `[METHOD ][HOST]/[PATH]`."[^1]

| Pattern | Matches |
|---|---|
| `"GET /jobs"` | GET (and HEAD) on exactly `/jobs` |
| `"GET /jobs/{id}"` | `/jobs/j1`; `{id}` is **one** path segment |
| `"GET /files/{path...}"` | `/files/logos/acme.png`, `path` = `logos/acme.png` |
| `"/companies/"` | everything under `/companies/`, any method (trailing slash = subtree) |
| `"GET /{$}"` | **only** `/`; plain `"/"` would match every path |

**In jobfeed** (`internal/httpapi/server.go`)
```go
func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /jobs", s.listJobs)    // GET also matches HEAD
	mux.HandleFunc("GET /jobs/{id}", s.getJob) // {id} = one path segment
	mux.HandleFunc("POST /jobs", s.createJob)  // same path, other method: no conflict
	mux.HandleFunc("GET /{$}", s.health)       // {$} = exactly "/", not every path
	return s.logRequests(mux)                  // wrap everything in middleware
}

func (s *Server) getJob(w http.ResponseWriter, r *http.Request) {
	j, err := s.store.Get(r.Context(), r.PathValue("id")) // the {id} wildcard's value
	if err != nil {
		s.fail(w, err) // 404 / 422 / 500 mapping, see Go Errors
		return
	}
	writeJSON(w, http.StatusOK, j) // see Go JSON
}
```

### 3. What the mux does for you (real responses)
| Request | Result |
|---|---|
| `DELETE /jobs/j1` | **405** with `Allow: GET, HEAD` (path matched, method didn't) |
| `GET /missing` | **404** (`"GET /{$}"` doesn't catch it) |
| `GET /companies` with `"/companies/"` registered | **307** redirect to `/companies/` (307 since Go 1.26, 301 before)[^2] |
| `GET /jobs/new` with both `/jobs/new` and `/jobs/{id}` | `/jobs/new` wins: the more specific pattern |

"If two or more patterns match a request, then the most specific pattern takes precedence."[^1] If neither is more specific, registration **panics**: `"GET /jobs/{slug}" … conflicts with pattern "GET /jobs/{id}"` (real output).

### 4. Middleware: a handler that wraps a handler
**Pattern**
```go
func mw(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// before
		next.ServeHTTP(w, r)
		// after
	})
}
```

**In jobfeed:** request logging with `log/slog` (the standard structured logger).
```go
func (s *Server) logRequests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK} // captures WriteHeader
		next.ServeHTTP(rec, r)
		s.log.Info("request", "method", r.Method, "path", r.URL.Path,
			"pattern", r.Pattern, "status", rec.status, "took", time.Since(start))
	})
}
```
Real log line: `{"msg":"request","method":"GET","path":"/jobs/j1","pattern":"GET /jobs/{id}","status":200,…}`. `r.Pattern` holds the matched route, which is safer to log than raw paths full of IDs. `statusRecorder` is explained in [[Go Methods and Interfaces]].

### 5. The server itself
**In jobfeed** (`cmd/jobfeed/main.go`)
```go
srv := &http.Server{
	Addr:              ":8080",
	Handler:           httpapi.New(store, log).Routes(),
	ReadHeaderTimeout: 5 * time.Second, // zero = no timeout: slow clients could hold connections forever
}
go func() {
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Error("server", "err", err) // ErrServerClosed is the normal result of Shutdown
		os.Exit(1)
	}
}()
```
"ListenAndServe always returns a non-nil error. After Server.Shutdown or Server.Close, the returned error is ErrServerClosed."[^3] Graceful shutdown is in [[Go Sync and Context]].

| Decision | Why | The alternative, and why it lost |
|---|---|---|
| standard `ServeMux` | methods, wildcards, 405s built in; no dependency | chi / gin / echo (*no topic yet*): extra features like route groups, but not needed for four routes |
| own `http.Server` with timeouts | `http.ListenAndServe(addr, h)` has no timeouts | the one-liner: fine for demos, risky in production |
| one `fail` function for errors | status mapping lives in one place | `http.Error` in every handler: inconsistent bodies |

> [!example]- `internal/httpapi/server.go`: the full HTTP layer
> ```go
> package httpapi
>
> import (
> 	"encoding/json"
> 	"errors"
> 	"log/slog"
> 	"net/http"
> 	"strconv"
> 	"time"
>
> 	"example.com/jobfeed/internal/job"
> )
>
> type Server struct {
> 	store job.Store
> 	log   *slog.Logger
> }
>
> func New(store job.Store, log *slog.Logger) *Server { return &Server{store: store, log: log} }
>
> func (s *Server) Routes() http.Handler {
> 	mux := http.NewServeMux()
> 	mux.HandleFunc("GET /jobs", s.listJobs)
> 	mux.HandleFunc("GET /jobs/{id}", s.getJob)
> 	mux.HandleFunc("POST /jobs", s.createJob)
> 	mux.HandleFunc("GET /{$}", s.health)
> 	return s.logRequests(mux)
> }
>
> func (s *Server) listJobs(w http.ResponseWriter, r *http.Request) {
> 	jobs, err := s.store.List(r.Context())
> 	if err != nil {
> 		s.fail(w, err)
> 		return
> 	}
> 	offset, _ := strconv.Atoi(r.URL.Query().Get("offset")) // "" → 0
> 	limit, err := strconv.Atoi(r.URL.Query().Get("limit"))
> 	if err != nil || limit <= 0 {
> 		limit = 20
> 	}
> 	writeJSON(w, http.StatusOK, job.Paginate(jobs, offset, limit)) // Page[Job], see Go Generics
> }
>
> func (s *Server) getJob(w http.ResponseWriter, r *http.Request) {
> 	j, err := s.store.Get(r.Context(), r.PathValue("id"))
> 	if err != nil {
> 		s.fail(w, err)
> 		return
> 	}
> 	writeJSON(w, http.StatusOK, j)
> }
>
> func (s *Server) createJob(w http.ResponseWriter, r *http.Request) {
> 	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
> 	dec := json.NewDecoder(r.Body)
> 	dec.DisallowUnknownFields()
> 	var j job.Job
> 	if err := dec.Decode(&j); err != nil {
> 		writeJSON(w, http.StatusBadRequest, errorBody{Error: "invalid JSON: " + err.Error()})
> 		return
> 	}
> 	j.Status = job.Draft
> 	j.PostedAt = time.Now().UTC()
> 	if err := j.Validate(); err != nil {
> 		s.fail(w, err)
> 		return
> 	}
> 	if err := s.store.Save(r.Context(), j); err != nil {
> 		s.fail(w, err)
> 		return
> 	}
> 	w.Header().Set("Location", "/jobs/"+j.ID)
> 	writeJSON(w, http.StatusCreated, j)
> }
>
> func (s *Server) health(w http.ResponseWriter, r *http.Request) {
> 	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
> }
>
> type errorBody struct {
> 	Error  string   `json:"error"`
> 	Fields []string `json:"fields,omitempty"`
> }
>
> func (s *Server) fail(w http.ResponseWriter, err error) {
> 	switch {
> 	case errors.Is(err, job.ErrNotFound):
> 		writeJSON(w, http.StatusNotFound, errorBody{Error: "job not found"})
> 	case isFieldError(err):
> 		writeJSON(w, http.StatusUnprocessableEntity, errorBody{Error: "validation failed", Fields: fieldMessages(err)})
> 	default:
> 		s.log.Error("request failed", "err", err)
> 		writeJSON(w, http.StatusInternalServerError, errorBody{Error: "internal error"})
> 	}
> }
>
> func isFieldError(err error) bool {
> 	_, ok := errors.AsType[*job.FieldError](err)
> 	return ok
> }
>
> // fieldMessages walks a joined error and collects every FieldError in it.
> func fieldMessages(err error) []string {
> 	var out []string
> 	if joined, ok := err.(interface{ Unwrap() []error }); ok { // what errors.Join returns
> 		for _, e := range joined.Unwrap() {
> 			if fe, ok := errors.AsType[*job.FieldError](e); ok {
> 				out = append(out, fe.Error())
> 			}
> 		}
> 		return out
> 	}
> 	if fe, ok := errors.AsType[*job.FieldError](err); ok {
> 		out = append(out, fe.Error())
> 	}
> 	return out
> }
>
> func writeJSON(w http.ResponseWriter, status int, v any) {
> 	w.Header().Set("Content-Type", "application/json")
> 	w.WriteHeader(status)
> 	if err := json.NewEncoder(w).Encode(v); err != nil {
> 		slog.Error("encode response", "err", err)
> 	}
> }
>
> type statusRecorder struct {
> 	http.ResponseWriter
> 	status int
> }
>
> func (r *statusRecorder) WriteHeader(code int) {
> 	r.status = code
> 	r.ResponseWriter.WriteHeader(code)
> }
>
> func (s *Server) logRequests(next http.Handler) http.Handler {
> 	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
> 		start := time.Now()
> 		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
> 		next.ServeHTTP(rec, r)
> 		s.log.Info("request", "method", r.Method, "path", r.URL.Path,
> 			"pattern", r.Pattern, "status", rec.status, "took", time.Since(start))
> 	})
> }
> ```

## Gotchas

> [!warning] Set headers before `WriteHeader`, and `return` after errors
> Headers changed after `w.WriteHeader` (or the first `w.Write`) are ignored. A handler that writes an error and doesn't `return` goes on to write a second body.

> [!warning] Old tutorials, old mux
> Before Go 1.22, `"/jobs/{id}"` matched the literal text `{id}`. "The pattern syntax and matching behavior of ServeMux changed significantly in Go 1.22", and `GODEBUG=httpmuxgo121=1` restores the old behaviour.[^1] Tutorials that parse `r.URL.Path` by hand or require a router predate this.

## Check yourself

> [!question]- Why `"GET /{$}"` for the health check instead of `"GET /"`?
> `"/"` matches every path, so every unknown URL would return "ok". `{$}` anchors it to exactly `/`.

> [!question]- What happens on `DELETE /jobs/j1` when only `GET /jobs/{id}` is registered?
> The mux answers 405 Method Not Allowed with an `Allow: GET, HEAD` header.

> [!question]- Why check `errors.Is(err, http.ErrServerClosed)` after `ListenAndServe`?
> `ListenAndServe` always returns an error. After a graceful `Shutdown` that error is `ErrServerClosed`, which is normal, not a failure.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> The full `server.go` runs in the real binary (exercised with `curl`) and in an `httptest` suite that passes under `-race`. A routing probe produced the 405 + `Allow`, 404, 307 + `Location`, specificity and conflict-panic results above.
> The "set headers before WriteHeader" gotcha is standard `net/http` behaviour I added. It isn't one of the captured quotes.

## Related

[[Go JSON]] · [[Go Errors]] · [[Go Sync and Context]] · [[Go Testing and Tooling]] · [[_Hono|Hono]] (the job board's TypeScript API, same routes idea) · [[_Web Platform|Web Platform]] · [[_Networking|Networking]] · [[_OpenTelemetry|OpenTelemetry]] (tracing middleware)

[^1]: [[src 2026-11-29 go docs]]: net/http ServeMux package doc (Patterns, Precedence, Compatibility); blog routing-enhancements (2024-02-13)
[^2]: [[src 2026-11-29 go docs]]: doc/go1.26 (net/http: trailing slash redirects use 307)
[^3]: [[src 2026-11-29 go docs]]: net/http Server.ListenAndServe package doc

> [!lesson-nav] Go · 11 of 12
> [[Go JSON|← Previous]] · [[_Go|Topic map]] · [[Go Testing and Tooling|Next → Testing and Tooling]]
