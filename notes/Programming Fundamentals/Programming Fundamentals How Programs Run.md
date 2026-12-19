---
type: concept
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [compiled vs interpreted, JIT, just-in-time compilation, bytecode]
tags: [programming-fundamentals, runtime, v8, python, go]
---

# Programming Fundamentals How Programs Run

> [!abstract] In one breath
> A CPU only runs machine code, so every program is translated somehow. It can be translated **ahead of time** (compiled, like Go), **step by step at run time** (interpreted bytecode, like CPython), or **both**: interpret first, then compile the hot parts with a **JIT**, like V8 running your TypeScript-turned-JavaScript.
> The choice explains startup time, peak speed, and why "the same function" can get faster, or suddenly slower, while it runs.

## The story

The job board imports 50,000 scraped postings every night, and one function runs for every posting: `salaryMidpoint(job)`.
You've seen it in three places. The **Go** scraper ships as one binary. The **Python** analytics script runs with `python3 stats.py`. The **Node** API runs `.ts` files directly.
Why does the Node version get faster after a few thousand calls? And why did one bad feed make it slower *and* wrong? To answer that, you need to know what each runtime does with your source code.

## The picture

```mermaid
flowchart LR
  subgraph aot["Go: ahead-of-time"]
    G1["main.go"] --> G2["go build<br/>(compiler)"] --> G3["machine code<br/>static binary"] --> CPU1["CPU"]
  end
  subgraph interp["CPython: bytecode interpreter"]
    P1["stats.py"] --> P2["compile to bytecode<br/>(cached in .pyc)"] --> P3["interpreter loop<br/>runs each bytecode"] --> CPU2["CPU"]
  end
  subgraph jit["V8: interpreter + JITs"]
    T1["api.ts"] --> T0["strip types → JS"] --> T2["Ignition bytecode<br/>+ feedback"] --> T3["Sparkplug<br/>(baseline JIT)"] --> T4["Maglev / TurboFan<br/>(optimizing JITs)"] --> CPU3["CPU"]
    T4 -. "assumption broken:<br/>deoptimize" .-> T2
  end
```
*Go pays the translation cost once, before you run. CPython pays a little on every instruction. V8 starts like an interpreter and compiles only what proves hot, using what it observed to speculate.*[^1][^2][^3]

## How it works

### 1. Compiled ahead of time (Go)
A **compiler** translates the whole program to machine code before it runs. Types are known, so the output is direct CPU instructions.
Go's linker "creates statically-linked binaries by default", so every binary carries the Go runtime (GC, scheduler) with it.[^3]

**Pattern:** source → compiler → executable → run
```bash
go build -o midpoint .   # translate once
./midpoint               # run machine code, no compiler needed on the server
```

**In the scraper:** `go-midpoint/main.go`, a stand-alone file so the binary is easy to inspect.
```go
func salaryMidpoint(r Range) float64 {
	return float64(r.SalaryMin+r.SalaryMax) / 2 // types fixed at compile time
}
```
`go tool objdump` shows the whole function is six instructions: `ADDQ`, `CVTSI2SDQ` (int to float), `MULSD` by the constant 0.5, and `RET`. The compiler even turned `/ 2` into `× 0.5`.

### 2. Interpreted bytecode (CPython)
CPython first compiles source to **bytecode** (a compact instruction list for a virtual machine, not for the CPU). Then a loop in the interpreter reads and executes one bytecode at a time.[^2]
That's why Python's glossary says the compiled/interpreted line "can be blurry". There *is* a compiler, but its output still needs the interpreter.[^2]

**In the analytics script** (`src/midpoint.py`):
```python
import dis
def salary_midpoint(job):
    return (job["salary_min"] + job["salary_max"]) / 2
dis.dis(salary_midpoint)   # print the bytecode CPython will interpret
```
```text
LOAD_FAST_BORROW   0 (job)
LOAD_CONST         0 ('salary_min')
BINARY_OP         26 ([])      # job["salary_min"]: the type is checked at run time
...
BINARY_OP          0 (+)       # "+" must work for ints, floats, strings… decided per call
LOAD_SMALL_INT     2
BINARY_OP         11 (/)
RETURN_VALUE
```
Each `BINARY_OP` is dispatched and type-checked on every call. That per-instruction overhead is the price of flexibility.

> [!info] CPython has a JIT now, but it's experimental (as of 2026-11)
> Python 3.14's official macOS and Windows binaries include an experimental JIT, "not recommended for production use", enabled with `PYTHON_JIT=1`. Python 3.15 reports a "7-8% geometric mean performance improvement" on x86-64 Linux.[^4]

### 3. Just-in-time compiled (V8, for JavaScript and TypeScript)
Node runs `.ts` by **erasing the types** first (see [[_TypeScript|TypeScript]]), so V8 only ever sees JavaScript. It then runs it in tiers:[^1]

| Tier | What it is | Trade-off |
|---|---|---|
| **Ignition** | the bytecode interpreter; every function starts here | starts instantly, collects **feedback** (object shapes, types) |
| **Sparkplug** | baseline JIT: one fast pass from bytecode to machine code | "almost instantaneously" compiled, no optimisation |
| **Maglev** | fast optimizing JIT | uses feedback to specialise, compiles quickly |
| **TurboFan** | top optimizing JIT | best peak speed, slowest to compile |

A **JIT** (just-in-time compiler) compiles while the program runs, so it can use what it has *observed*. V8 says the optimizing compilers produce "often speculative" machine code from that feedback.[^1]

**In the API:** `src/midpoint.ts` calls the function a million times with the same object shape.
```ts
export function salaryMidpoint(job: { salaryMin: number; salaryMax: number }): number {
  return (job.salaryMin + job.salaryMax) / 2  // same shape every call → stable feedback
}
```
```text
$ node --print-bytecode --print-bytecode-filter=salaryMidpoint src/midpoint.ts
GetNamedProperty a0, [0:"salaryMin"], FBV[2]   # FBV = a feedback slot: "what shapes did I see here?"
Star0
GetNamedProperty a0, [1:"salaryMax"], FBV[4]
Add r0, FBV[1]                                 # feedback records "always small integers"
DivSmi [2], FBV[0]
Return

$ node --trace-opt src/midpoint.ts
[marking … salaryMidpoint … for optimization to MAGLEV, … reason: hot and stable]
[completed compiling … salaryMidpoint … (target MAGLEV) …]
```

### 4. Deoptimization: when a guess turns out wrong
Speculative code guards its assumptions with cheap checks. When a check fails, V8 **deoptimizes**: it throws the optimized code away and continues in the interpreter.[^1]

**In the API** (`src/midpoint-deopt.ts`): a feed sends salaries as strings. TypeScript can't stop it, because the data comes from `JSON.parse` at run time.
```ts
const fromFeed = JSON.parse('{"salaryMin":"50000","salaryMax":"70000"}')
salaryMidpoint(fromFeed)   // "50000" + "70000" = "5000070000", / 2 → 2500035000
```
```text
[marking dependent code … <Code TURBOFAN_JS> (… salaryMidpoint) … for deoptimization,
 reason: dependent field representation changed]
```
The result is **wrong** (string concatenation), and the fast code was thrown away. The fix is to validate data where it enters the program, for example with [[_Zod|Zod]].

## Comparison

| | Ahead-of-time (Go) | Interpreter (CPython) | JIT (V8) |
|---|---|---|---|
| Startup | fast (already machine code) | fast | fast (interpreter first) |
| Peak speed | high, predictable | lowest | high once hot, can drop on deopt |
| Type errors found | at compile time | at run time | at run time (TS checks before, then erases) |
| Ship | one binary per OS/CPU | source + interpreter | source + Node |

> [!ai] Added context, not from a source
> "Compiled" and "interpreted" describe **implementations**, not languages. PyPy (*no topic yet*) runs Python with a JIT, and Go could in principle be interpreted. When someone says "Python is slow", they usually mean CPython's interpreter loop.

## Gotchas

> [!warning] Micro-benchmarks lie on a JIT
> The first thousand calls run in the interpreter, then the code is optimized, and a different input shape can deoptimize it. Warm up before you time anything, and benchmark with realistic data. See [[Programming Fundamentals Big-O and Complexity]] for what to measure instead.

> [!warning] TypeScript types don't exist at run time
> Node strips them before V8 sees the code. A `number` annotation doesn't check anything at run time, which is why the string salaries above got through.

## Check yourself

> [!question]- Why can a JIT sometimes beat an ahead-of-time compiler, and why can it suddenly get slower?
> It compiles with run-time feedback (actual shapes and types), so it can specialise. If the input changes, its guarded guess fails and it deoptimizes back to the interpreter.

> [!question]- Is CPython a compiler or an interpreter?
> Both. It compiles source to bytecode (cached in `.pyc`), then interprets the bytecode. The 3.14+ JIT is optional and experimental.

> [!question]- What does Go's binary contain besides your code?
> The Go runtime: garbage collector, goroutine scheduler and type information. It's statically linked by default.

> [!ai] Verified (2026-11-30, Node 26.13.1 / V8 14.6.202.34, TypeScript 7.0.2, Python 3.14.10, Go 1.27.4)
> `src/midpoint.ts` and `src/midpoint-deopt.ts` pass `tsc --strict`. The bytecode, the `--trace-opt` Maglev and TurboFan lines and the deopt reason are real output, shortened with `…`. The CPython `dis` listing is real 3.14.10 output (bytecode names change between versions). The Go instructions come from `go tool objdump` on a build with inlining off (`-gcflags=-l`).
> Tier names and roles come from the V8 blog. The "×0.5" observation is my reading of the disassembly.

## Related

[[Programming Fundamentals Memory, Stack and Heap]] · [[Programming Fundamentals Concurrency and Parallelism]] · [[TypeScript Overview]] · [[_Go|Go]] · [[_Python|Python]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: V8 blog, *Maglev* (tiers, feedback, deoptimization) and *Sparkplug*
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: Python glossary (bytecode, interpreted)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Go FAQ (statically-linked binaries)
[^4]: [[src 2026-11-30 programming-fundamentals docs]]: What's New in Python 3.14 (experimental JIT) and 3.15 (JIT upgrade)

> [!lesson-nav] Programming Fundamentals · 1 of 14
> [[_Programming Fundamentals|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Memory, Stack and Heap|Next → Memory, Stack and Heap]]
