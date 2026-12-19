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
aliases: [Go error handling, errors.Is, errors.As, errors.AsType, error wrapping, "%w", errors.Join, sentinel error]
tags: [go, golang, errors]
---

# Go Errors

> [!abstract] In one breath
> In Go an error is an ordinary value: any type with an `Error() string` method. Functions return it as their last result, and callers check `if err != nil`.
> You **wrap** an error with `%w` to add context, and later ask "is it this error?" (`errors.Is`) or "is there one of this type inside?" (`errors.AsType`).

## The story

`GET /jobs/nope` must answer **404**, a job with no title **422**, and a database outage **500**, without leaking internals.
The error starts deep in the store, passes up through two layers that add context ("load job j9: …"), and the HTTP layer must still recognise what it originally was.

## The picture

```mermaid
flowchart TB
  TOP["handler: load job j9: job not found<br/>(fmt.Errorf … %w)"] -->|Unwrap| MID["load job j9: job not found<br/>(fmt.Errorf … %w)"]
  MID -->|Unwrap| LEAF["job.ErrNotFound<br/>(errors.New)"]
  Q1{{"errors.Is(err, job.ErrNotFound)?"}} -. "walks the chain → true" .-> LEAF
```
*Each `%w` keeps a link to the error it wraps. `errors.Is`, `errors.As` and `errors.AsType` walk that chain (a tree, for joined errors) until something matches.*[^1]

## How it works

### 1. Return, check, add context
**Pattern**
```go
v, err := doThing()
if err != nil {
	return fmt.Errorf("do thing for %s: %w", id, err) // context + the original, still inspectable
}
```
There are no exceptions. A failure is a value you handle, or pass up with more context.

### 2. Sentinel errors: compare by identity
A **sentinel** is a package-level error value that callers check for.

**In jobfeed** (`internal/job/job.go`)
```go
var ErrNotFound = errors.New("job not found") // exported so callers can test for it

func (s *MemStore) Get(ctx context.Context, id string) (Job, error) {
	// ...
	if !ok {
		return Job{}, ErrNotFound // zero Job + the sentinel
	}
}
```

### 3. `%w` vs `%v`
```go
errA := fmt.Errorf("load job %s: %w", id, ErrNotFound) // wraps
errB := fmt.Errorf("load job %s: %v", id, ErrNotFound) // only copies the text
errors.Is(errA, ErrNotFound) // true
errors.Is(errB, ErrNotFound) // false: the link is gone
```
"Wrapping an error with `%w` makes it available to `errors.Is` and `errors.As`."[^1]

### 4. Error types: carry data
When callers need *details*, define a type.

**In jobfeed**
```go
type FieldError struct {
	Field string
	Msg   string
}

func (e *FieldError) Error() string { return e.Field + ": " + e.Msg } // pointer receiver → *FieldError is the error
```
Pull it out of a chain with **`errors.AsType`** (Go 1.26+), the generic, type-safe form of `errors.As`.[^2]
```go
if fe, ok := errors.AsType[*job.FieldError](err); ok { // no target variable needed
	fmt.Println(fe.Field)                              // "title"
}

var fe *job.FieldError                // the classic form, still valid
if errors.As(err, &fe) { ... }        // you pass a pointer to your variable
```

### 5. Several errors at once: `errors.Join`
`Validate` reports every broken rule, not just the first.
```go
func (j Job) Validate() error {
	var errs []error
	if j.Title == "" {
		errs = append(errs, &FieldError{"title", "is required"})
	}
	if !j.Seniority.Valid() {
		errs = append(errs, &FieldError{"seniority", fmt.Sprintf("%q is not a level", j.Seniority)})
	}
	return errors.Join(errs...) // nil when errs is empty
}
```
The joined error prints one message per line. `Is`/`AsType` search all of them, depth-first.[^3]

### 6. Map errors to HTTP in one place
**In jobfeed** (`internal/httpapi/server.go`)
```go
func (s *Server) fail(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, job.ErrNotFound):
		writeJSON(w, 404, errorBody{Error: "job not found"})
	case isFieldError(err): // errors.AsType[*job.FieldError] under the hood
		writeJSON(w, 422, errorBody{Error: "validation failed", Fields: fieldMessages(err)})
	default:
		s.log.Error("request failed", "err", err)        // full detail in the log
		writeJSON(w, 500, errorBody{Error: "internal error"}) // nothing internal leaks out
	}
}
```
Real response: `422 {"error":"validation failed","fields":["title: is required","seniority: \"guru\" is not a level"]}`.

## Use `%w` when / use `%v` when

| Wrap with `%w` when | Use `%v` (don't wrap) when |
|---|---|
| callers in your own code should detect the cause | the cause is an implementation detail you don't want to promise |
| e.g. the store wraps `ErrNotFound` | e.g. your public API hides which SQL driver failed |

The blog's rule: wrapping exposes the inner error as part of your API, so don't wrap "unless you are willing to commit to returning that specific error in the future."[^1]

## Gotchas

> [!warning] Wrapping a pointer to a value-type error (vet, Go 1.27)
> If `NotFound` implements `error` with a value receiver, `fmt.Errorf("get: %w", &NotFound{})` wraps a `*NotFound`. Then `errors.Is`/`AsType[NotFound]` miss it. Go 1.27's `go vet` reports: *"%w wants operand of error type NotFound, not pointer type \*NotFound (defeats errors.Is)"* (real output).[^4]

> [!warning] `panic` is not error handling
> Use `panic` only for "this can't happen" bugs. A missing job, bad input or a dead feed are errors you return.

## Check yourself

> [!question]- Why does `errors.Is(err, ErrNotFound)` still work after two layers of `fmt.Errorf`?
> Each layer used `%w`, which keeps an `Unwrap` link. `errors.Is` follows the links down to the sentinel.

> [!question]- `errors.AsType` vs `errors.Is`?
> `Is` asks whether a specific **value** is in the chain (a sentinel). `AsType` asks whether a value of a **type** is in it, and gives it back so you can read its fields.

> [!question]- Why does `fail` log the error but send "internal error" to the client?
> The log needs the detail for debugging. The client must not see internals like SQL or file paths.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> All snippets ran. `errors.Is` printed `true false` for `%w` vs `%v`, and `errors.As`/`AsType` both found `title`. `errors.Join` printed one message per line and `Is` found the sentinel inside it. `os.Open` of a missing file matched `fs.ErrNotExist`.
> The 404/422 responses came from the real server via `curl` and `httptest`. The vet message is real `go vet` output.
> "`panic` is not error handling" is standard Go guidance I added, not a quote from the fetched pages.

## Related

[[Go Methods and Interfaces]] · [[Go HTTP Server]] · [[Go Testing and Tooling]] · [[_Zod|Zod]] (field errors with a `path`, the TypeScript side of validation) · [[_Sentry|Sentry]] (where unexpected errors get reported)

[^1]: [[src 2026-11-29 go docs]]: blog go1.13-errors (The Unwrap method, Wrapping errors with %w, Whether to Wrap)
[^2]: [[src 2026-11-29 go docs]]: doc/go1.26 (errors.AsType) and the errors.AsType package doc
[^3]: [[src 2026-11-29 go docs]]: errors package doc (Join, Is: "depth-first traversal")
[^4]: [[src 2026-11-29 go docs]]: doc/go1.27 (Vet: printf analyzer and `%w` of `*E`)

> [!lesson-nav] Go · 6 of 12
> [[Go Methods and Interfaces|← Previous]] · [[_Go|Topic map]] · [[Go Generics|Next → Generics]]
