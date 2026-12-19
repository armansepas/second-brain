---
type: map
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-11-29
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: [TypeScript, TypeScript map, TS]
tags: [typescript, enriched, language, map]
---

# TypeScript

> [!abstract] Build a Job Board client you can trust
> Start with a single job card. Add a search API, handle malformed data and publish a reusable package. The 27 lessons feed into an analytics scenario, a capstone and [[_TypeScript Interview|144 interview questions]].

## What’s new

[[TypeScript What Is New]] tracks the stable 7.0.2 compiler and the 7.1.1 release candidate separately. Start with the stable compiler for the exercises. The tracker includes a comparison you can run before changing the project target.[^2]

## Learn in three passes

Start at the first task you cannot complete without looking at the answer. Use the numbered lessons below when you need more context.

### Junior · Predict what reaches the screen

1. If object references or missing values feel unfamiliar, start with [[JavaScript Values and Types]] and [[JavaScript Operators and Destructuring]].
2. Read [[TypeScript Overview#Separate the checker from the program]], [[TypeScript Types and Interfaces#Read access and shared ownership]] and [[TypeScript Inference and Literal Types]]. Predict which properties are still visible when an internal job is assigned to a public view.
3. Add [[TypeScript Unions and Narrowing#Preserve zero and exhaust the alternatives]]. Try an omitted salary, a zero salary and a positive salary.

**Ready for mid** when you can build a public job card without leaking internal fields, preserve zero and explain which checks disappear at runtime. Try Q1–3 in [[TypeScript Interview - Modeling Job Data]] and [[TypeScript Interview - Narrowing and Trust]].

### Mid · Build a client that rejects bad data

1. Review [[JavaScript Fetch and Cancellation]] and [[JavaScript Error Handling]]. Start with a successful response containing a numeric title. Use [[TypeScript Unknown Input and Validation]] and [[TypeScript Assertion Functions]] to decide which failures should stop the request.
2. Preserve the type of each returned field using [[TypeScript Generics#Keep keys tied to values]]. Derive public event shapes with [[TypeScript Utility Types#Preserve each variant in a public DTO]].
3. Open [[TypeScript Scenario - Type-Safe Analytics Events#The situation]]. Design a tracking call before comparing it with the solution.

**Ready for senior** when the wrong event payload fails at compile time, malformed network data fails at runtime and you can demonstrate both failures independently. Try Q4–6 in [[TypeScript Interview - Generic API Design]] and [[TypeScript Interview - Deriving Types]].

### Senior · Protect consumers through a refactor

1. Read [[TypeScript Compatibility and Variance]] and [[TypeScript Type Tests]]. Attempt to register a salary-only renderer for every job. Then widen the status constraint in the negative test and explain the failure.
2. Package the client with [[TypeScript Package Exports]] and [[TypeScript Project References]]. Test a clean consumer, then try importing a private subpath. Compare with [[JavaScript Modules]].
3. Build [[TypeScript Capstone - Job Board Domain and API Client#The project|the domain and API client]] before opening its solution. Defend your choices for patch semantics, public exports and runtime validation.

**Ready to defend the design** when you can distinguish an incompatible declaration, a missing runtime export and a malformed response using evidence from three separate tests. Try Q7–12 in [[TypeScript Interview - Inference Contracts]], [[TypeScript Interview - Modules and Packages]] and [[TypeScript Interview - Compiler and Builds]].

## Run the examples

For each new single-file exercise, use a fresh directory outside the Job Board. Save the snippet as `job.ts`. Use the commands below with the pinned compiler. Multi-file examples include their own file paths and configuration. Install the same compiler in the project root and use `npx tsc` for those commands. Each fixture is independent.[^2]

```sh
# Install once in this scratch directory.
npm install --save-dev --save-exact typescript@7.0.2
# Run only the emitted file from a successful build.
npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --target es2022 --module nodenext --outDir dist job.ts && node dist/job.js
```

> [!ai] Verified on 2026-12-16
> Ran the 27 new lesson exercises with TypeScript 7.0.2 and Node 24.22.3. The older scenario and capstone retain their original verification notes and package versions.

## The journey

```mermaid
flowchart TD
  A["TypeScript Overview"] --> B["TypeScript Types and Interfaces"]
  B --> C["TypeScript Unions and Narrowing"]
  C --> D["TypeScript Unknown Input and Validation"]
  C --> E["TypeScript Functions and Overloads"]
  E --> F["TypeScript Generics"]
  F --> G["TypeScript Mapped and Conditional Types"]
  G --> H["TypeScript Scenario - Type-Safe Analytics Events"]
  D --> H
  E --> I["TypeScript Classes and Mixins"]
  I --> J["TypeScript Modules"]
  J --> K["TypeScript Package Exports"]
  K --> L["TypeScript Project References"]
  F --> M["TypeScript Type Tests"]
  H --> N["TypeScript Capstone - Job Board Domain and API Client"]
  L --> N
  M --> N
  class A,B,C,D,E,F,G,H,I,J,K,L,M,N internal-link
```
*Follow the arrows to combine input checks, reusable types and packaging in the same client.*[^1]

## Reading order

### Model and narrow data

| # | Lesson | Job Board exercise |
|---|---|---|
| 1 | [[TypeScript Overview]] | Separate the checker from the program |
| 2 | [[TypeScript Types and Interfaces]] | Read access and shared ownership |
| 3 | [[TypeScript Inference and Literal Types]] | Preserve the intended result type |
| 4 | [[TypeScript Unions and Narrowing]] | Preserve zero and exhaust the alternatives |
| 5 | [[TypeScript Unknown Input and Validation]] | Decode a job before rendering |
| 6 | [[TypeScript Assertion Functions]] | Require a usable identifier |

### Design callable APIs

| # | Lesson | Job Board exercise |
|---|---|---|
| 7 | [[TypeScript Functions and Overloads]] | Connect call shapes to results |
| 8 | [[TypeScript Tuples and Rest Parameters]] | Keep each argument in its position |
| 9 | [[TypeScript Generics]] | Keep keys tied to values |
| 10 | [[TypeScript Compatibility and Variance]] | Check the direction of a callback |

### Derive and test contracts

| # | Lesson | Job Board exercise |
|---|---|---|
| 11 | [[TypeScript satisfies and as const]] | Check completeness without losing details |
| 12 | [[TypeScript Utility Types]] | Preserve each variant in a public DTO |
| 13 | [[TypeScript Mapped and Conditional Types]] | Choose distribution deliberately |
| 14 | [[TypeScript Template Literal Types]] | Generate events from field names |
| 15 | [[TypeScript Recursive Types]] | Stop at the domain boundary |
| 16 | [[TypeScript Type Tests]] | Test both sides of the contract |

### Work with runtime syntax

| # | Lesson | Job Board exercise |
|---|---|---|
| 17 | [[TypeScript Classes and Mixins]] | Compose a saved job |
| 18 | [[TypeScript Decorators]] | Wrap a method without losing its receiver |
| 19 | [[TypeScript Enums and Namespaces]] | Choose a runtime representation |
| 20 | [[TypeScript JSX and Component Props]] | Separate prop checks from rendering |

### Build and distribute packages

| # | Lesson | Job Board exercise |
|---|---|---|
| 21 | [[TypeScript Modules]] | Trace an import into emitted JavaScript |
| 22 | [[TypeScript tsconfig and Strict Options]] | Model absent keys and missing lookups |
| 23 | [[TypeScript Declaration Files]] | Describe an existing JavaScript module |
| 24 | [[TypeScript Module Augmentation]] | Keep runtime patches and types together |
| 25 | [[TypeScript Migrating JavaScript with JSDoc]] | Check a JavaScript helper in place |
| 26 | [[TypeScript Package Exports]] | Test the installed consumer |
| 27 | [[TypeScript Project References]] | Build a dependency before its consumer |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Interview | [[_TypeScript Interview\|TypeScript interviews]] | 144 questions in 12 sets, easy through expert |
| Scenario | [[TypeScript Scenario - Type-Safe Analytics Events]] | Typing ~40 analytics events from one EventMap: a generic track() with keyof and indexed access, a mapped-type AnyEvent discriminated union with exhaustive narrowing, and a Zod schema catalog typed against the map (annotation vs satisfies) |
| Capstone | [[TypeScript Capstone - Job Board Domain and API Client]] | Building the job board's shared packages/validators in 10 story chapters: as const lists, the entities, utility-type DTOs with StrictOmit, an Application discriminated union with assertNever, Result<T, E>, legal status moves, Serialized<T>, a schema-checked API client, and a no-build Node/bundler tsconfig |

## Used by

- [[_Zod|Zod]]: schemas infer TypeScript types (`z.infer`); Zod needs `strict` mode
- [[_TanStack Form|TanStack Form]]: form values are inferred from `defaultValues` (see [[TanStack Form Overview]])

## Related topics

[[_JavaScript|JavaScript]] · [[_React|React]] · [[_Node Backend|Node Backend]] · [[_Code Quality|Code Quality]] · [[_Job Board|Job Board]]

## Coverage

- 2026-12-16 · Extended 10 lessons and added 17. [[TypeScript What Is New]] records the 7.0.2 stable baseline and the preview experiment. [[_TypeScript Interview]] has 36 questions per tier.
- The focus is application and package engineering. The preview API is introduced through snapshots. A full compiler plugin implementation and an exhaustive compiler-option reference are outside this track.

## History

- 2026-11-29 · The original 10 lessons used 7.0.2 and described 7.1 beta. [[src 2026-11-29 typescript docs]]

[^1]: [[src 2026-12-16 typescript language and compiler]]
[^2]: [[src 2026-12-16 typescript projects and releases]]

> [!lesson-nav] TypeScript
> [[JavaScript Interview - Recursive Algorithms|← Previous]] · [[index|All topics]] · [[TypeScript Overview|Next → Overview]]
