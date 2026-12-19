---
type: scenario
status: draft
sources: ["[[src 2026-11-29 zod docs]]", "[[src 2026-11-29 web-platform docs]]", "[[src 2026-11-29 tanstack form docs]]"]
topics: ["[[_Zod|Zod]]"]
uses: ["hono (no topic yet)", "[[_Node Backend|Node Backend]]", "[[_TypeScript|TypeScript]]", "[[_Web Platform|Web Platform]]"]
level: mid
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [ATS webhook scenario, validate untrusted JSON, make the API boundary safe]
tags: [scenario, zod, validation, api]
---

# Zod Scenario - Validate Job Postings from an ATS Webhook

> [!abstract] In one breath
> Employers' hiring systems push job postings into the job board as JSON, and the TypeScript types lie about what really arrives. You make the boundary safe with **one Zod schema at the webhook**: `safeParse` the `unknown` body, convert strings to numbers and Dates on the way in, strip unknown keys, and answer bad data with a readable `422`.
> It trains: parsing at the edge, transforms and input vs output types, unknown-key handling, and turning issues into an API error.

## The situation

> [!quote] The ask
> "Employers connect their ATS to us, and it calls our webhook with each new job posting. Our `Job` type says `salaryMin: number` and `postedAt: Date`, and the code compiles.
> Last week a partner sent `"salaryMin": "85000"`, left out `salaryMax`, and sent `postedAt` as a string. We stored it, and the jobs page crashed with `postedAt.toLocaleDateString is not a function`.
> How would you make this boundary safe?"

An **ATS** (applicant tracking system) is the hiring software an employer already uses. A **webhook** is a URL on our side that their system calls when something happens.

- **What exists today:** the [[_Job Board|Job Board]] monorepo. `apps/api` is a Hono app on Node, and the webhook does `const job = (await c.req.json()) as Job` and stores the result.
- **What "done" means**, all checkable:
  - the exact payload that crashed production gets a `422` that names `salaryMin`, `salaryMax` and `postedAt`, and nothing is stored;
  - a messy but valid payload (`"85000"`, `"Senior "`, `"eur"`, a `+01:00` date, extra keys) is stored as a clean row with a real `number` and a real `Date`;
  - a payload can't overwrite `companyId` or add fields we never offered;
  - `tsc --strict` proves the stored row matches the `Job` type, with no casts.
- **Constraints:** several partners, each with a slightly different ATS. We can't make them all fix their payloads by Friday, and they add fields without telling us.

## Questions to ask first

| Question | Why it matters | We assume |
|---|---|---|
| Is the payload documented and versioned? | Decides how strict we can be about extra keys | Loosely documented, and fields get added without notice |
| Bad posting: reject it, or store it as a draft? | Rejecting is simpler; drafts need a "fix me" UI | Reject with field errors, and the partner fixes and resends |
| Is a salary required? | Decides `optional` vs required | Yes: the board only publishes jobs with a salary range |
| Who reads the error? | Shapes the error response | The partner's engineer (JSON body) and our on-call (log line) |
| Does the ATS retry on failure? | A `500` invites endless retries of the same bad data | Yes, on `5xx`, so data errors must be a `4xx` |
| Are bad rows already in the database? | The webhook fix doesn't clean old data | Yes, a few (see "If they push further") |

## The options

```mermaid
flowchart TD
  P["Untrusted JSON from many ATSs"] --> A["A · defensive UI<br/>(?. and try/catch in the page)"]
  P --> B["B · TS types + as casts<br/>(today)"]
  P --> C["C · hand-written type guards"]
  P --> D["D · JSON Schema + Ajv"]
  P --> E["E · Valibot or ArkType"]
  P --> F["F · Zod schema at the webhook"]
  F --> W["✓ chosen"]
```
*Six honest ways to stop the crash. A treats the symptom; B is what failed; C to F actually check the data.*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| **A · Defensive UI** | Guard every read in the page (`job.postedAt?.toLocale…`) | Quick, and the page stops crashing today | Bad data is already stored; every reader (search, emails, analytics) needs the same guards | ✗ symptom only (an error boundary is still worth having) |
| **B · `as` casts** | `(await c.req.json()) as Job` | Zero cost, zero dependencies | Always: types are erased at runtime, so nothing is checked[^1] | ✗ the bug |
| **C · Type guards** | `function isJob(x: unknown): x is Job` | No dependency, uses plain TypeScript ([[TypeScript Unions and Narrowing]]) | It's written by hand next to the type, can't say *which* field failed, and can't convert `"85000"` | ✗ drifts and stays silent |
| **D · JSON Schema + Ajv** | A JSON Schema document, checked by Ajv | A language-neutral contract you can hand to partners; very fast | Types need a separate generation step, and string → `Date` isn't what JSON Schema describes | ✗ close, if partners needed the schema file |
| **E · Valibot / ArkType** | Same idea as Zod: a schema that is also the type | Valibot is built for small bundles; ArkType has TypeScript-like syntax | Nothing fundamental; it's a second validation library in a repo that already uses Zod | ✗ fine, not better here |
| **F · Zod** | One schema at the webhook: parse, convert, strip, report | Type + runtime check + transforms + issue list from one source; already in `packages/validators` | Schemas with many transforms need care: input and output types differ | ✓ |

**Why F:**
- The pain is "the type is a promise nobody checks". A schema *is* the check, and `z.output` *is* the type, so they can't drift.[^1]
- Partners send strings where we want numbers and Dates. Zod transforms convert on the way in, so the stored row is already in domain types.[^5]
- The Job Board already puts shared Zod schemas in `packages/validators`, so the employer's "post a job" form in `apps/web` can reuse the same rules. Adding Ajv or Valibot would mean two ways to validate.

> [!ai] About the other options (own knowledge, not from a source)
> The vault has no source on Ajv, Valibot or ArkType, so their rows are kept general. The TanStack Form docs list Valibot and ArkType next to Zod as Standard Schema libraries, and Hono's docs say Standard Schema "was created by the maintainers of Zod, Valibot, and ArkType".[^9][^10] Any of the three would solve this.
> JSON Schema + Ajv is the strongest alternative when the contract must be shared with non-TypeScript partners. Zod can also export JSON Schema (`z.toJSONSchema`), which the vault doesn't cover yet.[^11]

## Thinking it through

1. **We notice** the page crashed, but the bad data entered at the webhook, **which means** guarding the page only hides it from one reader. **So we** validate where the data enters, once.
2. **We notice** `as Job` compiled, **which means** the type was never compared to the data.[^1] **So** the body is typed `unknown` until a schema says otherwise.
3. **We notice** partners send money as both `85000` and `"85000"`. **If we** used `z.coerce.number()`, `""` and `null` would turn into a salary of `0` (real output).[^3] **So** we accept exactly two shapes, a number or a digits-only string, and reject the rest.
4. **We notice** `postedAt` is a string on the wire but a `Date` in our domain, **which means** the schema's input and output types differ. **So** `z.input` describes what partners send, and `z.output` is what the database gets.[^1]
5. **If we** used `z.strictObject`, **then** the next time an ATS adds `hiringManager`, every posting from that partner would fail. **So** we keep the default `z.object`, which strips unknown keys.[^2] That also drops a sneaky `companyId`, which comes from the URL instead.
6. **We notice** the ATS retries on `5xx`, **which means** throwing from `.parse()` (a `500`) would replay the same bad data forever. **So:** `safeParse`, then `422` with a field list ("don't repeat unchanged") and `400` only when the body isn't JSON at all.[^8]
7. **We notice** two readers of the error: the partner's engineer and our on-call. **So** the response gets `flattenError` (field → messages) and the log gets `prettifyError` (one readable block).[^7]

## The plan

```mermaid
flowchart TB
  S1["1 · schema of the wire<br/>packages/validators"] --> S2["2 · unknown keys<br/>strip, don't reject"]
  S2 --> S3["3 · safeParse in the webhook<br/>apps/api slice"]
  S3 --> S4["4 · issues → 422 body<br/>apps/api/http"]
  S4 --> S5["5 · tests with the real<br/>bad payload"]
```
*Contract first, so the route and the tests are written against the real types.*

**Where the code goes** (only the files this scenario adds; the rest of `apps/api` is in [[Project Architectures Folder Structures for Next.js and Hono]]):

```text
job-board/
├─ packages/
│  ├─ validators/src/
│  │  ├─ job-posting.ts              # the JobPosting schema + its input/output types
│  │  └─ job-posting.types-check.ts  # compile-time checks that the types don't drift
│  └─ db/src/types.ts                # Job row type (stub: the SQL slice owns the real table)
└─ apps/api/
   ├─ src/http/validation-error.ts   # ZodError → one 422 body shape for every route
   ├─ src/slices/ats-webhook.ts      # POST /webhooks/ats/:companyId/jobs
   ├─ src/slices/ats-webhook-before.ts  # the old `as Job` route, kept only for the test
   └─ test/ats-webhook.test.ts       # node:test, good and bad payloads
```

| File | Its job | Why it lives there |
|---|---|---|
| `packages/validators/src/job-posting.ts` | Describes what a posting looks like on the wire | The Job Board's shared-contract package, so `apps/web`'s employer form can reuse it |
| `packages/validators/src/job-posting.types-check.ts` | Fails `tsc` if input or output types change shape | Next to the schema it guards |
| `packages/db/src/types.ts` | The `Job` row type | The db package owns the data's shape; stubbed so this runs alone |
| `apps/api/src/http/validation-error.ts` | Turns a `ZodError` into the API's `422` body | HTTP concern: every route uses it, the schema package shouldn't know about HTTP |
| `apps/api/src/slices/ats-webhook.ts` | Parse, then store or reject | A simple write with no rich domain rules, which is what `slices/` holds in this layout |
| `apps/api/src/slices/ats-webhook-before.ts` | The crash, reproduced | Only so the test can prove the old route was broken |
| `apps/api/test/ats-webhook.test.ts` | Feeds real payloads through the app | `test/` sits beside `src/`, as in the rest of `apps/api` |

## Build it, step by step

### Step 1: describe the wire, not the domain · `packages/validators/src/job-posting.ts`

**Why this step:** the schema must accept what partners *really* send and output what our code *wants*. Those are two different types.

**Pattern:** a transform makes input and output differ.
```ts
const AtDate = z.iso.datetime({ offset: true }).transform((s) => new Date(s))
type In = z.input<typeof AtDate> // string: what the wire carries
type Out = z.output<typeof AtDate> // Date: what your code gets
```
`z.iso.datetime()` rejects timezone offsets like `+01:00` unless you pass `offset: true`.[^4] ATSs often send local offsets, so we allow them.

**Here:** the two fields that crashed production.
```ts
// Partners send money as 85000 or "85000". Accept both, always output a number.
const WholeAmount = z
  .union([
    z.number(),
    z.string().trim().regex(/^\d+$/).transform(Number), // "85000" → 85000; "" and "lots" fail
  ], {
    error: (iss) => (iss.input === undefined ? "Required" : "Expected a whole number like 85000"),
  })
  .pipe(z.int("Expected a whole number like 85000").min(0, "Can't be negative"))
```
```ts
    postedAt: z.iso
      .datetime({ offset: true, error: "Use an ISO date-time like 2026-11-20T09:30:00Z" })
      .transform((s) => new Date(s)), // string in → Date out
```
- The **union** tries a number first, then a digits-only string.[^5] Its `error` function says "Required" when the key is missing and gives an example otherwise ([[Zod Error Messages]]).[^7]
- The **pipe** runs the integer and minimum checks on the converted number, whichever branch matched.[^5]
- `.toLowerCase()` and `.toUpperCase()` on `seniority` and `currency` are transforms too, so `"Senior "` becomes `"senior"` before the enum check.[^5]

And the two types, from the one schema:
```ts
export type JobPostingInput = z.input<typeof JobPosting> // what partners may send
export type JobPosting = z.output<typeof JobPosting> // what our code gets
```

| Field | `z.input` (wire) | `z.output` (our code) |
|---|---|---|
| `salaryMin` | `string \| number` | `number` |
| `postedAt` | `string` | `Date` |
| `tags` | `string[] \| undefined` | `string[]` (`.default([])`) |

**Check:** `job-posting.types-check.ts` asserts every row of that table. Changing one expectation (say, `postedAt` → `string`) makes `tsc` fail with `TS2322`.

> [!example]- Full code: `packages/validators/src/job-posting.ts`
> ```ts
> import * as z from "zod"
>
> // Partners send money as 85000 or "85000". Accept both, always output a number.
> const WholeAmount = z
>   .union([
>     z.number(),
>     z.string().trim().regex(/^\d+$/).transform(Number), // "85000" → 85000; "" and "lots" fail
>   ], {
>     error: (iss) => (iss.input === undefined ? "Required" : "Expected a whole number like 85000"),
>   })
>   .pipe(z.int("Expected a whole number like 85000").min(0, "Can't be negative"))
>
> // One job posting, as an ATS sends it to our webhook.
> export const JobPosting = z
>   .object({ // z.object strips keys it doesn't list (companyId, featured, …)
>     externalId: z.string().trim().min(1), // the ATS's own id, used to upsert
>     title: z.string().trim().min(3).max(120),
>     description: z.string().trim().min(1),
>     location: z.string().trim().min(1),
>     remote: z.boolean().default(false), // missing → false
>     seniority: z
>       .string()
>       .trim()
>       .toLowerCase() // "Senior " → "senior"
>       .pipe(z.enum(["junior", "mid", "senior", "lead"])),
>     salaryMin: WholeAmount,
>     salaryMax: WholeAmount,
>     currency: z
>       .string()
>       .trim()
>       .toUpperCase()
>       .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code like EUR"),
>     tags: z.array(z.string().trim().min(1)).max(20).default([]),
>     postedAt: z.iso
>       .datetime({ offset: true, error: "Use an ISO date-time like 2026-11-20T09:30:00Z" })
>       .transform((s) => new Date(s)), // string in → Date out
>   })
>   .refine((job) => job.salaryMax >= job.salaryMin, {
>     error: "salaryMax can't be below salaryMin",
>     path: ["salaryMax"], // attach it to a field, not the whole object
>   })
>
> export type JobPostingInput = z.input<typeof JobPosting> // what partners may send
> export type JobPosting = z.output<typeof JobPosting> // what our code gets
> ```

> [!example]- Full code: `packages/validators/src/job-posting.types-check.ts`
> ```ts
> import type { JobPosting, JobPostingInput } from "./job-posting.ts"
>
> // Compile-time only: fails `tsc` if the input/output types drift.
> type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false
>
> export const inSalary: Equal<JobPostingInput["salaryMin"], string | number> = true
> export const outSalary: Equal<JobPosting["salaryMin"], number> = true
> export const inPosted: Equal<JobPostingInput["postedAt"], string> = true
> export const outPosted: Equal<JobPosting["postedAt"], Date> = true
> export const inTags: Equal<JobPostingInput["tags"], string[] | undefined> = true
> export const outTags: Equal<JobPosting["tags"], string[]> = true
> ```

### Step 2: decide what happens to unknown keys · same file

**Why this step:** partners send keys we never asked for, and some are dangerous (`companyId`).

**Pattern:** the object constructor decides ([[Zod Objects and Arrays]]).[^2]

| Constructor | `{ title, featured: true }` | Fits a partner webhook? |
|---|---|---|
| `z.object` | strips `featured` | ✓ new ATS fields don't break us, and extras never reach the row |
| `z.strictObject` | ❌ `Unrecognized key: "featured"` | ✗ breaks on every ATS release |
| `z.looseObject` | keeps `featured` | ✗ whatever they send flows into our row |

**Here:** the default, with a comment so nobody "fixes" it to strict later.
```ts
  .object({ // z.object strips keys it doesn't list (companyId, featured, …)
```
In the route, `companyId` comes from the URL, never from the body:
```ts
    const job: Job = { id: `${companyId}:${externalId}`, companyId, status: "open", ...fields }
```

**Check:** the messy payload sends `companyId: "evil-corp"` and `featured: true`. The stored row (real output) has neither:
```text
{"id":"acme:req-481","companyId":"acme","status":"open","title":"Senior Frontend Engineer","description":"Build the careers page.","location":"Berlin","remote":false,"seniority":"senior","salaryMin":85000,"salaryMax":105000,"currency":"EUR","tags":[],"postedAt":"2026-11-20T08:30:00.000Z"}
```
`"85000"` became `85000`, `"Senior "` became `"senior"`, `"eur"` became `"EUR"`, and `+01:00` became `08:30Z`.

### Step 3: parse at the edge · `apps/api/src/slices/ats-webhook.ts`

**Why this step:** this is the one place untrusted data enters. After this line, every type is true.

**Pattern**
```ts
const result = Schema.safeParse(input) // input: unknown, from the network
if (!result.success) reject(result.error) // issues: path + message for each problem
else use(result.data) // typed as z.output<typeof Schema>
```
`safeParse` returns a result instead of throwing, and on success gives back a typed deep clone.[^1]

**Here**
```ts
    let body: unknown // honest: we don't know what arrived yet
    try {
      body = await c.req.json()
    } catch {
      return c.json({ error: "invalid_json" }, 400) // not JSON at all
    }

    const parsed = JobPosting.safeParse(body) // never throws
    if (!parsed.success) {
      console.warn(z.prettifyError(parsed.error)) // readable log line for us
      return c.json(validationBody(parsed.error), 422) // field errors for the partner
    }
```

```mermaid
sequenceDiagram
  participant ATS as Partner ATS
  participant R as ats-webhook.ts (Hono)
  participant Z as JobPosting.safeParse
  participant DB as jobs store
  ATS->>R: POST /webhooks/ats/acme/jobs
  alt body isn't JSON
    R-->>ATS: 400 invalid_json
  else JSON
    R->>Z: body (unknown)
    alt issues
      Z-->>R: ZodError
      R-->>ATS: 422 { fields: { salaryMin: [...] } }
    else valid
      Z-->>R: data (numbers, Date, no extra keys)
      R->>DB: set(acme:req-481, job)
      R-->>ATS: 201 { id }
    end
  end
```
*Only data that passed the schema reaches the store. Data errors are `4xx`, so the ATS doesn't retry them blindly.*[^8]

**Check:** `const job: Job = { …, ...fields }` compiles with no cast. That is `tsc` proving the schema's output matches the `Job` row.

> [!example]- Full code: `apps/api/src/slices/ats-webhook.ts`
> ```ts
> import { Hono } from "hono"
> import * as z from "zod"
> import { JobPosting } from "@job-board/validators"
> import type { Job } from "@job-board/db"
> import { validationBody } from "../http/validation-error.ts"
>
> // jobs: stand-in for the db slice's upsert, so this route runs alone.
> export function atsWebhook(jobs: Map<string, Job>) {
>   const app = new Hono()
>
>   // Signature checking is the auth slice's job; here the company comes from the path.
>   app.post("/webhooks/ats/:companyId/jobs", async (c) => {
>     let body: unknown // honest: we don't know what arrived yet
>     try {
>       body = await c.req.json()
>     } catch {
>       return c.json({ error: "invalid_json" }, 400) // not JSON at all
>     }
>
>     const parsed = JobPosting.safeParse(body) // never throws
>     if (!parsed.success) {
>       console.warn(z.prettifyError(parsed.error)) // readable log line for us
>       return c.json(validationBody(parsed.error), 422) // field errors for the partner
>     }
>
>     const { externalId, ...fields } = parsed.data // salaryMin: number, postedAt: Date
>     const companyId = c.req.param("companyId")
>     const job: Job = { id: `${companyId}:${externalId}`, companyId, status: "open", ...fields }
>     jobs.set(job.id, job)
>     return c.json({ id: job.id }, 201)
>   })
>
>   return app
> }
> ```

> [!example]- Full code: `packages/db/src/types.ts` (stub)
> ```ts
> // Stub of the db slice's Job row (the real one is a Drizzle table in packages/db).
> // `embedding` is left out: the search slice owns it.
> export type Seniority = "junior" | "mid" | "senior" | "lead"
>
> export type Job = {
>   id: string
>   companyId: string
>   title: string
>   description: string
>   location: string
>   remote: boolean
>   seniority: Seniority
>   salaryMin: number
>   salaryMax: number
>   currency: string
>   tags: string[]
>   postedAt: Date
>   status: "draft" | "open" | "closed"
> }
> ```

### Step 4: turn issues into a readable 422 · `apps/api/src/http/validation-error.ts`

**Why this step:** "Invalid input" helps nobody. The partner needs field names, and we need a log we can read at 3 a.m.

**Pattern**
```ts
const { formErrors, fieldErrors } = z.flattenError(error)
// formErrors: string[] (path [])   fieldErrors: { salaryMin?: string[], … }
```
A posting is flat (one level), which is exactly what `flattenError` is for.[^7]

**Here:** the whole file.
```ts
import * as z from "zod"

// One body shape for every 422 in apps/api.
export function validationBody(error: z.ZodError) {
  const { formErrors, fieldErrors } = z.flattenError(error) // posting is flat: one level is enough
  return { error: "validation", formErrors, fields: fieldErrors }
}
```

**Check:** the payload that crashed production now gets this (real response):
```text
422
{
  "error": "validation",
  "formErrors": [],
  "fields": {
    "salaryMin": [
      "Required"
    ],
    "salaryMax": [
      "Expected a whole number like 85000"
    ],
    "postedAt": [
      "Use an ISO date-time like 2026-11-20T09:30:00Z"
    ]
  }
}
```
And our log gets `prettifyError` (real output):
```text
✖ Required
  → at salaryMin
✖ Expected a whole number like 85000
  → at salaryMax
✖ Use an ISO date-time like 2026-11-20T09:30:00Z
  → at postedAt
```
Zod leaves input values out of issues by default, so the log doesn't leak the posting's content.[^7]

> [!warning] The salary-range refine didn't run here, on purpose
> `salaryMax >= salaryMin` is a `.refine` on the object. Refinements are skipped while the fields' types are still broken, so it only fires once both salaries parse.[^6] A separate test sends `salaryMax: 50000` and gets `{ salaryMax: ["salaryMax can't be below salaryMin"] }`.

### Step 5: prove it with the real payloads · `apps/api/test/ats-webhook.test.ts`

**Why this step:** "done" was defined as checks, so each one becomes a test. Hono's `app.request()` runs a request through the app without starting a server.[^10]

| Test | Sends | Gets (real) |
|---|---|---|
| messy but valid | `"85000"`, `"Senior "`, `"eur"`, `+01:00`, `companyId`, `featured` | `201`, clean row (Step 2) |
| the production payload | no `salaryMin`, `salaryMax: "lots"`, `postedAt: "20/11/2026"` | `422`, three fields, nothing stored |
| range | `salaryMax: 50000` < `salaryMin` | `422` on `salaryMax` |
| rejected, not guessed | `85000.5`, `-1`, `""`, `"85,000"`, `null` | `422` each ("Can't be negative" for `-1`) |
| not JSON | `{oops` | `400 invalid_json` |
| the old route | the messy payload | `201`, then `TypeError: job.postedAt.toLocaleDateString is not a function` |

**Check:** `node --test apps/api/test/` → `tests 8 · pass 8 · fail 0`. Node runs the `.ts` files directly by stripping types ([[Node Backend Modules and TypeScript]], [[Node Backend Testing]]).

> [!example]- Full code: `apps/api/test/ats-webhook.test.ts`
> ```ts
> import { test } from "node:test"
> import assert from "node:assert/strict"
> import * as z from "zod"
> import type { Job } from "@job-board/db"
> import { atsWebhook } from "../src/slices/ats-webhook.ts"
> import { atsWebhookBefore, postedLabel } from "../src/slices/ats-webhook-before.ts"
>
> const post = (app: { request: (p: string, i: RequestInit) => Response | Promise<Response> }, body: string) =>
>   app.request("/webhooks/ats/acme/jobs", { method: "POST", headers: { "content-type": "application/json" }, body })
>
> // What a real partner sends: strings for numbers, an offset date, odd casing, extra keys.
> const messy = {
>   externalId: "req-481",
>   title: "  Senior Frontend Engineer ",
>   description: "Build the careers page.",
>   location: "Berlin",
>   seniority: "Senior ",
>   salaryMin: "85000",
>   salaryMax: 105000,
>   currency: "eur",
>   postedAt: "2026-11-20T09:30:00+01:00",
>   companyId: "evil-corp", // must not override the path's company
>   featured: true, // a field we never offered
> }
>
> test("messy but valid posting → 201, clean typed row", async () => {
>   const jobs = new Map<string, Job>()
>   const res = await post(atsWebhook(jobs), JSON.stringify(messy))
>   assert.equal(res.status, 201)
>   const job = jobs.get("acme:req-481")
>   assert.ok(job)
>   assert.equal(job.salaryMin, 85000) // number now
>   assert.ok(job.postedAt instanceof Date) // Date now
>   assert.equal(job.postedAt.toISOString(), "2026-11-20T08:30:00.000Z")
>   assert.equal(job.title, "Senior Frontend Engineer")
>   assert.equal(job.seniority, "senior")
>   assert.equal(job.currency, "EUR")
>   assert.equal(job.remote, false) // default
>   assert.deepEqual(job.tags, []) // default
>   assert.equal(job.companyId, "acme") // payload's companyId was stripped
>   assert.equal("featured" in job, false) // unknown key stripped
>   console.log(JSON.stringify(job))
> })
>
> test("the payload that crashed production → 422 with field errors", async () => {
>   const jobs = new Map<string, Job>()
>   const { salaryMin: _gone, ...rest } = messy
>   const bad = { ...rest, salaryMax: "lots", postedAt: "20/11/2026" }
>   const res = await post(atsWebhook(jobs), JSON.stringify(bad))
>   assert.equal(res.status, 422)
>   const body = await res.json()
>   console.log(JSON.stringify(body, null, 2))
>   assert.deepEqual(body, {
>     error: "validation",
>     formErrors: [],
>     fields: {
>       salaryMin: ["Required"],
>       salaryMax: ["Expected a whole number like 85000"],
>       postedAt: ["Use an ISO date-time like 2026-11-20T09:30:00Z"],
>     },
>   })
>   assert.equal(jobs.size, 0) // nothing stored
> })
>
> test("salaryMax below salaryMin → 422 on salaryMax", async () => {
>   const res = await post(atsWebhook(new Map()), JSON.stringify({ ...messy, salaryMax: 50000 }))
>   assert.equal(res.status, 422)
>   const body = await res.json()
>   assert.deepEqual(body.fields, { salaryMax: ["salaryMax can't be below salaryMin"] })
> })
>
> test("decimals, negatives and empty strings are rejected, not guessed", async () => {
>   for (const salaryMin of [85000.5, -1, "", "85,000", null]) {
>     const res = await post(atsWebhook(new Map()), JSON.stringify({ ...messy, salaryMin }))
>     const body = await res.json()
>     console.log(JSON.stringify(salaryMin), "→", res.status, body.fields.salaryMin)
>     assert.equal(res.status, 422)
>   }
> })
>
> test("not JSON → 400", async () => {
>   const res = await post(atsWebhook(new Map()), "{oops")
>   assert.equal(res.status, 400)
>   assert.deepEqual(await res.json(), { error: "invalid_json" })
> })
>
> test("BEFORE: the `as Job` route stores strings, and the page crashes later", async () => {
>   const jobs = new Map<string, Job>()
>   const res = await post(atsWebhookBefore(jobs), JSON.stringify({ ...messy, id: "j1" }))
>   assert.equal(res.status, 201) // accepted!
>   const job = jobs.get("j1")
>   assert.ok(job)
>   assert.equal(typeof job.salaryMin, "string") // the type said number
>   assert.throws(() => postedLabel(job), TypeError) // "toLocaleDateString is not a function"
>   try { postedLabel(job) } catch (e) { console.log(String(e)) }
> })
>
> test("BAD PRACTICE: z.coerce.number() invents salaries", () => {
>   const Coerced = z.coerce.number().int().min(0)
>   console.log("coerce", Coerced.parse(""), Coerced.parse(null), Coerced.parse(false), Coerced.safeParse(undefined).success)
>   assert.equal(Coerced.parse(""), 0) // empty field → salary 0
>   assert.equal(Coerced.parse(null), 0)
> })
>
> test("BAD PRACTICE: strictObject rejects the whole posting when the ATS adds a field", () => {
>   const Strict = z.strictObject({ title: z.string() })
>   const r = Strict.safeParse({ title: "Dev", hiringManager: "Kim" })
>   assert.equal(r.success, false)
>   if (!r.success) console.log(z.flattenError(r.error))
> })
> ```

> [!ai] Verified (2026-11-29)
> With **zod 4.6.7** (npm `latest`, unchanged since the source note), **hono 4.13.23**, **TypeScript 7.0.2**, **Node 26.13.1** and `@types/node` 26.6.11, in an npm-workspaces scratch monorepo laid out as above:
> - `tsc -p . --strict` passed on every file in this note: the schema, the type assertions, the slice, the old route, the stub, the test, and the Pattern snippets. The `const job: Job = { …, ...fields }` line compiled with no cast.
> - Flipping one type assertion (`postedAt` → `string`) made `tsc` fail with `TS2322`, so the assertions really check something.
> - `node --test apps/api/test/`: 8 tests, 8 passed. Every response body, log block, stored row and error message quoted in this note is copied from that run.
> - The `unknownKeys` helper under "If they push further" was type-checked and run: it printed `[ 'featured', 'companyId' ]`.
> - Not verified: Ajv, Valibot, ArkType and `@hono/zod-validator` were not installed or run.

## Bad practices

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| `(await c.req.json()) as Job` | Compiles, checks nothing; the crash shows up later, in a different file | Type the body `unknown`, then `safeParse` |
| `z.coerce.number()` for salaries | `""`, `null` and `false` all become `0` (real output), so a job silently advertises a salary of 0[^3] | Accept a number or a digits-only string, and reject the rest |
| `.parse()` and let it throw | A `500`: the ATS retries the same bad data and the partner never learns which field | `safeParse` → `422` with field errors |
| `z.strictObject` on a partner webhook | Their next release adds a field and every posting fails | `z.object` (strip), and log unknown keys if you care |
| Spreading the raw body into the row | Extra keys like `companyId` reach the database | Spread `parsed.data` only, and set `companyId` from auth |
| Schema inside the route file | `apps/web`'s employer form writes its own copy, and the rules drift | `packages/validators`, imported by both apps |
| Validate when reading, in the page | Bad rows are already stored, and every reader repeats the check | Validate once, on write, at the edge |

> [!warning]- The bad version, for contrast: `apps/api/src/slices/ats-webhook-before.ts`
> ```ts
> import { Hono } from "hono"
> import type { Job } from "@job-board/db"
>
> // BEFORE: the route that let bad data into production.
> export function atsWebhookBefore(jobs: Map<string, Job>) {
>   const app = new Hono()
>   app.post("/webhooks/ats/:companyId/jobs", async (c) => {
>     const job = (await c.req.json()) as Job // ✗ a promise to the compiler, not a check
>     jobs.set(job.id, job) // "85000", a string postedAt, and isAdmin-style extras all get stored
>     return c.json({ id: job.id }, 201)
>   })
>   return app
> }
>
> // The jobs page, later: compiles fine, crashes on the stored string.
> export const postedLabel = (job: Job) => job.postedAt.toLocaleDateString("en-GB")
> ```
> In the test, this route answered `201` to the messy payload, stored `salaryMin` as a string, and `postedLabel(job)` threw `TypeError: job.postedAt.toLocaleDateString is not a function`. That is the production crash, reproduced.

## Supporting tools used

| Tool | What it does here | Learn it |
|---|---|---|
| Hono 4.13 | The `apps/api` router: `c.req.json()`, `c.json(body, status)`, and `app.request()` in tests[^10] | *no topic yet* |
| `node:test` | Runs the `.ts` tests with no extra test runner | [[Node Backend Testing]] |
| TypeScript strict | Proves the schema's output fits the `Job` row | [[_TypeScript\|TypeScript]] · [[TypeScript Unions and Narrowing]] (type guards, option C) |
| HTTP status codes | `400` for broken JSON, `422` for invalid values | [[Web Platform HTTP Status Codes]] |

## If they push further

> [!question]- "There are already bad rows in the database. Now what?"
> The webhook only protects new data. Write a one-off script that parses every stored job with a schema of the *row*, and close or fix the ones that fail.
> Then make the database refuse them too: `NOT NULL` on the salaries and a `CHECK (salary_max >= salary_min)`. Constraints apply to every writer, not only this route ([[SQL Constraints]]).

> [!question]- "Stripping hides the new fields from us. How do we notice them?"
> Log them, don't reject them. The schema's `shape` lists the keys we know:
> ```ts
> import { JobPosting } from "@job-board/validators"
>
> // Which keys did the partner send that we don't know? Log them; don't reject.
> export const unknownKeys = (body: object) => Object.keys(body).filter((k) => !(k in JobPosting.shape))
> ```
> Given `{ title, featured, companyId }`, it returned `[ 'featured', 'companyId' ]` (real output).

> [!question]- "The ATS retries the same posting. Do we get duplicates?"
> No. The row id is `companyId:externalId`, so a retry overwrites the same row instead of adding one. That's an idempotent write ([[System Design Idempotency and Rate Limiting]]).

> [!question]- "Why not Hono's `zValidator` middleware?"
> It's a fair choice: Hono documents `@hono/zod-validator`, and a Standard Schema validator for any library.[^10] It moves the `safeParse` into middleware.
> We'd still want our own `422` body and the `400` for broken JSON, so check how it reports failures before switching. The explicit version above is also easier to read in an interview.

> [!question]- "Our public API must send `postedAt` back out as a string."
> A transform only goes one way. Zod's **codecs** (`z.codec`, since zod 4.1) go both ways: `decode` string → `Date` on the way in, `encode` `Date` → string on the way out. The docs ship an `isoDatetimeToDate` codec.[^11]
> The vault's Zod lessons don't cover codecs yet. Ingest the codecs page before building on it.

> [!question]- "Partners want a contract file, not TypeScript."
> `z.toJSONSchema(JobPosting, { io: "input" })` describes what they may *send*. The default describes the output type instead.[^11] Transforms have no JSON Schema form, so check the result before publishing it. Not covered by the lessons yet.

## Say it in 30 seconds

> [!success] The answer, interview-ready
> TypeScript types vanish at runtime, so `as Job` on a webhook body checks nothing. I'd validate once, where the data enters.
> - **One Zod schema** in `packages/validators` describes the *wire*: it accepts `85000` or `"85000"`, converts `postedAt` to a `Date`, and its `z.output` is exactly our `Job` row, so `tsc` proves the types match.
> - **In the route:** body is `unknown`, then `safeParse`. Unknown keys are stripped (not rejected, because ATSs add fields), and `companyId` comes from auth, not the body.
> - **Errors:** `400` if it isn't JSON, `422` with `flattenError` field errors if it is, and `prettifyError` in the logs. No `500`s, so the ATS doesn't retry bad data.
>
> Ajv with JSON Schema would also work if partners needed a language-neutral contract. I pick Zod because one schema gives the type, the check and the conversions, and the repo already uses it.

## Related

[[_Zod|Zod]] · [[Zod Overview]] · [[Zod Basics]] · [[Zod Primitives and Strings]] · [[Zod Objects and Arrays]] · [[Zod Refinements and Transforms]] · [[Zod Error Messages]] · [[_Job Board|Job Board]] · [[Web Platform HTTP Status Codes]] · [[Node Backend Testing]]

[^1]: [[src 2026-11-29 zod docs]]: basics (Parsing data: "a strongly-typed *deep clone*", `.safeParse()`; Inferring types: "the input & output types of a schema can diverge"). Re-checked against the docs at commit `43f0ef43ff` on 2026-11-29.
[^2]: [[src 2026-11-29 zod docs]]: api (Objects: "By default, unrecognized keys are *stripped*", `z.strictObject`, `z.looseObject`)
[^3]: [[src 2026-11-29 zod docs]]: api (Coercion: `z.coerce.number()` is `Number(input)`; input type is `unknown` by default)
[^4]: [[src 2026-11-29 zod docs]]: api (ISO datetimes: "by default, no timezone offsets are allowed"; `{ offset: true }` allows them)
[^5]: [[src 2026-11-29 zod docs]]: api (Unions: "check the input against each option in order. The first value that validates successfully is returned"; Strings: `.toLowerCase()`, `.toUpperCase()`; Pipes, Transforms: "a unidirectional transformation"; Defaults: a default "will short-circuit the parsing process")
[^6]: [[src 2026-11-29 zod docs]]: api (Refinements: `path`; "refinements don't run if any *non-continuable* issues have already been encountered")
[^7]: [[src 2026-11-29 zod docs]]: error-formatting (`z.flattenError()` for flat schemas, `z.prettifyError()`), error-customization (the `error` function; "Zod does not include input data in issues")
[^8]: [[src 2026-11-29 web-platform docs]]: MDN status (`422`: "well-formed but was unable to be followed due to semantic errors"; "repeating the request without modification will fail with the same error")
[^9]: [[src 2026-11-29 tanstack form docs]]: basic-concepts (Standard Schema: Zod, Valibot, ArkType, Yup)
[^10]: Hono docs, fetched 2026-11-29 for hono 4.13.23 (no source note yet): api/request (`c.req.json()`), api/context (`c.json()`), guides/testing (`app.request`), guides/validation ("With Zod", `@hono/zod-validator`, Standard Schema validator). https://hono.dev/docs
[^11]: [[src 2026-11-29 zod docs]]: api (Codecs: "Introduced in `zod@4.1`"). The codecs and json-schema pages were fetched 2026-11-29 but aren't in that source note yet: codecs (`isoDatetimeToDate`), json-schema ("By default, the result of `z.toJSONSchema` represents the *output type*; use `"io": "input"`"). https://zod.dev/codecs · https://zod.dev/json-schema

> [!lesson-nav] Zod · 7 of 8
> [[Zod Error Messages|← Previous]] · [[_Zod|Topic map]] · [[Zod Capstone - Job Board Shared Validators|Next → Capstone - Job Board Shared Validators]]
