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
aliases: [ESQL, ES|QL, Elasticsearch Query Language, esql, _query API, STATS BY, MATCH function, piped query language]
tags: [elasticsearch, search, esql, analytics]
---

# Elasticsearch ESQL

> [!abstract] In one breath
> **ES|QL** is a piped query language for Elasticsearch: `FROM jobs | WHERE … | STATS … BY … | SORT … | LIMIT …`, run through the `_query` endpoint. It reads like SQL with pipes, returns a table, and is the comfortable choice for **stats and ad hoc questions** (the admin's salary dashboard). The **Query DSL** stays the choice for the search page, with its facets, highlighting and cursors.

## The story

The admin dashboard needs "jobs, average and top salary per seniority, in euros". In the Query DSL that is a `terms` aggregation with nested `avg` and `max` aggregations ([[Elasticsearch Aggregations]]) and a response you have to unpack from nested buckets.
Ada writes it in ES|QL instead: four lines, a flat table back. She also checks that the full-text part of ES|QL ranks jobs the same way the DSL does, because the team may want one language for both.

## The picture

```mermaid
flowchart TB
  S["FROM jobs<br/>12 rows"] --> W["WHERE status == open<br/>AND currency == EUR<br/>9 rows"]
  W --> T["STATS jobs = COUNT(*),<br/>avg_min = AVG(salaryMin)<br/>BY seniority<br/>4 rows"]
  T --> O["SORT jobs DESC<br/>4 rows"]
  O --> R["LIMIT 1000 by default<br/>result table"]
```
*Each pipe takes the table from the step before and returns a new table. A query starts with a source command (`FROM`) and every later command changes the table.*[^1]

## How it works

### 1. The shape of a query

"ES|QL uses pipes (`|`) to manipulate and transform data in a step-by-step fashion", where "the output of one operation becomes the input for the next".[^1] A query starts with a source command (`FROM`); processing commands such as `WHERE`, `EVAL`, `STATS`, `SORT`, `KEEP` and `LIMIT` follow.[^2]

**Pattern**
```esql
FROM <index or alias>
| WHERE <condition>
| STATS <name> = <aggregate>(<field>) BY <group>
| SORT <column> DESC
| LIMIT <n>
```

**In the job board:** the admin's salary stats (real output on the 12 seed jobs):
```esql
FROM jobs
| WHERE status == "open" AND currency == "EUR"
| STATS jobs = COUNT(*), avg_min = AVG(salaryMin), max_max = MAX(salaryMax) BY seniority
| SORT jobs DESC, seniority
```
```text
     jobs      |    avg_min    |    max_max    |   seniority
---------------+---------------+---------------+---------------
4              |62500.0        |90000          |mid
2              |90000.0        |125000         |senior
2              |115000.0       |150000         |lead
1              |40000.0        |52000          |junior
```
The numbers match the DSL version in [[Elasticsearch Aggregations]] (`mid` 4 jobs, average 62500). Note the column order: `STATS` puts the computed columns first, then the `BY` columns.

### 2. Running it: `POST /_query`

ES|QL goes to the `_query` API in the `query` parameter. Triple quotes `"""` allow quotes and multiple lines in Console.[^3]

```http
POST /_query?format=txt                                  // txt = a readable table; json (default) = columns + values
{
  "query": """
    FROM jobs
    | WHERE status == "open" AND currency == ?currency
    | STATS jobs = COUNT(*) BY seniority
    | SORT jobs DESC
  """,
  "params": [ { "currency": "EUR" } ]                    // values go here, not into the query string
}
```
Other request options from the docs (only `format`, `params` and `filter` were run):[^3]
- `format`: `json`, `yaml`, `csv`, `tsv`, `txt`, plus binary `cbor`, `smile` and (experimental) `arrow`.
- `params`: named (`?currency`), positional (`?1`) or anonymous (`?`) values. The docs: parameters prevent "injection attacks when queries include user input". Don't mix styles in one query.
- `filter`: a **Query DSL** query that narrows the documents the ES|QL query runs on. Real: `FROM jobs | STATS jobs = COUNT(*)` with `"filter": {"term": {"status": "open"}}` returned `10`.
- `columnar: true`, `time_zone` and `locale` change the shape and formatting of the response.

The default JSON response has `columns` (name and type each) and `values` (arrays of rows). Real example for `STATS n = COUNT(*) BY currency`: `"columns": [{"name":"n","type":"long"},{"name":"currency","type":"keyword"}]`, `"values": [ [9, "EUR"], [1, "GBP"] ]`.

> [!warning] A default of 1,000 rows
> "By default, an ES|QL query returns up to 1,000 rows. You can increase the number of rows up to 10,000 using the `LIMIT` command."[^4] That is a limit on rows retrieved: aggregations still run on all matching data. Page through big results with the DSL ([[Elasticsearch Pagination Sorting and Highlighting]]), not ES|QL.

### 3. `STATS … BY`, `EVAL`, and the DSL aggregations you already know

| Question | ES\|QL (real result) | DSL equivalent |
|---|---|---|
| jobs per week | `STATS jobs = COUNT(*) BY week = DATE_TRUNC(1 week, postedAt)` → 11-09: 2, 11-16: 2, 11-23: 6 | `date_histogram` with `calendar_interval: week` |
| salary bands | `EVAL band = CASE(salaryMin < 50000, "under 50k", salaryMin < 80000, "50k-80k", "80k+") \| STATS jobs = COUNT(*) BY band` → under 50k 1, 50k-80k 4, 80k+ 5 | `range` aggregation |
| percentiles | `STATS p50 = PERCENTILE(salaryMin, 50), p90 = PERCENTILE(salaryMin, 90)` → 70000.0, 112000.0 | `percentiles` |
| trending tags | `MV_EXPAND tags \| STATS jobs = COUNT(*) BY tags \| SORT jobs DESC, tags` → postgresql 6, api 2, go 2, node 2, python 2 | `terms` on `tags` |
| remote or not | `STATS jobs = COUNT(*) BY remote` → false 4, true 6 (open jobs) | `terms` on `remote` |

The numbers are the same as the DSL aggregations on the same data, which is the point: one question, two languages.

`tags` is a multi-valued field (an array). Grouping `STATS … BY tags` already counted each value; `MV_EXPAND tags` first turns each tag into its own row, which makes the step visible. Both gave `postgresql` 6.

> [!tip] Group on fewer things
> The docs: "`STATS` without any groups is much much faster than adding a group", and "grouping on a single expression is currently much more optimized than grouping on many".[^5]

### 4. Full-text search in ES|QL: `MATCH` and `:`

`MATCH(field, "text")` runs a `match` query ("equivalent to using the `match` query in the Elasticsearch Query DSL"), so the same analyzers apply, including the synonyms and stemming from [[Elasticsearch Text Analysis]]. The operator `:` is the short form.[^6] ES|QL has had `MATCH` since 8.17.[^7]

```esql
FROM jobs METADATA _score                     // ask for the score; without it MATCH only filters
| WHERE description:"build apis" AND status == "open"
| SORT _score DESC                            // ranking is opt in: you must sort by the score yourself
| KEEP id, title, _score
| LIMIT 5
```
```text
job_107 | Backend Developer (Node.js)        | 2.453320264816284
job_101 | Senior Backend Engineer (Go)       | 2.239988327026367
job_104 | Junior Full-Stack Developer        | 0.7261541485786438
job_111 | Engineering Manager, Data Platform | 0.6931471228599548
job_103 | Data Engineer                      | 0.6353848576545715
```
The scores equal the DSL `match` scores from [[Elasticsearch Query DSL]] (`job_107` 2.4533, `job_101` 2.24), minus the draft `job_112` that `status == "open"` removes.

The docs: "To get relevance-ranked results, you must explicitly request scoring with `METADATA _score` and sort by the score. Without this, even search functions like `MATCH` will only filter documents without ranking them."[^7]

Options go in as named parameters, and "all match query parameters are supported":[^6]
```esql
FROM jobs METADATA _score
| WHERE MATCH(description, "postgress", {"fuzziness": "AUTO"}) AND status == "open"   // the typo still finds postgres jobs
| SORT _score DESC | KEEP id, _score | LIMIT 3
```
Real: `job_104` 0.8644, `job_107` 0.8644, `job_111` 0.8251, the same scores as the DSL `fuzziness` query in [[Elasticsearch Relevance Tuning]].

> [!warning] `MATCH` must sit next to `FROM`
> "It is necessary to use the search function, like `MATCH`, in a `WHERE` command directly after the `FROM` command, or close enough to it. Otherwise, the query will fail with a validation error."[^8] Real: `FROM jobs | STATS n = COUNT(*) BY seniority | WHERE MATCH(seniority, "mid")` fails with `[MATCH] function cannot be used after STATS`. (In 9.5, `MATCH` on computed columns is a technical preview; it doesn't support options and doesn't add to `_score`.[^7])

### 5. ES|QL or Query DSL?

| Need | Reach for |
|---|---|
| the search page: scored text, filters, facets, highlight, cursors | Query DSL |
| admin stats, "jobs per week", "avg salary by seniority" | ES\|QL |
| ad hoc exploration in Console or Kibana (Discover) | ES\|QL |
| a result you transform step by step (`EVAL`, `KEEP`, `DISSECT`) | ES\|QL |
| `post_filter`, `search_after` with a PIT, `function_score` decay | Query DSL (no equivalent found in the fetched ES\|QL docs) |

The docs describe the trajectory: ES|QL "initially supported a subset of the features available in Query DSL, but it is rapidly evolving with every Serverless and Stack release".[^1] Its newer search functions (`DECAY`, `TOP_SNIPPETS`, `SCORE`, `FORK`/`FUSE` for hybrid search) arrived in 9.x.[^7]

> [!ai] Added context, not from a source
> The "Need" table is my judgement from what I ran: the search page needs a response with hits, facet counts and highlights in one request, and an ES|QL query returns one table. I didn't try to emulate `post_filter` or highlighting in ES|QL (`TOP_SNIPPETS` exists but wasn't run), so treat the last row as "I found no equivalent", not "impossible".

### 6. Calling it from the Hono API #level/mid

The JS client has an ES|QL helper whose `toRecords<T>()` "converts row data into objects".[^9]

> [!example]- `apps/api/src/search/salary-stats.ts`: the admin's salary stats
> ```ts
> // apps/api/src/search/salary-stats.ts
> // Admin dashboard: salary stats per seniority, as one ES|QL query.
> import { esClient } from './client.js'
>
> interface SeniorityStats {
>   seniority: string
>   jobs: number
>   avg_min: number
>   max_max: number
> }
>
> export async function salaryStats(currency: string): Promise<SeniorityStats[]> {
>   // The helper runs the query and converts "columns + values" into one object per row.
>   const result = await esClient.helpers
>     .esql({
>       query: `
>         FROM jobs
>         | WHERE status == "open" AND currency == ?currency
>         | STATS jobs = COUNT(*), avg_min = AVG(salaryMin), max_max = MAX(salaryMax) BY seniority
>         | SORT jobs DESC, seniority
>       `,
>       params: [{ currency }], // never build the query string from user input: pass values as parameters
>     })
>     .toRecords<SeniorityStats>()
>   return result.records
> }
> ```

Real output of `salaryStats('EUR')`: `[{ jobs: 4, avg_min: 62500, max_max: 90000, seniority: 'mid' }, { jobs: 2, avg_min: 115000, max_max: 150000, seniority: 'lead' }, { jobs: 2, … 'senior' }, { jobs: 1, … 'junior' }]`. The lower-level call is `esClient.esql.query({ query, format: 'json' })`; client setup is in [[Elasticsearch Node.js Client]].

## Gotchas

> [!warning] No score, no order
> `WHERE description:"build apis"` without `METADATA _score` and `SORT _score DESC` returned the five ids in an order unrelated to relevance (`job_101, job_103, job_104, job_107, job_111`). Always sort a search.

> [!warning] Never paste user input into the query string
> Use `params` (`?currency`). The docs call it the way to prevent injection.[^3]

> [!warning] `filter` is not `WHERE`
> The request-level `filter` can remove whole indices from the query (and with them their columns), while `WHERE` only filters rows.[^3] For one index they behave alike; with `FROM index-*` they can return different columns.

## Check yourself

> [!question]- Why is the result of `FROM jobs | WHERE description:"build apis"` not ranked?
> Without `METADATA _score` the search functions only filter. Add `METADATA _score` after `FROM`, and `SORT _score DESC`.

> [!question]- How many rows does an ES|QL query return by default, and the maximum?
> 1,000 by default, up to 10,000 with `LIMIT`.

> [!question]- Which language for the candidate search page, and which for the admin stats?
> Query DSL for the search page (scored text, facets with `post_filter`, highlighting, `search_after`), ES|QL for the stats.

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, `@elastic/elasticsearch` 9.5.1)
> Run on the 12-document `jobs` alias with the basic license (no trial started): the salary-stats query, `STATS` with `DATE_TRUNC`, `CASE`, `PERCENTILE`, `MV_EXPAND`, `LIKE`, `EVAL`; `MATCH`, the `:` operator, `METADATA _score` (scores identical to the DSL), `MATCH` with `{"fuzziness": "AUTO"}`, and the validation error after `STATS`; `params` (named), the request `filter`, `format=txt` and `json`. `salary-stats.ts` type-checked with TypeScript 7.0.2 and ran through `helpers.esql().toRecords()`. Not run: `FORK`/`FUSE`, `LOOKUP JOIN`, `DECAY`, `TOP_SNIPPETS`, semantic search, async queries, `arrow` format, `approximation`.

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Query DSL]] · [[Elasticsearch Aggregations]] · [[Elasticsearch Relevance Tuning]] · [[Elasticsearch Node.js Client]] · [[Elasticsearch Vector and Hybrid Search]] (`FORK`/`FUSE`, `KNN` in ES|QL) · [[_SQL|SQL]] · [[SQL Aggregation]] · [[System Design Search]]

[^1]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/esql.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/esql/commands/source-commands.md`, `processing-commands.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/esql/esql-rest.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/esql/limitations.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/esql/_snippets/commands/layout/stats-by.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/esql/_snippets/generated/x-pack-esql/functions/description/match.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/esql-for-search.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/esql/limitations.md` (Full-text search)
[^9]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `client-helpers.md` (ES|QL helper)

> [!lesson-nav] Elasticsearch · 11 of 15
> [[Elasticsearch Node.js Client|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Vector and Hybrid Search|Next → Vector and Hybrid Search]]
