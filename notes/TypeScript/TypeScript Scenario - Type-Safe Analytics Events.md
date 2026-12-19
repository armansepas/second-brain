---
type: scenario
status: draft
sources: ["[[src 2026-11-29 typescript docs]]", "[[src 2026-11-29 zod docs]]"]
topics: ["[[_TypeScript|TypeScript]]"]
uses: ["[[_Zod|Zod]]"]
level: mid
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [typed analytics events, typed track function, event map pattern]
tags: [scenario, typescript, analytics]
---

# TypeScript Scenario - Type-Safe Analytics Events

> [!abstract] In one breath
> The job board sends about 40 analytics events through `track(name: string, props: Record<string, unknown>)`, so a renamed prop silently empties a dashboard. You make one `EventMap` type the source of truth. From it you derive a generic `track()`, a discriminated `AnyEvent` union for the queue and the server, and a schema catalog the compiler checks against it.
> It trains: generics with `keyof` and indexed access, mapped types, discriminated unions and narrowing, and when an annotation beats `satisfies`.

## The situation

> [!quote] The ask
> "The 'applications per job' dashboard has been empty for two weeks. Someone renamed `jobId` to `job_id` in one `track()` call, and nothing complained.
> We have about 40 events across the web app and the API, all sent as `track(name: string, props: Record<string, unknown>)`. How would you make this kind of bug impossible?"

- **What exists today:** the job board monorepo (see [[_Job Board|Job Board]]) in strict TypeScript. `apps/web` calls `track()`, batches events and POSTs them to `apps/api`, whose `POST /api/events` stores whatever arrives.
- **What "done" means:**
  - a misspelled event name, a renamed or missing prop, or a prop of the wrong type fails `tsc`;
  - adding an event is one line in one file, and the compiler then points at every place that must handle it;
  - the API rejects malformed events (old browser tabs, bots) instead of storing them.
- **Constraints:** no new build step or code generator this quarter, and no change for the analysts reading the warehouse tables.

## Questions to ask first

| Question | Why it matters | We assume |
|---|---|---|
| Is there a tracking plan outside the code (a spreadsheet, a vendor tool)? | If analysts own the plan elsewhere, generating code from it beats hand-written types | No: the code is the plan |
| Do non-TypeScript clients (iOS, Android) send events? | They can't import a TypeScript type | No: only `apps/web` and `apps/api` |
| Can the API trust what browsers send? | Types are erased, and an old tab runs last week's code | No: validate on ingest |
| How many events, and how often do new ones appear? | With five events, plain wrapper functions are enough | About 40, a few new ones a month |

## The options

```mermaid
flowchart TD
  P["track(name: string, props) drifts"] --> A["A · validate on the server only"]
  P --> B["B · one wrapper function per event"]
  P --> C["C · one overload per event"]
  P --> D["D · tracking plan + code generator"]
  P --> F["F · Zod schemas first, types inferred"]
  P --> E["E · EventMap type + generic track()"]
  E --> W["✓ chosen"]
```
*Six honest ways to stop the drift. Only some of them are pure TypeScript; the table says why E wins **here**.*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| **A · Server validation only** | Keep `track(string, object)`, reject bad events on ingest | Catches bad data from *any* client, old tabs included | You learn about the typo from an empty dashboard, after deploy, with no autocomplete while typing | ✗ needed, but not enough (we keep it as step 4) |
| **B · A wrapper per event** | `trackJobViewed({ jobId, source })`, 40 small functions | Dead simple types, perfect error messages, no generics | 40 functions and no single list of events, so the server can't derive anything from it | ✗ fine below ~10 events |
| **C · Overloads** | One `track` signature per event | Reads like documentation | A bad call says only *No overload matches this call* and blames the **last** overload; the handbook says "prefer parameters with union types instead of overloads when possible"[^1] | ✗ |
| **D · Plan + codegen** | Events live in a JSON/YAML plan, a tool generates types and validators | One plan shared by product, analysts and every platform | It adds a build step and a tool, which the constraints rule out for now | ✗ revisit if mobile apps arrive |
| **F · Zod-first** | One Zod schema per event, `EventMap` inferred with `z.infer` | One definition gives the runtime check *and* the type | The web app never validates its own literals, yet ships 40 schemas; and the plan now depends on Zod | ✗ close second |
| **E · `EventMap` + generic `track()`** | One type maps each name to its props; everything else is derived | Compile-time errors at every call site, zero runtime cost in the browser, one file to edit | A *union* name slips through (see Thinking it through), and the server still needs runtime checks | ✓ |

**Why E:**
- The bug is a **pairing** mistake (this name with those props). A generic constrained by `keyof EventMap` checks exactly that pairing at the call site, with the best error messages of all options.[^2]
- The constraint "no build step" rules out D. A, B and C each fail "one line in one file".
- The server half of A and F is still right, so the API keeps Zod schemas, but they're **type-checked against `EventMap`** so they can't drift (step 4).

> [!ai] About options D and F
> The vault has no source on tracking-plan tools or code generators, so row D stays general on purpose.
> Row F is a real, common choice. In an interview, say it would also work; the deciding question is whether the client should carry runtime schemas it never needs.

## Thinking it through

1. **We notice** the bug is a name paired with the wrong props, **which means** the type must link the two, **so** one `EventMap` interface maps each event name to its props type, and `keyof EventMap` gives the list of names.[^3]
2. **We notice** call sites pass a literal name, **which means** a type parameter `K extends keyof EventMap` is inferred as that one literal, **so** `props: EventMap[K]` (an indexed access type) is checked against that one event's props.[^2][^4]
3. **If** a caller passes a name typed as the *union* `EventName`, **then** `EventMap[K]` becomes the union of every event's props, and `track(name, { jobId })` compiles for any `name`. **So** call sites pass literals, code that forwards events passes whole `AnyEvent` objects, and the hole can be closed later (see "If they push further").
4. **We notice** the queue and the API handle "any event" but must keep each name with its own props, **which means** we need a discriminated union, **so** a mapped type builds `{ name: K; props: EventMap[K] }` per key and `[EventName]` collects them into `AnyEvent`.[^5][^6]
5. **We notice** types are erased and old tabs keep sending old shapes, **which means** the API must check at runtime, **so** it validates with Zod. And so those schemas can't drift, their catalog is typed `{ [K in EventName]: z.ZodType<EventMap[K]> }`.[^7]
6. **If we** used `satisfies` on that catalog (the right tool for most config objects), **we'd** keep each schema's exact type but lose the "schema for event K" link that generic code needs: `parseProps` fails with TS2322. **So here** a plain annotation is right, because we *want* the wider mapped type.[^8]
7. **We notice** TypeScript can't prove that a generic `{ name: K, props: EventMap[K] }` is one member of `AnyEvent`, **so** `track` has one `as AnyEvent`, in one place, behind a signature that enforces the pairing. Everywhere else: no assertions, and outside data is narrowed from `unknown`.

## The plan

```mermaid
flowchart LR
  EM["EventMap<br/>(events.ts)"] -->|"keyof"| EN["EventName"]
  EM -->|"mapped type + [EventName]"| AE["AnyEvent<br/>discriminated union"]
  EN --> TR["track&lt;K&gt;(name: K,<br/>props: EventMap[K])"]
  EM --> TR
  EM -->|"{ [K in EventName]: ZodType&lt;EventMap[K]&gt; }"| SC["EVENT_SCHEMAS<br/>(apps/api)"]
  AE --> IN["queue, parseEvent, toRow"]
  SC --> IN
```
*Every type is derived from `EventMap`. Add an event there and each arrow either follows along or fails to compile until you handle it.*[^4][^5]

Build order: the type first (everything depends on it), then the client function, the call sites, the server schemas, and the server handler that uses them.

**Where the code goes:**

```text
packages/
└─ analytics/              # new package for this scenario: web and api both import it
   └─ src/
      ├─ events.ts         # EventMap, EventName, EventOf, AnyEvent: the tracking plan
      └─ track.ts          # track() and flush(): the browser side
apps/
├─ web/src/jobs/
│  └─ job-page.ts          # call sites: track("job_viewed", { … })
└─ api/src/analytics/
   ├─ schemas.ts           # EVENT_SCHEMAS (Zod), checked against EventMap
   └─ ingest.ts            # parseEvent, toRow, ingestBatch: what POST /api/events runs
```

| File | Its job | Why it lives there |
|---|---|---|
| `packages/analytics/src/events.ts` | The one list of events and their props | Shared by web and api; a package can't import from `apps/`, so it can't live in `apps/web` |
| `packages/analytics/src/track.ts` | The typed `track()` and the queue | Every app that sends events uses the same function |
| `apps/web/src/jobs/job-page.ts` | Calls `track()` when things happen | Events are sent where the user action is handled |
| `apps/api/src/analytics/schemas.ts` | Runtime checks, one schema per event | Only the server validates, so Zod stays out of the web bundle |
| `apps/api/src/analytics/ingest.ts` | Turns an untrusted batch into warehouse rows | The trust boundary, kept apart from the route so it's easy to test |

## Build it, step by step

### Step 1: the tracking plan as a type · `packages/analytics/src/events.ts`

**Why this step:** every other file derives from this one, so it's the only place an event is ever declared.

**Pattern:** a map from key to payload, its keys, and one paired object per key
```ts
interface Payloads { a: { x: number }; b: { y: string } }
type Key = keyof Payloads                                           // "a" | "b"
type Any = { [K in Key]: { name: K; payload: Payloads[K] } }[Key]   // { name: "a"; … } | { name: "b"; … }
```
Indexing a type with a union of keys gives the union of their value types, which is what the final `[Key]` does.[^4]

**Here**
```ts
export type Seniority = "junior" | "mid" | "senior" | "lead"   // same union as Job["seniority"]

export interface EventMap {
  job_viewed: { jobId: string; source: "search" | "home" | "similar" }
  job_saved: { jobId: string }
  search_performed: { query: string; remote: boolean; resultCount: number }
  application_submitted: { jobId: string; applicationId: string; seniority: Seniority }
  job_posted: { jobId: string; companyId: string; salaryMin: number; salaryMax: number }
}

export type EventName = keyof EventMap   // "job_viewed" | "job_saved" | …

// The events of K (all of them by default), each as { name, props }.
export type EventOf<K extends EventName = EventName> = {
  [P in K]: { name: P; props: EventMap[P] }   // one paired object per event…
}[K]                                          // …then index by K to get their union

export type AnyEvent = EventOf                // what the queue and the API handle
```
`interface` follows the handbook's heuristic ("use `interface` until you need to use features from `type`"); the derived types need `type`, because they're unions.[^3]

**Check:** a type test proves `EventOf<"job_saved">` is exactly `{ name: "job_saved"; props: { jobId: string } }` and `AnyEvent["name"]` is all five names.

### Step 2: the typed `track()` · `packages/analytics/src/track.ts`

**Why this step:** this is where a wrong name or a wrong prop becomes a compile error.

**Pattern:** one type parameter limits the next parameter
```ts
function emit<K extends keyof Payloads>(name: K, payload: Payloads[K]): void { /* … */ }
```

**Here**
```ts
import type { AnyEvent, EventMap, EventName } from "./events.ts"

const queue: AnyEvent[] = []

// K is inferred from the literal name, so props is checked against that one event.
export function track<K extends EventName>(name: K, props: EventMap[K]): void {
  // The package's one assertion: TS can't prove a generic { name: K, props: EventMap[K] }
  // is one member of AnyEvent. The signature above pairs them at every literal call site.
  queue.push({ name, props } as AnyEvent)
}

// Sends everything queued so far as one batch (the web app posts it to /api/events).
export function flush(send: (batch: AnyEvent[]) => void): void {
  if (queue.length === 0) return
  send(queue.splice(0))   // empties the queue and returns what was in it
}
```

**Check:** each mistake from the incident is now a real `tsc` error:

| Call | Error |
|---|---|
| `track("job_viewd", …)` | TS2345: `'"job_viewd"'` is not assignable to parameter of type `'keyof EventMap'` |
| `track("job_viewed", { jobID: "j1", … })` | TS2561: … `'jobID'` does not exist … *Did you mean to write 'jobId'?* |
| `track("job_viewed", { jobId, source: "google" })` | TS2322: `'"google"'` is not assignable to type `'"home" \| "search" \| "similar"'` |
| `track("job_viewed", { jobId: "j1" })` | TS2741: Property `'source'` is missing … |

### Step 3: the call sites · `apps/web/src/jobs/job-page.ts`

**Why this step:** the incident happened here, so this is where the fix must show.

**Before** (compiles, sends garbage)
```ts
track("application_submitted", { job_id: app.jobId })   // track(name: string, props: Record<string, unknown>)
```

**After**
```ts
import { track } from "@job-board/analytics"

export function onJobOpened(jobId: string, from: "search" | "home" | "similar"): void {
  track("job_viewed", { jobId, source: from })   // the editor autocompletes the name, then the props
}

export function onSaveClicked(jobId: string): void {
  track("job_saved", { jobId })
}
```

**Check:** the incident's exact call, `track("application_submitted", { job_id: "j1", applicationId: "a1", seniority: "mid" })`, now fails with *TS2561 … 'job_id' does not exist … Did you mean to write 'jobId'?*

### Step 4: runtime schemas the compiler checks · `apps/api/src/analytics/schemas.ts`

**Why this step:** types are erased, so the API needs real checks, and they must not drift from `EventMap`.[^9]
**Zod** is a validation library: a schema checks data at runtime and has a TypeScript type (more in [[Zod Basics]]).

**Pattern:** a mapped type over the names, used as an **annotation**
```ts
const CHECKS: { [K in Key]: Check<Payloads[K]> } = { a: …, b: … }   // a missing or wrong entry fails
```

**Here**
```ts
import { z } from "zod"
import type { EventMap, EventName } from "@job-board/analytics"

const seniority = z.enum(["junior", "mid", "senior", "lead"])

// An annotation, not `satisfies`: generic code below reads EVENT_SCHEMAS[name]
// as "the schema for event K". It still fails to compile when an event has
// no schema, or when a schema's output doesn't fit that event's props.
export const EVENT_SCHEMAS: { [K in EventName]: z.ZodType<EventMap[K]> } = {
  job_viewed: z.object({ jobId: z.string(), source: z.enum(["search", "home", "similar"]) }),
  job_saved: z.object({ jobId: z.string() }),
  search_performed: z.object({ query: z.string(), remote: z.boolean(), resultCount: z.int().min(0) }),
  application_submitted: z.object({ jobId: z.string(), applicationId: z.string(), seniority }),
  job_posted: z.object({ jobId: z.string(), companyId: z.string(), salaryMin: z.number(), salaryMax: z.number() }),
}

// A type predicate: when it returns true, `name` is an EventName.
export function isEventName(name: string): name is EventName {
  return Object.hasOwn(EVENT_SCHEMAS, name)   // own keys only, so "toString" isn't an event
}
```
A **type predicate** (`name is EventName`) is a return type that narrows the argument wherever the function is used.[^10]

**Check:** delete the `job_posted` line and you get *TS2741: Property 'job_posted' is missing*. Change `job_saved` to `{ jobId: z.number() }` and you get *TS2322 … The types of '_zod.output.jobId' are incompatible … 'number' is not assignable to type 'string'* (TS2375 with `exactOptionalPropertyTypes` on).

### Step 5: the trust boundary · `apps/api/src/analytics/ingest.ts`

**Why this step:** outside data arrives as `unknown`, and must become an `AnyEvent` with no assertion, so every later line is safe.

```mermaid
sequenceDiagram
  participant W as apps/web (track, flush)
  participant R as POST /api/events
  participant P as parseEvent
  participant S as EVENT_SCHEMAS[name]
  participant T as toRow
  W->>R: batch of { name, props } (JSON)
  loop each item (unknown)
    R->>P: item
    alt not an object, or unknown name
      P-->>R: null (rejected++)
    else known name
      P->>S: safeParse(props)
      alt props don't match
        S-->>P: failure
        P-->>R: null (rejected++)
      else props match
        S-->>P: data
        P-->>R: AnyEvent
        R->>T: switch on event.name
        T-->>R: warehouse row
      end
    end
  end
```
*Each item is narrowed from `unknown` one check at a time. Only a fully checked event reaches `toRow`.*[^6][^11]

**Pattern:** narrow `unknown` with plain checks, then let a generic helper pair the result
```ts
if (typeof raw !== "object" || raw === null) return null
if (!("name" in raw)) return null   // raw: object & Record<"name", unknown>
```
Since TypeScript 4.9, `in` on a type that doesn't list the property narrows it to `object & Record<"name", unknown>`.[^11]

**Here** (the core; full file below)
```ts
// For one known name K, validate props and return a correctly paired event.
function parseProps<K extends EventName>(name: K, props: unknown): EventOf<K> | null {
  const result = EVENT_SCHEMAS[name].safeParse(props)   // z.ZodType<EventMap[K]>, thanks to the annotation
  return result.success ? { name, props: result.data } : null
}

export function parseEvent(raw: unknown): AnyEvent | null {
  if (typeof raw !== "object" || raw === null) return null
  if (!("name" in raw) || !("props" in raw)) return null
  if (typeof raw.name !== "string" || !isEventName(raw.name)) return null
  return parseProps(raw.name, raw.props)   // K = EventName, so EventOf<K> is AnyEvent
}

export function toRow(event: AnyEvent): Row {
  switch (event.name) {                    // the discriminant narrows event.props per case
    case "job_viewed":            return { table: "job_views", jobId: event.props.jobId, value: null }
    case "job_saved":             return { table: "job_saves", jobId: event.props.jobId, value: null }
    case "search_performed":      return { table: "searches", jobId: null, value: event.props.resultCount }
    case "application_submitted": return { table: "applications", jobId: event.props.jobId, value: null }
    case "job_posted":            return { table: "job_posts", jobId: event.props.jobId, value: event.props.salaryMax }
    default:                      return assertNever(event)   // a new event without a case fails here
  }
}
```

**Check:** remove the `job_posted` case and `tsc` says *TS2345: Argument of type '{ name: "job_posted"; props: … }' is not assignable to parameter of type 'never'*.[^12]
A batch of four items (one with `remote: "yes"`) returned three rows and `rejected: 1`.

> [!example]- Full code: `apps/api/src/analytics/ingest.ts`
> ```ts
> import type { AnyEvent, EventName, EventOf } from "@job-board/analytics"
> import { EVENT_SCHEMAS, isEventName } from "./schemas.ts"
>
> // Generic helper: for one known name K, validate props and return a correctly paired event.
> function parseProps<K extends EventName>(name: K, props: unknown): EventOf<K> | null {
>   const result = EVENT_SCHEMAS[name].safeParse(props)   // schema type: z.ZodType<EventMap[K]>
>   return result.success ? { name, props: result.data } : null
> }
>
> // Outside data is unknown: narrow it step by step, no assertions.
> export function parseEvent(raw: unknown): AnyEvent | null {
>   if (typeof raw !== "object" || raw === null) return null
>   if (!("name" in raw) || !("props" in raw)) return null      // `in` narrows to { name: unknown; props: unknown }
>   if (typeof raw.name !== "string" || !isEventName(raw.name)) return null
>   return parseProps(raw.name, raw.props)                      // K = EventName, so EventOf<K> is AnyEvent
> }
>
> export type Row = { table: string; jobId: string | null; value: number | null }
>
> function assertNever(x: never): never {
>   throw new Error(`Unhandled event: ${JSON.stringify(x)}`)
> }
>
> // The discriminant `name` narrows props in each case.
> export function toRow(event: AnyEvent): Row {
>   switch (event.name) {
>     case "job_viewed":            return { table: "job_views", jobId: event.props.jobId, value: null }
>     case "job_saved":             return { table: "job_saves", jobId: event.props.jobId, value: null }
>     case "search_performed":      return { table: "searches", jobId: null, value: event.props.resultCount }
>     case "application_submitted": return { table: "applications", jobId: event.props.jobId, value: null }
>     case "job_posted":            return { table: "job_posts", jobId: event.props.jobId, value: event.props.salaryMax }
>     default:                      return assertNever(event)   // a new event without a case fails to compile
>   }
> }
>
> // The whole batch: keep the good events, count the bad ones (old app versions, bots).
> export function ingestBatch(body: unknown): { rows: Row[]; rejected: number } {
>   const items: unknown[] = Array.isArray(body) ? body : []
>   const rows: Row[] = []
>   let rejected = 0
>   for (const item of items) {
>     const event = parseEvent(item)
>     if (event) rows.push(toRow(event))
>     else rejected++
>   }
>   return { rows, rejected }
> }
> ```

## Bad practices

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| Widen the name before calling: `track(param as EventName, props)` | `K` becomes the union, `EventMap[K]` accepts any event's props, and the mismatch compiles | Call with a literal, or forward the whole `AnyEvent` object |
| `const event = (await req.json()) as AnyEvent` on the server | An assertion has "no runtime checking"; an old tab's `job_id` goes straight into the warehouse[^9] | Start from `unknown` and narrow through `parseEvent` |
| `satisfies` on `EVENT_SCHEMAS` | It keeps each schema's exact type, so `EVENT_SCHEMAS[name]` for a generic `K` is a union and `parseProps` fails (TS2322) | Annotate with the mapped type; use `satisfies` for plain config objects |
| Declare event types in `apps/web/src/lib/analytics.ts` | `apps/api` can't import from an app, so the server copies the types, and the copies drift | One `packages/analytics` that both apps import |

> [!warning]- The bad version, for contrast: the union hole
> ```ts
> // apps/web/src/lib/replay.ts: replays events saved while offline
> const saved = JSON.parse(localStorage.getItem("pending") ?? "[]") as { name: string; props: unknown }[]
> for (const e of saved) {
>   track(e.name as EventName, { jobId: "j1" })   // ✗ compiles for EVERY event name:
>   //                         ^ K = EventName, so props may be any event's props
> }
> ```
> The same call with a literal name (`track("search_performed", { jobId: "j1" })`) is an error. Replays should go through `parseEvent` and forward the resulting `AnyEvent`.

## Supporting tools used

| Tool | What it does here | Learn it |
|---|---|---|
| Zod | Validates each event's props on the API, typed against `EventMap` | [[_Zod\|Zod]] · [[Zod Basics]] · [[Zod Objects and Arrays]] |
| Hono | Would host `POST /api/events`, which only calls `ingestBatch` (not shown) | Hono |

## If they push further

> [!question]- "Can you close the union hole in the type itself?"
> Yes: type the parameters as a union of tuples, one `[name, props]` pair per event.[^13]
> ```ts
> type TrackArgs = { [K in EventName]: [name: K, props: EventMap[K]] }[EventName]
> export function track(...[name, props]: TrackArgs): void { /* same body */ }
> declare const n: EventName
> track(n, { jobId: "j1" })   // ✗ TS2345 now: no single tuple fits a union name
> ```
> The cost is error messages: a renamed prop gives a nested TS2345 about `TrackArgs`, with the *Did you mean 'jobId'?* hint four lines down. Worth it if names are often passed around; not if call sites are all literals.

> [!question]- "Some events have no props. Do callers have to pass `{}`?"
> No. Make the props parameter a conditional rest tuple, so it disappears when there's nothing to send.[^13][^14]
> ```ts
> // in EventMap: signed_out: Record<string, never>
> type PropsArg<K extends EventName> = EventMap[K] extends Record<string, never> ? [] : [props: EventMap[K]]
> function track<K extends EventName>(name: K, ...props: PropsArg<K>): void { /* … */ }
> track("signed_out")   // ✅   track("job_saved")  → TS2554: Expected 2 arguments, but got 1.
> ```

> [!question]- "Can the Zod schemas still drift from `EventMap`?"
> A little. `z.ZodType<T>` only checks assignability, so a schema with an *extra* key, or a bare `z.any()`, still passes.
> For an exact match, Zod 4.6 has `z.toZod<T>()(schema)`, which fails on the extra key.[^7]

> [!question]- "What would you test?"
> - **Types:** an `Equal<…>` test for `EventOf` and `AnyEvent["name"]`, and `// @ts-expect-error` above a typo'd call. `tsc` fails if the line stops being an error.
> - **Runtime:** `parseEvent` accepts a valid event and rejects a renamed prop, an unknown name, `"toString"`, a string and `null`; `ingestBatch` counts rejects.
>
> Both are what the Verified callout below ran.

## Say it in 30 seconds

> [!success] The answer, interview-ready
> The bug is a name paired with the wrong props, so I'd make the pairing a type.
> - **One source of truth:** an `EventMap` interface in a shared package maps each event name to its props.
> - **Client:** `track<K extends keyof EventMap>(name: K, props: EventMap[K])` makes every typo, rename or missing prop a compile error, at zero runtime cost.
> - **Server:** a mapped type turns the map into an `AnyEvent` discriminated union. The API narrows `unknown` input with Zod schemas whose catalog is typed against `EventMap`, then switches on `name` with an exhaustive `never` check.
>
> Overloads and per-event wrappers don't scale to 40 events. Zod-first would also work; I keep Zod on the server, where untrusted data actually arrives.

> [!ai] Verified (2026-11-29)
> With typescript 7.0.2, zod 4.6.7, @types/node 24 and Node 24.22.3, under `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `erasableSyntaxOnly` and `module: nodenext`:
> - `events.ts`, `track.ts`, `job-page.ts`, `schemas.ts`, `ingest.ts` and the type tests passed `tsc` with no errors. In the scratch project, cross-package imports were relative `.ts` paths instead of `@job-board/analytics`.
> - Every error code and message in this note (TS2345, TS2561, TS2322, TS2741, TS2375, TS2769 for overloads, TS2554, the `never` TS2345, and the TS2322 from the `satisfies` catalog) is real `tsc` output.
> - The union hole is real: `track(name, { jobId: "j1" })` with `name: EventName` compiled with no error. The tuple version rejected it.
> - `z.object({ jobId, userEmail })` and `z.any()` both passed as `z.ZodType<{ jobId: string }>`; `z.toZod<…>()` rejected the extra key.
> - `node --test` (type stripping) ran 4 tests, all passing: `track` + `flush` sent one batch of 3 events in order and nothing on an empty queue; `parseEvent` accepted a valid event and returned `null` for the five bad inputs above; `ingestBatch` returned 3 rows (`job_views`, `searches`, `job_posts`) and `rejected: 1`; `toRow` routed `application_submitted` to `applications`.

## Related

[[TypeScript Generics]] · [[TypeScript Mapped and Conditional Types]] · [[TypeScript Unions and Narrowing]] · [[TypeScript satisfies and as const]] · [[TypeScript Utility Types]] · [[TypeScript Modules]] · [[_TypeScript|TypeScript]] · [[_Zod|Zod]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 typescript docs]]: handbook More on Functions (Writing Good Overloads: "TypeScript can only resolve a function call to a single overload"; "Always prefer parameters with union types instead of overloads when possible")
[^2]: [[src 2026-11-29 typescript docs]]: handbook Generics (Using Type Parameters in Generic Constraints); see [[TypeScript Generics]]
[^3]: [[src 2026-11-29 typescript docs]]: handbook Keyof Type Operator; Everyday Types (Differences Between Type Aliases and Interfaces)
[^4]: [[src 2026-11-29 typescript docs]]: handbook Indexed Access Types ("The indexing type is itself a type, so we can use unions, `keyof`, or other types entirely")
[^5]: [[src 2026-11-29 typescript docs]]: handbook Mapped Types (intro); see [[TypeScript Mapped and Conditional Types]]
[^6]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (Discriminated unions); see [[TypeScript Unions and Narrowing]]
[^7]: [[src 2026-11-29 zod docs]]: api, Matching an existing type ("`satisfies z.ZodType<Player>`, which only checks assignability … extra keys, omitted optional keys, and a bare `z.any()` all slip through"; `z.toZod<T>()` checks "exact type equality"). Official page: https://zod.dev/api
[^8]: [[src 2026-11-29 typescript docs]]: release notes 4.9 (The `satisfies` Operator: "without changing the resulting type of that expression"); see [[TypeScript satisfies and as const]]
[^9]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Type Assertions: "there is no runtime checking associated with a type assertion")
[^10]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (Using type predicates)
[^11]: [[src 2026-11-29 typescript docs]]: release notes 4.9 (Unlisted Property Narrowing with the `in` Operator: types are intersected "with `Record<"property-key-being-checked", unknown>`"); handbook Narrowing (`in` operator narrowing)
[^12]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (The `never` type; Exhaustiveness checking)
[^13]: [[src 2026-11-29 typescript docs]]: handbook Object Types (Tuple Types: "Tuples types can be used in rest parameters and arguments"); More on Functions (Rest Parameters)
[^14]: [[src 2026-11-29 typescript docs]]: handbook Conditional Types (intro)

> [!lesson-nav] TypeScript · 28 of 30
> [[TypeScript Project References|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Capstone - Job Board Domain and API Client|Next → Capstone - Job Board Domain and API Client]]
