---
type: capstone
status: draft
sources: ["[[src 2026-11-29 zod docs]]"]
topics: ["[[_Zod|Zod]]"]
uses: ["[[_TypeScript|TypeScript]]", "[[_Node Backend|Node Backend]]", "[[_TanStack Form|TanStack Form]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Zod job board capstone, Job board shared validators, Shared Zod schemas]
tags: [capstone, zod, validation, job-board]
---

# Zod Capstone - Job Board Shared Validators

> [!abstract] What we're building
> The Zod half of `packages/validators`: one set of schemas for `Job`, `Company`, `User` and `Application` that the apply form, the API and the database input all reuse, plus the query-string filters and one error shape for every 400.
> It puts the whole topic together: enums from shared lists, string formats, objects reshaped with `omit`/`pick`/`exactPartial`/`extend`, cross-field refinements that fire at the right time, per-step schemas composed into one, coercion and transforms with different input and output types, and issues turned into field-keyed messages.

## The project

- **Who it's for:** the [[_Job Board|Job Board]]'s own developers. The employer's "post a job" form, the candidate's apply form, `GET /jobs?remote=true&salaryMin=50000`, `POST /applications` and the DB insert all check data with the same rules, so a rule changed once changes everywhere.
- **What it does:** validates every input that enters the job board, turns query strings into typed filters, turns JSON dates back into `Date`s for the API client, and reports every failure as `{ "experience[0].end": "End date must be on or after the start date" }`.
- **Stack:** Zod 4.6.7 (npm `latest`, 2026-11-29; unchanged since the [[src 2026-11-29 zod docs|source note]]), TypeScript 7.0.2, Node.js 26.13.1 running the `.ts` files and `node --test` directly. It lives in the same package as the [[TypeScript Capstone - Job Board Domain and API Client]], whose files it imports unchanged.

| Feature | Concept it uses | Learn it in |
|---|---|---|
| Role, seniority, status and currency checked at runtime | `z.enum` over the shared `as const` lists | [[Zod Primitives and Strings]] |
| Slugs, websites, emails | `.regex()`, `z.httpUrl()`, `z.email()`, `.trim()`, `.toLowerCase()` | [[Zod Primitives and Strings]] |
| `companyId` may be missing, never `undefined` | `.exactOptional()` | *not in the lessons* (docs: Optionals)[^3] |
| Create vs update vs list card | `.omit()`, `.pick()`, `.extend()`, `.exactPartial()` | [[Zod Objects and Arrays]] |
| `salaryMax >= salaryMin`, end after start | `.refine()` with `path` and `when` | [[Zod Refinements and Transforms]] |
| The apply form's steps, composed | per-step schemas in one `z.object`, `.extend()` | [[Zod Objects and Arrays]] |
| The form holds `""`, the DB never stores it | object `.transform()`, `z.input` vs `z.output` | [[Zod Refinements and Transforms]] |
| `?remote=true&salaryMin=50000` → typed filters | `z.stringbool()`, `z.coerce.number<string>()`, `.transform()`, `.default()` | [[Zod Primitives and Strings]] · [[Zod Refinements and Transforms]] |
| One error shape for the form and the 400 | `issue.path` → `"experience[0].end"` | [[Zod Error Messages]] |
| The API client gets real `Date`s and the right status shape | `z.discriminatedUnion`, `.enum`, transform string → `Date` | [[Zod Objects and Arrays]] · [[Zod Refinements and Transforms]] |
| Every untrusted body checked without `try/catch` | `.safeParse()` | [[Zod Basics]] |

## The finished shape

```mermaid
flowchart LR
  C["constants.ts<br/>(TypeScript slice)"] --> E["schemas/enums.ts"]
  E --> CO["company.ts"]
  E --> J["job.ts"]
  E --> A["application.ts"]
  E --> F["job-filters.ts"]
  J --> R["responses.ts"]
  A --> R
  R -->|"satisfies JobBoardSchemas"| CL["api-client.ts<br/>(TypeScript slice)"]
  A --> WEB["apps/web apply form<br/>(TanStack Form slice)"]
  FE["field-errors.ts"] --> WEB
  J --> API["apps/api<br/>(stubbed here)"]
  F --> API
  A --> API
  FE --> API
  API -->|"parsed data only"| DB["packages/db<br/>(stubbed here)"]
```
*Arrows are imports. Every app gets its rules from `schemas/`, and nothing reaches the database before a schema has parsed it.*

```text
job-board/
└─ packages/
   ├─ config/tsconfig.base.json      # strict + exactOptionalPropertyTypes (TypeScript slice, unchanged)
   └─ validators/                    # @job-board/validators
      ├─ package.json                # CHANGED: zod moves to dependencies, tests run in subfolders
      ├─ tsconfig.json               # unchanged (TypeScript slice)
      └─ src/
         ├─ constants.ts … job-board-api.ts   # the TypeScript slice's files, unchanged
         ├─ index.ts                 # CHANGED: one line re-exports ./schemas
         └─ schemas/                 # this slice
            ├─ enums.ts              # z.enum per shared list, idSchema
            ├─ company.ts            # companySchema, companyCreateSchema, userSchema
            ├─ job.ts                # jobFields, salary rule, jobSchema, jobCreateSchema, jobUpdateSchema
            ├─ application.ts        # step schemas, applicationFormSchema, applicationCreateSchema
            ├─ job-filters.ts        # jobFiltersSchema, queryToObject
            ├─ field-errors.ts       # toFieldName, toFieldErrors, validationErrorBody
            ├─ responses.ts          # jobCardSchema, applicationResponseSchema, jobBoardSchemas
            ├─ index.ts              # the schemas' public surface
            ├─ stub-api.ts           # STAND-IN for apps/api + packages/db (tests only)
            ├─ type-tests.ts         # compile-time tests (tsc only)
            ├─ schemas.test.ts       # runtime tests: each schema alone
            └─ stub-api.test.ts      # runtime tests: whole requests, through the real client
```

| File | Its job | Why it lives there |
|---|---|---|
| `validators/package.json` | `zod` as a runtime dependency; test glob reaches `src/schemas/` | the schemas now run in the apps, not only in tests |
| `src/index.ts` | adds `export * from "./schemas/index.ts"` | apps keep importing `@job-board/validators` only |
| `schemas/enums.ts` | one `z.enum` per shared list, and `idSchema` | every other schema file needs them; the lists stay in `constants.ts` |
| `schemas/company.ts` | `Company` and `User` | small entities with only field rules |
| `schemas/job.ts` | the job fields once, the salary rule once, three derived schemas | all job variants in one diff, so they can't drift |
| `schemas/application.ts` | the apply flow's steps and the composed form | the form slice imports exactly this file's exports |
| `schemas/job-filters.ts` | the query-string schema and its helper | its input type (strings) is unlike any other schema's |
| `schemas/field-errors.ts` | issues → `{ formErrors, fieldErrors }` | the form and the API both import it, so it can't live in either |
| `schemas/responses.ts` | the real schemas for the TypeScript slice's client | they depend on job and application schemas, and on the client's types |
| `schemas/index.ts` | re-exports the schema files | one place to see the slice's public surface |
| `schemas/stub-api.ts` | in-memory API + DB with real routes | lets the tests run whole requests; not exported |
| `schemas/type-tests.ts` | `Equal`/`Assignable` checks against the TypeScript slice's types | a type drift fails `tsc` before any test runs |
| `schemas/*.test.ts` | runtime tests with `node --test` | next to the code, no build step |

### Lining up with the other slices

| Slice | What it owns | What this note does with it |
|---|---|---|
| [[TypeScript Capstone - Job Board Domain and API Client]] | `constants.ts`, `domain.ts`, `dto.ts`, `api-client.ts`, `job-board-api.ts` | imports them unchanged; `type-tests.ts` proves each schema's output **is** its type, and `jobBoardSchemas` replaces its test stubs |
| [[TanStack Form Capstone - Multi-Step Job Application]] | the apply UI in `apps/web` | supplies `applicationSteps` and `applicationFormSchema` with the same messages; the field names follow the Job Board spec (table in Chapter 5) |
| `apps/api`, the Hono slice (*no topic yet*) | real routes and middleware | `stub-api.ts` plays it with the same Request → Response shape |
| `packages/db`, the [[_SQL\|SQL]] topic's Drizzle side (no capstone yet) | tables, inserts, queries | `stub-api.ts` keeps jobs in a `Map`; `insertJob` only accepts parsed `NewJob` |
| [[Auth Concepts Capstone - Job Board Token API]] | who the user is | the stub hardcodes `userId: "u-stub"` |

Added by this slice (allowed by the Job Board rules): `idSchema` (the spec doesn't fix an id format, so it's "a non-empty string" until `packages/db` decides), the filter names `q`, `salaryMin`, `tags`, `page`, and the field-error body shape.

## The build, as a story

Each chapter goes: **we want → first idea → why it breaks → so instead → the file → now we have**.

### Chapter 1: One list, one enum

- **We want:** `"ceo"` as a role, or `"principal"` as a seniority, rejected at runtime with a readable message.
- **First idea:** `z.enum(["junior", "mid", "senior", "lead"])` written inline in `job.ts`.
- **Why it breaks:** the TypeScript slice already has `SENIORITIES` in `constants.ts` for the types and the dropdowns. A second list drifts the day someone adds `"principal"` to one of them.
- **So instead:** pass the shared `as const` list to `z.enum`. Zod infers the exact literals only from an inline array or an `as const` one, and `constants.ts` already uses `as const`.[^1]

**Create `packages/validators/src/schemas/enums.ts`:** the runtime side of every shared list.
```ts
// One z.enum per `as const` list from constants.ts (the TypeScript slice's file).
// The list stays the single source: the type, the dropdown and the runtime check all read it.
export const roleSchema = z.enum(ROLES)
export const senioritySchema = z.enum(SENIORITIES)
export const jobStatusSchema = z.enum(JOB_STATUSES)
```

**Now we have:** `roleSchema.safeParse("ceo")` fails with `Invalid option: expected one of "candidate"|"employer"|"admin"`, and `type-tests.ts` proves `z.output<typeof roleSchema>` is exactly the TypeScript slice's `Role`.

### Chapter 2: Company and user, with the right formats

- **We want:** a company slug that works in a URL, a website that's a real web page, and `companyId` only on employers.
- **First idea:** `z.string()` everywhere, `z.url()` for the website, and `companyId: idSchema.optional()`.
- **Why it breaks:**
  - `z.url()` accepts `mailto:` links; only `z.httpUrl()` insists on `http`/`https` (see [[Zod Primitives and Strings]]).[^2]
  - `.optional()` outputs `companyId?: string | undefined`. The shared tsconfig has `exactOptionalPropertyTypes`, where the domain's `companyId?: string` means "missing, never `undefined`", so the type test fails.
- **So instead:** `.regex()` for the slug, `z.httpUrl()` for the website, and `.exactOptional()`: "To allow an absent key without allowing an explicit `undefined`, use `.exactOptional()`".[^3] It isn't in the lessons; it's the one-line fix the TypeScript capstone also found.

**Create `packages/validators/src/schemas/company.ts`** (the user part):
```ts
export const userSchema = z.object({
  id: idSchema,
  email: z.email("Not a valid email"),
  name: z.string().trim().min(2, "At least 2 characters"),
  role: roleSchema,
  // employers only. exactOptional: the key may be missing, but never `undefined`,
  // which is what the domain's `companyId?: string` means under exactOptionalPropertyTypes
  companyId: idSchema.exactOptional(),
})
```

**Now we have:** `{ slug: "Acme Labs", website: "mailto:hi@acme.dev" }` gives `slug: "Lowercase letters, digits and dashes only"` and `website: "Must be an http(s) link"`, and a user with `companyId: undefined` is rejected.

### Chapter 3: Job, then create and update without copies

- **We want:** three job shapes: the stored job, "post a job" (no `id`, `postedAt`, `status` or `embedding`; the server sets those) and "edit a job" (any subset, but not `companyId`).
- **First idea:** write `jobSchema` with its salary rule, then derive: `jobSchema.omit({ id: true, … })` and `jobCreateSchema.partial()`.
- **Why it breaks:** two ways, both real.
  1. Reshaping a refined object throws at import time: `.omit() cannot be used on object schemas containing refinements` (same for `.pick()`, `.partial()`, `.exactPartial()`). The docs say it of `.partial()`: "it throws on an object carrying its own refinement".[^4]
  2. `.partial()` makes every field `T | undefined`, so the update schema no longer matches the TypeScript slice's `JobPatch`, and the salary function stops type-checking: *TS2345: … is not assignable to type '{ salaryMin?: number; salaryMax?: number; }' with 'exactOptionalPropertyTypes: true'*.
- **So instead:** keep **`jobFields`** with no object-level rule, derive every variant from it, and attach the rule to each result. Use `.exactPartial()`, which is `.partial()` with `exactOptional()` on every field.[^4]

```mermaid
flowchart TD
  JF["jobFields<br/>(no refine)"] -->|".refine(salary)"| JS["jobSchema<br/>stored job"]
  JF -->|".omit(serverOwned)<br/>.refine(salary)"| JC["jobCreateSchema<br/>POST /jobs"]
  JF -->|".omit(serverOwned + companyId)<br/>.exactPartial().refine(salary)"| JU["jobUpdateSchema<br/>PATCH /jobs/:id"]
  JF -->|".pick(salaries).exactPartial()"| SAL["salaries<br/>(used by when)"]
  JF -->|".pick(card fields)<br/>.extend(postedAt, companyName)"| CARD["jobCardSchema<br/>GET /jobs response"]
```
*One object, five schemas. Refinements go on last, because reshaping a refined object throws.*[^4]

**Pattern**
```ts
const fields = z.object({ /* … */ })                          // no .refine() here
export const full = fields.refine(rule, opts)                 // then refine each variant
export const create = fields.omit({ id: true }).refine(rule, opts)
export const update = fields.omit({ id: true }).exactPartial().refine(rule, opts)
```

**Create `packages/validators/src/schemas/job.ts`** (the derived schemas):
```ts
// What the server owns: it sets id, postedAt and status; the AI slice sets embedding.
const serverOwned = { id: true, postedAt: true, status: true, embedding: true } as const

// "Post a job": POST /jobs and the employer's form.
export const jobCreateSchema = jobFields.omit(serverOwned).refine(salaryInOrder, salaryRule)

// "Edit a job": PATCH /jobs/:id. Any subset of the create fields, but a job can't move
// to another company. exactPartial: a key that is sent is never `undefined`.
export const jobUpdateSchema = jobFields
  .omit({ ...serverOwned, companyId: true })
  .exactPartial()
  .refine(salaryInOrder, salaryRule)
```

Because `z.object` strips unknown keys,[^4] a client that sends `id: "hacked"` or `status: "open"` to `POST /jobs` just loses them, and a PATCH with `companyId` is reduced to `{}`. Tags are cleaned on the way in: `[" React ", "TypeScript"]` becomes `["react", "typescript"]` (`.trim().toLowerCase()`).[^2]

> [!warning] `.extend()` on a refined object: the docs and 4.6.7 differ
> The docs say "Regular `.extend()` will throw an error when used on schemas with refinements" and point to `.safeExtend()`.[^5] In 4.6.7, adding a **new** key worked and kept the refinement; only **overwriting** a key threw (`Cannot overwrite keys on object schemas containing refinements. Use .safeExtend() instead.`). We avoid the question: nothing here extends a refined object. [[Zod Objects and Arrays]] repeats the docs' wording.

**Now we have:** `type-tests.ts` passes `Equal<z.output<typeof jobCreateSchema>, NewJob>` and `Equal<z.output<typeof jobUpdateSchema>, JobPatch>`: the schemas and the TypeScript slice's types are the same shapes, checked by the compiler.

### Chapter 4: Cross-field rules that show up at the right time

- **We want:** "Max salary can't be below min salary" under the max-salary field, and "End date must be on or after the start date" under the right job's end date.
- **First idea:** a plain `.refine()` with `path`, as in [[Zod Refinements and Transforms]].
- **Why it breaks:** a refine runs only when no *non-continuable* issue happened first.[^6] Testing showed what that means in 4.6.7:

| Other problem in the same object | Code | Plain refine runs? |
|---|---|---|
| `title: ""` (too short) | `too_small` | ✅ yes |
| `start: "2024-5-1"` (bad format) | `invalid_format` | ✅ yes, and compares the bad string |
| `seniority: ""` (select not picked yet) | `invalid_value` | ❌ no |
| `remote` missing, `title: 42` | `invalid_type` | ❌ no |

  So the employer who hasn't picked a seniority yet doesn't see the salary error, and a candidate who types `2024-5-1` gets *two* errors: "Use YYYY-MM-DD" and a misleading "end before start".
- **So instead:** the `when` option decides when the refine runs. The docs' Zod pattern: pick the fields the rule reads and run it when *they* parse.[^6]

```mermaid
flowchart TD
  P["object parsed,<br/>issues collected"] --> W{"refine has when?"}
  W -->|"no"| NC{"any non-continuable issue?<br/>wrong type, missing key, bad enum value"}
  NC -->|"yes"| SKIP["refine skipped"]
  NC -->|"no"| RUN["refine runs"]
  W -->|"yes"| WF{"when(payload) true?"}
  WF -->|"yes"| RUN
  WF -->|"no"| SKIP
```
*With `when`, our function decides instead of the default rule. Ours says "run if the salaries (or dates) themselves are valid".*[^6]

**Pattern** (from the docs)
```ts
const schema = base.refine(rule, {
  path: ["confirmPassword"],
  when(payload) {                                   // run if just these two fields are valid
    return base.pick({ password: true, confirmPassword: true }).safeParse(payload.value).success
  },
})
```

**In the job board** (`src/schemas/job.ts`):
```ts
// Just the two salaries, each optional: "are the salaries themselves valid?"
const salaries = jobFields.pick({ salaryMin: true, salaryMax: true }).exactPartial()

const salaryRule = {
  error: "Max salary can't be below min salary",
  path: ["salaryMax"], // show it under the max field, not on the whole form
  // By default a refine is skipped while any field has a wrong type, a missing key or a
  // value outside an enum, so an unpicked seniority would hide this message. Run it as soon
  // as the salaries are valid, and never on a body that isn't an object.
  when: (payload: z.core.ParsePayload) => salaries.safeParse(payload.value).success,
}
```
`salaryInOrder` only compares when both values are there, because a PATCH may send one of them. Chapter 9 handles the PATCH that sends only one.

> [!warning] The surprise, found by testing: `when` let the refine see `undefined`
> The first `when` was the docs' Zod Mini variant: "no issue has `salaryMin` or `salaryMax` as its first path key". A `POST /jobs` with a body that isn't JSON then **crashed** the handler: `TypeError: Cannot read properties of undefined (reading 'salaryMin')`.
> **Why:** the only issue was "expected object, received undefined", at path `[]`, so the check said "run", and the refine read a property of `undefined`. The docs warn that `when` "can absolutely be abused in ways that will increase the probability of uncaught errors".[^6]
> **Fix:** the `salaries.safeParse(payload.value)` version above fails on anything that isn't an object, so the refine never sees one.

**In the apply form** (`src/schemas/application.ts`), the same shape for dates:
```ts
const bothDates = experienceFields.pick({ start: true, end: true })

export const experienceEntrySchema = experienceFields.refine(
  (job) => job.end >= job.start, // ISO dates compare correctly as strings
  {
    error: "End date must be on or after the start date",
    path: ["end"], // two fields, so the rule lives on the object; `path` puts it under `end`
    // A bad format ("2024-5-1") does NOT stop a refine, so comparing it would add a second,
    // misleading error. Compare only when both dates are real ISO dates.
    when: (payload) => bothDates.safeParse(payload.value).success,
  },
)
```

> [!warning] This corrects [[Zod Refinements and Transforms]]
> That lesson says a bad `end` date stops the date-order refine. In 4.6.7 a format error is continuable, so the refine runs; it only *looks* skipped when the string comparison happens to pass (e.g. `"not-a-date" >= "2022-05-01"` is true). The test `a malformed start gets ONE message` pins the behavior.

**Now we have:** `{ seniority: "", salaryMin: 90000, salaryMax: 70000 }` reports both the seniority and the salary at once, and `start: "2024-5-1"` gets only "Use YYYY-MM-DD".

### Chapter 5: The apply flow: steps composed into one

- **We want:** the [[TanStack Form Capstone - Multi-Step Job Application|TanStack Form capstone]]'s apply flow to validate each step on "Next" and the whole thing on "Send", and the API to accept the same data, all from one file.
- **First idea:** the form keeps its own `apply-schema.ts`, the API writes its own.
- **Why it breaks:** two copies of "end ≥ start". Also the form capstone's names (`portfolio`, `work.jobs[i].title`) don't match the Job Board spec (`portfolioUrl`, `experience[i].role`), so its data couldn't reach the API as-is.
- **So instead:** one schema per step, keyed by the top-level field it fills, composed with `z.object(applicationSteps)`. The API's version is the same object `.extend()`ed with `jobId`, which comes from the URL, not a field.[^5]

```mermaid
flowchart TB
  P["personalSchema<br/>step 1"] --> FORM["applicationFormSchema<br/>z.object(applicationSteps)"]
  X["experienceSchema<br/>step 2: array of experienceEntrySchema"] --> FORM
  FORM -->|".extend({ jobId })"| CREATE["applicationCreateSchema<br/>POST /applications"]
  P --> RESP["applicationResponseSchema<br/>(Chapter 8)"]
  X --> RESP
```
*The steps are the source. The form, the API and the response schema all compose them, so a rule lives in one place.*

**One trap: the empty portfolio field.** The form holds `""` for an empty input, but the stored application should have no `portfolioUrl` at all (the domain says `portfolioUrl?: string`).
- `z.httpUrl().optional()` rejects `""` (see [[Zod Primitives and Strings]]).
- `z.preprocess("" → undefined)` with `.optional()` drops the key at runtime, but its output type is `string | undefined`, which `exactOptionalPropertyTypes` rejects (*TS2375*).
- So the field accepts `""`, and an object `.transform()` drops the key. The **input** type allows `""`; the **output** never has it.[^8]

**Create `packages/validators/src/schemas/application.ts`** (step 1 and the composition):
```ts
export const personalSchema = z
  .object({
    name: z.string().trim().min(2, "At least 2 characters"),
    email: z.email("Not a valid email"),
    // An empty input holds "", so "" must pass. Anything else must be a web page.
    portfolioUrl: z.union([z.literal(""), z.httpUrl("Must be an http(s) link")]).exactOptional(),
  })
  // The form may send "", the stored application never has it: drop the key instead.
  .transform(({ portfolioUrl, ...rest }) => (portfolioUrl ? { ...rest, portfolioUrl } : rest))

// Each step keyed by the top-level field it fills, so the form can validate one step at a time.
export const applicationSteps = { personal: personalSchema, experience: experienceSchema }

// The whole apply form: the steps composed, so a skipped step still fails the final submit.
export const applicationFormSchema = z.object(applicationSteps)
```
Empty dates get their own message through an error function, which sees the issue's `input`:[^12]
```ts
const isoDay = (label: string) =>
  z.iso.date({
    error: (iss) => (iss.input === "" || iss.input === undefined ? `${label} is required` : "Use YYYY-MM-DD"),
  })
```

**What the TanStack Form capstone would change to import these** (its note isn't edited here):

| TanStack Form capstone today | `@job-board/validators` |
|---|---|
| `apply-schema.ts` with its own schemas | `import { applicationSteps, applicationFormSchema, type ApplicationFormValues }` |
| `personal.portfolio`, `z.url()` | `personal.portfolioUrl`, `z.httpUrl()` |
| group `work` with `jobs[i].{company, title, start, end}` | group `experience`, an array of `{company, role, start, end}` |
| `start`/`end`: `z.string().min(1)` | `z.iso.date()` with "Start date is required" / "Use YYYY-MM-DD" |
| `position` step (`role`, `stack`, `startDate`) | not in the Job Board's `Application`: stays in the form slice, or gets added to the spec first |
| messages "At least 2 characters", "Not a valid email", "Add at least one job", "End date must be on or after the start date" | the same |
| `type Application = z.input<…>` | `ApplicationFormValues = z.input<typeof applicationFormSchema>` |

**Now we have:** `applicationSteps.personal` and `applicationSteps.experience` validate alone, the composed schema names nested errors `personal.email` and `experience[0].end`, and `{ portfolioUrl: "" }` comes out as no key. Run against `@tanstack/form-core` 1.33.6, a `FormGroupApi` named `experience` (an array value) blocked "Next" and put the date error on the `experience[0].end` field (see Verified).

### Chapter 6: Query-string filters: strings in, types out

- **We want:** `GET /jobs?remote=true&salaryMin=50000&tags=react,ts` as `{ remote: true, salaryMin: 50000, tags: ["react", "ts"], page: 1 }`.
- **First idea:** `z.boolean()` and `z.number()`, or `z.coerce.boolean()` and `z.coerce.number()`.
- **Why it breaks:**
  - every query value is a string, so `z.boolean()` rejects `"true"`;
  - `z.coerce.boolean()` is `Boolean(input)`, so `"false"` becomes `true`;[^7]
  - `z.coerce.number()` has input type `unknown`, so `z.input` stops describing the query;[^7]
  - `salaryMin=` (an empty box) coerces to `0` and silently filters on it.
- **So instead:** `z.stringbool()` ("true"/"false"/"yes"/"no"/… → boolean, anything else an error),[^7] `z.coerce.number<string>()` (input type `string`),[^7] a `.transform()` for the comma list, `.default(1)` for the page,[^9] and a tiny `queryToObject` that drops empty values before parsing.

```mermaid
flowchart TB
  URL["?remote=true&salaryMin=50000<br/>&tags=React,%20ts&salaryMin="] -->|"queryToObject"| IN["z.input<br/>{ remote: 'true', salaryMin: '50000', tags: 'React, ts' }"]
  IN -->|"jobFiltersSchema.safeParse"| OUT["z.output<br/>{ remote: true, salaryMin: 50000, tags: ['react','ts'], page: 1 }"]
  IN -->|"remote=maybe, page=0"| ERR["400<br/>fieldErrors.remote, fieldErrors.page"]
```
*The input type is all strings; the output type is what the handler wants. `type-tests.ts` checks both sides.*[^8]

**Create `packages/validators/src/schemas/job-filters.ts`** (the schema):
```ts
export const jobFiltersSchema = z.object({
  q: z.string().trim().min(2, "Search for at least 2 characters").exactOptional(),
  remote: z.stringbool().exactOptional(), // "true"/"false"/"yes"/"no"… → boolean; "maybe" → error
  seniority: senioritySchema.exactOptional(),
  // <string>: the input is a string, not `unknown`, so z.input stays honest
  salaryMin: z.coerce.number<string>().int("Whole numbers only").min(0).exactOptional(),
  tags: z
    .string()
    .transform((s) => s.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)) // "React, ts" → ["react","ts"]
    .exactOptional(),
  page: z.coerce.number<string>().int().min(1, "Pages start at 1").default(1),
})
```

| Field | `z.input` | `z.output` |
|---|---|---|
| `remote` | `string \| undefined` | `boolean \| undefined` |
| `salaryMin` | `string \| undefined` | `number \| undefined` |
| `tags` | `string \| undefined` | `string[] \| undefined` |
| `page` | `string \| undefined` | `number` (the default fills it) |

**Now we have:** typed filters for the handler, and `?remote=maybe&salaryMin=lots&page=0` returns three field errors instead of a wrong result. The output also fits the TypeScript slice's `JobSearch`, so the client can send parsed filters back.

### Chapter 7: One error shape for the form and the 400

- **We want:** `{ "personal.email": "Not a valid email", "experience[0].end": "…" }`, used by the API's 400 body and pluggable into the form's server-error slot.
- **First idea:** `z.flattenError(error)`.
- **Why it breaks:** it's made for flat schemas.[^11] On the application it gives `fieldErrors: { personal: ["Not a valid email"], experience: ["End date must be on or after the start date"] }`: the index and the field are gone, so no input can show it.
- **So instead:** map each issue's `path` to the name TanStack Form uses for that field (the mapper from [[Zod Error Messages]]), keep the first message per field, and collect path-less issues as `formErrors`. `z.prettifyError` prints the same `experience[0].end` style for logs.[^11]

**Create `packages/validators/src/schemas/field-errors.ts`** (the core):
```ts
// ["experience", 0, "end"] → "experience[0].end", the name TanStack Form gives that field.
export function toFieldName(path: readonly PropertyKey[]): string {
  return path.reduce<string>((name, key) => {
    if (typeof key === "number") return `${name}[${key}]` // array index
    return name ? `${name}.${String(key)}` : String(key) // object key
  }, "")
}
```

```mermaid
sequenceDiagram
  actor C as Candidate
  participant F as Apply form (apps/web)
  participant A as POST /applications
  participant S as applicationCreateSchema
  participant E as validationErrorBody
  C->>F: Send
  F->>A: JSON body
  A->>S: safeParse(body as unknown)
  alt invalid
    S-->>A: ZodError with issues and paths
    A->>E: issues to field names
    E-->>A: error, formErrors, fieldErrors
    A-->>F: 400 with that body
    F-->>C: message under experience[0].end
  else valid
    S-->>A: parsed data, no empty portfolioUrl
    A-->>F: 201 Application
  end
```
*The form shows server errors with the same keys it uses for its own fields: in TanStack Form, `onSubmitAsync` returns `{ form: body.formErrors[0], fields: body.fieldErrors }` (see [[TanStack Form Validation]]).*

The 400 holds messages and field names only. Zod leaves input values out of issues by default, "to prevent unintentional logging of potentially sensitive input data", so nothing the candidate typed is echoed back.[^12]

**Now we have:** one `ValidationErrorBody` type, the same for every endpoint.

### Chapter 8: Real response schemas for the TypeScript slice's client

- **We want:** `api.listJobs()` and `api.apply()` from the TypeScript slice returning real `Date`s and the right application shape, checked at runtime.
- **First idea:** keep the stub schemas in that slice's test file.
- **Why it breaks:** stubs check nothing real (`id: z.string()`, no date order), and that slice says "The Zod slice supplies the real schemas".
- **So instead:**
  - `jobCardSchema` is `jobFields.pick(…)` plus `.extend()` that overwrites `postedAt` with "ISO string in, `Date` out". `.extend()` can overwrite keys, which is safe here because `jobFields` has no refinement.[^5][^8]
  - `applicationResponseSchema` is a `z.discriminatedUnion("status", …)`, one object per status like the TypeScript slice's union.[^13] Its literals come from `applicationStatusSchema.enum`, so a typo is a compile error.[^1]
  - `satisfies JobBoardSchemas` fails to compile if any schema's output isn't what the endpoint promises.

**Create `packages/validators/src/schemas/responses.ts`** (the union and the wiring):
```ts
const S = applicationStatusSchema.enum // { submitted: "submitted", … }: a typo is a compile error

// One shape per status, picked by the `status` key, like the TypeScript slice's union.
export const applicationResponseSchema = z.discriminatedUnion("status", [
  z.object({ ...applicationBase, status: z.literal(S.submitted) }),
  z.object({ ...applicationBase, status: z.literal(S.reviewing), reviewer: z.string() }),
  z.object({ ...applicationBase, status: z.literal(S.rejected), reason: z.string() }),
  z.object({ ...applicationBase, status: z.literal(S.offer), salary: z.int().min(0), currency: currencySchema }),
])

// The real schemas for the TypeScript slice's API client. `satisfies` fails to compile
// if any schema's OUTPUT isn't exactly what that endpoint promises.
export const jobBoardSchemas = {
  listJobs: jobListResponseSchema,
  getApplication: applicationResponseSchema,
  apply: applicationResponseSchema,
} satisfies JobBoardSchemas
```

**Now we have:** `createJobBoardApi(client, jobBoardSchemas)` compiles, and its results carry `Date`s.

### Chapter 9: A stand-in API to run it all

- **We want:** to prove the schemas work as an API uses them, without Hono or a database, which other slices own.
- **First idea:** test every schema alone and trust the wiring.
- **Why it breaks:** the PATCH rule only shows up in a real request. `{ salaryMax: 50000 }` passes `jobUpdateSchema` (there's no `salaryMin` to compare with), but the stored job has `salaryMin: 70000`.
- **So instead:** a tiny `createStubApi()` with Request → Response routes, in-memory `Map`s for the DB, and the TypeScript slice's real client pointed at it through an injected `fetch`. The PATCH route merges the patch into the stored job and parses the **whole** job again.

```mermaid
sequenceDiagram
  participant E as Employer
  participant H as PATCH /jobs/j1 (stub)
  participant U as jobUpdateSchema
  participant J as jobSchema
  participant D as jobs Map (stub DB)
  E->>H: salaryMax 50000
  H->>D: get j1, salaryMin is 70000
  H->>U: safeParse(patch)
  U-->>H: ok, nothing to compare
  H->>J: safeParse(stored merged with patch)
  J-->>H: salaryMax issue
  H-->>E: 400, fieldErrors.salaryMax
  Note over D: nothing written
```
*A partial schema can only check what was sent. The full schema, on the merged result, is the real guard.*

**Create `packages/validators/src/schemas/stub-api.ts`** (the PATCH route):
```ts
      const patch = jobUpdateSchema.safeParse(await readJson(req))
      if (!patch.success) return json(validationErrorBody(patch.error), 400)
      // A patch with only salaryMax can't be compared with a salaryMin it doesn't have.
      // Merge with the stored job, then check the WHOLE job again.
      const merged = jobSchema.safeParse({ ...current, ...patch.data })
      if (!merged.success) return json(validationErrorBody(merged.error), 400)
```
Every route reads the body as `unknown` and hands it to `.safeParse()`, which returns a result instead of throwing.[^10] `insertJob(input: NewJob)` is typed with the parsed shape, so the fake DB can't be called with an unchecked body.

> [!ai] Added context, not from a source
> "Same shape as a Hono handler" means `(Request) => Response`, the Fetch API types. Hono handlers return a `Response`, so moving these routes into `apps/api` is mostly a copy; the Hono slice (*no topic yet*) owns that. `Response.json()` serializes `Date`s with `toJSON()`, which is why the wire carries ISO strings.

**Now we have:** the whole request path for jobs and applications runs in a test in about 100 ms.

### Chapter 10: The package, and tests at two levels

- **We want:** the schemas type-checked against the TypeScript slice, and behavior tests that run with no build.
- **First idea:** keep the TypeScript slice's `package.json` as it is.
- **Why it breaks:** `zod` is a dev dependency there (only its tests used it), but now `apps/web` and `apps/api` run Zod code from this package. And `node --test src/*.test.ts` doesn't look inside `src/schemas/`.
- **So instead:** `zod` moves to `dependencies`, and the test script uses a glob: `node --test "src/**/*.test.ts"`.
  - `type-tests.ts`: `Equal`/`Assignable` checks, including **input vs output** (`z.input<…>["page"]` is `string | undefined`, `z.output<…>["page"]` is `number`) and a `@ts-expect-error` that a PATCH can't send `title: undefined`.
  - `schemas.test.ts`: each schema alone (18 tests).
  - `stub-api.test.ts`: whole requests through the TypeScript slice's client (8 tests).

**Now we have:** `npm run typecheck` and `npm test` cover both slices of the package: 38 tests (12 from the TypeScript slice, 26 from this one).

## Run it

```bash
npm i                                   # at the monorepo root (npm workspaces)
npm run typecheck -w @job-board/validators
npm test -w @job-board/validators
```
**You should see:** `tsc` exit with no output, then `ℹ tests 38` and `ℹ pass 38`.

## Verified

> [!ai] Verified (2026-11-29): type-checked and run
> **Versions:** `zod` 4.6.7 (npm `latest` on 2026-11-29, same as the source note; docs re-fetched from `colinhacks/zod` main at `43f0ef43ff`), TypeScript 7.0.2 (`tsc -p .` and `tsc -p . --strict`, the shared base with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`, exit 0), Node.js 26.13.1, `@types/node` 24.19.4, npm 11.20.0, in an npm-workspaces copy of the monorepo with the TypeScript slice's 14 files extracted unchanged from its note.
> **`node --test "src/**/*.test.ts"`: 38 of 38 passed**, among them:
> 1. Reshaping a refined object throws (`.omit()` and `.partial()` messages checked).
> 2. `seniority: ""` plus bad salaries reports both errors with `when`, and only seniority without it.
> 3. `start: "2024-5-1"` gets one message, not a second "end before start".
> 4. `portfolioUrl: ""` goes in, no key comes out; nothing empty is stored.
> 5. `?remote=true&salaryMin=50000&tags=React,%20ts&seniority=senior` parses to `{ remote: true, salaryMin: 50000, tags: ["react","ts"], seniority: "senior", page: 1 }`; `salaryMin=` means no filter.
> 6. `POST /jobs` with a body that isn't JSON is a 400 (this test found the crash in Chapter 4).
> 7. `PATCH /jobs/j1 { salaryMax: 50000 }` is a 400 and writes nothing; `{ companyId: "c2" }` is stripped.
> 8. `POST /applications` returns `fieldErrors` keyed `personal.name`, `personal.portfolioUrl`, `experience[0].end`.
> 9. Through the TypeScript slice's client: `listJobs` cards and `apply` results carry real `Date`s, and its `statusLabel` works on the result.
>
> **Type-level:** every line of `type-tests.ts` holds. Flipping one claim (`z.output<…>["page"]` to `string`), using `.partial()` instead of `.exactPartial()`, or `.optional()` instead of `.exactOptional()` on `companyId` each made `tsc` fail (TS2344 or TS2345). The Chapter 5 claim about `z.preprocess` + `.optional()` was checked the same way (TS2375).
> **TanStack Form check (not in the package):** with `@tanstack/form-core` 1.33.6 in a separate workspace, `validators.onSubmit: applicationFormSchema` put "Not a valid email" on `personal.email` and the date error on `experience[0].end`; a `FormGroupApi` named `personal` blocked and then allowed `onGroupSubmit`; one named `experience` (an array value) did the same, and "Add at least one job" landed on the `experience` field's errors. That script used `as any` on the group options and was run, not type-checked.
> **Not verified:** React, the real Hono API, Drizzle or PostgreSQL, a browser. The "Run it" commands ran from a workspace root holding only `packages/config`, `packages/validators` and the form-core check, not the full monorepo.

## The code

All 14 files this slice adds or changes, exactly as verified. The TypeScript slice's other files (`constants.ts`, `domain.ts`, `dto.ts`, `application.ts`, `result.ts`, `assert-never.ts`, `api-client.ts`, `job-board-api.ts`, `type-tests.ts`, the two tests, `tsconfig.json`) are unchanged; see [[TypeScript Capstone - Job Board Domain and API Client]].

> [!example]- `packages/validators/package.json`: the package: zod as a dependency, the test glob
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
>     "test": "node --test \"src/**/*.test.ts\""
>   },
>   "dependencies": {
>     "zod": "4.6.7"
>   },
>   "devDependencies": {
>     "@types/node": "24.19.4",
>     "typescript": "7.0.2"
>   }
> }
> ```

> [!example]- `packages/validators/src/index.ts`: the public surface, one line added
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
> export * from "./schemas/index.ts" // added by the Zod slice: the runtime schemas
> ```

> [!example]- `packages/validators/src/schemas/enums.ts`: the shared lists as z.enum
> ```ts
> import * as z from "zod"
> import { APPLICATION_STATUSES, CURRENCIES, JOB_STATUSES, ROLES, SENIORITIES } from "../constants.ts"
>
> // One z.enum per `as const` list from constants.ts (the TypeScript slice's file).
> // The list stays the single source: the type, the dropdown and the runtime check all read it.
> export const roleSchema = z.enum(ROLES)
> export const senioritySchema = z.enum(SENIORITIES)
> export const jobStatusSchema = z.enum(JOB_STATUSES)
> export const applicationStatusSchema = z.enum(APPLICATION_STATUSES)
> export const currencySchema = z.enum(CURRENCIES)
>
> // Ids are strings in the domain. Their exact format belongs to packages/db.
> export const idSchema = z.string().min(1, "Missing id")
> ```

> [!example]- `packages/validators/src/schemas/company.ts`: Company and User
> ```ts
> import * as z from "zod"
> import { idSchema, roleSchema } from "./enums.ts"
>
> export const companySchema = z.object({
>   id: idSchema,
>   name: z.string().trim().min(2, "At least 2 characters").max(100),
>   // the URL part: /companies/acme-labs
>   slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, digits and dashes only"),
>   website: z.httpUrl("Must be an http(s) link"), // not z.url(): that also accepts mailto:
> })
>
> // "Add a company": the server picks the id.
> export const companyCreateSchema = companySchema.omit({ id: true })
>
> export const userSchema = z.object({
>   id: idSchema,
>   email: z.email("Not a valid email"),
>   name: z.string().trim().min(2, "At least 2 characters"),
>   role: roleSchema,
>   // employers only. exactOptional: the key may be missing, but never `undefined`,
>   // which is what the domain's `companyId?: string` means under exactOptionalPropertyTypes
>   companyId: idSchema.exactOptional(),
> })
> ```

> [!example]- `packages/validators/src/schemas/job.ts`: job fields, the salary rule, create and update
> ```ts
> import * as z from "zod"
> import { currencySchema, idSchema, jobStatusSchema, senioritySchema } from "./enums.ts"
>
> const tagNameSchema = z.string().trim().toLowerCase().min(1, "Empty tag").max(30, "Tags are 30 characters max")
>
> // The plain fields, with NO object-level rule. Every job schema is derived from this one,
> // because .omit(), .pick() and .partial() throw on an object that already has a .refine().
> export const jobFields = z.object({
>   id: idSchema,
>   companyId: idSchema,
>   title: z.string().trim().min(3, "At least 3 characters").max(120),
>   description: z.string().trim().min(20, "Tell candidates a bit more (20+ characters)"),
>   location: z.string().trim().min(2, "Where is the job?"),
>   remote: z.boolean(),
>   seniority: senioritySchema,
>   salaryMin: z.int("Whole numbers only").min(0, "Can't be negative"),
>   salaryMax: z.int("Whole numbers only").min(0, "Can't be negative"),
>   currency: currencySchema,
>   tags: z.array(tagNameSchema).max(10, "At most 10 tags"),
>   postedAt: z.date(),
>   status: jobStatusSchema,
>   embedding: z.array(z.number()).nullable(), // null until the AI slice computes it
> })
>
> // The cross-field rule, written once and attached to every schema that has salaries.
> // Both may be missing in a PATCH, so it only compares when both are there.
> function salaryInOrder(job: { salaryMin?: number; salaryMax?: number }): boolean {
>   return job.salaryMin === undefined || job.salaryMax === undefined || job.salaryMax >= job.salaryMin
> }
>
> // Just the two salaries, each optional: "are the salaries themselves valid?"
> const salaries = jobFields.pick({ salaryMin: true, salaryMax: true }).exactPartial()
>
> const salaryRule = {
>   error: "Max salary can't be below min salary",
>   path: ["salaryMax"], // show it under the max field, not on the whole form
>   // By default a refine is skipped while any field has a wrong type, a missing key or a
>   // value outside an enum, so an unpicked seniority would hide this message. Run it as soon
>   // as the salaries are valid, and never on a body that isn't an object.
>   when: (payload: z.core.ParsePayload) => salaries.safeParse(payload.value).success,
> }
>
> // What the server owns: it sets id, postedAt and status; the AI slice sets embedding.
> const serverOwned = { id: true, postedAt: true, status: true, embedding: true } as const
>
> // A stored job (what packages/db returns).
> export const jobSchema = jobFields.refine(salaryInOrder, salaryRule)
>
> // "Post a job": POST /jobs and the employer's form.
> export const jobCreateSchema = jobFields.omit(serverOwned).refine(salaryInOrder, salaryRule)
>
> // "Edit a job": PATCH /jobs/:id. Any subset of the create fields, but a job can't move
> // to another company. exactPartial: a key that is sent is never `undefined`.
> export const jobUpdateSchema = jobFields
>   .omit({ ...serverOwned, companyId: true })
>   .exactPartial()
>   .refine(salaryInOrder, salaryRule)
> ```

> [!example]- `packages/validators/src/schemas/application.ts`: the apply flow's steps, composed
> ```ts
> import * as z from "zod"
> import { idSchema } from "./enums.ts"
>
> // Step 1 · About you
> export const personalSchema = z
>   .object({
>     name: z.string().trim().min(2, "At least 2 characters"),
>     email: z.email("Not a valid email"),
>     // An empty input holds "", so "" must pass. Anything else must be a web page.
>     portfolioUrl: z.union([z.literal(""), z.httpUrl("Must be an http(s) link")]).exactOptional(),
>   })
>   // The form may send "", the stored application never has it: drop the key instead.
>   .transform(({ portfolioUrl, ...rest }) => (portfolioUrl ? { ...rest, portfolioUrl } : rest))
>
> // <input type="date"> sends "" when empty and "YYYY-MM-DD" otherwise.
> const isoDay = (label: string) =>
>   z.iso.date({
>     error: (iss) => (iss.input === "" || iss.input === undefined ? `${label} is required` : "Use YYYY-MM-DD"),
>   })
>
> // One past job. Field names from the Job Board spec: experience [{company, role, start, end}].
> const experienceFields = z.object({
>   company: z.string().trim().min(1, "Company is required"),
>   role: z.string().trim().min(1, "Role is required"),
>   start: isoDay("Start date"),
>   end: isoDay("End date"),
> })
> const bothDates = experienceFields.pick({ start: true, end: true })
>
> export const experienceEntrySchema = experienceFields.refine(
>   (job) => job.end >= job.start, // ISO dates compare correctly as strings
>   {
>     error: "End date must be on or after the start date",
>     path: ["end"], // two fields, so the rule lives on the object; `path` puts it under `end`
>     // A bad format ("2024-5-1") does NOT stop a refine, so comparing it would add a second,
>     // misleading error. Compare only when both dates are real ISO dates.
>     when: (payload) => bothDates.safeParse(payload.value).success,
>   },
> )
>
> // Step 2 · Work experience
> export const experienceSchema = z
>   .array(experienceEntrySchema)
>   .min(1, "Add at least one job")
>   .max(10, "List at most 10 jobs")
>
> // Each step keyed by the top-level field it fills, so the form can validate one step at a time.
> export const applicationSteps = { personal: personalSchema, experience: experienceSchema }
>
> // The whole apply form: the steps composed, so a skipped step still fails the final submit.
> export const applicationFormSchema = z.object(applicationSteps)
>
> // POST /applications: the form plus the job it's for (from the URL, not a form field).
> export const applicationCreateSchema = applicationFormSchema.extend({ jobId: idSchema })
>
> // The form holds what the user typed: the INPUT type ("" allowed for portfolioUrl).
> export type ApplicationFormValues = z.input<typeof applicationFormSchema>
> ```

> [!example]- `packages/validators/src/schemas/job-filters.ts`: query string in, typed filters out
> ```ts
> import * as z from "zod"
> import { senioritySchema } from "./enums.ts"
>
> // GET /jobs?q=react&remote=true&seniority=senior&salaryMin=50000&tags=react,ts&page=2
> // Every query value is a string. The INPUT type says so; the OUTPUT type is what the code wants.
> export const jobFiltersSchema = z.object({
>   q: z.string().trim().min(2, "Search for at least 2 characters").exactOptional(),
>   remote: z.stringbool().exactOptional(), // "true"/"false"/"yes"/"no"… → boolean; "maybe" → error
>   seniority: senioritySchema.exactOptional(),
>   // <string>: the input is a string, not `unknown`, so z.input stays honest
>   salaryMin: z.coerce.number<string>().int("Whole numbers only").min(0).exactOptional(),
>   tags: z
>     .string()
>     .transform((s) => s.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)) // "React, ts" → ["react","ts"]
>     .exactOptional(),
>   page: z.coerce.number<string>().int().min(1, "Pages start at 1").default(1),
> })
>
> export type JobFiltersInput = z.input<typeof jobFiltersSchema> // all strings, all optional
> export type JobFilters = z.output<typeof jobFiltersSchema> // booleans, numbers, arrays; page always set
>
> // URLSearchParams → a plain object for the schema. An empty value ("salaryMin=") means
> // "no filter": left in, z.coerce.number would turn "" into 0 and filter on it.
> export function queryToObject(params: URLSearchParams): Record<string, string> {
>   const out: Record<string, string> = {}
>   for (const [key, value] of params) {
>     if (value.trim() !== "") out[key] = value
>   }
>   return out
> }
> ```

> [!example]- `packages/validators/src/schemas/field-errors.ts`: issues to field-keyed messages
> ```ts
> import type * as z from "zod"
>
> // One shape for every validation failure: the form shows it, and the API sends it as a 400.
> export interface FieldErrors {
>   formErrors: string[] // issues with no field (path [])
>   fieldErrors: Record<string, string> // "experience[0].end" → its first message
> }
>
> export interface ValidationErrorBody extends FieldErrors {
>   error: "validation"
> }
>
> // ["experience", 0, "end"] → "experience[0].end", the name TanStack Form gives that field.
> export function toFieldName(path: readonly PropertyKey[]): string {
>   return path.reduce<string>((name, key) => {
>     if (typeof key === "number") return `${name}[${key}]` // array index
>     return name ? `${name}.${String(key)}` : String(key) // object key
>   }, "")
> }
>
> export function toFieldErrors(error: z.ZodError): FieldErrors {
>   const formErrors: string[] = []
>   const fieldErrors: Record<string, string> = {}
>   for (const issue of error.issues) {
>     if (issue.path.length === 0) formErrors.push(issue.message)
>     else fieldErrors[toFieldName(issue.path)] ??= issue.message // keep the first message per field
>   }
>   return { formErrors, fieldErrors }
> }
>
> // The 400 body. Messages and field names only: Zod leaves input values out of issues by default.
> export function validationErrorBody(error: z.ZodError): ValidationErrorBody {
>   return { error: "validation", ...toFieldErrors(error) }
> }
> ```

> [!example]- `packages/validators/src/schemas/responses.ts`: response schemas for the TypeScript slice's client
> ```ts
> import * as z from "zod"
> import type { JobBoardSchemas } from "../job-board-api.ts"
> import { experienceSchema, personalSchema } from "./application.ts"
> import { applicationStatusSchema, currencySchema, idSchema } from "./enums.ts"
> import { jobFields } from "./job.ts"
>
> // JSON has no Date: the server sends ISO strings, the app wants Dates.
> // Input string, output Date, so z.input and z.output differ here too.
> const isoDateTime = z.iso.datetime().transform((s) => new Date(s))
>
> // One card in the job list: picked from the job fields, so a renamed field breaks here too.
> export const jobCardSchema = jobFields
>   .pick({
>     id: true,
>     title: true,
>     location: true,
>     remote: true,
>     seniority: true,
>     salaryMin: true,
>     salaryMax: true,
>     currency: true,
>   })
>   .extend({ postedAt: isoDateTime, companyName: z.string() }) // overwrite: string on the wire
>
> export const jobListResponseSchema = z.object({
>   items: z.array(jobCardSchema),
>   page: z.int().min(1),
>   total: z.int().min(0),
> })
>
> // The fields every stored application has, reused by each status below.
> const applicationBase = {
>   id: idSchema,
>   jobId: idSchema,
>   userId: idSchema,
>   personal: personalSchema,
>   experience: experienceSchema,
>   createdAt: isoDateTime,
> }
>
> const S = applicationStatusSchema.enum // { submitted: "submitted", … }: a typo is a compile error
>
> // One shape per status, picked by the `status` key, like the TypeScript slice's union.
> export const applicationResponseSchema = z.discriminatedUnion("status", [
>   z.object({ ...applicationBase, status: z.literal(S.submitted) }),
>   z.object({ ...applicationBase, status: z.literal(S.reviewing), reviewer: z.string() }),
>   z.object({ ...applicationBase, status: z.literal(S.rejected), reason: z.string() }),
>   z.object({ ...applicationBase, status: z.literal(S.offer), salary: z.int().min(0), currency: currencySchema }),
> ])
>
> // The real schemas for the TypeScript slice's API client. `satisfies` fails to compile
> // if any schema's OUTPUT isn't exactly what that endpoint promises.
> export const jobBoardSchemas = {
>   listJobs: jobListResponseSchema,
>   getApplication: applicationResponseSchema,
>   apply: applicationResponseSchema,
> } satisfies JobBoardSchemas
> ```

> [!example]- `packages/validators/src/schemas/index.ts`: the schemas' public surface
> ```ts
> // The Zod half of @job-board/validators. Re-exported from ../index.ts.
> export * from "./application.ts"
> export * from "./company.ts"
> export * from "./enums.ts"
> export * from "./field-errors.ts"
> export * from "./job-filters.ts"
> export * from "./job.ts"
> export * from "./responses.ts"
> ```

> [!example]- `packages/validators/src/schemas/stub-api.ts`: stand-in for apps/api and packages/db
> ```ts
> import type { Application } from "../application.ts"
> import type { Company, Job } from "../domain.ts"
> import type { JobCard, NewJob } from "../dto.ts"
> import { applicationCreateSchema } from "./application.ts"
> import { validationErrorBody } from "./field-errors.ts"
> import { jobFiltersSchema, queryToObject } from "./job-filters.ts"
> import { jobCreateSchema, jobSchema, jobUpdateSchema } from "./job.ts"
>
> // A STAND-IN, not part of the package's public surface. It plays apps/api (owned by the
> // Hono slice) and packages/db (owned by the SQL/Drizzle slice) with in-memory Maps, so the
> // tests can run a whole request. Same shape as a Hono handler: a Request in, a Response out.
>
> const PAGE_SIZE = 20
> const json = (body: unknown, status = 200) => Response.json(body, { status }) // Dates → ISO strings
>
> async function readJson(req: Request): Promise<unknown> {
>   try {
>     return await req.json()
>   } catch {
>     return undefined // not JSON: the schema reports it like any other bad body
>   }
> }
>
> export function createStubApi(seed: { companies: Company[]; jobs: Job[] }) {
>   const companies = new Map(seed.companies.map((c) => [c.id, c]))
>   const jobs = new Map(seed.jobs.map((j) => [j.id, j]))
>   const applications = new Map<string, Application>()
>   let counter = 0
>   const newId = (prefix: string) => `${prefix}${++counter}`
>
>   // packages/db stand-in: it only ever receives PARSED input, then adds the server-owned fields.
>   function insertJob(input: NewJob): Job {
>     const job: Job = { ...input, id: newId("j"), postedAt: new Date(), status: "draft", embedding: null }
>     jobs.set(job.id, job)
>     return job
>   }
>
>   function toCard(job: Job): JobCard {
>     const { id, title, location, remote, seniority, salaryMin, salaryMax, currency, postedAt } = job
>     const companyName = companies.get(job.companyId)?.name ?? "Unknown company"
>     return { id, title, location, remote, seniority, salaryMin, salaryMax, currency, postedAt, companyName }
>   }
>
>   async function handle(req: Request): Promise<Response> {
>     const url = new URL(req.url)
>     const [, resource, id] = url.pathname.split("/") // "/jobs/j1" → ["", "jobs", "j1"]
>
>     // GET /jobs?remote=true&salaryMin=50000: strings in, typed filters out
>     if (req.method === "GET" && resource === "jobs" && !id) {
>       const parsed = jobFiltersSchema.safeParse(queryToObject(url.searchParams))
>       if (!parsed.success) return json(validationErrorBody(parsed.error), 400)
>       const f = parsed.data // remote: boolean, salaryMin: number, tags: string[], page: number
>       const hits = [...jobs.values()].filter(
>         (j) =>
>           j.status === "open" &&
>           (f.remote === undefined || j.remote === f.remote) &&
>           (f.seniority === undefined || j.seniority === f.seniority) &&
>           (f.salaryMin === undefined || j.salaryMax >= f.salaryMin) && // pays at least this much
>           (f.tags === undefined || f.tags.every((t) => j.tags.includes(t))) &&
>           (f.q === undefined || j.title.toLowerCase().includes(f.q.toLowerCase())),
>       )
>       const items = hits.slice((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE).map(toCard)
>       return json({ items, page: f.page, total: hits.length })
>     }
>
>     // POST /jobs: the same schema the employer's form uses
>     if (req.method === "POST" && resource === "jobs" && !id) {
>       const parsed = jobCreateSchema.safeParse(await readJson(req))
>       if (!parsed.success) return json(validationErrorBody(parsed.error), 400)
>       return json(insertJob(parsed.data), 201)
>     }
>
>     // PATCH /jobs/:id
>     if (req.method === "PATCH" && resource === "jobs" && id) {
>       const current = jobs.get(id)
>       if (!current) return json({ error: "not-found" }, 404)
>       const patch = jobUpdateSchema.safeParse(await readJson(req))
>       if (!patch.success) return json(validationErrorBody(patch.error), 400)
>       // A patch with only salaryMax can't be compared with a salaryMin it doesn't have.
>       // Merge with the stored job, then check the WHOLE job again.
>       const merged = jobSchema.safeParse({ ...current, ...patch.data })
>       if (!merged.success) return json(validationErrorBody(merged.error), 400)
>       jobs.set(id, merged.data)
>       return json(merged.data)
>     }
>
>     // POST /applications: the apply form's schemas, plus the jobId
>     if (req.method === "POST" && resource === "applications" && !id) {
>       const parsed = applicationCreateSchema.safeParse(await readJson(req))
>       if (!parsed.success) return json(validationErrorBody(parsed.error), 400)
>       if (!jobs.has(parsed.data.jobId)) {
>         return json({ error: "validation", formErrors: ["This job no longer exists"], fieldErrors: {} }, 400)
>       }
>       // userId comes from the session in the real API (the auth slice); the stub hardcodes it
>       const app: Application = {
>         ...parsed.data,
>         id: newId("a"),
>         userId: "u-stub",
>         status: "submitted",
>         createdAt: new Date(),
>       }
>       applications.set(app.id, app)
>       return json(app, 201)
>     }
>
>     // GET /applications/:id
>     if (req.method === "GET" && resource === "applications" && id) {
>       const app = applications.get(id)
>       return app ? json(app) : json({ error: "not-found" }, 404)
>     }
>
>     return json({ error: "not-found" }, 404)
>   }
>
>   return { handle, jobs, applications }
> }
> ```

> [!example]- `packages/validators/src/schemas/type-tests.ts`: compile-time tests
> ```ts
> // Compile-time tests: `tsc` fails if any line here is wrong. Nothing here runs.
> import type * as z from "zod"
> import type { Application } from "../application.ts"
> import type { Role, Seniority } from "../constants.ts"
> import type { Job, User } from "../domain.ts"
> import type { JobCard, JobPatch, JobSearch, NewApplication, NewJob } from "../dto.ts"
> import type { applicationCreateSchema, applicationFormSchema } from "./application.ts"
> import type { userSchema } from "./company.ts"
> import type { roleSchema, senioritySchema } from "./enums.ts"
> import type { jobFiltersSchema } from "./job-filters.ts"
> import type { jobCreateSchema, jobSchema, jobUpdateSchema } from "./job.ts"
> import type { applicationResponseSchema, jobCardSchema } from "./responses.ts"
>
> // Same helpers as the TypeScript slice's type-tests.ts.
> type Equal<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false
> type Expect<T extends true> = T
> type Assignable<A, B> = [A] extends [B] ? true : false
>
> type Filters = typeof jobFiltersSchema
>
> export type Tests = [
>   // the enums ARE the TypeScript slice's unions
>   Expect<Equal<z.output<typeof roleSchema>, Role>>,
>   Expect<Equal<z.output<typeof senioritySchema>, Seniority>>,
>
>   // the schemas produce exactly the TypeScript slice's shapes (no drift between the halves)
>   Expect<Equal<z.output<typeof jobCreateSchema>, NewJob>>,
>   Expect<Equal<z.output<typeof jobUpdateSchema>, JobPatch>>, // exactPartial: no `| undefined`
>   Expect<Assignable<z.output<typeof jobSchema>, Job>>, // Job only adds `readonly id`
>   Expect<Assignable<z.output<typeof userSchema>, User>>, // exactOptional fits `companyId?: string`
>   Expect<Assignable<z.output<typeof applicationCreateSchema>, NewApplication>>,
>   Expect<Assignable<z.output<typeof applicationResponseSchema>, Application>>,
>   Expect<Assignable<z.output<typeof jobCardSchema>, JobCard>>,
>
>   // query filters: strings go in, typed values come out
>   Expect<Equal<z.input<Filters>["remote"], string | undefined>>,
>   Expect<Equal<z.output<Filters>["remote"], boolean | undefined>>,
>   Expect<Equal<z.input<Filters>["salaryMin"], string | undefined>>,
>   Expect<Equal<z.output<Filters>["salaryMin"], number | undefined>>,
>   Expect<Equal<z.output<Filters>["tags"], string[] | undefined>>,
>   Expect<Equal<z.input<Filters>["page"], string | undefined>>, // .default(1): optional going in…
>   Expect<Equal<z.output<Filters>["page"], number>>, // …always there coming out
>   Expect<Assignable<z.output<Filters>, JobSearch>>, // the client's search type accepts parsed filters
>
>   // the response schema turns the wire's ISO string into a Date
>   Expect<Equal<z.input<typeof jobCardSchema>["postedAt"], string>>,
>   Expect<Equal<z.output<typeof jobCardSchema>["postedAt"], Date>>,
> ]
>
> // The form holds the INPUT type: "" is a legal portfolio value while typing.
> export const emptyForm: z.input<typeof applicationFormSchema> = {
>   personal: { name: "", email: "", portfolioUrl: "" },
>   experience: [],
> }
>
> // @ts-expect-error exactPartial: a PATCH may leave title out, but never send `undefined`
> export const badPatch: z.output<typeof jobUpdateSchema> = { title: undefined }
> ```

> [!example]- `packages/validators/src/schemas/schemas.test.ts`: each schema alone
> ```ts
> import assert from "node:assert/strict"
> import { test } from "node:test"
> import type * as z from "zod"
> import { applicationCreateSchema, applicationFormSchema, applicationSteps } from "./application.ts"
> import { companySchema, userSchema } from "./company.ts"
> import { roleSchema } from "./enums.ts"
> import { toFieldErrors, toFieldName } from "./field-errors.ts"
> import { jobFiltersSchema, queryToObject } from "./job-filters.ts"
> import { jobCreateSchema, jobFields, jobUpdateSchema } from "./job.ts"
>
> const goodJob = {
>   companyId: "c1",
>   title: "Frontend Engineer",
>   description: "Build the job board's search page with React and TypeScript.",
>   location: "Berlin",
>   remote: true,
>   seniority: "senior",
>   salaryMin: 70000,
>   salaryMax: 90000,
>   currency: "EUR",
>   tags: [" React ", "TypeScript"],
> }
>
> const goodEntry = { company: "Acme", role: "Frontend Engineer", start: "2022-01-01", end: "2024-06-30" }
>
> // Run a schema that must fail, and return its issues as { "field.name": "message" }.
> function errorsOf(schema: z.ZodType, input: unknown): Record<string, string> {
>   const r = schema.safeParse(input)
>   assert.ok(!r.success, "expected the input to be rejected")
>   return toFieldErrors(r.error).fieldErrors
> }
>
> test("enums reject values outside the list", () => {
>   assert.equal(roleSchema.safeParse("employer").success, true)
>   assert.match(roleSchema.safeParse("ceo").error!.issues[0]!.message, /expected one of "candidate"\|"employer"\|"admin"/)
> })
>
> test("company and user use the right string formats", () => {
>   assert.deepEqual(errorsOf(companySchema, { id: "c1", name: "Acme", slug: "Acme Labs", website: "mailto:hi@acme.dev" }), {
>     slug: "Lowercase letters, digits and dashes only",
>     website: "Must be an http(s) link",
>   })
>   // exactOptional: missing is fine, an explicit undefined is not
>   assert.equal(userSchema.safeParse({ id: "u1", email: "sara@example.com", name: "Sara", role: "candidate" }).success, true)
>   assert.equal(userSchema.safeParse({ id: "u1", email: "sara@example.com", name: "Sara", role: "candidate", companyId: undefined }).success, false)
> })
>
> test("job create: trims and lowercases tags, strips server-owned keys", () => {
>   const r = jobCreateSchema.parse({ ...goodJob, id: "hacked", status: "open" })
>   assert.deepEqual(r.tags, ["react", "typescript"])
>   assert.equal("id" in r, false) // z.object strips keys it doesn't know
>   assert.equal("status" in r, false)
> })
>
> test("reshaping a refined object throws, so we derive from the plain fields", () => {
>   const refined = jobFields.refine(() => true)
>   assert.throws(() => refined.omit({ id: true }), /\.omit\(\) cannot be used on object schemas containing refinements/)
>   assert.throws(() => refined.partial(), /\.partial\(\) cannot be used on object schemas containing refinements/)
> })
>
> test("salaryMax >= salaryMin, reported on salaryMax", () => {
>   assert.deepEqual(errorsOf(jobCreateSchema, { ...goodJob, salaryMin: 90000, salaryMax: 70000 }), {
>     salaryMax: "Max salary can't be below min salary",
>   })
> })
>
> test("the salary rule still runs while seniority is unpicked (`when`)", () => {
>   assert.deepEqual(errorsOf(jobCreateSchema, { ...goodJob, seniority: "", salaryMin: 90000, salaryMax: 70000 }), {
>     seniority: 'Invalid option: expected one of "junior"|"mid"|"senior"|"lead"',
>     salaryMax: "Max salary can't be below min salary",
>   })
>   // without `when`, the same input only reports seniority
>   const noWhen = jobFields.refine((j) => j.salaryMax >= j.salaryMin, { error: "x", path: ["salaryMax"] })
>   const r = noWhen.safeParse({ ...goodJob, id: "j1", postedAt: new Date(), status: "open", embedding: null, seniority: "", salaryMin: 90000, salaryMax: 70000 })
>   assert.deepEqual(r.error!.issues.map((i) => i.path.join(".")), ["seniority"])
> })
>
> test("the salary rule waits while a salary itself is invalid", () => {
>   assert.deepEqual(errorsOf(jobCreateSchema, { ...goodJob, salaryMin: 90000, salaryMax: 70000.5 }), {
>     salaryMax: "Whole numbers only",
>   })
> })
>
> test("job update: any subset, compared only when both salaries are sent", () => {
>   assert.deepEqual(jobUpdateSchema.parse({ title: "Senior Frontend Engineer" }), { title: "Senior Frontend Engineer" })
>   assert.equal(jobUpdateSchema.safeParse({ salaryMax: 1 }).success, true) // nothing to compare with here
>   assert.deepEqual(errorsOf(jobUpdateSchema, { salaryMin: 5, salaryMax: 1 }), { salaryMax: "Max salary can't be below min salary" })
>   assert.deepEqual(jobUpdateSchema.parse({ companyId: "c2" }), {}) // can't move a job: the key is stripped
> })
>
> test("each application step validates alone, with its own messages", () => {
>   assert.deepEqual(errorsOf(applicationSteps.personal, { name: "A", email: "sara@", portfolioUrl: "mailto:x@y.z" }), {
>     name: "At least 2 characters",
>     email: "Not a valid email",
>     portfolioUrl: "Must be an http(s) link",
>   })
> })
>
> test("an empty experience list is a form-level issue of that step", () => {
>   const r = applicationSteps.experience.safeParse([])
>   assert.equal(r.error!.issues[0]!.message, "Add at least one job")
>   assert.deepEqual(toFieldErrors(r.error!).formErrors, ["Add at least one job"]) // path [] inside the step
> })
>
> test("portfolioUrl: the form's '' goes in, no key comes out", () => {
>   const out = applicationSteps.personal.parse({ name: "Sara Lee", email: "sara@example.com", portfolioUrl: "" })
>   assert.deepEqual(out, { name: "Sara Lee", email: "sara@example.com" })
>   assert.deepEqual(
>     applicationSteps.personal.parse({ name: "Sara Lee", email: "sara@example.com", portfolioUrl: "https://sara.dev" }),
>     { name: "Sara Lee", email: "sara@example.com", portfolioUrl: "https://sara.dev" },
>   )
> })
>
> test("experience dates: required, ISO, and end after start", () => {
>   assert.deepEqual(errorsOf(applicationSteps.experience, [{ ...goodEntry, start: "", end: "2024-2-1" }]), {
>     "[0].start": "Start date is required",
>     "[0].end": "Use YYYY-MM-DD",
>   })
>   assert.deepEqual(errorsOf(applicationSteps.experience, [goodEntry, { ...goodEntry, start: "2024-05-01", end: "2023-01-01" }]), {
>     "[1].end": "End date must be on or after the start date",
>   })
>   // a malformed start gets ONE message, not a second "end before start" from comparing it
>   assert.deepEqual(errorsOf(applicationSteps.experience, [{ ...goodEntry, start: "2024-5-1", end: "2023-01-01" }]), {
>     "[0].start": "Use YYYY-MM-DD",
>   })
> })
>
> test("the composed form reports nested errors with TanStack Form field names", () => {
>   const fields = errorsOf(applicationFormSchema, {
>     personal: { name: "Sara Lee", email: "nope" },
>     experience: [{ ...goodEntry, end: "2020-01-01" }],
>   })
>   assert.deepEqual(fields, {
>     "personal.email": "Not a valid email",
>     "experience[0].end": "End date must be on or after the start date",
>   })
> })
>
> test("the create schema adds jobId to the composed form", () => {
>   const r = applicationCreateSchema.parse({
>     jobId: "j1",
>     personal: { name: "Sara Lee", email: "sara@example.com", portfolioUrl: "" },
>     experience: [goodEntry],
>   })
>   assert.deepEqual(r, { jobId: "j1", personal: { name: "Sara Lee", email: "sara@example.com" }, experience: [goodEntry] })
> })
>
> test("query filters: strings in, typed values out", () => {
>   const params = new URLSearchParams("remote=true&salaryMin=50000&tags=React,%20ts&seniority=senior")
>   assert.deepEqual(jobFiltersSchema.parse(queryToObject(params)), {
>     remote: true,
>     salaryMin: 50000,
>     tags: ["react", "ts"],
>     seniority: "senior",
>     page: 1, // the default
>   })
>   assert.equal(jobFiltersSchema.parse({ remote: "no" }).remote, false) // stringbool, not Boolean("no")
> })
>
> test("query filters: an empty value means no filter, not 0", () => {
>   const params = new URLSearchParams("salaryMin=&remote=")
>   assert.deepEqual(jobFiltersSchema.parse(queryToObject(params)), { page: 1 })
>   assert.equal(jobFiltersSchema.parse({ salaryMin: "" }).salaryMin, 0) // why queryToObject drops it
> })
>
> test("query filters: bad values are field errors", () => {
>   assert.deepEqual(errorsOf(jobFiltersSchema, { remote: "maybe", salaryMin: "lots", page: "0" }), {
>     remote:
>       'Invalid option: expected one of "true"|"1"|"yes"|"on"|"y"|"enabled"|"false"|"0"|"no"|"off"|"n"|"disabled"',
>     salaryMin: "Invalid input: expected number, received NaN",
>     page: "Pages start at 1",
>   })
> })
>
> test("toFieldName builds dotted names with [index]", () => {
>   assert.equal(toFieldName(["experience", 0, "end"]), "experience[0].end")
>   assert.equal(toFieldName(["personal", "email"]), "personal.email")
>   assert.equal(toFieldName([]), "")
> })
> ```

> [!example]- `packages/validators/src/schemas/stub-api.test.ts`: whole requests through the real client
> ```ts
> import assert from "node:assert/strict"
> import { test } from "node:test"
> import { createApiClient, type FetchLike } from "../api-client.ts"
> import { statusLabel } from "../application.ts"
> import type { Company, Job } from "../domain.ts"
> import { createJobBoardApi } from "../job-board-api.ts"
> import type { ValidationErrorBody } from "./field-errors.ts"
> import { jobBoardSchemas } from "./responses.ts"
> import { createStubApi } from "./stub-api.ts"
>
> const acme: Company = { id: "c1", name: "Acme", slug: "acme", website: "https://acme.dev" }
>
> const job = (over: Partial<Job>): Job => ({
>   id: "j1",
>   companyId: "c1",
>   title: "Frontend Engineer",
>   description: "Build the job board's search page with React and TypeScript.",
>   location: "Berlin",
>   remote: true,
>   seniority: "senior",
>   salaryMin: 70000,
>   salaryMax: 90000,
>   currency: "EUR",
>   tags: ["react", "typescript"],
>   postedAt: new Date("2026-11-20T09:00:00.000Z"),
>   status: "open",
>   embedding: null,
>   ...over,
> })
>
> // A fresh stub per test, plus the TypeScript slice's real client pointed at it.
> function setup() {
>   const stub = createStubApi({
>     companies: [acme],
>     jobs: [
>       job({ id: "j1" }),
>       job({ id: "j2", title: "Backend Engineer", remote: false, tags: ["go"], salaryMin: 60000, salaryMax: 75000 }),
>       job({ id: "j3", title: "Junior Frontend", seniority: "junior", salaryMin: 40000, salaryMax: 48000 }),
>       job({ id: "j4", title: "Old Posting", status: "closed" }),
>     ],
>   })
>   const fetch: FetchLike = (url, init) => stub.handle(new Request(url, init)) // no network, no server
>   const api = createJobBoardApi(createApiClient({ baseUrl: "https://api.example.test", fetch }), jobBoardSchemas)
>   const call = (method: string, path: string, body?: unknown) =>
>     stub.handle(
>       new Request(`https://api.example.test${path}`, {
>         method,
>         headers: { "content-type": "application/json" },
>         ...(body === undefined ? {} : { body: JSON.stringify(body) }),
>       }),
>     )
>   return { stub, api, call }
> }
>
> const goodApplication = {
>   jobId: "j1",
>   personal: { name: "Sara Lee", email: "sara@example.com", portfolioUrl: "" },
>   experience: [{ company: "Acme", role: "Frontend Engineer", start: "2022-01-01", end: "2024-06-30" }],
> }
>
> test("GET /jobs?remote=true&salaryMin=50000 filters with typed values", async () => {
>   const { call } = setup()
>   const res = await call("GET", "/jobs?remote=true&salaryMin=50000")
>   const body = (await res.json()) as { items: { id: string }[]; total: number }
>   assert.equal(res.status, 200)
>   assert.deepEqual(body.items.map((j) => j.id), ["j1"]) // j2 isn't remote, j3 pays too little, j4 is closed
> })
>
> test("GET /jobs with a bad filter is a 400 with field-keyed messages", async () => {
>   const { call } = setup()
>   const res = await call("GET", "/jobs?remote=maybe&page=0")
>   const body = (await res.json()) as ValidationErrorBody
>   assert.equal(res.status, 400)
>   assert.equal(body.error, "validation")
>   assert.deepEqual(Object.keys(body.fieldErrors), ["remote", "page"])
> })
>
> test("the TypeScript slice's client + our response schemas: Dates come back as Dates", async () => {
>   const { api } = setup()
>   const r = await api.listJobs({ remote: true, seniority: "junior" })
>   assert.ok(r.ok)
>   assert.deepEqual(r.data.items.map((j) => j.title), ["Junior Frontend"])
>   assert.ok(r.data.items[0]!.postedAt instanceof Date) // the wire had a string
>   assert.equal(r.data.items[0]!.companyName, "Acme")
> })
>
> test("POST /jobs: the create schema guards the fake DB, and the 400 names the fields", async () => {
>   const { call, stub } = setup()
>   const bad = await call("POST", "/jobs", { ...job({}), id: undefined, title: "", salaryMin: 90000, salaryMax: 70000 })
>   assert.equal(bad.status, 400)
>   assert.deepEqual(((await bad.json()) as ValidationErrorBody).fieldErrors, {
>     title: "At least 3 characters",
>     salaryMax: "Max salary can't be below min salary",
>   })
>   const { id, postedAt, status, embedding, ...input } = job({}) // what an employer sends
>   const ok = await call("POST", "/jobs", { ...input, title: "Staff Engineer" })
>   const created = (await ok.json()) as Job
>   assert.equal(ok.status, 201)
>   assert.equal(created.status, "draft") // server-owned fields come from the server
>   assert.equal(stub.jobs.get(created.id)?.title, "Staff Engineer")
> })
>
> test("POST /jobs with a body that isn't JSON is a 400, not a crash", async () => {
>   const { stub } = setup()
>   const res = await stub.handle(new Request("https://api.example.test/jobs", { method: "POST", body: "{oops" }))
>   assert.equal(res.status, 400)
>   assert.deepEqual(((await res.json()) as ValidationErrorBody).formErrors, ["Invalid input: expected object, received undefined"])
> })
>
> test("PATCH /jobs/:id merges, then checks the whole job again", async () => {
>   const { call, stub } = setup()
>   // salaryMax alone passes the update schema, but the stored salaryMin is 70000
>   const bad = await call("PATCH", "/jobs/j1", { salaryMax: 50000 })
>   assert.equal(bad.status, 400)
>   assert.deepEqual(((await bad.json()) as ValidationErrorBody).fieldErrors, { salaryMax: "Max salary can't be below min salary" })
>   assert.equal(stub.jobs.get("j1")?.salaryMax, 90000) // nothing was written
>   const ok = await call("PATCH", "/jobs/j1", { salaryMax: 95000, companyId: "c2" })
>   assert.equal(ok.status, 200)
>   assert.equal(stub.jobs.get("j1")?.salaryMax, 95000)
>   assert.equal(stub.jobs.get("j1")?.companyId, "c1") // companyId isn't patchable: stripped
> })
>
> test("POST /applications: the apply form's errors, keyed like its fields", async () => {
>   const { call } = setup()
>   const res = await call("POST", "/applications", {
>     ...goodApplication,
>     personal: { name: "S", email: "sara@example.com", portfolioUrl: "ftp://x" },
>     experience: [{ company: "Acme", role: "Dev", start: "2024-05-01", end: "2023-01-01" }],
>   })
>   assert.equal(res.status, 400)
>   assert.deepEqual(await res.json(), {
>     error: "validation",
>     formErrors: [],
>     fieldErrors: {
>       "personal.name": "At least 2 characters",
>       "personal.portfolioUrl": "Must be an http(s) link",
>       "experience[0].end": "End date must be on or after the start date",
>     },
>   })
> })
>
> test("apply through the client: a typed, submitted Application with no empty portfolioUrl", async () => {
>   const { api, stub } = setup()
>   const r = await api.apply(goodApplication)
>   assert.ok(r.ok)
>   assert.equal(r.data.status, "submitted")
>   assert.ok(r.data.createdAt instanceof Date)
>   assert.match(statusLabel(r.data), /^Submitted on \d{4}-\d{2}-\d{2}$/) // the TypeScript slice's helper
>   assert.equal("portfolioUrl" in stub.applications.get(r.data.id)!.personal, false) // "" never stored
>   const again = await api.getApplication(r.data.id)
>   assert.ok(again.ok)
>   assert.equal(again.data.id, r.data.id)
> })
> ```

## Mistakes we avoided

| Tempting shortcut | Where it would have bitten us | Chapter |
|---|---|---|
| `z.enum([...])` written inline next to the TS types | a second list that drifts from `constants.ts` | 1 |
| `.optional()` under `exactOptionalPropertyTypes` | outputs `T \| undefined`, so the domain types stop matching | 2, 3 |
| refine first, then `.omit()` / `.partial()` | throws when the module loads | 3 |
| a plain refine for salaries | hidden while seniority is unpicked; a double error for bad dates | 4 |
| a hand-rolled `when` that checks issue paths | crashed on a non-object body | 4 |
| `z.coerce.boolean()` for `?remote=false` | `"false"` becomes `true` | 6 |
| passing `salaryMin=` straight to `z.coerce.number()` | filters on `0` | 6 |
| `z.flattenError` for the application | `experience[0].end` collapses to `experience` | 7 |
| trusting the PATCH schema alone | `salaryMax` below the stored `salaryMin` gets written | 9 |
| a folder-per-slice copy of the schemas (`apps/api/schemas`, `apps/web/schemas`) | three sets of rules; the point of `packages/validators` is one | all |

## What we'd do next

- **Codecs for the filters (not in the lessons):** `jobFiltersSchema` only goes one way. `z.encode()` throws on any `.transform()`, but codecs such as `z.stringbool()` (now "internally re-implemented as a codec") can turn typed filters back into a query string, so `apps/web` builds links with the same rules the API reads them with. See the docs: <https://zod.dev/codecs>.[^14]
- **A second language:** our messages are English strings on each check. Zod's built-in locales (`z.config(en())`) sit *below* check-level messages in the precedence order, so they would only translate Zod's defaults; ours would have to move into an error map first.[^15]
- **Ask the TanStack Form capstone to switch** to `@job-board/validators` with the name changes in Chapter 5, and decide whether `position` belongs in the Job Board spec.

## Check yourself

> [!question]- Why is `jobFields` not refined, when every job schema we export is?
> `.omit()`, `.pick()`, `.partial()` and `.exactPartial()` throw on an object that already has a refinement. Deriving from the plain fields and refining each result keeps one source of fields and one source of the rule.

> [!question]- `?salaryMin=` reaches the API. What happens, and why?
> `queryToObject` drops the empty value, so there's no salary filter. Passed straight to `z.coerce.number()`, `""` would become `0` and filter on it.

> [!question]- What is `z.input` vs `z.output` of `personalSchema`'s `portfolioUrl`, and who cares?
> Input: an optional string, `""` allowed (what the form holds). Output: the key is missing or a real http(s) URL (what the DB stores). The form types its values with `z.input`; the API stores `z.output`.

> [!question]- A PATCH sends only `salaryMax`. Why isn't `jobUpdateSchema` enough?
> It has no `salaryMin` to compare with. The handler merges the patch into the stored job and parses the result with `jobSchema`, which has both.

## Related

[[_Zod|Zod]] · [[_Job Board|Job Board]] · [[TypeScript Capstone - Job Board Domain and API Client]] · [[TanStack Form Capstone - Multi-Step Job Application]] · [[Zod Refinements and Transforms]] · [[Zod Error Messages]] · [[Node Backend Testing]]

[^1]: [[src 2026-11-29 zod docs]]: api (Enums: "always pass the array directly into the `z.enum()` function, or use `as const`"; `.enum`)
[^2]: [[src 2026-11-29 zod docs]]: api (Strings: `.trim()`, `.toLowerCase()`, `.regex()`; String formats: URLs, Emails)
[^3]: [[src 2026-11-29 zod docs]]: api (Optionals → Exact optionals). Re-fetched 2026-11-29; not quoted in the source note yet.
[^4]: [[src 2026-11-29 zod docs]]: api (Objects: unknown keys stripped; `.pick()`, `.omit()`, `.partial()`, `.exactPartial()`; `z.deepPartial()`: "Like `.partial()`, it throws on an object carrying its own refinement")
[^5]: [[src 2026-11-29 zod docs]]: api (`.extend()`: "If the two schemas share keys, B will override A"; `.safeExtend()`)
[^6]: [[src 2026-11-29 zod docs]]: api (Refinements → `path`, `when`: "By default, refinements don't run if any *non-continuable* issues have already been encountered")
[^7]: [[src 2026-11-29 zod docs]]: api (Coercion: "Any truthy value is coerced to `true`", "The input type of these coerced schemas is `unknown` by default", the generic parameter; Stringbools)
[^8]: [[src 2026-11-29 zod docs]]: api (Transforms, Pipes, `z.input()` and `z.output()`); basics ("the input & output types of a schema can diverge")
[^9]: [[src 2026-11-29 zod docs]]: api (Defaults)
[^10]: [[src 2026-11-29 zod docs]]: basics (Handling errors: `.safeParse()` returns a plain result object)
[^11]: [[src 2026-11-29 zod docs]]: error-formatting (`z.flattenError()`: "the majority of schemas are *flat*"; `z.prettifyError()`)
[^12]: [[src 2026-11-29 zod docs]]: error-customization (the `error` param as a function; Include input in issues)
[^13]: [[src 2026-11-29 zod docs]]: api (Discriminated unions)
[^14]: Zod docs, codecs page (<https://zod.dev/codecs>, raw `packages/docs/content/codecs.mdx` at `43f0ef43ff`, fetched 2026-11-29): "If any `.transform()` exists anywhere in your schema, attempting a `z.encode()` operation will throw a *runtime error*"; stringbool "has since been internally re-implemented as a codec". Not in the source note yet.
[^15]: [[src 2026-11-29 zod docs]]: error-customization (Internationalization, Error precedence)

> [!lesson-nav] Zod · 8 of 8
> [[Zod Scenario - Validate Job Postings from an ATS Webhook|← Previous]] · [[_Zod|Topic map]] · [[_TanStack Form|Next → TanStack Form]]
