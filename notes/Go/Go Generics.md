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
aliases: [Go type parameters, Go constraints, generic methods, comparable, cmp.Ordered]
tags: [go, golang, generics, types]
---

# Go Generics

> [!abstract] In one breath
> **Generics** let one function or type work for many element types: `Paginate[T any]` pages jobs, companies or tags with the same code. A **constraint** (an interface) says which types are allowed and which operations, such as `+` or `<`, you may use. New in Go 1.27: **methods** can have their own type parameters.

## The story

`GET /jobs` returns a page of jobs, `{"items": [...], "total": 42}`. Soon `GET /companies` needs the same shape, and the admin stats need "average salary" for `int` salaries and `float64` ratings.
Without generics you'd copy `PaginateJobs` and `PaginateCompanies` and keep them in sync forever, or use `any` and lose type safety.

## The picture

```mermaid
flowchart TB
  G["Paginate[T any](all []T, offset, limit) Page[T]"] -->|"T = Job (inferred)"| PJ["Page[Job]"]
  G -->|"T = Company"| PC["Page[Company]"]
  PJ -->|"Map[U any] (generic method, Go 1.27)<br/>U = string"| PS["Page[string]"]
```
*One definition, instantiated per type at compile time. The type argument is usually inferred from the call.*[^1]

## How it works

### 1. A generic function
**Pattern**
```go
func Name[T Constraint](x T) T { ... } // [T Constraint] = the type parameter list
Name[int](3)                           // explicit instantiation
Name(3)                                // usually inferred from the arguments
```

**In jobfeed** (`internal/job/page.go`)
```go
type Page[T any] struct {     // a generic type: Page[Job], Page[string]…
	Items []T `json:"items"`
	Total int `json:"total"`
}

func Paginate[T any](all []T, offset, limit int) Page[T] {
	offset = min(max(offset, 0), len(all)) // built-in min/max: clamp to [0, len]
	end := min(offset+limit, len(all))
	return Page[T]{Items: all[offset:end], Total: len(all)}
}

page := Paginate(jobs, 0, 20) // T inferred as Job → Page[Job]
```

### 2. Constraints say what you may do with T
A constraint is an interface. With `any` you can only move values around. To add or compare, the constraint must allow it.[^2]

| Constraint | Allows | Example |
|---|---|---|
| `any` | assign, pass, store | `Page[T any]` |
| `comparable` | `==`, `!=`, map keys | `func Index[T comparable](s []T, v T) int` |
| `cmp.Ordered` | `<`, `>`, `==` on numbers and strings | `MaxBy[T any, K cmp.Ordered]` |
| your own union | exactly the listed operations | `Number` below |

**In jobfeed:** average salary for any numeric type, including defined ones.
```go
type Number interface {
	~int | ~int64 | ~float64 // ~int = "any type whose underlying type is int"
}

func Average[N Number](xs []N) float64 {
	if len(xs) == 0 {
		return 0
	}
	var sum N                // the zero value of N
	for _, x := range xs {
		sum += x             // allowed: every type in Number supports +
	}
	return float64(sum) / float64(len(xs))
}

type Cents int
Average([]Cents{100, 200})   // 150: Cents works because of the ~
```
Without the `~`, `Cents` wouldn't satisfy `int`. Only the exact type `int` would.[^2]

### 3. Two type parameters
```go
// MaxBy returns the element with the largest key, e.g. the best-paid job.
func MaxBy[T any, K cmp.Ordered](xs []T, key func(T) K) (T, bool) {
	var best T
	if len(xs) == 0 {
		return best, false       // no elements: zero T and false
	}
	best = xs[0]
	for _, x := range xs[1:] {
		if key(x) > key(best) {  // > needs cmp.Ordered
			best = x
		}
	}
	return best, true
}

best, _ := MaxBy(jobs, func(j Job) int { return j.SalaryMax })
```

### 4. Generic methods (Go 1.27)
Before 1.27, a method could only use its type's parameters (`T` of `Page[T]`). Now a method can declare its **own**.[^3]

**In jobfeed:** turn a page of jobs into a page of titles, keeping `Total`.
```go
func (p Page[T]) Map[U any](f func(T) U) Page[U] { // U belongs to the method only
	out := make([]U, len(p.Items))
	for i, x := range p.Items {
		out[i] = f(x)
	}
	return Page[U]{Items: out, Total: p.Total}
}

titles := page.Map(func(j Job) string { return j.Title }) // Page[Job] → Page[string]
```
Needs `go 1.27` or later in `go.mod`. Otherwise: *"generic method requires go1.27 or later"* (real output).

> [!warning] Interfaces can't have generic methods
> "Methods of interfaces may not declare type parameters nor can interface methods be implemented by generic methods."[^3] Writing `Map[U any](…)` inside an `interface` fails with *"interface method must have no type parameters"* (real output).

## Use it when / skip it when

| Use generics when | Use an interface (or nothing) when |
|---|---|
| the **same code** would be copied for different element types (`Paginate`, `MaxBy`) | you only call methods on the value (`Store`, `io.Reader`) |
| writing containers or helpers over slices, maps, channels | each type needs different logic |

The Go team's rule: "avoid type parameters until you notice that you are about to write the exact same code multiple times."[^4]

> [!note] Older advice, newer language
> The 2022 post "When To Use Generics" says "prefer functions to methods" for type parameters. Generic methods didn't exist then. The 1.27 notes now pitch them as a way to put generic helpers "within the namespace of a particular data type". Both still make sense: start with a function, and make it a method when it clearly belongs to the type.[^3][^4]

## Check yourself

> [!question]- Why does `Average` need `~int` instead of `int` to accept `[]Cents`?
> `~int` means "any type whose underlying type is int". Plain `int` matches only `int` itself.

> [!question]- Can `Page[T]` have a method `Map[U any]`? Can the `Store` interface?
> `Page[T]` can, from Go 1.27. An interface can't declare generic methods, and a generic method can't implement an interface method.

> [!question]- `Store` has three methods. Should handlers take `[S Store]` instead of `Store`?
> No. They only call methods, so a plain interface is simpler and works the same.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> `page.go` compiles and its tests pass. On three jobs A, B, C, `Paginate(…, 1, 5)` + `Map` gave `Total 3` and items `[B C]`. `Average([]Cents{100,200})` returned `150`, and `MaxBy` picked the highest `SalaryMax`.
> Both error messages are real compiler/vet output: the go1.26 language-version error and the interface type-parameter error.

## Related

[[Go Slices and Maps]] · [[Go Methods and Interfaces]] · [[Go JSON]] (`Page[Job]` is what `GET /jobs` encodes) · [[_TypeScript|TypeScript]] (generics with structural constraints)

[^1]: [[src 2026-11-29 go docs]]: blog intro-generics (type parameters, type inference)
[^2]: [[src 2026-11-29 go docs]]: blog intro-generics (type sets, underlying types `~`); spec (Type constraints)
[^3]: [[src 2026-11-29 go docs]]: doc/go1.27 (generic methods); spec (Method declarations, "[Go 1.27]")
[^4]: [[src 2026-11-29 go docs]]: blog when-generics (Write code; Don't replace interface types; One simple guideline)

> [!lesson-nav] Go · 7 of 12
> [[Go Errors|← Previous]] · [[_Go|Topic map]] · [[Go Goroutines and Channels|Next → Goroutines and Channels]]
