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
aliases: [Go structs, Go zero values, Go pointers, struct embedding, defined types]
tags: [go, golang, types]
---

# Go Types and Structs

> [!abstract] In one breath
> Go has a small set of built-in types, and you build your own with **defined types** (`type Seniority string`) and **structs** (named fields grouped together). Every variable starts at a usable **zero value**, structs are copied when assigned, and pointers let you share one value instead of copying it.

## The story

Partner feeds send jobs as loose JSON. Inside `jobfeed` you want one precise shape, the job board's `Job` entity, so the compiler catches `job.Titel` before it ships.
Seniority must be one of four words, and salary fields always travel together. Both deserve their own type.

## The picture

```mermaid
flowchart LR
  subgraph Job["struct Job"]
    ID["ID string"]
    T["Title string"]
    S["Seniority Seniority"]
    E["Salary (embedded)"]
    TG["Tags []string"]
    P["PostedAt time.Time"]
  end
  E --> SAL["struct Salary<br/>SalaryMin · SalaryMax · Currency"]
  S --> SEN["type Seniority string<br/>junior · mid · senior · lead"]
```
*`Job` is built from smaller types. Embedding `Salary` promotes its fields, so `job.SalaryMin` works directly.*[^1]

## How it works

### 1. Variables and zero values
Declare with `var` (type first, value optional) or `:=` (type inferred, inside functions only). An unassigned variable holds its type's **zero value**.[^2]

| Type | Zero value |
|---|---|
| `int`, `float64` | `0` |
| `string` | `""` |
| `bool` | `false` |
| pointer, slice, map, channel, func, interface | `nil` |
| struct | each field at its own zero value |

```go
var j Job          // ready to use: ID "", Remote false, Tags nil (len 0)
count := 3         // int, inferred
y := float64(count) / 2   // 1.5; Go never converts int↔float64 for you
```

### 2. Defined types and constants
A **defined type** gets its own name and can have methods. The compiler won't mix it with a different type without a conversion.

**In jobfeed** (`internal/job/job.go`)
```go
type Seniority string      // underlying type string, but a distinct type

const (
	Junior Seniority = "junior"
	Mid    Seniority = "mid"
	Senior Seniority = "senior"
	Lead   Seniority = "lead"
)
```
Go has no `enum`. A defined type plus constants is the idiom, and a `Valid()` method (see [[Go Methods and Interfaces]]) rejects other strings.

### 3. Structs and composite literals
**Pattern**
```go
type T struct {
	Field Type `json:"field"` // the backtick part is a struct tag, read by encoding/json
}
v := T{Field: value}          // keyed literal: order-independent, missing fields = zero
```

**In jobfeed**
```go
type Salary struct {
	SalaryMin int    `json:"salaryMin,omitzero"`
	SalaryMax int    `json:"salaryMax,omitzero"`
	Currency  string `json:"currency,omitempty"`
}

type Job struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Seniority Seniority `json:"seniority"`
	Salary              // embedded: no field name, its fields are promoted
	Tags      []string  `json:"tags"`
	PostedAt  time.Time `json:"postedAt"`
	// CompanyID, Description, Location, Remote, Status: same pattern, see the full file
}
```
Tags are explained in [[Go JSON]].

### 4. Embedding and promoted fields
Embedding a struct puts its fields and methods "on" the outer struct. This is composition, not inheritance: `Job` *has* a `Salary`, and `job.Salary` still exists.[^1]

**Go 1.27:** a promoted field can now be a key in a struct literal.[^3]
```go
j := Job{ID: "j1", SalaryMax: 80000}  // Go 1.27+; before, you had to write Salary: Salary{SalaryMax: 80000}
fmt.Println(j.SalaryMax, j.Salary.SalaryMax) // 80000 80000, the same field
```

### 5. Values, copies and pointers
Assigning a struct **copies** it. A pointer (`*Job`) holds the address of one value, so changes through it are shared.
```go
a := Job{ID: "j1"}
b := a          // a full copy
b.ID = "copy"   // a.ID is still "j1"

p := &a         // &: take the address → p is *Job
p.ID = "j2"     // Go dereferences for you: same as (*p).ID; now a.ID == "j2"
```
**Go 1.26:** `new` accepts an expression, handy for optional pointer fields.[^4]
```go
founded := new(yearsAgo(10))   // *int pointing at the result; before 1.26 you needed a temp variable
```

| Use a value (`Job`) when | Use a pointer (`*Job`) when |
|---|---|
| it's small and read-only, like a `Job` returned from the store | a method must change it, or it holds a mutex (`*MemStore`) |
| you want copies to be independent | `nil` must mean "absent" (`Age *int`) |

## Gotchas

> [!warning] A copied struct shares its slices and maps
> `b := a` copies the `Tags` slice header, not the tag strings' array. `b.Tags[0] = "x"` changes `a.Tags` too. Clone when you store: `slices.Clone(j.Tags)`. See [[Go Slices and Maps]].

> [!warning] Unkeyed literals break when fields change
> `Salary{60000, 80000, "EUR"}` compiles, but it breaks or silently shifts values when someone adds a field. `go vet`'s `composites` check flags unkeyed literals of imported struct types. Use keys.[^5]

## Check yourself

> [!question]- What does `var j Job` contain?
> Every field at its zero value: empty strings, `false`, `0`, a zero `time.Time`, and a `nil` `Tags` slice that you can still `len()` and `append` to.

> [!question]- Is `Job{SalaryMax: 80000}` valid when `SalaryMax` lives in the embedded `Salary`?
> Yes from Go 1.27 (and only if `go.mod` says `go 1.27` or later). Earlier versions need `Salary: Salary{SalaryMax: 80000}`.

> [!question]- You pass a `Job` to a function that sets `j.Title`. Does the caller see it?
> No. The function got a copy. Pass `*Job` if the change must be visible.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> All snippets were run in a scratch module (`go 1.27.4`). The output was `"" false 0 true 0` for the zero value and `80000 80000` for the promoted key. Copy, pointer and `new(expr)` (printed `2016`) behaved as written.
> The value-vs-pointer table is common Go practice, not a quote from the docs.

## Related

[[Go Packages and Modules]] · [[Go Slices and Maps]] · [[Go Methods and Interfaces]] · [[Go JSON]] · [[_TypeScript|TypeScript]] (structural object types vs Go's named structs)

[^1]: [[src 2026-11-29 go docs]]: spec (Struct types, promoted fields)
[^2]: [[src 2026-11-29 go docs]]: spec (Variables, The zero value)
[^3]: [[src 2026-11-29 go docs]]: doc/go1.27 (struct literal keys, issue 9859)
[^4]: [[src 2026-11-29 go docs]]: doc/go1.26 (new with an expression)
[^5]: [[src 2026-11-29 go docs]]: cmd/vet (composites: check for unkeyed composite literals)

> [!lesson-nav] Go · 3 of 12
> [[Go Packages and Modules|← Previous]] · [[_Go|Topic map]] · [[Go Slices and Maps|Next → Slices and Maps]]
