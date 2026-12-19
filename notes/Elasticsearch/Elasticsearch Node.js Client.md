---
type: howto
status: draft
sources: ["[[src 2026-12-01 elasticsearch docs]]"]
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-sonnet-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Elasticsearch JavaScript client, "@elastic/elasticsearch", elasticsearch-js, search-jobs.ts, ResponseError, esClient, typed search, Hono search route]
tags: [elasticsearch, search, nodejs, typescript, hono]
---

# Elasticsearch Node.js Client

> [!abstract] In one breath
> The `@elastic/elasticsearch` client gives the Hono API typed access to the `jobs` alias: **one `Client` per process**, a pure **builder** that turns the search page's parameters into a request, a **route** that validates input and maps Elasticsearch failures to honest HTTP codes, and a clean **`close()`** on shutdown. Set `requestTimeout` yourself: since 9.0 the client has none.

## The story

Ada's query works in Console. Now Sam's page needs it behind `GET /search/jobs?q=postgres&seniority=mid&sort=newest`, typed end to end, safe against bad input, and not hanging the API when Elasticsearch has a bad day.
Three questions decide the design: where does the client live, where does the query live, and what does the browser see when something fails?

The query itself is [[Elasticsearch Query DSL]], its scoring [[Elasticsearch Relevance Tuning]], the paging and highlight options [[Elasticsearch Pagination Sorting and Highlighting]], and the facets [[Elasticsearch Aggregations]]. How to connect (URL, API key, HTTPS, CA) is in [[Elasticsearch Local Setup]].

## The picture

```mermaid
sequenceDiagram
  participant W as Next.js page (Sam)
  participant R as routes.ts (Hono)
  participant B as search-jobs.ts
  participant C as client.ts (one Client)
  participant E as Elasticsearch (jobs alias)
  W->>R: GET /search/jobs?q=postgres&seniority=mid
  R->>R: validate query string (Zod)
  R->>B: searchJobs(params)
  B->>B: buildSearchJobsRequest(params)
  B->>C: client.search<JobDoc>(request)
  C->>E: POST /jobs/_search
  E-->>C: hits + aggregations
  C-->>B: typed response
  B-->>R: { total, hits, facets }
  R-->>W: 200 JSON (or 400 / 502 / 503 / 504)
```
*Four small files, one direction: route → builder → client → cluster. Only `routes.ts` knows about HTTP, and only `client.ts` knows where the cluster is.*[^1]

## How it works

### 1. One client per process (`client.ts`)

The client keeps a pool of keep-alive connections. "If you are using the default `UndiciConnection` connection class, it maintains a pool of 256 connections with a keep-alive of 10 minutes."[^2] Creating a client per request throws that away, so export a single instance and import it. (In Function-as-a-Service setups the docs say the same: initialize it "outside of the function, the global scope".[^2])

**Pattern**
```ts
import { Client } from '@elastic/elasticsearch'
export const client = new Client({ node: URL, auth: { apiKey } })
```

**In the job board** (`apps/api/src/search/client.ts`):
```ts
export const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL ?? 'http://127.0.0.1:9200', // dev cluster: plain HTTP; the docs' defaults are HTTPS
  auth: apiKey ? { apiKey } : { username: 'elastic', password: process.env.ELASTICSEARCH_PASSWORD ?? '' },
  maxRetries: 3,         // the default, written down on purpose
  requestTimeout: 5_000, // ms. NOT the default: the 9.x client never times out unless you say so
})
```
Prefer an API key in production; a username and password is what the local single-node setup has ([[Elasticsearch Local Setup]]). Config values come from the environment ([[Node Backend Process and Config]]).

> [!warning] The 9.x client has no request timeout
> "Starting in 9.0.0, this client is configured to not time out any HTTP request by default."[^3] Before 9.0 it was 30 seconds. Set `requestTimeout` for an API that answers users; a hung node would otherwise hold every request open. Retries: `maxRetries` defaults to `3`, and `retryOnTimeout` is `false`, so a timed-out request is **not** retried.[^4]

### 2. Types: `search<JobDoc>()`

`client.search<T>()` types `hit._source` as `T`. The request and response types are in `estypes`: `import type { estypes } from '@elastic/elasticsearch'`.[^5] The client "ships a complete set of type definitions" (not 100% complete: "some APIs are missing").[^5] If you don't set `skipLibCheck`, set `esModuleInterop`.[^5]

```ts
const res = await esClient.search<JobDoc>(request)   // res.hits.hits[0]._source is JobDoc | undefined
const total = res.hits.total                         // number | { value, relation } | undefined: handle both
```
`_source` can be `undefined` when you ask for `_source: false`, so the code narrows (`h._source ? … : []`) instead of asserting. Aggregation results are loosely typed (`estypes.AggregationsAggregate`), so `toBuckets()` casts to `AggregationsStringTermsAggregate` in one place.

### 3. The builder (`search-jobs.ts`)

A pure function `buildSearchJobsRequest(params)` returns the request object; `searchJobs(params)` sends it.

> [!ai] Added context, not from a source
> Keeping the two apart means the query can be unit-tested without a cluster (assert on the object the builder returns, no network). That is a design choice here, not something the client docs prescribe.

What the builder assembles, each piece from an earlier note:

| Piece | Where it comes from |
|---|---|
| `bool.must`: `multi_match` over `title^3`, `description`, `fuzziness: AUTO` | [[Elasticsearch Query DSL]], [[Elasticsearch Relevance Tuning]] |
| `bool.filter`: `status: open`, then `tags`, `remote`, `minSalary` when given | [[Elasticsearch Query DSL]] |
| `post_filter` on `seniority`, a `filter` aggregation for tags | [[Elasticsearch Aggregations]] |
| `from`/`size`, `sort` with an `id` tiebreaker, `track_total_hits: 1000` | [[Elasticsearch Pagination Sorting and Highlighting]] |
| `highlight` with `encoder: 'html'` | [[Elasticsearch Pagination Sorting and Highlighting]] |
| `timeout: '2s'` | below |
| `_source.excludes: ['embedding']` | the vector is for similar jobs ([[Elasticsearch Vector and Hybrid Search]]), not the page |

> [!example]- `apps/api/src/search/client.ts`: the one Client
> ```ts
> // apps/api/src/search/client.ts
> // One Client for the whole process: it owns a keep-alive connection pool, so creating one per request wastes sockets.
> import { Client } from '@elastic/elasticsearch'
>
> const apiKey = process.env.ELASTICSEARCH_API_KEY
>
> export const esClient = new Client({
>   // The local quickstart serves HTTPS; this dev cluster runs plain HTTP, so the URL is configurable.
>   node: process.env.ELASTICSEARCH_URL ?? 'http://127.0.0.1:9200',
>   auth: apiKey
>     ? { apiKey }
>     : {
>         username: process.env.ELASTICSEARCH_USERNAME ?? 'elastic',
>         password: process.env.ELASTICSEARCH_PASSWORD ?? '',
>       },
>   maxRetries: 3, // the default: failed connections are retried on another node (we have one, so it retries the same)
>   requestTimeout: 5_000, // ms. The 9.x client has NO timeout unless you set one, so a hung node would hang the API
> })
> ```

> [!example]- `apps/api/src/search/search-jobs.ts`: the request builder and typed search
> ```ts
> // apps/api/src/search/search-jobs.ts
> // Turns the search page's parameters into one Elasticsearch request, and the response into plain data for the route.
> import type { estypes } from '@elastic/elasticsearch'
> import { esClient } from './client.js'
>
> // What we index: the Job fields from the Job Board spec, plus companyName (denormalized). Postgres stays the source of truth.
> export interface JobDoc {
>   id: string
>   companyId: string
>   companyName: string
>   title: string
>   description: string
>   location: string
>   remote: boolean
>   seniority: 'junior' | 'mid' | 'senior' | 'lead'
>   salaryMin: number
>   salaryMax: number
>   currency: string
>   tags: string[]
>   postedAt: string
>   status: 'draft' | 'open' | 'closed'
> }
>
> export type SortKey = 'relevance' | 'newest' | 'salary'
>
> export interface SearchJobsParams {
>   q?: string
>   seniority?: string[]
>   tags?: string[]
>   remote?: boolean
>   minSalary?: number
>   sort: SortKey
>   page: number // 1-based
>   pageSize: number // the route caps this
> }
>
> export interface Bucket {
>   key: string
>   count: number
> }
>
> export interface SearchJobsResult {
>   total: number
>   totalIsExact: boolean
>   hits: { id: string; score: number | null; job: JobDoc; highlight?: { title?: string; description?: string } }[]
>   facets: { seniority: Bucket[]; tags: Bucket[] }
>   timedOut: boolean
> }
>
> const JOBS_ALIAS = 'jobs' // apps always talk to the alias, never to jobs-v1
>
> export function buildSearchJobsRequest(p: SearchJobsParams): estypes.SearchRequest {
>   // Filters never affect the score, and Elasticsearch can cache them.
>   const filter: estypes.QueryDslQueryContainer[] = [{ term: { status: 'open' } }]
>   if (p.tags?.length) filter.push({ terms: { tags: p.tags } })
>   if (p.remote !== undefined) filter.push({ term: { remote: p.remote } })
>   if (p.minSalary !== undefined) filter.push({ range: { salaryMin: { gte: p.minSalary } } })
>
>   // The seniority facet is a post_filter so its own counts stay put while the user clicks through it.
>   const seniorityFilter: estypes.QueryDslQueryContainer | undefined = p.seniority?.length
>     ? { terms: { seniority: p.seniority } }
>     : undefined
>
>   const text = p.q?.trim()
>   const textQuery: estypes.QueryDslQueryContainer = text
>     ? {
>         multi_match: {
>           query: text,
>           fields: ['title^3', 'description'], // a title hit is worth three description hits
>           fuzziness: 'AUTO', // tolerate one or two typos per word
>         },
>       }
>     : { match_all: {} }
>
>   const query: estypes.QueryDslQueryContainer = { bool: { must: [textQuery], filter } }
>
>   return {
>     index: JOBS_ALIAS,
>     query,
>     ...(seniorityFilter && { post_filter: seniorityFilter }),
>     from: (p.page - 1) * p.pageSize,
>     size: p.pageSize,
>     sort:
>       p.sort === 'newest' || (p.sort === 'relevance' && !text)
>         ? [{ postedAt: 'desc' }, { id: 'asc' }] // `id` is a keyword, so ties are broken the same way every time
>         : p.sort === 'salary'
>           ? [{ salaryMax: 'desc' }, { id: 'asc' }]
>           : ['_score', { id: 'asc' }],
>     track_total_hits: 1_000, // exact up to 1,000; the UI shows "1,000+" beyond that
>     timeout: '2s', // per-shard budget: slow shards return partial results with timed_out: true
>     _source: { excludes: ['embedding'] }, // the vector is for kNN, not for the search page
>     highlight: {
>       encoder: 'html', // escapes the stored text so only our <em> tags are markup
>       fields: {
>         title: { number_of_fragments: 0 }, // 0 = return the whole title, marked up
>         description: { number_of_fragments: 1, fragment_size: 140 },
>       },
>     },
>     aggs: {
>       // Counts for every seniority matching the text and the other filters, ignoring the seniority selection.
>       seniority: { terms: { field: 'seniority', size: 10 } },
>       // Tag counts DO follow the seniority selection, so they are wrapped in a filter agg.
>       tags: {
>         filter: seniorityFilter ?? { match_all: {} },
>         aggs: { top: { terms: { field: 'tags', size: 10 } } },
>       },
>     },
>   }
> }
>
> function toBuckets(agg: estypes.AggregationsAggregate | undefined): Bucket[] {
>   const terms = agg as estypes.AggregationsStringTermsAggregate | undefined
>   const buckets = (terms?.buckets ?? []) as estypes.AggregationsStringTermsBucket[]
>   return buckets.map((b) => ({ key: String(b.key), count: b.doc_count }))
> }
>
> export async function searchJobs(p: SearchJobsParams): Promise<SearchJobsResult> {
>   // The generic types `_source`: hit._source is JobDoc | undefined.
>   const res = await esClient.search<JobDoc>(buildSearchJobsRequest(p))
>
>   const total = res.hits.total
>   const totalValue = typeof total === 'number' ? total : (total?.value ?? 0)
>   const tagsFilterAgg = res.aggregations?.tags as estypes.AggregationsFilterAggregate | undefined
>
>   return {
>     total: totalValue,
>     totalIsExact: typeof total === 'number' || total?.relation === 'eq',
>     timedOut: res.timed_out,
>     hits: res.hits.hits.flatMap((h) =>
>       h._source
>         ? [
>             {
>               id: h._source.id, // the document _id is the job id, so both agree
>               score: h._score ?? null,
>               job: h._source,
>               highlight: {
>                 title: h.highlight?.title?.[0],
>                 description: h.highlight?.description?.[0],
>               },
>             },
>           ]
>         : [],
>     ),
>     facets: {
>       seniority: toBuckets(res.aggregations?.seniority),
>       tags: toBuckets(tagsFilterAgg?.top as estypes.AggregationsAggregate | undefined),
>     },
>   }
> }
> ```

### 4. The route (`routes.ts`)

Hono (*no topic yet*: a small web framework for the API) handles `GET /search/jobs`. The query string is untrusted, so a Zod schema ([[_Zod|Zod]]) validates it first, with caps that protect Elasticsearch: `pageSize` ≤ 50, `page` ≤ 100 (see the 10,000-hit window in [[Elasticsearch Pagination Sorting and Highlighting]]), `q` ≤ 200 characters.

**Pattern:** validate → call → map errors.
```ts
const parsed = querySchema.safeParse({ ...c.req.query(), seniority: c.req.queries('seniority') })
if (!parsed.success) return c.json({ error: 'invalid_query', issues: z.flattenError(parsed.error) }, 400)
return c.json(await searchJobs(parsed.data))
```

> [!example]- `apps/api/src/search/routes.ts`: `GET /search/jobs`
> ```ts
> // apps/api/src/search/routes.ts
> // GET /search/jobs: validates the query string, calls the builder, and turns Elasticsearch failures into honest HTTP codes.
> import { errors } from '@elastic/elasticsearch'
> import { Hono } from 'hono'
> import { z } from 'zod'
> import { searchJobs } from './search-jobs.js'
>
> // "?seniority=mid&seniority=senior" and "?seniority=mid,senior" both become ['mid', 'senior'].
> const list = z
>   .union([z.string(), z.array(z.string())])
>   .transform((v) => (Array.isArray(v) ? v : [v]).flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean))
>
> const querySchema = z.object({
>   q: z.string().max(200).optional(),
>   seniority: list.optional(),
>   tags: list.optional(),
>   remote: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
>   minSalary: z.coerce.number().int().min(0).optional(),
>   sort: z.enum(['relevance', 'newest', 'salary']).default('relevance'),
>   page: z.coerce.number().int().min(1).max(100).default(1), // 100 pages x 20 stays far below the 10,000 from+size limit
>   pageSize: z.coerce.number().int().min(1).max(50).default(20),
> })
>
> export const searchRoutes = new Hono()
>
> searchRoutes.get('/jobs', async (c) => {
>   const parsed = querySchema.safeParse({
>     ...c.req.query(),
>     seniority: c.req.queries('seniority'), // repeated params arrive as an array
>     tags: c.req.queries('tags'),
>   })
>   if (!parsed.success) return c.json({ error: 'invalid_query', issues: z.flattenError(parsed.error) }, 400)
>
>   try {
>     return c.json(await searchJobs(parsed.data))
>   } catch (err) {
>     if (err instanceof errors.TimeoutError) return c.json({ error: 'search_timeout' }, 504)
>     if (err instanceof errors.ConnectionError || err instanceof errors.NoLivingConnectionsError)
>       return c.json({ error: 'search_unavailable' }, 503)
>     if (err instanceof errors.ResponseError) {
>       // Log the full body for us, return nothing about the cluster to the browser.
>       console.error('elasticsearch', err.statusCode, JSON.stringify(err.body))
>       return c.json({ error: 'search_failed' }, 502)
>     }
>     throw err // not an Elasticsearch error: let Hono's default handler return a 500
>   }
> })
> ```

Mount it in the API entry point with `app.route('/search', searchRoutes)`.

### 5. Errors: what the browser should see

The client throws typed errors from `errors`: `ResponseError` for any 4xx or 5xx (with `statusCode` and `body`), `TimeoutError` when `requestTimeout` passes, `ConnectionError` and `NoLivingConnectionsError` when the cluster can't be reached.[^6]

| Cause (real, run against the route) | Error class | The route returns |
|---|---|---|
| bad query string (`page=0&sort=bogus`) | none: Zod rejects it first | `400 invalid_query` + field errors |
| wrong password | `ResponseError` (401 `security_exception`) | `502 search_failed`; details only in our log |
| cluster port closed | `ConnectionError` | `503 search_unavailable` |
| server accepts the socket and never answers | `TimeoutError` (after `requestTimeout`) | `504 search_timeout` |

> [!tip] Log the body, hide it from the browser
> A `ResponseError` carries Elasticsearch's own explanation (a real one: `Fielddata is disabled on [title]…`, status 400, type `search_phase_execution_exception`). It's useful in our logs and a leak to a user. The route logs `err.statusCode` and `err.body`, and returns a fixed code.

A 404 can be an expected outcome rather than an error. Pass the per-request option `ignore: [404]`:[^4]
```ts
const r = await esClient.get({ index: 'jobs', id: 'nope' }, { ignore: [404] })  // → { _id: 'nope', found: false }
```
Other per-request options worth knowing: `requestTimeout`, `maxRetries`, and `opaqueId` (sent as the `X-Opaque-Id` header, which Elasticsearch uses "to track the origin of a request" in its logs and tasks).[^4]

### 6. Timeouts: two different clocks #level/mid

There are two, and they fail differently:

| Setting | Where | What happens |
|---|---|---|
| `requestTimeout` | the client | the HTTP request is abandoned; a `TimeoutError` is thrown |
| `timeout: '2s'` | the search body | per shard: "returns partial results" and `"timed_out": true`; no error |

The docs: by default "search requests do not time out", and the body `timeout` "does not enforce an overall search-level timeout".[^7] So the builder sets both, and `searchJobs` returns `timedOut` so the page can say "results may be incomplete". The docs also tell you to cancel on abandonment: "Elasticsearch also automatically cancels a search request when your client's HTTP connection closes."[^7]

### 7. Closing the client

`client.close()` closes the open connections.[^2] Call it after the HTTP server stops accepting requests, so in-flight searches can finish. The scratch server did:
```ts
process.on('SIGTERM', () => {
  server.close(async () => {   // stop accepting, wait for in-flight requests
    await esClient.close()     // then release the pool
    process.exit(0)
  })
})
```
The full shutdown pattern (signals, timeouts, order) is in [[Node Backend Graceful Shutdown]].

### 8. ES|QL and other calls from the same client

The same client runs ES|QL: `esClient.esql.query(...)`, or the `esClient.helpers.esql(...).toRecords<T>()` helper that turns rows into objects. See [[Elasticsearch ESQL]]. Indexing and the bulk helper are in [[Elasticsearch Documents and Indexing]] and [[Elasticsearch Syncing from PostgreSQL]].

## Gotchas

> [!warning] Don't `new Client()` per request
> It means a new connection pool each time, losing keep-alive, and sockets pile up. One module-level instance.

> [!warning] Never build ES|QL or DSL by string concatenation from user input
> The DSL is JSON, so the builder passes `q` as a *value* (`query: text`). For ES|QL use parameters (`?currency`), not template strings ([[Elasticsearch ESQL]]).

> [!warning] Apps talk to the alias
> The builder searches `jobs`, never `jobs-v1`, so a reindex to `jobs-v2` is invisible to the API ([[Elasticsearch Aliases and Reindexing]]).

> [!warning] `hit._id` and `hit._source` are optional in the types
> `tsc` rejected `id: h._id` for a `string` field (`string | undefined`). The API can omit them (`_source: false`), so the builder narrows on `h._source` and reads `h._source.id` instead of silencing the compiler with `!`.

## Check yourself

> [!question]- Why export one `esClient` instead of creating one in the route?
> The client owns a pool of keep-alive connections (256 by default). A client per request wastes sockets and loses connection reuse.

> [!question]- The cluster hangs and requests never return. What did the 9.x default do, and what is the fix?
> It never times out. Set `requestTimeout` on the client (and `timeout` in the search body for per-shard partial results).

> [!question]- Wrong credentials give a `ResponseError` with status 401. Should the browser get a 401?
> No: it's our server's problem, not the caller's. Log it, and return a 5xx (the route returns 502) without cluster details.

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, `@elastic/elasticsearch` 9.5.1)
> In a scratch project with `@elastic/elasticsearch` 9.5.1, `hono` 4.13.23, `@hono/node-server` 2.1.11, `zod` 4.6.7 and TypeScript 7.0.2: `tsc --noEmit` (strict, `noUncheckedIndexedAccess`, `skipLibCheck: true`) passed for all files shown; the route ran under `tsx` against the cluster. Real results: `GET /search/jobs?q=postgres api&pageSize=3` returned `total` 6 (`totalIsExact` true), top hits `job_107` 2.8385558, `job_101` 2.591725, `job_110` 1.1669592, seniority facets mid 3 / junior 1 / lead 1 / senior 1; `q=postgress&seniority=mid` returned 1 hit (`job_107`) while the seniority facet still listed four options; `page=0&sort=bogus` returned 400 with both field errors. Failure modes were reproduced by pointing the route at a wrong password (502), a closed port (503) and a socket that never answers (504). `ResponseError` fields (`statusCode`, `body`), `ignore: [404]`, `opaqueId`, `esql.query` and `helpers.esql().toRecords()` ran too. Not run: API-key auth, HTTPS, `compression`, the `timeout`/`timed_out: true` path (no slow shard to provoke it), cancellation.
>
> `skipLibCheck: false` fails to compile because the client's helper types import the optional `apache-arrow` package, which isn't installed. The client docs say to set `skipLibCheck` or `esModuleInterop`.[^5]

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Local Setup]] · [[Elasticsearch Query DSL]] · [[Elasticsearch Aggregations]] · [[Elasticsearch Pagination Sorting and Highlighting]] · [[Elasticsearch ESQL]] · [[Elasticsearch Syncing from PostgreSQL]] · [[_Node Backend|Node Backend]] · [[Node Backend Error Handling]] · [[Node Backend Graceful Shutdown]] · [[_TypeScript|TypeScript]] · [[_Zod|Zod]] · [[System Design Search]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `typescript.md`, `search_examples.md` (the shape of a typed search call)
[^2]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `connecting.md` (keep-alive connections, closing, FaaS)
[^3]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `timeout-best-practices.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `connecting.md` (request specific options); `basic-config.md` (`maxRetries`, `requestTimeout`)
[^5]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `typescript.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `connecting.md` (Error handling)
[^7]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/the-search-api.md` (Search timeout, Search cancellation)

> [!lesson-nav] Elasticsearch · 10 of 15
> [[Elasticsearch Aggregations|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch ESQL|Next → ESQL]]
