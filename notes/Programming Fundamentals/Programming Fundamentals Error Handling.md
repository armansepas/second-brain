---
type: concept
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2028-11-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [error handling, exceptions, errors as values, fail fast, EAFP, LBYL, panic]
tags: [programming-fundamentals, errors, design]
---

# Programming Fundamentals Error Handling

> [!abstract] In one breath
> First sort failures into **expected** ones (bad input, a missing file, a timeout) and **bugs** (a broken invariant, an index out of range). Expected failures are part of the domain: return them as **values** (`Result`, Go's `error`) or throw specific exceptions that a boundary catches. Bugs should **fail fast and loud**.
> Languages differ in the mechanism (exceptions in JS and Python, error values in Go, `Result` plus `panic!` in Rust), but the split is the same.

## The story

The nightly import reads a CSV feed from a partner. Some rows are junk: `sixty` as a salary, a missing column, `salaryMin > salaryMax`.
Version one threw on the first bad row, and 49,999 good jobs never got imported. Version two wrapped everything in `try { … } catch {}`, so the import "succeeded" with half the jobs missing and nobody knew why.
What the board needs is all the good rows, a list of the bad ones with reasons, and a loud crash if the *code* is wrong.

## The picture

```mermaid
flowchart TD
  F{"Something went wrong.<br/>Is it expected?"}
  F -->|"yes: bad row, timeout, not found"| R["return it as a value<br/>(Result / error)<br/>or throw a specific error"]
  R --> H["handle where you can act:<br/>skip + report, retry, 4xx response"]
  F -->|"no: invariant broken, a bug"| X["throw / panic immediately<br/>(fail fast)"]
  X --> B["top-level boundary:<br/>log with context, 500, exit"]
```
*Expected failures are handled close to where you can do something about them. Bugs travel up to one boundary that logs them and stops.*[^1]

## How it works

### 1. Two kinds of failure
The Rust book draws the line explicitly: "recoverable and unrecoverable errors". A file that isn't found is recoverable: report it, maybe retry. "Unrecoverable errors are always symptoms of bugs, such as trying to access a location beyond the end of an array".[^1]
"Most languages don't distinguish between these two kinds of errors and handle both in the same way, using mechanisms such as exceptions."[^1] So you have to make the distinction yourself.

### 2. Strategy A: exceptions
Throwing unwinds the call stack until a `catch` handles it. The happy path stays clean, and errors can't be silently ignored, because an uncaught one crashes. But the function's signature doesn't show what it can throw.

**Pattern:** catch only where you can add context or recover, and keep the original as `cause`.
```ts
function loadFeedConfig(text: string): { url: string } {
  try { return JSON.parse(text) }
  catch (e) { throw new Error("feed config is not valid JSON", { cause: e }) } // add context, keep the original
}
// → "feed config is not valid JSON" ← SyntaxError
```
JavaScript specifics (`Error` subclasses, `cause`, `using`) are in [[JavaScript Error Handling]].

### 3. Strategy B: errors as values
The function **returns** failure as an ordinary value, and the caller must look at it. "Errors are values. Values can be programmed, and since errors are values, errors can be programmed" (Rob Pike).[^2]

**Pattern in TypeScript:** a discriminated union (see [[TypeScript Unions and Narrowing]]).
```ts
// src/result.ts
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }
export const ok = <T,>(value: T): Result<T, never> => ({ ok: true, value })
export const err = <E,>(error: E): Result<never, E> => ({ ok: false, error })
```

**In the import** (`src/import-feed.ts`):
```ts
export function parseRow(line: number, row: string): Result<ImportedJob, RowError> {
  const cols = row.split(",")
  if (cols.length !== 4) return err({ line, reason: `expected 4 columns, got ${cols.length}` })
  const [title, company, min, max] = cols.map((c) => c.trim()) as [string, string, string, string]
  const salaryMin = Number(min), salaryMax = Number(max)
  if (!Number.isInteger(salaryMin) || !Number.isInteger(salaryMax)) return err({ line, reason: "salary is not a number" })
  if (salaryMin > salaryMax) return err({ line, reason: "salaryMin > salaryMax" })
  return ok({ title, company, salaryMin, salaryMax })
}

for (const [i, row] of rows.entries()) {
  const r = parseRow(i + 1, row)
  if (r.ok) jobs.push(r.value)     // TypeScript only allows .value after checking r.ok
  else errors.push(r.error)        // collect, don't stop: the report is the product
}
// 5 rows → 2 jobs, errors on lines 2 ("salary is not a number"), 3 (min > max), 4 (2 columns)
```
[[_Zod|Zod]]'s `safeParse` is the same idea: it returns `{ success, data | error }` instead of throwing.

**Go contrast** (`go-errors/main.go`): every fallible call returns `(value, error)`, and wrapping with `%w` keeps the error testable.
```go
var ErrBadSalary = errors.New("salary is not a number")

func parseSalary(s string) (int, error) {
	n, err := strconv.Atoi(strings.TrimSpace(s))
	if err != nil {
		return 0, fmt.Errorf("parse %q: %w", s, ErrBadSalary) // add context, keep the identity
	}
	return n, nil
}
// parse " sixty ": salary is not a number   errors.Is(err, ErrBadSalary) == true
```
**Rust:** no exceptions. `Result<T, E>` for recoverable errors, plus `?` to return early on `Err`, and `panic!` for bugs.[^1] Rust has *no topic yet*.

### 4. Strategy C: fail fast on bugs
A broken invariant means the code itself is wrong. Continuing would corrupt data, so stop at once with a clear message.
```ts
export function assert(cond: unknown, msg: string): asserts cond {   // TS narrows after this call
  if (!cond) throw new Error(`invariant violated: ${msg}`)
}
assert(jobs.every((j) => j.salaryMin <= j.salaryMax), "parseRow filtered bad ranges")
```
Don't catch these deep in the code. Let one top-level boundary (the HTTP error middleware, the job runner) log them with context and return a 500 or exit. See [[Node Backend Error Handling]].

### 5. Check first, or try and catch? (LBYL vs EAFP)
Python's glossary names two styles. **LBYL** ("look before you leap") tests preconditions with `if`. **EAFP** ("easier to ask for forgiveness than permission") just tries and catches the exception.[^3]
EAFP avoids a real bug: with LBYL "in a multi-threaded environment … [there's] a race condition between “the looking” and “the leaping”", for example a key removed by another thread between the check and the read.[^3] The same applies to files, where checking `exists()` and then opening is a race.

## Comparison

| | Exceptions | Error values / Result |
|---|---|---|
| Happy path | clean, no checks | an `if` (or `?`) at each call |
| Visible in the signature | no (in JS, TS, Python) | yes |
| Forgetting to handle | crashes, which is loud | TS/Rust make you check; Go lets you discard `err` with `_` |
| Best for | truly exceptional or unexpected cases, bugs | expected, domain-level failures (validation, not found) |

> [!ai] Added context, not from a source
> A workable rule for the job board: **validation and lookups return values** (`Result`, `null`, Zod's `safeParse`), **infrastructure failures throw** (DB down, network error), and **bugs throw and are never caught locally**. Retries belong only around operations that are safe to repeat. See [[System Design Idempotency and Rate Limiting]].

## Gotchas

> [!warning] An empty `catch {}` turns a crash into silent data loss
> Version two of the import "worked" and lost half the jobs. Catch only what you can handle, and always log or return what you swallowed.

> [!warning] A `Result` you never check is just as bad
> In Go, `n, _ := strconv.Atoi(s)` discards the error and uses `0`. In TS, checking `r.value` without `r.ok` is a type error. Keep it that way, and don't silence it with `as`.

## Check yourself

> [!question]- A partner feed has a row with salary `sixty`. Exception or value?
> A value: bad rows are expected in scraped data, and the import should collect them and keep going.

> [!question]- `parseRow` returned a job with `salaryMin > salaryMax`. What now?
> That's a bug in `parseRow` (an invariant it should guarantee). Fail fast with an assertion and fix the code. Don't catch and continue.

> [!question]- Why is "check the file exists, then open it" worse than "open it and handle failure"?
> Between the check and the open, the file can change (a race). The open can still fail, so you need the error handling anyway.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2, Go 1.27.4)
> `src/result.ts`, `src/import-feed.ts` and `src/demo-errors.ts` pass `tsc --strict`, and the outputs in the comments are real. The loop above uses `rows.entries()` where the real `importFeed` uses `forEach`, with the same logic. `node:test` checks that `parseRow` returns `ok: false` with the right reason and that `importFeed` counts errors. `go-errors/main.go` ran and printed `true` for `errors.Is`. The Rust facts are from the Rust book only, and no Rust code was compiled.

## Related

[[JavaScript Error Handling]] · [[Go Errors]] · [[Node Backend Error Handling]] · [[Zod Basics]] · [[TypeScript Unions and Narrowing]] · [[Programming Fundamentals Testing Basics]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: *The Rust Programming Language*, ch. 9 *Error Handling* and 9.2
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: Go blog, *Errors are values* (Rob Pike, 2015)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Python glossary (EAFP, LBYL)

> [!lesson-nav] Programming Fundamentals · 12 of 14
> [[Programming Fundamentals SOLID and Clean Code|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Concurrency and Parallelism|Next → Concurrency and Parallelism]]
