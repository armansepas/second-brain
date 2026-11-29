---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Go docs]
tags: [go, golang, backend]
---

# Go docs

## Origin

- **What:** the official Go documentation, spec, blog and standard-library package docs, read for the [[_Go|Go]] lessons.
- **Site:** https://go.dev/doc · https://go.dev/ref/spec · https://go.dev/blog · https://pkg.go.dev/std
- **Author:** the Go team (Google) and Go contributors. Blog posts are by-lined (e.g. "Go 1.27 is released", Nicholas Husin on behalf of the Go team, 2026-08-19).
- **Version at capture:** **go1.27.4**, the latest stable release (go.dev/dl, released 2026-11-02). Go 1.27.0 shipped 2026-08-19. Spec: "Language version go1.27 (May 26, 2026)".
- **Fetched:** 2026-11-29
- **Raw copy:** `raw/2026-11-29 go-docs/` (safe to delete; the quotes below hold the key claims). It holds:
  - `golang/website` (branch master, `_content/`): release notes `doc/go1.27.md` and `doc/go1.26.md`; `doc/code.html` (How to Write Go Code), `doc/effective_go.html`, `doc/modules/layout.md`, `doc/modules/managing-dependencies.md`, tutorials `create-module`, `add-a-test`, `generics`.
  - Blog posts: `go1.27` (release post), `go1.26`, `go1.13-errors`, `routing-enhancements`, `intro-generics`, `when-generics`, `generic-interfaces`, `context`, `pipelines`, `range-functions`, `slices-intro`, `maps`, `json`, `testing-b-loop`, `synctest`, `gofmt`, `error-handling-and-go`, `errors-are-values`, `swisstable`.
  - `golang/go` branch `release-branch.go1.27`: `doc/go_spec.html`.
  - `api/go1.22.txt` … `api/go1.27.txt` from the go1.27.4 GOROOT: the official list of which release added each standard-library API. It's the basis for "since Go 1.N" labels such as `WaitGroup.Go` (1.25), `B.Loop` (1.24), `Request.PathValue` (1.22), `errors.AsType` (1.26), `slices.Sorted` (1.23), `synctest.Test` (1.25) and `httptest.NewTestServer` (1.27).
  - `go doc -all` output from the go1.27.4 toolchain for `net/http.ServeMux`, `errors`, `fmt.Errorf`, `encoding/json`, `encoding/json/v2`, `testing`, `testing/synctest`, `net/http/httptest`, `context`, `sync`, `slices`, `maps`, `cmd/vet`, `cmd/gofmt`, `cmd/go`.

## Summary

Go is a compiled, statically typed language with packages grouped into modules (`go.mod`), structs plus methods instead of classes, and interfaces satisfied implicitly.
Errors are plain values: wrap them with `%w`, inspect them with `errors.Is`, `errors.As` and (since 1.26) `errors.AsType`. Concurrency is goroutines plus channels, `select`, `sync` and `context`.
The standard library covers HTTP routing with method and wildcard patterns (since 1.22), JSON (`encoding/json`, and in 1.27 the new `encoding/json/v2`) and testing with benchmarks (`b.Loop`). Go 1.27 adds generic methods.

## Key quotes

**Releases**
- "Go 1.27 now supports generic methods: a method declaration may declare its own type parameters." (doc/go1.27, Changes to the language)
- "Note that methods of interfaces may not declare type parameters nor can interface methods be implemented by generic methods." (doc/go1.27)
- "A key in a struct literal may now be any valid field selector for the struct type, not just a (top-level) field name of the struct." (doc/go1.27)
- "The `encoding/json/v2` package is a major revision of `encoding/json`." · "The v2 package chooses stricter, more interoperable defaults than v1: it rejects invalid UTF-8 in JSON strings and rejects duplicate names within a JSON object." (doc/go1.27, jsonv2)
- "The `encoding/json` package is now backed by the v2 implementation. Marshaling and unmarshaling behavior is preserved, but the exact text of error messages may differ." · "The v1 API will continue to be supported and users are not required to migrate." (doc/go1.27)
- "`go test` now invokes the `stdversion` vet check by default." (doc/go1.27, go test)
- "The printf analyzer now reports calls such as `fmt.Errorf("...: %w", p)` in which the `%w` operand `p` has type `*E`, where the type `E` itself implements `error`." (doc/go1.27, Vet)
- "The new `uuid` package generates and parses UUIDs." (doc/go1.27)
- "A *leaked* goroutine is a goroutine blocked on some concurrency primitive … that cannot possibly become unblocked." (doc/go1.27, Goroutine leak profile, now generally available as `goroutineleak`)
- "The built-in `new` function, which creates a new variable, now allows its operand to be an expression, specifying the initial value of the variable." (doc/go1.26)
- "The new `AsType` function is a generic version of `As`. It is type-safe, faster, and, in most cases, easier to use." (doc/go1.26, errors)
- "`ServeMux` trailing slash redirects now use HTTP status 307 (Temporary Redirect) instead of 301 (Moved Permanently)." (doc/go1.26, net/http)
- "Running `go mod init` using a toolchain of version `1.N.X` will create a `go.mod` file specifying the Go version `go 1.(N-1).0`." (doc/go1.26, Go command). **Observed differently**: go1.27.4 here wrote `go 1.27.4` (see [[Go Packages and Modules]]).
- "The `B.Loop` method no longer prevents inlining in the loop body … we expect that all benchmarks can be converted from the old `B.N` style to the new `B.Loop` style with no ill effects." (doc/go1.26, testing)

**Spec**
- "If a variable has not yet been assigned a value, its value is the zero value for its type." (spec, Variables)
- "A field or method f of an embedded field in a struct x is called promoted if x.f is a legal selector that denotes that field or method f." (spec, Struct types)
- "The method set of a pointer to a defined type T (where T is neither a pointer nor an interface) is the set of all methods declared with receiver *T or T." (spec, Method sets)
- "If the method declaration specifies type parameters … the method name denotes a generic method [Go 1.27]." (spec, Method declarations)
- "A "go" statement starts the execution of a function call as an independent concurrent thread of control, or goroutine, within the same address space." (spec, Go statements)
- "If the capacity is zero or absent, the channel is unbuffered and communication succeeds only when both a sender and receiver are ready." (spec, Channel types)
- "each iteration has its own new variables [Go 1.22]" (spec, For statements)

**Effective Go, How to Write Go Code, module layout**
- "a type need not declare explicitly that it implements an interface. Instead, a type implements the interface just by implementing the interface's methods." (effective_go, Interface checks)
- "Do not communicate by sharing memory; instead, share memory by communicating." (effective_go, Concurrency)
- "You write a test by creating a file with a name ending in `_test.go` that contains functions named `TestXXX` with signature `func (t *testing.T)`." (code.html, Testing)
- "Initially, it's recommended placing such packages into a directory named `internal`; this prevents other modules from depending on packages we don't necessarily want to expose and support for external uses." (modules/layout)

**Blog**
- "Wrapping an error with `%w` makes it available to `errors.Is` and `errors.As`" (go1.13-errors)
- "when you return an error from another package you should convert the error to a form that does not expose the underlying error, unless you are willing to commit to returning that specific error in the future." (go1.13-errors)
- "A slice is a descriptor of an array segment. It consists of a pointer to the array, the length of the segment, and its capacity (the maximum length of the segment)." (slices-intro)
- "A nil map behaves like an empty map when reading, but attempts to write to a nil map will cause a runtime panic; don't do that." (maps)
- "These were all easy mistakes to make with `b.N`-style benchmarks that would silently result in bogus benchmark results." (testing-b-loop)

**Package docs (go1.27.4)**
- "In general, a pattern looks like `[METHOD ][HOST]/[PATH]`" · "A pattern with the method GET matches both GET and HEAD requests." · "The special wildcard {$} matches only the end of the URL." · "If two or more patterns match a request, then the most specific pattern takes precedence." (net/http.ServeMux)
- "If a pattern passed to ServeMux.Handle or ServeMux.HandleFunc conflicts with another pattern that is already registered, those functions panic." (net/http.ServeMux)
- "Is reports whether any error in err's tree matches target." (errors.Is) · "AsType finds the first error in err's tree that matches the type E, and if one is found, returns that error value and true." (errors.AsType)
- "Go calls f in a new goroutine and adds that task to the WaitGroup. When f returns, the task is removed from the WaitGroup." (sync.WaitGroup.Go)
- "Do not store Contexts inside a struct type; instead, pass a Context explicitly to each function that needs it." · "The Context should be the first parameter, typically named ctx" (context)
- "Failing to call the CancelFunc leaks the child and its children until the parent is canceled. The go vet tool checks that CancelFuncs are used on all control-flow paths." (context)
- "The "omitzero" option specifies that the field should be omitted from the encoding if the field has a zero value" (encoding/json.Marshal)
- "In v1, a nil Go slice or Go map is marshaled as a JSON null. In contrast, v2 marshals a nil Go slice or Go map as an empty JSON array or JSON object, respectively." · "In v1, JSON object members are unmarshaled into a Go struct using a case-insensitive name match … v2 matches fields using an exact, case-sensitive match." (encoding/json, Migrating to v2)
- "Vet's exit code is non-zero for erroneous invocation of the tool or if a problem was reported … it should be used as guidance only, not as a firm indicator of program correctness." (cmd/vet)
- "Gofmt formats Go programs. It uses tabs for indentation and blanks for alignment." (cmd/gofmt)

## Notes created

[[_Go|Go]] (entry) · [[Go Overview]] · [[Go Packages and Modules]] · [[Go Types and Structs]] · [[Go Slices and Maps]] · [[Go Methods and Interfaces]] · [[Go Errors]] · [[Go Generics]] · [[Go Goroutines and Channels]] · [[Go Sync and Context]] · [[Go JSON]] · [[Go HTTP Server]] · [[Go Testing and Tooling]]

## Not captured yet (still on go.dev)

the memory model · `database/sql` · `log/slog` in depth · `iter` and writing iterators · fuzzing · profiling (`pprof`, the goroutine leak profile) · workspaces (`go work`) · cgo · `go fix` modernizers in depth · `encoding/json/v2` options in depth
