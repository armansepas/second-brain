---
type: concept
status: draft
sources: ["[[src 2026-12-01 elasticsearch docs]]"]
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-sonnet-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [pagination, from and size, search_after, point in time, PIT, max_result_window, track_total_hits, sort, highlighting, deep paging]
tags: [elasticsearch, search, pagination, sorting, highlighting]
---

# Elasticsearch Pagination Sorting and Highlighting

> [!abstract] In one breath
> A results page is three decisions: **which page** (`from`/`size` up to 10,000 hits, then `search_after` with a **point in time**), **what order** (sort on keyword, number or date fields, never on `text`, and always add a unique tiebreaker), and **what to show** (highlight the matched words in the stored text). Also decide how much of the total you really need to count (`track_total_hits`).

## The story

Sam's search page has a "Load more" button, a sort dropdown (best match, newest, highest salary) and bold words in the snippets.
It works on 12 jobs. Then a bot walks `?page=500` and the query fails, a "newest" sort shows the same job twice on two pages, and a job description containing `<img onerror=...>` puts script into the page through the highlight.
Each problem has a one-line fix, and this note collects them.

## The picture

```mermaid
flowchart TB
  START["Need to show hits"] --> Q1{"Deeper than 10,000<br/>hits, or exporting?"}
  Q1 -->|"no: a normal page 1, 2, 3"| FS["from + size<br/>(index.max_result_window = 10,000)"]
  Q1 -->|"yes, or 'load more' cursor"| PIT["open a point in time (PIT)<br/>+ search_after + sort with a tiebreaker"]
  FS --> SORT["sort: keyword / number / date<br/>never text"]
  PIT --> SORT
  SORT --> HL["highlight: matched words in the stored text"]
```
*`from`/`size` is for the first pages. `search_after` with a PIT is for anything deeper or any cursor.*[^1]

## How it works

### 1. `from` and `size`

`size` is how many hits to return (default 10); `from` is how many to skip. Together they define a page.[^1]

**Pattern:** `page n` is `from = (n - 1) × size`.

**In the job board** (real; `"build apis"` over `title^3`, `description`, open jobs, 5 hits in total):
```http
GET /jobs/_search
{ "from": 0, "size": 2, "query": { /* the bool from the Query DSL note */ } }   // page 1: job_107 (2.4533), job_101 (2.24)
{ "from": 2, "size": 2, "query": { /* same */ } }                              // page 2: job_104 (0.7262), job_111 (0.6931)
```

> [!warning] The 10,000 wall
> "By default, you cannot use `from` and `size` to page through more than 10,000 hits", a safeguard set by `index.max_result_window`.[^1] Real: `"from": 10000, "size": 2` fails with `Result window is too large, from + size must be less than or equal to: [10000] but was [10002]`. The limit is there because every shard "must load its requested hits and the hits for any previous pages into memory".[^1] The docs' answer for more than 10,000 hits is `search_after` (step 3), not a bigger window. The Hono route in [[Elasticsearch Node.js Client]] caps `page` at 100 and `pageSize` at 50, which keeps `from + size` at 5,000.

### 2. Sorting

By default hits are sorted by `_score`. A `sort` array overrides it: "Order matters when defining multiple sort fields", and each later field only breaks ties of the earlier ones.[^2]

| Goal | Sort |
|---|---|
| best match | `["_score", { "id": "asc" }]` |
| newest | `[{ "postedAt": "desc" }, { "id": "asc" }]` |
| highest salary | `[{ "salaryMax": "desc" }, { "id": "asc" }]` |
| A to Z by title | `[{ "title.raw": "asc" }, { "id": "asc" }]` |

Real: sorting by `postedAt` desc returns `job_104`, `job_101`, `job_105`; each hit carries its sort values, e.g. `"sort": [1795946400000, "job_104"]` (the date as epoch milliseconds, then the tiebreaker). Sorting by `title.raw` returns `Backend Developer (Node.js)`, `Data Engineer`, `Engineering Manager, Data Platform`.

> [!warning] Don't sort on a `text` field
> The docs: "avoid sorting by `text` fields; instead, use `keyword` or `numerical` fields".[^2] Real: `"sort": [{ "title": "asc" }]` fails with `Fielddata is disabled on [title] in [jobs-v1]. Text fields are not optimised for operations that require per-document field data like aggregations and sorting`. That is why the mapping has the `title.raw` keyword sub-field ([[Elasticsearch Mappings]]). The same error appears for a `terms` aggregation on `title` ([[Elasticsearch Aggregations]]).

> [!tip] A field sort drops the score
> Sorting by `postedAt` leaves `_score` as `null` on each hit and `max_score` as `null`. Add `"track_scores": true` to get scores back (real: `job_104` 1.1113896 beside its sort value).

> [!tip] A tiebreaker is mandatory, not optional
> Elasticsearch uses Lucene doc IDs as the last tie-breaker, and "these internal doc IDs can be completely different across replicas of the same data", so equal sort values may come back in a different order, which duplicates or drops jobs between pages.[^1] Add a unique field last. The docs use "a copy of the `_id` field with `doc_values` enabled",[^1] and the job board's `id` keyword field is exactly that.

### 3. Deep pages and "load more": `search_after` + PIT #level/mid

`search_after` takes the **sort values of the last hit** and returns the hits after them, so no skipping and no deep cost. Without a PIT, a refresh between two requests can change the order, so you open a **point in time**: a frozen view of the index.[^1]

**Pattern**
1. `POST /<index>/_pit?keep_alive=1m` returns a PIT `id`.
2. Search with `"pit": { "id": …, "keep_alive": "1m" }`, **no index in the path**, a `sort`, and (from page 2) `search_after` = the last hit's `sort`.
3. Use the latest `pit_id` from each response. `DELETE /_pit` when done.

**In the job board** (real; open jobs by `postedAt`, `size: 4`):
```http
POST /jobs/_pit?keep_alive=1m                                  // → { "id": "<164 characters>" }

GET /_search                                                   // no index: the PIT knows it
{
  "size": 4,
  "track_total_hits": false,                                   // don't count what you won't show
  "query": { "term": { "status": "open" } },
  "pit": { "id": "<pit id>", "keep_alive": "1m" },
  "sort": [ { "postedAt": "desc" } ]                           // a PIT adds the hidden tiebreaker _shard_doc
}
```
Page 1 returned `job_104 [1795946400000, 3]`, `job_101 [1795856400000, 0]`, `job_105 [1795788000000, 4]`, `job_107 [1795690800000, 6]`. The second value is `_shard_doc`, "unique per document and constant within a PIT".[^1] Page 2 repeats the request with `"search_after": [1795690800000, 6]` and returned `job_102`, `job_110`, `job_103`, `job_111`: no repeats, no gaps. Finally `DELETE /_pit` answered `{"succeeded":true,"num_freed":1}`.

Rules from the docs: the `query` and `sort` must not change between pages, and `from` must be `0` (or `-1`).[^1] Real: sending `"from": 2` together with `search_after` fails with `[from] parameter must be set to 0 when [search_after] is used`.

> [!example]- `apps/api/src/search/iterate-jobs.ts`: walk every open job (an export, a sitemap, a nightly check)
> ```ts
> // apps/api/src/search/iterate-jobs.ts
> // Walks every open job in a stable order, with search_after + a point in time.
> import { esClient } from './client.js'
> import type { JobDoc } from './search-jobs.js'
>
> export async function* iterateOpenJobs(pageSize = 500): AsyncGenerator<JobDoc> {
>   // A PIT freezes the view of the index, so a refresh between pages can't shuffle the results.
>   const { id } = await esClient.openPointInTime({ index: 'jobs', keep_alive: '1m' })
>   let pitId = id
>   let after: (string | number | boolean | null)[] | undefined
>
>   try {
>     while (true) {
>       const res = await esClient.search<JobDoc>({
>         // With a PIT you do NOT pass `index`: the PIT already knows which indices it covers.
>         pit: { id: pitId, keep_alive: '1m' }, // each request extends the PIT by another minute
>         size: pageSize,
>         query: { term: { status: 'open' } },
>         sort: [{ postedAt: 'desc' }], // Elasticsearch adds an implicit _shard_doc tiebreaker for PIT searches
>         search_after: after, // undefined on the first page
>         track_total_hits: false, // we never show a total here, so don't pay to count
>         _source: { excludes: ['embedding'] },
>       })
>       pitId = res.pit_id ?? pitId // the PIT id can change between requests: always use the latest
>
>       const hits = res.hits.hits
>       for (const hit of hits) if (hit._source) yield hit._source
>       if (hits.length < pageSize) return // a short page is the last page
>
>       after = hits[hits.length - 1]!.sort // the last hit's sort values, tiebreaker included
>     }
>   } finally {
>     await esClient.closePointInTime({ id: pitId }) // free the PIT as soon as we are done
>   }
> }
> ```
> With `pageSize` 4 it read all 10 open jobs in 3 requests (`job_104 job_101 job_105 job_107 job_102 job_110 job_103 job_111 job_106 job_108`), and `GET /_nodes/stats/indices/search` then showed `open_contexts: 0`.

#### Cursors for a UI, and the scroll API #level/senior
> [!ai] Added context, not from a source
> A "Load more" button can hand the browser an opaque cursor holding the `pit_id` and the last `sort` array, and the next request replays the same query with it. A PIT is a held resource, so keep `keep_alive` short (`1m`) and close PITs you don't need. Not in the fetched pages as a UI recipe; the docs only describe the request flow.

The docs say "We no longer recommend using the scroll API for deep pagination" and point to `search_after` with a PIT instead; scroll remains for bulk processing such as reindexing.[^1]

> [!ai] Added context, not from a source
> For a human-facing search page, "page 500" is rarely useful: users refine the query instead. Capping the page number and showing a total like "1,000+" avoids the whole problem. I did not verify any UX guidance in the docs.

### 4. How many hits are there? `track_total_hits`

Counting every match is expensive, so by default Elasticsearch counts exactly only up to **10,000** and then reports a lower bound.[^3]

| `track_total_hits` | `hits.total` (real, 10 open jobs) |
|---|---|
| (default) | `{ "value": 10, "relation": "eq" }` |
| `true` | exact, always `eq` |
| `5` | `{ "value": 5, "relation": "gte" }` |
| `false` | no `total` field at all |

`"relation": "gte"` means "at least this many".[^3] The docs' tip: lower values make a query faster, `false` is fastest, and `true` "could hurt query performance because it disables the Max WAND optimization".[^3] The job board's builder uses `track_total_hits: 1000`, so the page can say "1,000+ jobs".

### 5. Highlighting

`highlight` returns "the best-matching highlighted snippets", so users see why a job matched.[^4] The default `unified` highlighter works on `text` and `keyword` fields.[^4]

**Pattern**
```http
{ "query": { … },
  "highlight": { "fields": { "description": {} } } }   // adds hit.highlight.description: ["…<em>word</em>…"]
```

**In the job board** (real):

| Query | `highlight` result |
|---|---|
| `match description "building apis"` | `<em>Build</em> HTTP <em>APIs</em> with Node.js, Hono and PostgreSQL…` |
| `multi_match "postgres go"`, custom tags | `title`: `<mark>Go</mark> Developer`, `description`: `<mark>Golang</mark> microservices for billing; gRPC and <mark>Postgres</mark> experience…` |
| `match "elasticsarch"` with `fuzziness: AUTO` | `Experience with <em>Elasticsearch</em> or OpenSearch…` |

The highlight marks the **original** words that matched after analysis: `Build` for "building", `Golang` for "go" (synonym), `Elasticsearch` for the typo. Useful options, all run:
- `pre_tags` / `post_tags`: replace `<em>`.
- `number_of_fragments: 0` on `title` returns the whole title; `fragment_size: 60` with `number_of_fragments: 1` returns one short snippet.
- `no_match_size` is "the amount of text you want to return from the beginning of the field if there are no matching fragments" (default `0`). Real: `match title "manager"` with `description: { fragment_size: 50, no_match_size: 50 }` returned the title as `Engineering <em>Manager</em>, Data Platform` and the description as the unmarked start `Manage 8 engineers building our analytics platform`.[^5]

> [!warning] Highlights are HTML: set `encoder: "html"`
> The highlighter returns the stored text with tags added. In a scratch index I stored the description `Build <img src=x onerror=alert(1)> React UIs`. By default the highlight came back as `Build <img src=x onerror=alert(1)> <em>React</em> UIs` (live markup), and with `"encoder": "html"` as `Build &lt;img src=x onerror=alert(1)&gt; <em>React</em> UIs`. The job board's builder always sets it.

> [!warning] Highlighting is for display, not logic
> The docs: highlighters "don't reflect the boolean logic of a query when extracting terms", so complex `bool` queries can highlight words that did not cause the match.[^4] Real: with a `term` filter on `tags: css`, requesting the `tags` field highlighted `css` even though the filter didn't score. Request only the fields you display, and use `highlight_query` to highlight a different query than the search one (the docs say to include the search query in it).[^5] Highlighting also costs time: "plain highlighting for large texts may require substantial amount of time and memory", capped at 1,000,000 characters by `index.highlight.max_analyzed_offset`.[^4]

## Gotchas

> [!warning] Changing the sort between pages
> `search_after` is only valid with the same `query` and `sort`. A "newest" cursor can't be reused for "salary".

> [!warning] A PIT is a resource
> It holds old segments. Always close it (`finally`), or let `keep_alive` expire; leaked PITs show up as `open_contexts` in the node stats.

> [!warning] Unknown sort field
> `"sort": [{ "nope": "asc" }]` fails with `No mapping found for [nope] in order to sort on`. Adding `"unmapped_type": "long"` makes it ignore the field.[^2]

## Check yourself

> [!question]- A bot requests page 2,000 with `pageSize: 20`. What happens, and what do you do?
> `from + size` is 40,000 and the search fails (limit 10,000). Cap the page in your API (and show "1,000+"), or use `search_after` with a PIT for real bulk reads.

> [!question]- Two pages of "newest" show the same job. What is missing?
> A unique tiebreaker as the last sort field (`id`), or a PIT, which adds `_shard_doc` for you. Equal `postedAt` values otherwise tie on internal doc IDs that differ between replicas.

> [!question]- Why does `<em>Build</em>` highlight a search for "building"?
> The query was analyzed to the stem `build`, and the highlighter marks the original words that produced matching tokens. The tags are HTML, so set `encoder: "html"`.

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, `@elastic/elasticsearch` 9.5.1)
> Run against the `jobs` alias: `from`/`size` pages (job_107/job_101 then job_104/job_111) and the `from: 10000` error; sorts on `postedAt`, `title.raw`, `salaryMax`, and the `title` fielddata error; `track_scores`; the `[from] … search_after` validation error; a PIT with `search_after` (4 + 4 hits, `_shard_doc` values 3, 0, 4, 6) and `DELETE /_pit`; `track_total_hits` `true`/`false`/`5`/default; highlighting with default tags, custom tags, `no_match_size`, `fuzziness`, and `encoder` default vs `html` (on a scratch index `b-jobs-v1`, deleted afterwards). `iterate-jobs.ts` type-checked with TypeScript 7.0.2 (`tsc --noEmit`) and ran against the cluster (10 jobs, 3 pages, 0 open contexts afterwards). Not run: scroll, sliced PIT, `fvh`/`plain` highlighters.

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Query DSL]] · [[Elasticsearch Mappings]] · [[Elasticsearch Relevance Tuning]] · [[Elasticsearch Aggregations]] · [[Elasticsearch Node.js Client]] · [[Elasticsearch Documents and Indexing]] (refresh) · [[System Design Search]]

[^1]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/paginate-search-results.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/sort-search-results.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/the-search-api.md` (Track total hits)
[^4]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/highlighting.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/highlighting-settings.md`

> [!lesson-nav] Elasticsearch · 8 of 15
> [[Elasticsearch Relevance Tuning|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Aggregations|Next → Aggregations]]
