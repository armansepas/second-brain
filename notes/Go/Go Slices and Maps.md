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
aliases: [Go slices, Go maps, append, slices package, maps package, range over func]
tags: [go, golang, collections]
---

# Go Slices and Maps

> [!abstract] In one breath
> A **slice** is a growable view onto an array: a pointer, a length and a capacity. A **map** is a hash table from keys to values. The `slices` and `maps` packages give you sort, search, clone and iterate, so you rarely write those loops by hand.

## The story

`jobfeed` holds every job in a `map[string]Job` keyed by ID, returns lists as `[]Job`, and counts tags for "trending tags".
Two bugs hide here. Slicing a list and appending to it can overwrite the original. Writing to a map you forgot to `make` crashes the process.

## The picture

```mermaid
flowchart LR
  subgraph tags["tags := []string{go, backend, remote}"]
    TH["header<br/>ptr · len 3 · cap 3"]
  end
  subgraph first2["first2 := tags[:2]"]
    FH["header<br/>ptr · len 2 · cap 3"]
  end
  ARR["backing array<br/>[0] go · [1] backend · [2] remote"]
  TH --> ARR
  FH --> ARR
```
*Two slices, one array. `first2` has room (cap 3), so `append(first2, "OOPS")` writes into `tags[2]`.*[^1]

## How it works

### 1. Slices: make, append, len, cap
**Pattern**
```go
s := make([]T, 0, n)   // length 0, capacity n: room for n appends without reallocating
s = append(s, v)       // always assign the result: append may return a new array
len(s), cap(s)         // elements in use, room before the next reallocation
s[i:j]                 // a sub-slice sharing the same array (j exclusive)
```

**In jobfeed** (`internal/job/store.go`, `MemStore.List`)
```go
out := make([]Job, 0, len(s.jobs)) // we know the final size, so allocate once
for _, j := range s.jobs {         // range over a map: key, value (we skip the key)
	out = append(out, j)
}
```

### 2. The aliasing trap, observed
```go
tags := []string{"go", "backend", "remote"}
first2 := tags[:2]              // shares tags' array
first2[0] = "golang"            // tags is now [golang backend remote]
first2 = append(first2, "OOPS") // fits in cap 3 → overwrites tags[2]
// tags: [golang backend OOPS]

safe := slices.Clone(tags[:2])  // a new array
safe = append(safe, "ok")       // tags untouched
```
That's why `MemStore.Save` stores `slices.Clone(j.Tags)`: the caller can't change stored data later by editing its own slice.

### 3. Maps
**Pattern**
```go
m := make(map[K]V)       // or map[K]V{} ; a nil map can be read but not written
m[k] = v                 // insert or overwrite
v, ok := m[k]            // comma-ok: ok is false when k is missing (v is the zero value)
delete(m, k)             // no-op if missing
```

**In jobfeed:** counting tags for "trending tags".
```go
counts := map[string]int{}
for _, t := range []string{"go", "sql", "go"} {
	counts[t]++                     // a missing key reads as 0, so this just works
}
n, ok := counts["rust"]             // 0 false
```

### 4. The `slices` and `maps` packages
| Need | Call |
|---|---|
| sort with your own rule | `slices.SortFunc(jobs, func(a, b Job) int { ... })` (return <0, 0, >0) |
| sort plain values | `slices.Sort(tags)` |
| find | `slices.Contains(tags, "go")`, `slices.Index(tags, "go")` |
| copy | `slices.Clone(tags)`, `maps.Clone(counts)` |
| map keys, sorted | `slices.Sorted(maps.Keys(counts))` |
| compare | `slices.Equal(a, b)` |

**In jobfeed:** newest jobs first, ties broken by ID (map order is random, so sorting makes output stable).
```go
slices.SortFunc(out, func(a, b Job) int {
	if c := b.PostedAt.Compare(a.PostedAt); c != 0 { // b before a = descending
		return c
	}
	return strings.Compare(a.ID, b.ID)
})
```

### 5. Ranging over iterators
`maps.Keys` and `slices.Backward` return **iterator functions** (`iter.Seq`, `iter.Seq2`). `for range` accepts them directly, and functions like `slices.Sorted` consume them.[^2]
```go
keys := slices.Sorted(maps.Keys(counts))  // [go sql]
for i, t := range slices.Backward(keys) { // 1 sql, then 0 go
	fmt.Println(i, t)
}
```

## Gotchas

> [!warning] Writing to a nil map panics
> `var m map[string]int; m["x"] = 1` crashes with *"assignment to entry in nil map"* (real output). Reading a nil map is fine and returns zero values.[^3] Always `make` it, as `NewMemStore` does.

> [!warning] Map iteration order is random
> Don't rely on it for output or tests. Sort the keys or the result first.

> [!warning] Maps aren't safe for concurrent writes
> Two goroutines writing one map is a data race (`go run -race` reports it). Guard it with a mutex: [[Go Sync and Context]].

## Check yourself

> [!question]- Why must you write `s = append(s, v)` and not just `append(s, v)`?
> `append` may allocate a new, bigger array and return a slice pointing at it. The old `s` would still point at the old array.

> [!question]- `v, ok := m["rust"]` with no "rust" key. What are `v` and `ok`?
> `v` is the value type's zero value (`0` for `int`) and `ok` is `false`.

> [!question]- Why does `MemStore.Save` clone `j.Tags`?
> So the stored job doesn't share its backing array with the caller, who could otherwise change stored tags by editing their slice.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> Every snippet ran. The outputs shown (`[golang backend OOPS]`, `0 false`, `[go sql]`, `1 sql 0 go`, the nil-map panic message) are real. The race on a shared map was confirmed with `go run -race`.
> The "random map order" warning is standard Go behaviour, not quoted from the fetched pages.

## Related

[[Go Types and Structs]] · [[Go Generics]] · [[Go Sync and Context]] · [[_Programming Fundamentals|Programming Fundamentals]] · [[_JavaScript|JavaScript]] (arrays and `Map`, for comparison)

[^1]: [[src 2026-11-29 go docs]]: blog slices-intro ("A slice is a descriptor of an array segment")
[^2]: [[src 2026-11-29 go docs]]: blog range-functions; slices and maps package docs (Sorted, Keys, Backward)
[^3]: [[src 2026-11-29 go docs]]: blog maps ("A nil map behaves like an empty map when reading")

> [!lesson-nav] Go · 4 of 12
> [[Go Types and Structs|← Previous]] · [[_Go|Topic map]] · [[Go Methods and Interfaces|Next → Methods and Interfaces]]
