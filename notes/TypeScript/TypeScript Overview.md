---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-11-29
updated: 2026-12-16
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [what is TypeScript, tsc, TypeScript 7]
tags: [enriched, typescript, language]
---

# TypeScript Overview

> [!abstract] In one breath
> TypeScript is JavaScript with a type system on top: `tsc` checks your code for type errors before it runs, then the types are **erased** and plain JavaScript runs. The stable version is **TypeScript 7.0.2** (checked 2026-12-16), a native rewrite of the compiler in Go that is about 10x faster.

For the stable compiler, the 7.1 preview and an upgrade experiment, open [[TypeScript What Is New]].

## The story

You're building **the job board** (see [[_Job Board|Job Board]]): candidates browse jobs, employers post them.
A `Job` comes from the database, the API, a scraped CSV and the "post a job" form. In plain JavaScript, a typo like `job.salaryMn` or a salary sent as `"fifty"` only shows up when a page breaks.
TypeScript describes the shape of a `Job` once, and the editor flags every place that uses it wrongly, while you type.

## The picture

```mermaid
flowchart TB
  TS["job.ts<br/>(JavaScript + types)"] --> TSC{"tsc<br/>type-check"}
  TSC -->|"errors"| ED["Red squiggles<br/>in editor and CI"]
  TSC -->|"types erased"| JS["job.js<br/>(plain JavaScript)"]
  JS --> RUN["Node or the browser<br/>runs it"]
  RUN -.->|"no types left here"| EDGE["Outside data still<br/>needs a runtime check"]
```
*Types exist only before the code runs. At runtime there is nothing left to check outside data against.*[^1]

## How it works

### 1. Types are checked, then erased
A **type annotation** (`: Job`) tells the checker what a value should be. The checker reports mismatches, then removes every annotation from the output.[^1]

**Pattern**
```ts
function salaryLabel(job: Job): string {   // parameter and return type annotations
  return `${job.salaryMin / 1000}k-${job.salaryMax / 1000}k`
}
```

**In the job board** (`apps/web/src/jobs/salary.ts`): a wrong call is caught before it runs.
```ts
salaryLabel({ title: "QA", salaryMin: "50k", salaryMax: 60000 })
// error TS2322: Type 'string' is not assignable to type 'number'.   (real tsc 7.0.2 output)
```

### 2. Structural typing: shape, not name
TypeScript compares **shapes**. Any object with the right properties fits, whatever it's called or wherever it came from.[^2]
```ts
type Job = { title: string; salaryMin: number; salaryMax: number }
const scraped = { title: "Data Engineer", salaryMin: 70000, salaryMax: 90000, source: "fake-jobs" }
salaryLabel(scraped)   // ✅ "70k-90k": the extra `source` field is fine for a variable
```
A name is only a label: two types with the same shape are the same type.

### 3. Erasure means outside data is unchecked
`JSON.parse` returns `any` (its built-in type), and `any` switches type-checking off.[^3] An annotation on it is a promise nobody checks.
```ts
const fromApi: Job = JSON.parse('{"title":"QA","salaryMin":"fifty","salaryMax":60000}')
typeof fromApi.salaryMin   // "string", even though the type says number
salaryLabel(fromApi)       // "NaNk-60k"   (real output)
```
That's why the job board validates data at the edges with [[_Zod|Zod]], and uses TypeScript for everything inside.

### 4. TypeScript 7 release timeline

| Version | Date | What changed |
|---|---|---|
| **7.0** | 2026-07-08 | compiler ported to **Go**, typically **8–12x faster** full builds, multithreaded, same type-checking as 6.0[^4] |
| 6.0 | 2026-03-23 | "transition release": new defaults and deprecations to prepare for 7.0[^5] |
| 7.1 | RC 2026-12-04 | [[TypeScript What Is New]] covers the preview API and `es2026` target.[^dec16] |

What you'll notice moving to 7.0:
- **New defaults** (from 6.0): `strict` is on, `module` is `esnext`, `types` is `[]`, `rootDir` is `./`. See [[TypeScript tsconfig and Strict Options]].[^4]
- **Old options are hard errors**: `target: es5`, `baseUrl`, `moduleResolution: node`, `module: amd/umd/systemjs`.[^4]
- **Tool compatibility** · 7.0 shipped without the new programmatic API. Check each integration against its supported compiler versions before migrating.[^4]
- New CLI flags: `--checkers` (type-checker workers, default 4), `--builders` (parallel project builds) and `--singleThreaded`.[^4]

**Install** (the package name didn't change):
```bash
npm install -D typescript   # 7.0.2 today; gives you `npx tsc`
```

> [!ai] Added context, not from a source
> In practice, frameworks like Vite and Next.js strip types with their own fast compiler (esbuild, SWC) and never run `tsc` while serving. `tsc --noEmit` is then just the **checker**, run in the editor and in CI. Node.js can also run `.ts` files directly by stripping types (see [[TypeScript Modules]]). Vite has *no topic yet*. See Next.js and [[_Node Backend|Node Backend]].

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| code lives longer than a weekend, or more than one person touches it | a one-off script you'll run once |
| data shapes are shared across files (the job board's `Job`) | you need to trust outside data: that's a runtime check ([[_Zod\|Zod]]) |

## Gotchas

> [!warning] Types don't validate data
> `const job: Job = await res.json()` compiles and checks nothing. Parse outside data with a schema, then let inference carry the type.

> [!warning] Editor plugins and 7.0
> If your project uses Vue, Svelte, Astro or MDX, stay on TypeScript 6.0 for the editor for now. Their language tools need the compiler API that 7.0 doesn't have.[^4]

## Separate the checker from the program

A recruiter sends a job with an unexpected salary field. A type describes what callers may rely on. Erasure removes the annotation before JavaScript runs.[^dec16]

#level/mid Assign a wider object to a narrower view and inspect its keys. A structural check compares required members. It does not copy, validate or remove the others.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Compare the two objects at runtime.
const internal = { id: "j1", salary: 90 };
const view: { id: string } = internal;
const published = { id: view.id };
console.log(Object.keys(view).join(","), Object.keys(published).join(","));
```

**Result** · The view still has both keys. Only the newly constructed object omits salary.[^dec16]

#level/senior An API returning an internal record through a public return annotation can still disclose internal fields. Construct an explicit public object at the boundary. Separate the build decision to emit JavaScript from the CI decision to accept a change.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `id,salary id`.

Continue with [[TypeScript Types and Interfaces]].

## Check yourself

> [!question]- What does `tsc` leave in the output JavaScript?
> No types. Annotations, interfaces and type aliases are all erased, so nothing is checked at runtime.

> [!question]- Why does an object with an extra `source` field fit a `Job` parameter?
> TypeScript is structurally typed: it only checks that the required properties exist with the right types.

> [!question]- What's the big change in TypeScript 7.0, and what's the catch?
> The compiler is a native Go port, about 10x faster with the same checking. The catch: there's no programmatic API until 7.1, so some tools still need 6.0.

> [!ai] Verified (2026-11-29, typescript 7.0.2, Node 24.22)
> `salaryLabel` and the scraped-row call type-check under `strict`. The TS2322 error and the `"NaNk-60k"` runtime output are real (`tsc` then `node`). `tsc --help --all` lists `--checkers`, `--builders` and `--singleThreaded`.

## History

- 2026-11-29 · The original comparison used 7.1 beta, released 2026-10-20.[^6]

## Related

[[TypeScript Types and Interfaces]] · [[TypeScript tsconfig and Strict Options]] · [[Zod Overview]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 typescript docs]]: handbook Basics; Everyday Types (Type Assertions: "removed at compile-time")
[^2]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Interfaces: "structurally typed")
[^3]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (`any`)
[^4]: [[src 2026-11-29 typescript docs]]: Announcing TypeScript 7.0 (2026-07-08)
[^5]: [[src 2026-11-29 typescript docs]]: release notes 6.0 (Breaking Changes and Deprecations)
[^6]: [[src 2026-11-29 typescript docs]]: Announcing TypeScript 7.1 Beta (2026-10-20)

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 1 of 30
> [[_TypeScript|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Types and Interfaces|Next → Types and Interfaces]]
