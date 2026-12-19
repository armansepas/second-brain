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
aliases: [aggregations, aggs, facets, faceted search, terms aggregation, date_histogram, post_filter, bucket aggregation, metric aggregation]
tags: [elasticsearch, search, aggregations, facets]
---

# Elasticsearch Aggregations

> [!abstract] In one breath
> An **aggregation** summarises the documents a query matched, in the same request: **bucket** aggregations group them (`terms`, `range`, `date_histogram`) and **metric** aggregations calculate a number (`avg`, `percentiles`, `stats`). They power the search page's facet counts ("mid (4), senior (3)") and the admin's salary stats. A `post_filter` narrows the hits *after* aggregating, so a selected facet doesn't erase its siblings.

## The story

Sam's sidebar needs "Seniority: mid (4), senior (3), lead (2)", "Tags: postgresql (6)…", and salary bands. The admin wants "jobs per week" and "average salary".
In Postgres that is several `GROUP BY` queries ([[SQL Aggregation]]). Here it is one `_search` request that returns the hits **and** every count, computed over the same matching set.

## The picture

```mermaid
flowchart LR
  Q["query + filters<br/>(status = open, text)"] --> M["matching documents"]
  M --> AG["aggs: counted over ALL matches"]
  M --> PF["post_filter<br/>(seniority = mid)"]
  PF --> H["hits: only the filtered ones"]
  AG --> B1["seniority buckets<br/>mid 4 / senior 3 / lead 2 / junior 1"]
  AG --> B2["tags filter agg<br/>then terms"]
```
*Aggregations see every document the query matched. A `post_filter` only trims the hits that come back, which is why the seniority facet still shows all its siblings.*[^1]

## How it works

### 1. Buckets and metrics

A **bucket** aggregation sorts documents into groups; a **metric** aggregation computes a value over a set of documents. They nest: metrics inside buckets give "average salary per seniority". A third kind, pipeline aggregations, take other aggregations as input.[^2]

**Pattern:** `aggs` takes names you choose; each holds one aggregation type. With `"size": 0` you ask for the numbers only, no hits.[^3]
```http
GET /jobs/_search
{
  "size": 0,                                         // no hits, just the aggregations
  "query": { "term": { "status": "open" } },         // the aggregation runs on what the query matches
  "aggs": { "by_seniority": { "terms": { "field": "seniority" } } }
}
```
The `query` is the scope: "Use the `query` parameter to limit the documents on which an aggregation runs".[^3] Without `size: 0` the response also carries the default 10 hits (real: 10).

### 2. `terms`: facets for keywords

`terms` makes one bucket per distinct value, with a `doc_count`. By default it returns "the top ten terms with the most documents"; use `size` for more.[^4]

**In the job board** (real; open jobs):
```http
{ "size": 0, "query": { "term": { "status": "open" } },
  "aggs": { "by_seniority": { "terms": { "field": "seniority" } },
            "top_tags":     { "terms": { "field": "tags", "size": 5 } } } }
```
```text
by_seniority: mid 4 · senior 3 · lead 2 · junior 1
top_tags:     postgresql 6 · api 2 · go 2 · node 2 · python 2      (sum_other_doc_count: 16)
```
`sum_other_doc_count` is "the number of documents that didn't make it into the top `size` terms", so `16` tells you the facet is cut off.[^4] A document with several tags is counted in each of its tags' buckets, so tag counts don't add up to the number of jobs.

> [!warning] `terms` needs a keyword (or numeric) field
> `terms` on `title` (a `text` field) fails: `Fielddata is disabled on [title] in [jobs-v1]… Please use a keyword field instead`. Facet on `seniority`, `tags`, `location`, `currency`, or a `.raw` sub-field ([[Elasticsearch Mappings]]).

### 3. `range`: salary bands

`range` buckets a number into hand-written bands. "This aggregation includes the `from` value and excludes the `to` value for each range".[^5]
```http
"aggs": { "salary_bands": { "range": { "field": "salaryMin", "ranges": [
  { "key": "under 50k", "to": 50000 },
  { "key": "50k-80k",   "from": 50000, "to": 80000 },
  { "key": "80k+",      "from": 80000 } ] } } }
```
Real: `under 50k` 1, `50k-80k` 4, `80k+` 5 (open jobs, `salaryMin`). The same bands in ES|QL are in [[Elasticsearch ESQL]].

### 4. `date_histogram`: jobs per week

`date_histogram` buckets dates by an interval. There are two kinds: `calendar_interval` (calendar-aware: month lengths, daylight saving) and `fixed_interval` (always multiples of SI units).[^6]
```http
"aggs": { "per_week": { "date_histogram": { "field": "postedAt", "calendar_interval": "week" } } }
```
Real (open jobs): `2026-11-09` 2 · `2026-11-16` 2 · `2026-11-23` 6. The bucket keys are Mondays, so the jobs posted 11-10 and 11-15 land in the week of 11-09.

> [!warning] `calendar_interval` takes one unit
> `"calendar_interval": "2d"` fails with `The supplied interval [2d] could not be parsed as a calendar interval`; the docs say "Multiple quantities, such as `2d`, are not supported".[^6] Use `"fixed_interval": "14d"` for multiples (real: `2026-11-05` 3 · `2026-11-19` 7). By default empty buckets are returned too: a daily histogram over the 10 open jobs gave 20 buckets, of which 10 were non-empty; `"min_doc_count": 1` drops the empty ones.

### 5. Metrics: `avg`, `stats`, `percentiles`

```http
GET /jobs/_search
{ "size": 0,
  "query": { "bool": { "filter": [ { "term": { "status": "open" } }, { "term": { "currency": "EUR" } } ] } },
  "aggs": {
    "avg_min":    { "avg": { "field": "salaryMin" } },
    "salary_pct": { "percentiles": { "field": "salaryMin", "percents": [50, 90] } },
    "stats":      { "stats": { "field": "salaryMax" } }          // count, min, max, avg, sum in one go
  } }
```
Real: `avg_min` 77777.78, percentiles `50.0` 70000.0 and `90.0` 112000.0, `salaryMax` stats `count 9, min 52000, max 150000, avg 99111.11`.

> [!warning] Filter the currency before averaging salaries
> The index mixes `EUR` (9 open jobs) and `GBP` (1). An `avg` over all of them adds euros to pounds. The query above filters `currency: EUR`; the cleaner fix is a `terms` aggregation on `currency` with the metrics nested inside.

#### Percentiles are estimates #level/senior
"For small sets of values, percentiles are highly accurate", but as the number of values grows the TDigest algorithm "is effectively trading accuracy for memory savings", and accuracy is proportional to `q(1-q)`, so extreme percentiles (99%) are more accurate than the median.[^7] Ten salaries are exact; millions are not.

### 6. Nesting: a metric per bucket

Put an aggregation inside a bucket and it runs once per bucket.
```http
"aggs": { "by_seniority": { "terms": { "field": "seniority" },
          "aggs": { "avg_min": { "avg": { "field": "salaryMin" } } } } }     // average salary per seniority
```
Real (EUR, open): `mid` 4 jobs avg 62500 · `lead` 2 avg 115000 · `senior` 2 avg 90000 · `junior` 1 avg 40000.

### 7. Facets that don't erase each other: `post_filter`

The user ticks "mid". If you put `seniority = mid` in the query's `filter`, the seniority aggregation shrinks to `mid 4` and the other options vanish. The docs' rule: a bool `filter` applies "to both search hits and aggregations", while `post_filter` applies "only to search hits, not aggregations".[^8]

**In the job board** (real; query `"engineer developer"`, open jobs, user selected `seniority = mid`):
```http
GET /jobs/_search
{
  "size": 5,
  "query": { "bool": {
    "must":   [ { "multi_match": { "query": "engineer developer", "fields": ["title^3", "description"] } } ],
    "filter": [ { "term": { "status": "open" } } ] } },
  "post_filter": { "term": { "seniority": "mid" } },                       // trims the HITS only
  "aggs": {
    "seniority": { "terms": { "field": "seniority" } },                    // untouched by post_filter: all options stay
    "tags_for_selection": {
      "filter": { "term": { "seniority": "mid" } },                        // this facet DOES follow the selection
      "aggs": { "tags": { "terms": { "field": "tags", "size": 3 } } } }
  }
}
```
Real result:

| Part | Value |
|---|---|
| `hits.total` | 4 (`job_110`, `job_102`, `job_107`, `job_103`, all `mid`) |
| `seniority` buckets | mid 4 · senior 3 · lead 2 · junior 1 |
| `tags_for_selection` | `doc_count` 4; postgresql 3 · api 1 · css 1 |
| same selection as a query `filter` instead | `seniority` buckets collapse to `mid 4` only |

This is the pattern the typed builder in [[Elasticsearch Node.js Client]] uses: each facet ignores its own selection (via `post_filter`) but follows the others (via a `filter` aggregation).

> [!ai] Added context, not from a source
> This is a one-selected-facet design. With several facets that each ignore their own selection (a "multi-select" sidebar), each facet needs its own `filter` aggregation holding the *other* facets' filters. That wasn't in the fetched pages and wasn't run here.

## Use it when / skip it when

| Use aggregations when | Skip them when |
|---|---|
| counts, groups, ranges and stats over search results (facets, dashboards) | you need every distinct value of a huge-cardinality field: `terms` is approximate; the docs point to the `composite` aggregation[^4] |
| you want hits and counts in one round trip | you want ad hoc joins or SQL-style analysis: see [[Elasticsearch ESQL]] or keep it in Postgres ([[SQL Aggregation]]) |

## Gotchas

> [!warning] `terms` counts can be approximate #level/senior
> Each shard sends its own top terms, so with several shards a count can be off. The response says how much: `doc_count_error_upper_bound`. Per the docs the shards return `shard_size` terms (default `size * 1.5 + 10`), and raising it is cheaper than raising `size`.[^4] The seed index has one shard, so the error was `0` here.

> [!warning] Aggregations ignore `from`, `size` and pagination
> They cover everything the query matched, not the current page. And "Aggregations will collect all documents that match the query regardless of the value of `track_total_hits`".[^9]

> [!warning] A draft or closed job inflates counts
> Facets count what the query matches. Put `status: open` in the query's `filter`, as above, or the draft `job_112` is counted too.

## Check yourself

> [!question]- Why use `post_filter` for the selected seniority instead of a `filter` in the query?
> A query `filter` also narrows the aggregations, so the seniority facet collapses to the selected value. `post_filter` trims only the hits, so the other options and their counts stay visible.

> [!question]- `"calendar_interval": "2d"` fails. What now?
> Calendar intervals take a single unit (`day`, `week`, `month`). For multiples use `fixed_interval: "2d"`.

> [!question]- What does `sum_other_doc_count: 16` on the tags facet tell you?
> 16 documents fell outside the top `size` buckets, so the list is truncated.

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7)
> Run on the 12-document `jobs` alias (read-only): the `terms` facets, `range` salary bands (1, 4, 5), `date_histogram` weekly (2, 2, 6) and `fixed_interval` 14d, the `calendar_interval: "2d"` error, daily empty buckets (20 vs 10), `avg`/`percentiles`/`stats` for EUR open jobs, the nested `avg` per seniority, the `post_filter` request (4 hits; facets mid 4, senior 3, lead 2, junior 1) and the query-`filter` comparison, and the `terms` on `title` fielddata error. Not run: `composite`, pipeline aggregations, `shard_size` tuning, `show_term_doc_count_error`.

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Query DSL]] · [[Elasticsearch Mappings]] · [[Elasticsearch Pagination Sorting and Highlighting]] · [[Elasticsearch Node.js Client]] · [[Elasticsearch ESQL]] · [[SQL Aggregation]] · [[System Design Search]]

[^1]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/filter-search-results.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: es reference `aggregations/index.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `explore-analyze/query-filter/aggregations.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: es reference `aggregations/search-aggregations-bucket-terms-aggregation.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: es reference `aggregations/search-aggregations-bucket-range-aggregation.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: es reference `aggregations/search-aggregations-bucket-datehistogram-aggregation.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: es reference `aggregations/search-aggregations-metrics-percentile-aggregation.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/filter-search-results.md` (Post filter)
[^9]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/index-settings/sorting.md`

> [!lesson-nav] Elasticsearch · 9 of 15
> [[Elasticsearch Pagination Sorting and Highlighting|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Node.js Client|Next → Node.js Client]]
