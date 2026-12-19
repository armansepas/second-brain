---
type: capstone
status: draft
sources: ["[[src 2026-11-29 typescript docs]]", "[[src 2026-11-29 zod docs]]"]
topics: ["[[_TypeScript|TypeScript]]"]
uses: ["[[_Zod|Zod]]", "[[_Node Backend|Node Backend]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [TypeScript job board capstone, Job board domain types, Typed API client, Result type]
tags: [capstone, typescript, job-board]
---

# TypeScript Capstone - Job Board Domain and API Client

> [!abstract] What we're building
> The typed core of the job board: `packages/validators`, the one package every app imports for the domain model, the application lifecycle and a safe API client.
> It puts the whole topic together: `as const` lists, interfaces, utility types, a discriminated union with an exhaustive `switch`, a generic `Result<T, E>`, mapped and conditional types, and a `tsconfig` that lets Node and bundlers both use the same `.ts` files.

## The project

- **Who it's for:** the job board's own developers (see [[_Job Board|Job Board]]). `apps/web` and `apps/api` both import from `@job-board/validators`, so a field renamed here shows up as a compile error everywhere it's used.
- **What it does:** names every entity once (`Job`, `Application`…), derives the shapes each screen needs, moves an application through `submitted → reviewing → rejected | offer` with only legal moves, and calls the API through a client that never throws and never trusts JSON.
- **Stack:** TypeScript 7.0.2, Node.js 24.22 (runs the `.ts` files and the tests directly), Zod 4.6.7 for the stub schemas in the tests only (as of 2026-11).

| Feature | Concept it uses | Learn it in |
|---|---|---|
| One list per fixed choice, its type derived from it | `as const`, `(typeof X)[number]` | [[TypeScript satisfies and as const]] |
| The shared entities | `interface`, `readonly`, optional properties, `extends` | [[TypeScript Types and Interfaces]] |
| `companyId` may be missing, never `undefined` | `exactOptionalPropertyTypes` | [[TypeScript tsconfig and Strict Options]] |
| "Post a job", "edit a job", "job card" shapes | `Omit`, `Partial`, `Pick`, a checked `StrictOmit` | [[TypeScript Utility Types]] |
| Each status carries its own data | discriminated union, `Extract` | [[TypeScript Unions and Narrowing]] |
| A new status breaks every forgotten `switch` | `never`, `assertNever` | [[TypeScript Unions and Narrowing]] |
| Failures in the type, not in a `throw` | generic `Result<T, E>`, `never` | [[TypeScript Generics]] |
| Only legal status moves | `as const satisfies Record<…>`, widening on purpose | [[TypeScript satisfies and as const]] · [[TypeScript Inference and Literal Types]] |
| The JSON shape of any type | conditional types, `infer`, distribution, mapped types | [[TypeScript Mapped and Conditional Types]] |
| A client that checks responses | `unknown`, a structural `Schema<T>`, inference from an argument | [[TypeScript Generics]] · [[TypeScript Overview]] |
| One schema per endpoint, or it won't compile | a mapped type over an interface, `ReturnType` | [[TypeScript Mapped and Conditional Types]] · [[TypeScript Utility Types]] |
| The same files run in Node and in a bundler | `module: nodenext`, `allowImportingTsExtensions`, `erasableSyntaxOnly`, `import type` | [[TypeScript Modules]] |

## The finished shape

```mermaid
flowchart LR
  C["constants.ts<br/>as const lists, literal unions"] --> D["domain.ts<br/>User, Company, Job, Tag, SavedJob"]
  C --> A["application.ts<br/>Application union, transition()"]
  N["assert-never.ts"] --> A
  N --> AC
  R["result.ts<br/>Result, ok, err"] --> A
  R --> AC["api-client.ts<br/>Schema, ApiError, request()"]
  D --> DTO["dto.ts<br/>NewJob, JobCard, Serialized"]
  A --> DTO
  DTO --> API["job-board-api.ts<br/>listJobs, getApplication, apply"]
  AC --> API
  ZOD["Zod slice<br/>(real schemas)"] -.->|"fits Schema"| API
  API --> IDX["index.ts"]
  IDX --> WEB["apps/web"]
  IDX --> SRV["apps/api"]
```
*Arrows are imports. Nothing in the package imports Zod: any object with a matching `safeParse` fits, because TypeScript compares shapes, not names.*[^11]

```text
job-board/
├─ packages/
│  ├─ config/
│  │  └─ tsconfig.base.json      # strict base, from the tsconfig lesson (not changed here)
│  └─ validators/                # @job-board/validators: this slice
│     ├─ package.json            # name, "type": "module", exports → src/index.ts, scripts
│     ├─ tsconfig.json           # extends the base; nodenext + .ts imports + noEmit
│     └─ src/
│        ├─ constants.ts         # ROLES, SENIORITIES, … as const, and their types
│        ├─ domain.ts            # User, Company, Tag, Job, SavedJob, JobWithCompany
│        ├─ assert-never.ts      # exhaustiveness helper
│        ├─ result.ts            # Result<T, E>, ok, err
│        ├─ application.ts       # the Application union, statusLabel, NEXT_STATUSES, transition
│        ├─ dto.ts               # NewJob, JobPatch, JobCard, NewApplication, JobSearch, Paginated, Serialized
│        ├─ api-client.ts        # Schema<T>, ApiError, createApiClient, describeApiError
│        ├─ job-board-api.ts     # the three endpoints, typed by a schema map
│        ├─ index.ts             # the public surface
│        ├─ type-tests.ts        # compile-time tests (tsc only)
│        ├─ application.test.ts  # runtime tests: the lifecycle
│        └─ job-board-api.test.ts  # runtime tests: the client, with Zod stub schemas
└─ apps/
   ├─ web/                       # owned by the Next.js slice: imports the package
   └─ api/                       # owned by the Hono slice: imports the package
```

| File | Its job | Why it lives there |
|---|---|---|
| `packages/validators/package.json` | names the package and points `exports` at `src/index.ts` | apps import `@job-board/validators`, never a deep path |
| `packages/validators/tsconfig.json` | the package's environment: Node runs it, nothing builds it | "A single tsconfig.json can only represent a single environment"[^9] |
| `src/constants.ts` | runtime lists and the literal unions derived from them | values, not just types: dropdowns and Zod's `z.enum` need the lists at runtime |
| `src/domain.ts` | the entities from the Job Board spec | type-only, imported by everything else |
| `src/assert-never.ts` | the exhaustiveness helper | used by both `application.ts` and `api-client.ts`, so it can't live in either |
| `src/result.ts` | the `Result` type and its two constructors | generic, knows nothing about jobs |
| `src/application.ts` | the lifecycle: states, labels, legal moves | the one place that knows what each status means |
| `src/dto.ts` | shapes derived from the entities | derived types next to each other, so a change to `Job` is reviewed in one diff |
| `src/api-client.ts` | HTTP, JSON and checking, for any endpoint | generic, so the endpoint file stays three lines per endpoint |
| `src/job-board-api.ts` | the job board's endpoints and their schema map | the only file that knows URLs |
| `src/index.ts` | re-exports the public surface | apps see one module; internal files can move |
| `src/type-tests.ts` | asserts derived types and expected errors | type mistakes fail `tsc`, before any test runs |
| `src/*.test.ts` | runtime tests with `node --test` | next to the code they test, run without a build step |

## The build, as a story

Each chapter goes: **we want → first idea → why it breaks → so instead → the file → now we have**.

### Chapter 1: One list per fixed choice

- **We want:** `Seniority`, `JobStatus`, `ApplicationStatus` as exact literal unions, *and* the same values at runtime for dropdowns and for Zod's `z.enum`.
- **First idea:** write `type Seniority = "junior" | "mid" | "senior" | "lead"`, and next to it `const SENIORITIES = ["junior", "mid", "senior", "lead"]`.
- **Why it breaks:** two lists drift. Someone adds `"principal"` to the array for the dropdown, and the type never hears about it. Deriving the type from a plain array doesn't help: `(typeof LIST)[number]` is just `string`, because array elements widen.[^1]
- **So instead:** one `as const` list per choice. It keeps every literal and makes the array a `readonly` tuple, so `(typeof X)[number]` is the exact union.[^1]

**Pattern**
```ts
export const THINGS = ["a", "b"] as const   // readonly ["a", "b"], no widening
export type Thing = (typeof THINGS)[number]  // "a" | "b": the type of any element
```

**Create `packages/validators/src/constants.ts`:** values with their types, because the apps need both.
```ts
export const SENIORITIES = ["junior", "mid", "senior", "lead"] as const
export type Seniority = (typeof SENIORITIES)[number]

export const APPLICATION_STATUSES = ["submitted", "reviewing", "rejected", "offer"] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

// Added by this slice: the Job Board spec names `currency` but not its values.
export const CURRENCIES = ["EUR", "USD", "GBP"] as const
export type Currency = (typeof CURRENCIES)[number]
```

**Now we have:** one edit per new value. A typo is caught where it's used (real `tsc` 7.0.2 output):
```text
const s: Seniority = "principal"
→ TS2322: Type '"principal"' is not assignable to type '"junior" | "lead" | "mid" | "senior"'.
```

### Chapter 2: The shared entities

- **We want:** `User`, `Company`, `Tag`, `Job` and `SavedJob` with the spec's exact field names, typed once.
- **First idea:** let each app declare what it needs, `{ title: string; salaryMin: number }` inline.
- **Why it breaks:** the web app's `Job` and the API's `Job` become two shapes that happen to agree today. Add `currency` and nothing tells you which copies missed it.
- **So instead:** one `interface` per entity in `domain.ts`. Ids are `readonly`, and the fixed choices use the unions from Chapter 1.[^2]
  - The handbook's heuristic is "use `interface` until you need to use features from `type`", and `extends` can be faster for the compiler than `&`.[^2]
  - `companyId?: string` on `User`: with `exactOptionalPropertyTypes` on (it's in the shared base), `?` means "may be missing", not "may be `undefined`".[^3]

**Create `packages/validators/src/domain.ts`** (trimmed; full file below):
```ts
export interface User {
  readonly id: string // ids never change after creation
  email: string
  name: string
  role: Role
  companyId?: string // only employers have one; may be missing, never `undefined`
}

export interface Job {
  readonly id: string
  seniority: Seniority // only the four literals from SENIORITIES
  currency: Currency
  tags: string[] // tag names; the db slice owns the Tag rows and the join table
  postedAt: Date
  status: JobStatus
  embedding: number[] | null // vector for "similar jobs"; null until the AI slice computes it
  // …companyId, title, description, location, remote, salaryMin, salaryMax
}
```

**Now we have:** the spec's vocabulary as types. Two choices this slice made, and says so: `tags` holds tag names (the db slice owns `Tag` rows), and `embedding` is `null` until computed. The strict optional rule is real:
```text
const u: User = { id: "u1", email: "a@b.c", name: "A", role: "candidate", companyId: undefined }
→ TS2375: Type '…' is not assignable to type 'User' with 'exactOptionalPropertyTypes: true'.
```

### Chapter 3: A shape for each screen

- **We want:** the "post a job" body, the "edit a job" body, and the card on the job list.
- **First idea:** copy `Job` three times and delete fields by hand.
- **Why it breaks:** copies drift, the same way as Chapter 2. Deriving with the built-in `Omit` is better, but `Omit` accepts *any* key: `Omit<Job, "postedat">` removes nothing and compiles.[^4]
- **So instead:** derive every shape from `Job`, through a `StrictOmit` whose keys must exist (`K extends keyof T`, a constraint from [[TypeScript Generics]]).[^4][^6]

**Pattern**
```ts
type StrictOmit<T, K extends keyof T> = Omit<T, K>   // same result, checked keys
```

**Create `packages/validators/src/dto.ts`** (the first half; `Serialized` comes in Chapter 7):
```ts
// "Post a job": the server sets id, postedAt and status; the AI slice sets embedding.
export type NewJob = StrictOmit<Job, "id" | "postedAt" | "status" | "embedding">

// "Edit a job": any subset of NewJob, but a job can't move to another company.
export type JobPatch = Partial<StrictOmit<NewJob, "companyId">>

// What the list page shows for one job.
export type JobCard = Pick<
  Job,
  "id" | "title" | "location" | "remote" | "seniority" | "salaryMin" | "salaryMax" | "currency" | "postedAt"
> & { companyName: string }

// Query for the job list. Every filter may be missing (Partial), none may be `undefined`.
export type JobSearch = Partial<Pick<Job, "remote" | "seniority">> & { q?: string; page?: number }
```

**Now we have:** shapes that follow `Job`. Both mistakes are caught (real output):
```text
type Typo = StrictOmit<Job, "postedat">
→ TS2344: Type '"postedat"' does not satisfy the constraint 'keyof Job'.
const movesCompany: JobPatch = { companyId: "c2" }
→ TS2353: Object literal may only specify known properties, and 'companyId' does not exist in type 'Partial<StrictOmit<NewJob, "companyId">>'.
```

### Chapter 4: The application lifecycle

- **We want:** an `Application` that is `submitted`, `reviewing` (by someone), `rejected` (with a reason) or an `offer` (with a salary).
- **First idea:** one interface with `status: ApplicationStatus` and `reviewer?`, `reason?`, `salary?` all optional.
- **Why it breaks:** `app.salary` on a rejected application compiles, and so does an offer with no salary. The type can't say "this field exists in that state".
- **So instead:** a **discriminated union**: one interface per state, each with its own `status` literal. Checking `status` narrows to exactly one member.[^5] The per-state fields (`reviewer`, `reason`, `salary`, `currency`) are added by this slice.

```mermaid
stateDiagram-v2
  [*] --> submitted: apply
  submitted --> reviewing: reviewer
  reviewing --> rejected: reason
  reviewing --> offer: salary and currency
  rejected --> [*]
  offer --> [*]
```
*Each state is one member of the union. Each arrow is one member of `Transition` (Chapter 6), carrying the data its target state needs.*[^5]

**Pattern**
```ts
type Shape = { kind: "circle"; radius: number } | { kind: "square"; side: number }
// switch (s.kind) { case "circle": s.radius … }   each case sees one member
```

**Create `packages/validators/src/application.ts`** (the first half):
```ts
export interface ReviewingApplication extends ApplicationBase {
  status: "reviewing" // the discriminant: a literal, different in every member
  reviewer: string
}
// …SubmittedApplication, RejectedApplication, OfferApplication the same way

export type Application =
  | SubmittedApplication
  | ReviewingApplication
  | RejectedApplication
  | OfferApplication

// Pick one member by its status: ApplicationIn<"offer"> is OfferApplication.
export type ApplicationIn<S extends ApplicationStatus> = Extract<Application, { status: S }>

export function statusLabel(app: Application): string {
  switch (app.status) {
    case "reviewing":
      return `In review by ${app.reviewer}` // reviewer exists only here
    // …one case per status
    default:
      return assertNever(app) // a new status without a case is a compile error
  }
}
```
`Extract` keeps the union members assignable to its second argument; the docs use the same trick on a `Shape` union.[^4]

**Create `packages/validators/src/assert-never.ts`:** `never` has no values, so a call that only accepts `never` compiles only when every case is handled.[^5]
```ts
export function assertNever(value: never): never {
  // also a runtime guard, for data that broke the types (an old API, a bad cast)
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`)
}
```

**Now we have:** a lifecycle the compiler understands. `app.salary` before narrowing fails with *TS2339: Property 'salary' does not exist on type 'Application'*. Adding a `WithdrawnApplication` member without a `case` fails at `assertNever` (real output):
```text
TS2345: Argument of type 'WithdrawnApplication' is not assignable to parameter of type 'never'.
```

### Chapter 5: Failure as a value

- **We want:** `transition()` and the API client to report "not allowed", "404" or "bad JSON" in a way callers can't ignore.
- **First idea:** `throw new Error("not allowed")`.
- **Why it breaks:** a `throw` isn't in the function's type. Nothing tells the caller to catch, and what they catch is `unknown` anyway.[^8]
- **So instead:** return a `Result<T, E>`, a generic discriminated union on `ok`. Callers must check `ok` before they can read `data`.[^5][^6]

**Create `packages/validators/src/result.ts`:** generic, knows nothing about jobs.
```ts
export type Result<T, E> = { ok: true; data: T } | { ok: false; error: E }

// `never` on the unused side, so ok(x) fits any Result<T, E> return type.
export function ok<T>(data: T): Result<T, never> {
  return { ok: true, data }
}
```
The same shape as the lesson's `ApiResponse<T, E>` in [[TypeScript Generics]], with `E` required, so every function names its errors.

**Now we have:** errors in the signature. Forgetting the check is a compile error (real output):
```text
const r = transition(app, { to: "reviewing", reviewer: "x" }); r.data
→ TS2339: Property 'data' does not exist on type 'Result<Application, TransitionError>'.
```

### Chapter 6: Only legal moves

- **We want:** `submitted → reviewing → rejected | offer`, and nothing else. A move must bring the data its new state needs.
- **First idea:** `app.status = "offer"`, guarded by `if`s scattered through the API.
- **Why it breaks:** a plain assignment can't add `salary`, can't drop `reviewer`, and the rules end up in five places.
- **So instead, three parts:**
  1. A transition table, `as const satisfies Record<ApplicationStatus, readonly ApplicationStatus[]>`: checked for every status, while keeping the exact tuples.[^1]
  2. A `Transition` union: each move carries exactly its target's fields.
  3. `transition()` checks the table at runtime (the status comes from data), then builds the new state from the shared fields only.

```ts
export const NEXT_STATUSES = {
  submitted: ["reviewing"],
  reviewing: ["rejected", "offer"],
  rejected: [], // final
  offer: [],
} as const satisfies Record<ApplicationStatus, readonly ApplicationStatus[]>
```

One surprise, found by type-checking: the lookup `NEXT_STATUSES[app.status]` is a union of four tuple types, and `.includes()` on that union accepts only `never`:
```text
const allowed = NEXT_STATUSES[app.status]; allowed.includes(move.to)
→ TS2345: Argument of type '"offer" | "rejected" | "reviewing"' is not assignable to parameter of type 'never'.
```
The fix is a deliberate *wider* annotation, the opposite of the usual advice in [[TypeScript Inference and Literal Types]]:

**Finish `packages/validators/src/application.ts`:**
```ts
export function transition(
  app: Application,
  move: Transition,
): Result<Application, TransitionError> {
  // Widen the union of tuples to one array type, so .includes() accepts any status.
  const allowed: readonly ApplicationStatus[] = NEXT_STATUSES[app.status]
  if (!allowed.includes(move.to)) {
    return err({ kind: "not-allowed", from: app.status, to: move.to })
  }
  const base = baseOf(app) // only the shared fields: reviewer, reason… don't leak
  switch (move.to) {
    case "reviewing":
      return ok({ ...base, status: "reviewing", reviewer: move.reviewer })
    // …"rejected", "offer"
    default:
      return assertNever(move) // a new Transition member needs a case
  }
}
```

**Now we have:** legal moves only. Adding `"withdrawn"` to `APPLICATION_STATUSES` without a table entry is a compile error (*TS2741: Property 'withdrawn' is missing in type …*), and `type-tests.ts` (Chapter 10) fails too, because the list and the union no longer match.

### Chapter 7: What crosses the wire

- **We want:** a type for the JSON the API sends and the test fixtures use: the same as `Application` or `JobCard`, but with dates as strings.
- **First idea:** hand-write `ApplicationJson`, `JobCardJson`…
- **Why it breaks:** a second copy of every type, and the `Application` copy must repeat all four union members.
- **So instead:** one conditional type, `Serialized<T>`, that walks any type:[^7]
  - `T extends Date ? string` swaps dates for strings.
  - `infer U` pulls out an array's element type, so arrays are walked too.
  - The mapped type over `keyof T` visits every property. Because it maps `keyof T` directly, `readonly` and `?` survive (checked with `tsc`; the `readonly` case is pinned in `type-tests.ts`).
  - It's **distributive**: on a union it runs once per member, so `Serialized<Application>` is still a discriminated union.[^7]

**Add to `packages/validators/src/dto.ts`:**
```ts
// The shape of T after JSON.stringify: a Date becomes its ISO string.
export type Serialized<T> = T extends Date
  ? string // checked first: a Date is also an object
  : T extends readonly (infer U)[]
    ? Serialized<U>[] // arrays: serialize the element type
    : T extends object
      ? { [K in keyof T]: Serialized<T[K]> } // objects: every property, modifiers kept
      : T // string, number, boolean, null stay as they are
```
`Serialized` refers to itself. Recursive types aren't in the lessons yet, but this one only needs the conditional and mapped types they cover.

**Now we have:** `Serialized<Application>["createdAt"]` is `string`, and a fixture that sneaks in a `Date` fails with *TS2322: Type 'Date' is not assignable to type 'string'*.

### Chapter 8: A client that checks what it gets

- **We want:** `api.getApplication(id)` returning a real `Application`, and every failure as a `Result`, never a throw.
- **First idea:** the generic `getJson<T>(url)` from [[TypeScript Generics]]: `return (await res.json()) as T`.
- **Why it breaks:** types are erased, so nothing checks the JSON.[^11] `res.json()` returns `any` (checked), so even `const job: Job = await res.json()` compiles. A server that sends `salaryMin: "fifty"` breaks a page, not the build.
- **So instead:**
  - The body is `unknown`: "it's not legal to do anything with an `unknown` value", so it can't be used before a check.[^8]
  - The check is a `Schema<T>`: any object with a `safeParse` that returns `success`/`data` or `success`/`error`. A Zod schema fits this shape without the package importing Zod (structural typing).[^11][^10]
  - `T` is inferred from the schema argument, so the result type can't drift from the check.[^6]
  - Every failure is one member of `ApiError`, a discriminated union on `kind`.

```mermaid
sequenceDiagram
  participant W as apps/web page
  participant J as jobBoardApi
  participant C as request()
  participant F as fetch
  participant S as schema
  W->>J: listJobs with remote true
  J->>C: get(schemas.listJobs, "/jobs?remote=true")
  C->>F: GET /jobs?remote=true
  alt fetch throws
    C-->>W: ok false, kind "network"
  else status not 2xx
    C-->>W: ok false, kind "http" with status
  else 2xx
    C->>S: safeParse(body as unknown)
    alt shape matches
      S-->>C: success, dates revived
      C-->>W: ok true, data typed Paginated of JobCard
    else wrong shape or not JSON
      C-->>W: ok false, kind "invalid-body"
    end
  end
```
*Four outcomes, four `Result` values. Nothing reaches the page unchecked, and nothing is thrown.*[^8][^10]

**Create `packages/validators/src/api-client.ts`** (the core):
```ts
export interface Schema<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false; error: unknown }
}

export type ApiError =
  | { kind: "network"; message: string } // no response at all
  | { kind: "http"; status: number; message: string } // a response, but not 2xx
  | { kind: "invalid-body"; message: string } // 2xx, but not the shape we expect

// inside createApiClient(options):
async function request<T>(schema: Schema<T>, path: string, init?: RequestInit): Promise<Result<T, ApiError>> {
  // …fetch in a try/catch → "network"; !res.ok → "http"
  let body: unknown // not `any`: nothing can be read until the schema checks it
  // …res.json() in a try/catch → "invalid-body"
  const parsed = schema.safeParse(body)
  return parsed.success
    ? ok(parsed.data)
    : err({ kind: "invalid-body", message: "Response did not match the schema" })
}
```
`fetch` is injected (`options.fetch ?? fetch`), so tests pass a fake and apps pass nothing. `ApiClient` is `ReturnType<typeof createApiClient>`, derived instead of written twice.[^4]

**Now we have:** a client where `const r = await client.get(schema, "/jobs")` is a `Result<whatever the schema produces, ApiError>`, and `describeApiError` turns each `kind` into a message with an exhaustive `switch`.

### Chapter 9: One schema per endpoint, or it won't compile

- **We want:** `listJobs`, `getApplication` and `apply`, each with the right schema and return type.
- **First idea:** pass a schema at every call site: `client.get(appSchema, "/applications/" + id)` in each component.
- **Why it breaks:** URLs and schema choices spread through the app, and nothing ensures `getApplication` was given an `Application` schema.
- **So instead:** an interface of what each endpoint returns, and a **mapped type** that turns it into "one `Schema` per key". Forget a schema, or pass one with the wrong output, and the wiring fails to compile.[^7]

**Create `packages/validators/src/job-board-api.ts`:**
```ts
export interface JobBoardResponses {
  listJobs: Paginated<JobCard>
  getApplication: Application
  apply: Application
}

// One schema per endpoint, keyed like the responses.
export type JobBoardSchemas = { [K in keyof JobBoardResponses]: Schema<JobBoardResponses[K]> }

export function createJobBoardApi(client: ApiClient, schemas: JobBoardSchemas) {
  return {
    listJobs: (search: JobSearch = {}) => client.get(schemas.listJobs, `/jobs${toQuery(search)}`),
    // …getApplication (URL-encoded id), apply (POST)
  }
}
```

The Zod slice owns the real schemas. The tests use stubs and check them with `satisfies` (from [[TypeScript satisfies and as const]]):
```ts
const isoDate = z.iso.datetime().transform((s) => new Date(s)) // JSON string → Date

const schemas = {
  listJobs: z.object({ items: z.array(jobCard), page: z.number(), total: z.number() }),
  getApplication: application, // z.discriminatedUnion("status", [...])
  apply: application,
} satisfies JobBoardSchemas
```

> [!warning] The surprise, found by type-checking: Zod's `.optional()` doesn't fit
> With `portfolioUrl: z.url().optional()`, Zod's output is `portfolioUrl?: string | undefined`, which `exactOptionalPropertyTypes` rejects, so the `satisfies` fails (*TS2322: … is not assignable to type 'Schema<Application>'. The types returned by 'safeParse(...)' are incompatible*).
> Zod's docs have the fix: "To allow an absent key without allowing an explicit `undefined`, use `.exactOptional()`".[^10]

**Now we have:** the whole chain typed end to end. `type-tests.ts` asserts that `Awaited<ReturnType<JobBoardApi["getApplication"]>>` is exactly `Result<Application, ApiError>`. A schema that leaves `postedAt` as a string, or a missing `apply` schema (*TS2741: Property 'apply' is missing*), fails to compile.

### Chapter 10: The package, and tests at two levels

- **We want:** the same `.ts` files type-checked by `tsc`, run directly by Node in tests, and imported by `apps/web` (bundler) and `apps/api` (Node).
- **First idea:** build the package to `dist/` with `.js` imports, and point `exports` at the build.
- **Why it breaks:** a build step for a package that only holds types and small functions, plus a watcher in dev, plus stale `dist/` bugs.
- **So instead:** no build. `exports` points at `src/index.ts`, and the package's `tsconfig.json` says how it's used:[^9]
  - `module: "nodenext"`: Node's ESM rules, so imports carry an extension.
  - `allowImportingTsExtensions`: the extension is `.ts`, the file that really exists. It's "only allowed when `--noEmit` or `--emitDeclarationOnly` is enabled".[^9]
  - `erasableSyntaxOnly`: no `enum` or other syntax Node can't strip. That's also why Chapter 1 uses `as const` lists instead of `enum`.[^9]
  - `types: ["node"]`: since 6.0 no `@types` load by default, and the tests need `node:test`.[^12]
  - `verbatimModuleSyntax` (from the base): every type-only import says `import type`, so Node's type stripping can delete it.[^9]

**Create `packages/validators/tsconfig.json`:**
```jsonc
{
  "extends": "../config/tsconfig.base.json",
  "compilerOptions": {
    "module": "nodenext",                // Node runs the tests; bundlers accept the same imports
    "noEmit": true,                      // nobody builds this package: consumers compile its .ts
    "allowImportingTsExtensions": true,  // imports say "./result.ts", the file that really exists
    "erasableSyntaxOnly": true,          // only syntax Node's type stripping can remove
    "types": ["node"]                    // node:test and fetch types (nothing loads by default)
  },
  "include": ["src"]
}
```

> [!warning] Consumers need `allowImportingTsExtensions` too
> `apps/web` type-checks the package's source files, so its `tsconfig` needs the flag as well. Without it: *TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled*. The `apps/web` config in [[TypeScript tsconfig and Strict Options]] already has it.

**Tests at two levels:**
- `src/type-tests.ts` is checked by `tsc` and never runs. `Expect<Equal<A, B>>` fails to compile unless `A` and `B` are identical, and `// @ts-expect-error` fails (*TS2578: Unused '@ts-expect-error' directive*) if the line below it stops being an error. So it pins both what should compile and what shouldn't.
- `src/*.test.ts` run with `node --test`: the lifecycle, and the client against a fake `fetch`.

```ts
// "Are A and B exactly the same type?" A well-known trick, not a built-in.
type Equal<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false
type Expect<T extends true> = T

export type Tests = [
  Expect<Equal<Application["status"], ApplicationStatus>>, // the union and the list agree
  // …
]
```

> [!ai] Added context, not from a source
> The `Equal` trick comes from the TypeScript community (type-challenges), not the handbook. `node --test` and Node's type stripping are Node.js features; Node has no vault topic with a source yet (see [[_Node Backend|Node Backend]]). The "source-only internal package" setup (`exports` → `.ts`) is a common monorepo pattern; how Next.js compiles such a package belongs to the Next.js and Turborepo slices.

**Now we have:** `npm run typecheck` and `npm test`, with no build step.

## Verified

> [!ai] Verified (2026-11-29): type-checked and run
> **Versions:** TypeScript 7.0.2 (`tsc -p .`, strict base + `exactOptionalPropertyTypes` + `noUncheckedIndexedAccess`, exit 0), Node.js 24.22.3, `@types/node` 24.19.4, Zod 4.6.7, in an npm-workspaces monorepo laid out as above.
> **`node --test src/*.test.ts`: 12 of 12 passed.**
> 1. submitted → reviewing keeps the base fields and adds the reviewer (`In review by Ali`).
> 2. submitted → offer returns `{ ok: false, error: { kind: "not-allowed", from: "submitted", to: "offer" } }`.
> 3. reviewing → rejected drops `reviewer` (`Rejected: Role filled`).
> 4. offer is final (`Offer: 80000 EUR`, then any move fails).
> 5. `statusLabel` on a new application gives `Submitted on 2026-11-29`.
> 6. `listJobs({ remote: true, seniority: "senior" })` calls `/jobs?remote=true&seniority=senior`, and `postedAt` comes back as a real `Date`.
> 7. `apply` sends a `POST` with the exact JSON body, and the result works with `statusLabel`.
> 8. A 404 becomes `{ kind: "http", status: 404 }` and `Server error 404: No such application`.
> 9. The id `a/9` is sent as `a%2F9`.
> 10. `salaryMin: "fifty"` gives `invalid-body`.
> 11. An HTML body gives `invalid-body`.
> 12. A throwing `fetch` gives `{ kind: "network", message: "fetch failed" }`.
>
> **`type-tests.ts`:** all 9 `Expect<Equal<…>>` pass and all 3 `@ts-expect-error` lines are real errors.
> **Every error quoted in the chapters** (TS2322, TS2375, TS2344, TS2353, TS2339 ×2, TS2345 ×2, TS2741 ×2, TS2578, TS5097, and the Zod `.optional()` mismatch) was produced by `tsc` 7.0.2 on a temporary edit of these files. `res.json()` was checked to be `any`.
> **Consumers:** a bundler config (the lesson's `apps/web` settings) type-checked an import of `@job-board/validators`. A Node config (`nodenext`, `noEmit`) type-checked one too, and `node src/check.ts` ran it through the workspace symlink. The lesson's emitting `apps/api` config also built and ran (`node dist/check.js`).
> **Not verified:** Next.js and Hono themselves (their slices own that), and the real Zod schemas (the Zod slice owns them).

## The code

All 14 files of `packages/validators`, exactly as verified. The base config is `packages/config/tsconfig.base.json` from [[TypeScript tsconfig and Strict Options]], unchanged.

> [!example]- `packages/validators/package.json`: the package: name, ESM, exports, scripts
> ```json
> {
>   "name": "@job-board/validators",
>   "version": "0.0.0",
>   "private": true,
>   "type": "module",
>   "exports": {
>     ".": "./src/index.ts"
>   },
>   "scripts": {
>     "typecheck": "tsc -p .",
>     "test": "node --test src/*.test.ts"
>   },
>   "devDependencies": {
>     "@types/node": "24.19.4",
>     "typescript": "7.0.2",
>     "zod": "4.6.7"
>   }
> }
> ```

> [!example]- `packages/validators/tsconfig.json`: Node runs it, nothing builds it
> ```jsonc
> {
>   "extends": "../config/tsconfig.base.json",
>   "compilerOptions": {
>     "module": "nodenext",                // Node runs the tests; bundlers accept the same imports
>     "noEmit": true,                      // nobody builds this package: consumers compile its .ts
>     "allowImportingTsExtensions": true,  // imports say "./result.ts", the file that really exists
>     "erasableSyntaxOnly": true,          // only syntax Node's type stripping can remove
>     "types": ["node"]                    // node:test and fetch types (nothing loads by default)
>   },
>   "include": ["src"]
> }
> ```

> [!example]- `packages/validators/src/constants.ts`: as const lists and their unions
> ```ts
> // One runtime list per fixed choice. Each type is derived from its list,
> // so adding a value is a one-line change that the compiler then follows.
>
> export const ROLES = ["candidate", "employer", "admin"] as const
> export type Role = (typeof ROLES)[number] // "candidate" | "employer" | "admin"
>
> export const SENIORITIES = ["junior", "mid", "senior", "lead"] as const
> export type Seniority = (typeof SENIORITIES)[number]
>
> export const JOB_STATUSES = ["draft", "open", "closed"] as const
> export type JobStatus = (typeof JOB_STATUSES)[number]
>
> export const APPLICATION_STATUSES = ["submitted", "reviewing", "rejected", "offer"] as const
> export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]
>
> // Added by this slice: the Job Board spec names `currency` but not its values.
> export const CURRENCIES = ["EUR", "USD", "GBP"] as const
> export type Currency = (typeof CURRENCIES)[number]
> ```

> [!example]- `packages/validators/src/domain.ts`: the shared entities
> ```ts
> import type { Currency, JobStatus, Role, Seniority } from "./constants.ts"
>
> // The shared vocabulary from the Job Board spec. `interface` because these are
> // plain object shapes, and `extends` (below) is the handbook's preferred way to grow them.
>
> export interface User {
>   readonly id: string // ids never change after creation
>   email: string
>   name: string
>   role: Role
>   companyId?: string // only employers have one; may be missing, never `undefined`
> }
>
> export interface Company {
>   readonly id: string
>   name: string
>   slug: string
>   website: string
> }
>
> export interface Tag {
>   readonly id: string
>   name: string
> }
>
> export interface Job {
>   readonly id: string
>   companyId: string
>   title: string
>   description: string
>   location: string
>   remote: boolean
>   seniority: Seniority // only the four literals from SENIORITIES
>   salaryMin: number
>   salaryMax: number
>   currency: Currency
>   tags: string[] // tag names; the db slice owns the Tag rows and the join table
>   postedAt: Date
>   status: JobStatus
>   embedding: number[] | null // vector for "similar jobs"; null until the AI slice computes it
> }
>
> export interface SavedJob {
>   userId: string
>   jobId: string
>   savedAt: Date
> }
>
> // The job detail page needs the company too.
> export interface JobWithCompany extends Job {
>   company: Company
> }
> ```

> [!example]- `packages/validators/src/assert-never.ts`: exhaustiveness helper
> ```ts
> // Called in the `default` branch of an exhaustive switch. If a case is missing,
> // the value is not `never` there, and this call fails to compile.
> export function assertNever(value: never): never {
>   // also a runtime guard, for data that broke the types (an old API, a bad cast)
>   throw new Error(`Unhandled case: ${JSON.stringify(value)}`)
> }
> ```

> [!example]- `packages/validators/src/result.ts`: Result, ok, err
> ```ts
> // A function that can fail returns its failure as a value, in the type.
> // `ok` is the discriminant: checking it narrows to `data` or to `error`.
> export type Result<T, E> = { ok: true; data: T } | { ok: false; error: E }
>
> // `never` on the unused side, so ok(x) fits any Result<T, E> return type.
> export function ok<T>(data: T): Result<T, never> {
>   return { ok: true, data }
> }
>
> export function err<E>(error: E): Result<never, E> {
>   return { ok: false, error }
> }
> ```

> [!example]- `packages/validators/src/application.ts`: the lifecycle union, labels, legal moves
> ```ts
> import { assertNever } from "./assert-never.ts"
> import type { ApplicationStatus, Currency } from "./constants.ts"
> import { err, ok, type Result } from "./result.ts"
>
> export interface ExperienceEntry {
>   company: string
>   role: string
>   start: string // ISO date, "2024-03-01"
>   end: string
> }
>
> // Fields every application has, whatever its status.
> export interface ApplicationBase {
>   readonly id: string
>   jobId: string
>   userId: string
>   personal: { name: string; email: string; portfolioUrl?: string }
>   experience: ExperienceEntry[]
>   createdAt: Date
> }
>
> // One shape per status. `status` is the discriminant; the extra fields
> // (added by this slice) exist only in the state where they make sense.
> export interface SubmittedApplication extends ApplicationBase {
>   status: "submitted"
> }
> export interface ReviewingApplication extends ApplicationBase {
>   status: "reviewing"
>   reviewer: string
> }
> export interface RejectedApplication extends ApplicationBase {
>   status: "rejected"
>   reason: string
> }
> export interface OfferApplication extends ApplicationBase {
>   status: "offer"
>   salary: number
>   currency: Currency
> }
>
> export type Application =
>   | SubmittedApplication
>   | ReviewingApplication
>   | RejectedApplication
>   | OfferApplication
>
> // Pick one member by its status: ApplicationIn<"offer"> is OfferApplication.
> export type ApplicationIn<S extends ApplicationStatus> = Extract<Application, { status: S }>
>
> export function statusLabel(app: Application): string {
>   switch (app.status) {
>     case "submitted":
>       return `Submitted on ${app.createdAt.toISOString().slice(0, 10)}`
>     case "reviewing":
>       return `In review by ${app.reviewer}` // reviewer exists only here
>     case "rejected":
>       return `Rejected: ${app.reason}`
>     case "offer":
>       return `Offer: ${app.salary} ${app.currency}`
>     default:
>       return assertNever(app) // a new status without a case is a compile error
>   }
> }
>
> // Which moves are legal. `satisfies` checks every status has an entry,
> // `as const` keeps the exact tuples (rejected and offer are final: []).
> export const NEXT_STATUSES = {
>   submitted: ["reviewing"],
>   reviewing: ["rejected", "offer"],
>   rejected: [],
>   offer: [],
> } as const satisfies Record<ApplicationStatus, readonly ApplicationStatus[]>
>
> // A move carries the data its target state needs, and nothing else.
> export type Transition =
>   | { to: "reviewing"; reviewer: string }
>   | { to: "rejected"; reason: string }
>   | { to: "offer"; salary: number; currency: Currency }
>
> export type TransitionError = {
>   kind: "not-allowed"
>   from: ApplicationStatus
>   to: Transition["to"]
> }
>
> // Copy only the shared fields, so the old state's extras (reviewer, reason) don't leak.
> // Listing them by hand is deliberate: a new base field makes this return fail to compile.
> function baseOf(app: Application): ApplicationBase {
>   const { id, jobId, userId, personal, experience, createdAt } = app
>   return { id, jobId, userId, personal, experience, createdAt }
> }
>
> export function transition(
>   app: Application,
>   move: Transition,
> ): Result<Application, TransitionError> {
>   // Widen the union of tuples to one array type, so .includes() accepts any status.
>   const allowed: readonly ApplicationStatus[] = NEXT_STATUSES[app.status]
>   if (!allowed.includes(move.to)) {
>     return err({ kind: "not-allowed", from: app.status, to: move.to })
>   }
>   const base = baseOf(app)
>   switch (move.to) {
>     case "reviewing":
>       return ok({ ...base, status: "reviewing", reviewer: move.reviewer })
>     case "rejected":
>       return ok({ ...base, status: "rejected", reason: move.reason })
>     case "offer":
>       return ok({ ...base, status: "offer", salary: move.salary, currency: move.currency })
>     default:
>       return assertNever(move)
>   }
> }
> ```

> [!example]- `packages/validators/src/dto.ts`: derived shapes and Serialized
> ```ts
> import type { ApplicationBase } from "./application.ts"
> import type { Job } from "./domain.ts"
>
> // The built-in Omit accepts any key, so Omit<Job, "postedat"> removes nothing, silently.
> // This version only accepts real keys of T.
> export type StrictOmit<T, K extends keyof T> = Omit<T, K>
>
> // "Post a job": the server sets id, postedAt and status; the AI slice sets embedding.
> export type NewJob = StrictOmit<Job, "id" | "postedAt" | "status" | "embedding">
>
> // "Edit a job": any subset of NewJob, but a job can't move to another company.
> export type JobPatch = Partial<StrictOmit<NewJob, "companyId">>
>
> // What the list page shows for one job.
> export type JobCard = Pick<
>   Job,
>   "id" | "title" | "location" | "remote" | "seniority" | "salaryMin" | "salaryMax" | "currency" | "postedAt"
> > & { companyName: string }
>
> // What the apply form sends. The server adds id, userId, status and createdAt.
> export type NewApplication = Pick<ApplicationBase, "jobId" | "personal" | "experience">
>
> // Query for the job list. Every filter may be missing (Partial), none may be `undefined`.
> export type JobSearch = Partial<Pick<Job, "remote" | "seniority">> & { q?: string; page?: number }
>
> export type Paginated<T> = { items: T[]; page: number; total: number }
>
> // The shape of T after JSON.stringify: a Date becomes its ISO string.
> // Distributes over unions (Application stays a union), and the mapped type keeps
> // each key's readonly and ? modifiers.
> export type Serialized<T> = T extends Date
>   ? string
>   : T extends readonly (infer U)[]
>     ? Serialized<U>[]
>     : T extends object
>       ? { [K in keyof T]: Serialized<T[K]> }
>       : T
> ```

> [!example]- `packages/validators/src/api-client.ts`: Schema, ApiError, the checking client
> ```ts
> import { assertNever } from "./assert-never.ts"
> import { err, ok, type Result } from "./result.ts"
>
> // Anything that can check unknown data and say what it got. A Zod schema fits
> // this shape structurally, but so does a hand-written checker: no Zod import here.
> export interface Schema<T> {
>   safeParse(input: unknown): { success: true; data: T } | { success: false; error: unknown }
> }
>
> // Every way a request can fail, as data. Callers switch on `kind`.
> export type ApiError =
>   | { kind: "network"; message: string } // no response at all
>   | { kind: "http"; status: number; message: string } // a response, but not 2xx
>   | { kind: "invalid-body"; message: string } // 2xx, but not the shape we expect
>
> // The part of fetch we use. Tests pass a fake; apps pass the real global fetch.
> export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>
>
> export interface ApiClientOptions {
>   baseUrl: string
>   fetch?: FetchLike
> }
>
> function messageOf(e: unknown): string {
>   return e instanceof Error ? e.message : String(e) // caught values are `unknown`
> }
>
> export function createApiClient(options: ApiClientOptions) {
>   const fetchFn = options.fetch ?? fetch
>
>   // T comes from the schema, so the result type can't drift from the check.
>   async function request<T>(
>     schema: Schema<T>,
>     path: string,
>     init?: RequestInit,
>   ): Promise<Result<T, ApiError>> {
>     let res: Response
>     try {
>       res = await fetchFn(new URL(path, options.baseUrl).toString(), init)
>     } catch (e) {
>       return err({ kind: "network", message: messageOf(e) })
>     }
>     if (!res.ok) {
>       return err({ kind: "http", status: res.status, message: await res.text() })
>     }
>     let body: unknown // not `any`: nothing can be read until the schema checks it
>     try {
>       body = await res.json()
>     } catch (e) {
>       return err({ kind: "invalid-body", message: messageOf(e) })
>     }
>     const parsed = schema.safeParse(body)
>     return parsed.success
>       ? ok(parsed.data)
>       : err({ kind: "invalid-body", message: "Response did not match the schema" })
>   }
>
>   return {
>     get: <T>(schema: Schema<T>, path: string) => request(schema, path),
>     post: <T>(schema: Schema<T>, path: string, body: unknown) =>
>       request(schema, path, {
>         method: "POST",
>         headers: { "content-type": "application/json" },
>         body: JSON.stringify(body),
>       }),
>   }
> }
>
> // The client's type, derived from the function instead of written twice.
> export type ApiClient = ReturnType<typeof createApiClient>
>
> export function describeApiError(error: ApiError): string {
>   switch (error.kind) {
>     case "network":
>       return `Can't reach the server: ${error.message}`
>     case "http":
>       return `Server error ${error.status}: ${error.message}`
>     case "invalid-body":
>       return `Unexpected response: ${error.message}`
>     default:
>       return assertNever(error)
>   }
> }
> ```

> [!example]- `packages/validators/src/job-board-api.ts`: the endpoints and their schema map
> ```ts
> import type { ApiClient, Schema } from "./api-client.ts"
> import type { Application } from "./application.ts"
> import type { JobCard, JobSearch, NewApplication, Paginated } from "./dto.ts"
>
> // What each endpoint gives the app, after its schema has checked the JSON
> // and turned the ISO date strings back into Dates.
> export interface JobBoardResponses {
>   listJobs: Paginated<JobCard>
>   getApplication: Application
>   apply: Application
> }
>
> // One schema per endpoint, keyed like the responses: a missing or wrong schema
> // is a compile error. The Zod slice supplies the real schemas.
> export type JobBoardSchemas = { [K in keyof JobBoardResponses]: Schema<JobBoardResponses[K]> }
>
> function toQuery(search: JobSearch): string {
>   const params = new URLSearchParams()
>   for (const [key, value] of Object.entries(search)) {
>     params.set(key, String(value)) // exactOptionalPropertyTypes: a present key is never undefined
>   }
>   const query = params.toString()
>   return query ? `?${query}` : ""
> }
>
> export function createJobBoardApi(client: ApiClient, schemas: JobBoardSchemas) {
>   return {
>     listJobs: (search: JobSearch = {}) => client.get(schemas.listJobs, `/jobs${toQuery(search)}`),
>     getApplication: (id: string) =>
>       client.get(schemas.getApplication, `/applications/${encodeURIComponent(id)}`),
>     apply: (body: NewApplication) => client.post(schemas.apply, "/applications", body),
>   }
> }
>
> export type JobBoardApi = ReturnType<typeof createJobBoardApi>
> ```

> [!example]- `packages/validators/src/index.ts`: the public surface
> ```ts
> // The package's public surface: apps import from "@job-board/validators" only.
> export * from "./api-client.ts"
> export * from "./application.ts"
> export * from "./assert-never.ts"
> export * from "./constants.ts"
> export * from "./domain.ts"
> export * from "./dto.ts"
> export * from "./job-board-api.ts"
> export * from "./result.ts"
> ```

> [!example]- `packages/validators/src/type-tests.ts`: compile-time tests
> ```ts
> // Compile-time tests: `tsc` fails if any line here is wrong. Nothing here runs.
> import type { ApiError } from "./api-client.ts"
> import type { Application, ApplicationIn, NEXT_STATUSES, OfferApplication } from "./application.ts"
> import type { ApplicationStatus } from "./constants.ts"
> import type { Job } from "./domain.ts"
> import type { JobPatch, NewJob, Serialized, StrictOmit } from "./dto.ts"
> import type { JobBoardApi } from "./job-board-api.ts"
> import type { Result } from "./result.ts"
>
> // "Are A and B exactly the same type?" A well-known trick, not a built-in.
> type Equal<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false
> type Expect<T extends true> = T
>
> export type Tests = [
>   // the union's statuses and APPLICATION_STATUSES are the same four
>   Expect<Equal<Application["status"], ApplicationStatus>>,
>   Expect<Equal<ApplicationIn<"offer">, OfferApplication>>,
>   // final states have no next status
>   Expect<Equal<(typeof NEXT_STATUSES)["offer"], readonly []>>,
>   // the server-owned fields are gone from NewJob
>   Expect<Equal<Extract<keyof NewJob, "id" | "postedAt" | "status" | "embedding">, never>>,
>   // dates become strings, nested ones too, and nothing else changes
>   Expect<Equal<Serialized<Job>["postedAt"], string>>,
>   Expect<Equal<Serialized<Job>["embedding"], number[] | null>>,
>   Expect<Equal<Serialized<Application>["createdAt"], string>>,
>   // Serialized distributed: the wire type is still a discriminated union
>   Expect<Equal<Extract<Serialized<Application>, { status: "offer" }>["salary"], number>>,
>   // the API's result type comes from the schema map, all the way through
>   Expect<Equal<Awaited<ReturnType<JobBoardApi["getApplication"]>>, Result<Application, ApiError>>>,
> ]
>
> // @ts-expect-error: StrictOmit rejects a key that Job doesn't have
> export type Typo = StrictOmit<Job, "postedat">
>
> // @ts-expect-error: a patch can't move a job to another company
> export const movesCompany: JobPatch = { companyId: "c2" }
>
> // @ts-expect-error: Serialized keeps readonly, so a wire id can't be reassigned either
> export const renamed = (job: Serialized<Job>) => (job.id = "x")
> ```

> [!example]- `packages/validators/src/application.test.ts`: lifecycle tests
> ```ts
> import assert from "node:assert/strict"
> import { test } from "node:test"
> import { statusLabel, transition, type SubmittedApplication } from "./application.ts"
>
> const submitted: SubmittedApplication = {
>   id: "a1",
>   jobId: "j1",
>   userId: "u1",
>   personal: { name: "Sara Lee", email: "sara@example.com" }, // no portfolioUrl: allowed
>   experience: [{ company: "Acme", role: "Frontend Engineer", start: "2022-01-01", end: "2024-06-30" }],
>   createdAt: new Date("2026-11-29T10:00:00Z"),
>   status: "submitted",
> }
>
> test("submitted → reviewing keeps the base fields and adds the reviewer", () => {
>   const r = transition(submitted, { to: "reviewing", reviewer: "Ali" })
>   assert.equal(r.ok, true)
>   if (!r.ok) return // narrows r to the success branch for the lines below
>   assert.equal(r.data.status, "reviewing")
>   assert.equal(statusLabel(r.data), "In review by Ali")
>   assert.equal(r.data.jobId, "j1")
> })
>
> test("submitted → offer is not allowed", () => {
>   const r = transition(submitted, { to: "offer", salary: 80000, currency: "EUR" })
>   assert.deepEqual(r, { ok: false, error: { kind: "not-allowed", from: "submitted", to: "offer" } })
> })
>
> test("reviewing → rejected drops the reviewer", () => {
>   const reviewing = transition(submitted, { to: "reviewing", reviewer: "Ali" })
>   assert.ok(reviewing.ok)
>   const r = transition(reviewing.data, { to: "rejected", reason: "Role filled" })
>   assert.ok(r.ok)
>   assert.equal(statusLabel(r.data), "Rejected: Role filled")
>   assert.equal("reviewer" in r.data, false) // the old state's extras don't leak
> })
>
> test("final states can't move", () => {
>   const reviewing = transition(submitted, { to: "reviewing", reviewer: "Ali" })
>   assert.ok(reviewing.ok)
>   const offer = transition(reviewing.data, { to: "offer", salary: 80000, currency: "EUR" })
>   assert.ok(offer.ok)
>   assert.equal(statusLabel(offer.data), "Offer: 80000 EUR")
>   const again = transition(offer.data, { to: "reviewing", reviewer: "Ali" })
>   assert.equal(again.ok, false)
> })
>
> test("statusLabel on a fresh application", () => {
>   assert.equal(statusLabel(submitted), "Submitted on 2026-11-29")
> })
> ```

> [!example]- `packages/validators/src/job-board-api.test.ts`: client tests with Zod stub schemas
> ```ts
> import assert from "node:assert/strict"
> import { test } from "node:test"
> import { z } from "zod"
> import { createApiClient, describeApiError, type FetchLike } from "./api-client.ts"
> import { statusLabel, type Application } from "./application.ts"
> import { CURRENCIES, SENIORITIES } from "./constants.ts"
> import type { JobCard, Paginated, Serialized } from "./dto.ts"
> import { createJobBoardApi, type JobBoardSchemas } from "./job-board-api.ts"
>
> // Stub schemas. The Zod slice owns the real ones; these only need to fit JobBoardSchemas.
> const isoDate = z.iso.datetime().transform((s) => new Date(s)) // JSON string → Date
>
> const jobCard = z.object({
>   id: z.string(),
>   title: z.string(),
>   location: z.string(),
>   remote: z.boolean(),
>   seniority: z.enum(SENIORITIES), // the same const list the types come from
>   salaryMin: z.number(),
>   salaryMax: z.number(),
>   currency: z.enum(CURRENCIES),
>   postedAt: isoDate,
>   companyName: z.string(),
> })
>
> const base = {
>   id: z.string(),
>   jobId: z.string(),
>   userId: z.string(),
>   personal: z.object({
>     name: z.string(),
>     email: z.email(),
>     portfolioUrl: z.url().exactOptional(), // may be missing, never undefined (like the type)
>   }),
>   experience: z.array(
>     z.object({ company: z.string(), role: z.string(), start: z.iso.date(), end: z.iso.date() }),
>   ),
>   createdAt: isoDate,
> }
>
> const application = z.discriminatedUnion("status", [
>   z.object({ ...base, status: z.literal("submitted") }),
>   z.object({ ...base, status: z.literal("reviewing"), reviewer: z.string() }),
>   z.object({ ...base, status: z.literal("rejected"), reason: z.string() }),
>   z.object({ ...base, status: z.literal("offer"), salary: z.number(), currency: z.enum(CURRENCIES) }),
> ])
>
> // `satisfies` proves the Zod schemas produce exactly what the endpoints promise.
> const schemas = {
>   listJobs: z.object({ items: z.array(jobCard), page: z.number(), total: z.number() }),
>   getApplication: application,
>   apply: application,
> } satisfies JobBoardSchemas
>
> // The fake server's bodies are typed as what goes over the wire, so they can't drift either.
> const page: Serialized<Paginated<JobCard>> = {
>   items: [
>     {
>       id: "j1",
>       title: "Frontend Engineer",
>       location: "Berlin",
>       remote: true,
>       seniority: "senior",
>       salaryMin: 70000,
>       salaryMax: 90000,
>       currency: "EUR",
>       postedAt: "2026-11-20T09:00:00.000Z",
>       companyName: "Acme",
>     },
>   ],
>   page: 1,
>   total: 1,
> }
>
> const submitted: Serialized<Application> = {
>   id: "a1",
>   jobId: "j1",
>   userId: "u1",
>   personal: { name: "Sara Lee", email: "sara@example.com" },
>   experience: [{ company: "Acme", role: "Frontend Engineer", start: "2022-01-01", end: "2024-06-30" }],
>   createdAt: "2026-11-29T10:00:00.000Z",
>   status: "submitted",
> }
>
> // A fake fetch that records each call and answers with a canned Response.
> function fakeFetch(answer: () => Response) {
>   const calls: { url: string; init: RequestInit | undefined }[] = []
>   const fetch: FetchLike = async (url, init) => {
>     calls.push({ url, init })
>     return answer()
>   }
>   return { fetch, calls }
> }
>
> const json = (body: unknown, status = 200) =>
>   new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
>
> const apiWith = (fetch: FetchLike) =>
>   createJobBoardApi(createApiClient({ baseUrl: "https://api.example.test", fetch }), schemas)
>
> test("listJobs builds the query and returns typed cards with real Dates", async () => {
>   const { fetch, calls } = fakeFetch(() => json(page))
>   const r = await apiWith(fetch).listJobs({ remote: true, seniority: "senior" })
>   assert.equal(calls[0]?.url, "https://api.example.test/jobs?remote=true&seniority=senior")
>   assert.ok(r.ok)
>   const card = r.data.items[0] // JobCard | undefined (noUncheckedIndexedAccess)
>   assert.ok(card)
>   assert.ok(card.postedAt instanceof Date) // the schema revived the date
>   assert.equal(card.postedAt.getUTCDate(), 20)
> })
>
> test("apply POSTs JSON and the result works with statusLabel", async () => {
>   const { fetch, calls } = fakeFetch(() => json(submitted, 201))
>   const r = await apiWith(fetch).apply({
>     jobId: "j1",
>     personal: { name: "Sara Lee", email: "sara@example.com" },
>     experience: [],
>   })
>   assert.equal(calls[0]?.init?.method, "POST")
>   assert.equal(calls[0]?.init?.body, '{"jobId":"j1","personal":{"name":"Sara Lee","email":"sara@example.com"},"experience":[]}')
>   assert.ok(r.ok)
>   assert.equal(statusLabel(r.data), "Submitted on 2026-11-29")
> })
>
> test("a 404 becomes an http error, not an exception", async () => {
>   const { fetch } = fakeFetch(() => new Response("No such application", { status: 404 }))
>   const r = await apiWith(fetch).getApplication("a/9")
>   assert.deepEqual(r, { ok: false, error: { kind: "http", status: 404, message: "No such application" } })
>   if (!r.ok) assert.equal(describeApiError(r.error), "Server error 404: No such application")
> })
>
> test("the id is URL-encoded", async () => {
>   const { fetch, calls } = fakeFetch(() => json(submitted))
>   await apiWith(fetch).getApplication("a/9")
>   assert.equal(calls[0]?.url, "https://api.example.test/applications/a%2F9")
> })
>
> test("a body of the wrong shape is invalid-body", async () => {
>   const { fetch } = fakeFetch(() => json({ ...page, items: [{ ...page.items[0], salaryMin: "fifty" }] }))
>   const r = await apiWith(fetch).listJobs()
>   assert.equal(r.ok, false)
>   if (!r.ok) assert.equal(r.error.kind, "invalid-body")
> })
>
> test("a body that isn't JSON is invalid-body", async () => {
>   const { fetch } = fakeFetch(() => new Response("<html>oops</html>", { status: 200 }))
>   const r = await apiWith(fetch).listJobs()
>   assert.equal(r.ok ? "ok" : r.error.kind, "invalid-body")
> })
>
> test("a failed fetch is a network error", async () => {
>   const fetch: FetchLike = async () => {
>     throw new TypeError("fetch failed")
>   }
>   const r = await apiWith(fetch).listJobs()
>   assert.deepEqual(r, { ok: false, error: { kind: "network", message: "fetch failed" } })
>   if (!r.ok) assert.equal(describeApiError(r.error), "Can't reach the server: fetch failed")
> })
> ```

## Run it

```bash
mkdir -p job-board/packages && cd job-board
echo '{ "private": true, "workspaces": ["packages/*", "apps/*"] }' > package.json
# add packages/config/tsconfig.base.json (from the tsconfig lesson) and packages/validators/ (the files above)
npm install
npm run typecheck -w @job-board/validators
npm test -w @job-board/validators
```
**You should see:** `tsc` print nothing, then `✔` for 12 tests and `ℹ pass 12`.

## Mistakes we avoided

| Tempting shortcut | Where it would have bitten us | Chapter |
|---|---|---|
| A union type *and* a separate array | the dropdown and the type drift apart | 1 |
| `enum ApplicationStatus` | rejected by `erasableSyntaxOnly`; Node can't strip it | 1, 10 |
| Each app declares its own `Job` | a new field reaches some copies only | 2 |
| `companyId?: string \| undefined` everywhere | "missing" and "set to undefined" mean the same, so neither is checked | 2 |
| The built-in `Omit` with a typo | the field silently stays | 3 |
| One `Application` with optional fields | `salary` readable on a rejected application | 4 |
| `default: return ""` in the `switch` | a new status renders an empty label, no error | 4 |
| `throw` for expected failures | callers don't know to catch; `catch` gives `unknown` | 5 |
| `app.status = "offer"` | no salary, stale `reviewer`, rules in five places | 6 |
| Hand-written `…Json` types | a second copy of every type and union member | 7 |
| `(await res.json()) as T` | unchecked data typed as checked | 8 |
| Schemas chosen at each call site | a wrong or missing schema compiles | 9 |
| Zod `.optional()` with `exactOptionalPropertyTypes` | the schema doesn't fit the type | 9 |
| A `dist/` build for an internal package | a build step and stale output for no gain | 10 |

## What we'd do next

- **Branded ids:** `type JobId = string & { readonly brand: "JobId" }`, so a `CompanyId` can't be passed as a `JobId` (the "aliases don't create new types" gotcha in [[TypeScript Types and Interfaces]]). Not covered by the lessons yet.
- **`User` as a union by role:** `{ role: "employer"; companyId: string } | { role: "candidate" | "admin" }`, so an employer without a company can't exist.
- **Real schemas:** the Zod slice writes them, and `satisfies JobBoardSchemas` stays as the contract.
- **Server side:** the Hono slice types its JSON responses as `Serialized<Application>`, the same type the test fixtures use.

## Check yourself

> [!question]- Why is `ApplicationStatus` derived from `APPLICATION_STATUSES`, and how do we know the `Application` union agrees with it?
> One list feeds both runtime (dropdowns, `z.enum`) and the type, so they can't drift. `type-tests.ts` asserts `Equal<Application["status"], ApplicationStatus>`, so a status added to only one side fails `tsc`.

> [!question]- Why does `transition()` annotate `allowed` with the *wider* type `readonly ApplicationStatus[]`?
> `NEXT_STATUSES[app.status]` is a union of four exact tuples, and `.includes()` on that union only accepts `never`. Widening to one array type makes `.includes(move.to)` legal.

> [!question]- How can the package accept Zod schemas without importing Zod?
> `Schema<T>` only describes a `safeParse` method. TypeScript is structurally typed, so any object with a matching method fits, whether it's Zod or hand-written.

> [!question]- Why is `Serialized<Application>` still a discriminated union?
> A conditional type on a naked type parameter distributes over unions: it runs once per member, so each member keeps its own `status` literal.

## Related

[[_TypeScript|TypeScript]] · [[TypeScript Unions and Narrowing]] · [[TypeScript Utility Types]] · [[TypeScript Mapped and Conditional Types]] · [[TypeScript Modules]] · [[TypeScript tsconfig and Strict Options]] · [[_Job Board|Job Board]] · [[TanStack Form Capstone - Multi-Step Job Application]] (the apply form that sends `NewApplication`) · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 typescript docs]]: release notes 3.4 (`const` assertions); release notes 4.9 (The `satisfies` Operator); handbook Everyday Types (Literal Inference)
[^2]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Interfaces; Differences Between Type Aliases and Interfaces); handbook Object Types (`readonly` Properties; Extending Types)
[^3]: [[src 2026-11-29 typescript docs]]: TSConfig `exactOptionalPropertyTypes`
[^4]: [[src 2026-11-29 typescript docs]]: reference Utility Types (`Omit`, `Pick`, `Partial`, `Extract`, `ReturnType`, `Awaited`)
[^5]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (Discriminated unions; The `never` type; Exhaustiveness checking)
[^6]: [[src 2026-11-29 typescript docs]]: handbook Generics (Generic Types; Generic Constraints; Using Type Parameters in Generic Constraints)
[^7]: [[src 2026-11-29 typescript docs]]: handbook Conditional Types (Inferring Within Conditional Types; Distributive Conditional Types); handbook Mapped Types
[^8]: [[src 2026-11-29 typescript docs]]: handbook More on Functions (`unknown`); TSConfig `useUnknownInCatchVariables`
[^9]: [[src 2026-11-29 typescript docs]]: modules guide Choosing Compiler Options; TSConfig `allowImportingTsExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax`
[^10]: [[src 2026-11-29 zod docs]]: basics (`.safeParse()` returns a discriminated union); api (Optionals → Exact optionals; `z.discriminatedUnion()`; ISO datetimes; Transforms)
[^11]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Interfaces: "structurally typed"; Type Assertions: "removed at compile-time"; `any`)
[^12]: [[src 2026-11-29 typescript docs]]: Announcing TypeScript 7.0 (`types` defaults to `[]`); release notes 6.0

> [!lesson-nav] TypeScript · 29 of 30
> [[TypeScript Scenario - Type-Safe Analytics Events|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript What Is New|Next → What Is New]]
