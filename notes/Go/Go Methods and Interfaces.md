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
aliases: [Go methods, Go interfaces, pointer receiver, type switch, type assertion, any]
tags: [go, golang, types]
---

# Go Methods and Interfaces

> [!abstract] In one breath
> A **method** is a function attached to a type. An **interface** is a set of method signatures, and any type that has those methods satisfies it **automatically**, with no `implements` keyword. That lets `jobfeed` code against a `Store` and swap the in-memory store for a database later.

## The story

The HTTP handlers need "somewhere to get and save jobs". Today it's a map in memory. Next month it's [[_PostgreSQL|PostgreSQL]].
If the handlers name the concrete type, every swap means editing them. If they name a small interface, you swap one line in `main.go`, and tests can pass a fake.

## The picture

```mermaid
flowchart LR
  H["httpapi.Server<br/>store job.Store"] -->|"calls List / Get / Save"| I{{"interface job.Store"}}
  M["*job.MemStore<br/>map + mutex"] -. "has the methods → satisfies" .-> I
  PG["*pg.Store (later)"] -. "satisfies" .-> I
  F["fake in tests"] -. "satisfies" .-> I
```
*The handlers depend only on the interface. Anything with the three methods plugs in, without declaring it.*[^1]

## How it works

### 1. Methods and receivers
**Pattern**
```go
func (r T) Name() R   { ... }  // value receiver: works on a copy of r
func (r *T) Set(x X)  { ... }  // pointer receiver: can change r, no copy
```

**In jobfeed** (`internal/job/job.go`)
```go
func (s Seniority) Valid() bool {   // value receiver: only reads s
	switch s {
	case Junior, Mid, Senior, Lead:
		return true
	}
	return false
}
```
`MemStore` uses pointer receivers (`func (s *MemStore) Save(...)`), because it holds a mutex and a map that must not be copied.

> [!tip] Pick one receiver kind per type
> If any method needs a pointer receiver, give them all pointer receivers. It keeps the method set predictable (see the gotcha below).

### 2. Interfaces are satisfied implicitly
"A type implements the interface just by implementing the interface's methods."[^1]

**In jobfeed** (`internal/job/store.go`)
```go
type Store interface {
	List(ctx context.Context) ([]Job, error)
	Get(ctx context.Context, id string) (Job, error)
	Save(ctx context.Context, j Job) error
}

var _ Store = (*MemStore)(nil) // compile-time check: fails to build if *MemStore lacks a method
```
`context.Context` is explained in [[Go Sync and Context]].

| Decision | Why | The alternative, and why it lost |
|---|---|---|
| define `Store` in the package that **uses** it, or next to the domain type | the consumer decides what it needs | a big interface in the implementation's package: forces every fake to implement methods nobody calls |
| three methods only | small interfaces are easy to fake | one method per SQL query: a fake becomes a second database |

### 3. The standard library runs on tiny interfaces
| Interface | Method | Who satisfies it |
|---|---|---|
| `error` | `Error() string` | every error ([[Go Errors]]) |
| `fmt.Stringer` | `String() string` | anything `fmt.Print` should show nicely |
| `io.Reader` / `io.Writer` | `Read` / `Write` | files, HTTP bodies, buffers |
| `http.Handler` | `ServeHTTP(w, r)` | your routes ([[Go HTTP Server]]) |

### 4. `any`, type assertions and type switches
`any` is the empty interface: every type satisfies it. To get the concrete value back, assert or switch.
```go
func describe(v any) string {
	switch x := v.(type) {           // x has the matched case's type
	case nil:
		return "nil"
	case fmt.Stringer:               // an interface case: matches Job, which has String()
		return "stringer " + x.String()
	case int:
		return fmt.Sprint("int ", x+1)
	case error:
		return "error " + x.Error()
	default:
		return fmt.Sprintf("other %T", x)
	}
}
s, ok := v.(fmt.Stringer)            // single assertion; without ", ok" a mismatch panics
```

### 5. Embedding to decorate
Embed an interface in a struct and every method is promoted. Override only the one you care about.

**In jobfeed** (`internal/httpapi/server.go`): remember the status code for the request log.
```go
type statusRecorder struct {
	http.ResponseWriter // embedded: Header() and Write() pass straight through
	status int
}

func (r *statusRecorder) WriteHeader(code int) { // our version wins over the promoted one
	r.status = code
	r.ResponseWriter.WriteHeader(code)          // then call the real one
}
```

## Gotchas

> [!warning] Pointer-receiver methods aren't in the value's method set
> `FakeNotifier{}` doesn't satisfy `Notifier` if `Notify` has a `*FakeNotifier` receiver. Pass `&FakeNotifier{}`. The method set of `*T` has both `T` and `*T` methods. The method set of `T` has only `T` methods.[^2]

> [!warning] A nil pointer inside an interface isn't nil
> ```go
> func mayFail() error {
> 	var p *MyErr   // nil pointer
> 	return p       // the error interface now holds (type *MyErr, value nil)
> }
> mayFail() == nil // false (real output)
> ```
> Return a literal `nil` when there's no error, never a typed nil pointer.

## Check yourself

> [!question]- How does Go know `*MemStore` is a `Store`?
> It has methods with exactly the signatures `Store` lists. No declaration is needed. `var _ Store = (*MemStore)(nil)` just makes the compiler check it early.

> [!question]- Why do `MemStore`'s methods use pointer receivers?
> The struct holds a mutex and shared state. A value receiver would copy the mutex (`go vet` flags that) and work on a copy.

> [!question]- When do you reach for a type switch?
> When a value arrives as `any` or as an interface, and you need different behaviour per concrete type.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> The `describe`, notifier and nil-interface programs ran. Their output was `stringer Job(SRE) | int 42 | error x | other float64 | nil`, and `false true` for `err == nil, err != nil`. Passing a value where a pointer receiver is needed fails to compile. `statusRecorder` runs in the real server and logged `status: 422`.
> The "define the interface where it's used" advice is common Go practice I added, not a quote from the fetched pages.

## Related

[[Go Types and Structs]] · [[Go Errors]] · [[Go Generics]] · [[Go HTTP Server]] · [[_TypeScript|TypeScript]] (also structural typing, but checked on object shape, not on methods) · [[_Project Architectures|Project Architectures]]

[^1]: [[src 2026-11-29 go docs]]: effective_go (Interfaces, Interface checks)
[^2]: [[src 2026-11-29 go docs]]: spec (Method sets)

> [!lesson-nav] Go · 5 of 12
> [[Go Slices and Maps|← Previous]] · [[_Go|Topic map]] · [[Go Errors|Next → Errors]]
