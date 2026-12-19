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
aliases: [Query DSL, Elasticsearch queries, bool query, match query, multi_match, term query, query vs filter context, BM25 explain]
tags: [elasticsearch, search, query-dsl, bm25]
---

# Elasticsearch Query DSL

> [!abstract] In one breath
> The **Query DSL** is the JSON language you send to `_search`. Full-text queries (`match`, `multi_match`, `match_phrase`) analyze your text and **score** documents with BM25. Term-level queries (`term`, `terms`, `range`, `exists`) match exact stored values. A `bool` query glues them together: `must` and `should` score, `filter` and `must_not` only include or exclude.
> The job board's search is one `bool`: a scored text clause plus a stack of filters.

## The story

Sam's search page sends "building apis". Ada's new query finds six jobs, and one of them is `job_112`, a **draft** that no candidate should ever see. Then the seniority checkbox is ticked and the draft is still there, ranked like everything else.
Both problems have the same cause: she put every condition in the part of the query that scores. This note is the map of the parts: what scores, what only filters, and how to read the numbers.

The analysis that makes "building" meet "Build" is in [[Elasticsearch Text Analysis]]. The index and its fields are in [[Elasticsearch Mappings]]. Here we only write queries.

## The picture

```mermaid
flowchart TB
  REQ["GET /jobs/_search"] --> Q["query: bool"]
  Q --> M["must / should<br/>(query context: scored)"]
  Q --> F["filter / must_not<br/>(filter context: yes or no)"]
  M --> MM["multi_match on title^3, description"]
  F --> F1["term status = open"]
  F --> F2["terms seniority"]
  F --> F3["range salaryMin"]
  MM --> S["_score from BM25"]
  F1 --> IN["document stays in or drops out"]
  F2 --> IN
  F3 --> IN
  S --> OUT["ranked hits"]
  IN --> OUT
```
*Scored clauses decide the order. Filter clauses decide the membership. A document must pass both.*[^1]

## How it works

### 1. Query context and filter context

Every clause runs in one of two contexts. In **query context** a clause answers "how well does this document match?" and adds to `_score`. In **filter context** it answers a yes/no question, no score is computed, and Elasticsearch can cache the result.[^1]

**Pattern:** `bool` has four slots. Which slot you pick is the context.

| Slot | Must match? | Adds to `_score`? | Context |
|---|---|---|---|
| `must` | yes | yes | query |
| `should` | optional (see Gotchas) | yes | query |
| `filter` | yes | no (score `0`) | filter |
| `must_not` | must **not** match | no | filter |

Docs: `filter` clauses are "executed in filter context, meaning that scoring is ignored and clauses are considered for caching".[^2]

**In the job board:** a filter-only query returns every open job with `_score` `0.0`; the order then comes from a `sort` (see [[Elasticsearch Pagination Sorting and Highlighting]]). Moving `{"term": {"remote": true}}` from `filter` to `must` changed the top score for `match description "postgres"` from `1.167` to `1.5918` on the same documents, because the `term` clause now scored too.

### 2. `match`: analyzed full text

`match` is "the standard query for performing a full-text search": the text is analyzed with the field's analyzer, and the resulting tokens become a boolean query.[^3] The default operator is `OR`.

**Pattern**
```http
GET /jobs/_search
{ "query": { "match": { "description": { "query": "building apis", "operator": "and" } } } }   // operator defaults to "or"
```

**In the job board** (real results on the 12 seed jobs)

| Query | Hits | Why |
|---|---|---|
| `match title "building apis"` | 0 | no title contains `build` or `api` |
| `match description "building apis"` | 6 | `building` → `build`, `apis` → `api`; OR semantics |
| same with `"operator": "and"` | 2 (`job_107` 3.5647, `job_101` 3.2547) | both words must appear |
| `match description "postgres"` | 6 | the search analyzer expands it to `postgr` or `postgresql` |

`_validate/query?explain=true` shows what the query became, and it is the quickest way to see the analyzer at work:
```text
match description "postgres"              → Synonym(description:postgr description:postgresql)
match description "building apis" (AND)   → +description:build +description:api
```
The first line is the `tech_synonyms` filter from [[Elasticsearch Text Analysis]] doing "postgres finds PostgreSQL". Results for the plain OR query, in score order: `job_107` 2.4533, `job_101` 2.24, `job_112` 0.7625 (the draft), `job_104` 0.7262, `job_111` 0.6931, `job_103` 0.6354.

### 3. `multi_match`: one question, several fields

The candidate types one box; the answer may live in the title or the description. `multi_match` runs a `match` per field, and `type` decides how the field scores combine.[^4]

| `type` | Combines field scores by | Use it when |
|---|---|---|
| `best_fields` (default) | taking the best field (optionally plus `tie_breaker` × the others) | the words belong together in one field (title *or* description) |
| `most_fields` | adding them up | the same text is indexed several ways (stemmed, unstemmed) |
| `cross_fields` | treating the fields as one big field, per word | one word per field (first name + last name) |
| `phrase`, `phrase_prefix`, `bool_prefix` | phrase or prefix match per field | phrase and type-ahead search |

`"fields": ["title^3", "description"]` multiplies the title field's score by 3; the `^` boost syntax is the same everywhere.[^4]

**In the job board** (real scores for `"go postgres"` on `title^3`, `description`):

| `type` | `job_110` Go Developer | `job_101` Senior Backend Engineer (Go) |
|---|---|---|
| `best_fields` | 5.7762 | 4.4097 |
| `best_fields`, `tie_breaker: 0.3` | 6.8389 | 5.3338 |
| `most_fields` | 9.3186 | 7.49 |

The order didn't change, but the gaps did. `tie_breaker` is the slider between "only the best field counts" and "all fields add up".[^4]

#### `operator` and `cross_fields` #level/mid

`best_fields` and `most_fields` build one `match` **per field**, so `operator: and` means "all words in a single field". The docs flag it as a trap.[^4] With `"backend postgres"` and `operator: and` over `title` + `description`:

| `type` | Hits |
|---|---|
| `best_fields` | 0 (no single field has both words) |
| `most_fields` | 0 |
| `cross_fields` | 2 (`job_107` 2.7785, `job_101` 2.4846) |

> [!warning] `cross_fields` needs the same analyzer on every field
> The docs say it "can only work in term-centric mode on fields that have the same analyzer".[^4] Real check: `"acme engineer"` with `cross_fields` and `operator: and` over `title` and `companyName` returned **0 hits**, because `title` uses `job_text` and `companyName` the standard analyzer. `_validate` explained why: `((+companyName:acme +companyName:engineer) | (+title:acm +title:engin))`. Two groups, each needing both words. Search `companyName` separately, or use [`combined_fields`](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-combined-fields-query), which the docs offer as the alternative.

### 4. `match_phrase`: words in order

`match_phrase` analyzes the text and requires the tokens to appear next to each other, in order. `slop` allows gaps (default `0`; "transposed terms have a slop of `2`").[^5]

**In the job board** (real): `match_phrase description "build APIs"` → 1 hit (`job_101`, 2.24). `"APIs build"` → 0. `"build go"` has no hit at `slop` 0 or 1 but matches `job_101` at `slop: 2`. `_analyze` on the description shows why: the tokens are `build` (position 0), `api` (1), `go` (3), because the removed stop word `in` still takes up position 2.

### 5. Term-level queries: exact values, no analysis

`term`, `terms`, `range` and `exists` look at stored values **as they are**, so they belong on `keyword`, number, date and boolean fields.[^6]

```http
{ "term":   { "status": "open" } }                       // one exact value
{ "terms":  { "seniority": ["mid", "senior"] } }         // any of these (an OR over values)
{ "range":  { "salaryMin": { "gte": 60000 } } }          // numbers; dates work too: "postedAt": { "gte": "now-7d/d" }
{ "exists": { "field": "salaryMax" } }                   // the field has an indexed value
```

> [!warning] Never `term` a `text` field
> The docs: "Avoid using the `term` query for `text` fields", because analysis changed the stored tokens.[^6] Real: `term title "Engineer"` → 0 hits (the token is `engin`, lowercase and stemmed), while `term title "engin"` → 7 hits, which proves what is stored. For the exact title use the keyword sub-field: `term title.raw "Data Engineer"` → `job_103`. Also case matters on keywords: `term tags "Go"` → 0, `terms tags ["go","react"]` → 4.

`range` on dates takes date math: `now-7d/d` is "seven days ago, rounded down to the start of the day", and `now` is always UTC.[^7] A `range` + `exists` filter run on 2026-12-01 with `postedAt >= now-7d/d` returned the 7 jobs posted since 2026-11-24.

### 6. `bool`: the whole query

**Pattern**
```http
GET /jobs/_search
{
  "query": {
    "bool": {
      "must":     [ { "match": { "description": "postgres" } } ],  // scored, required
      "should":   [ { "term":  { "remote": true } } ],            // scored, optional
      "filter":   [ { "term":  { "status": "open" } } ],          // required, not scored
      "must_not": [ { "term":  { "seniority": "lead" } } ]        // excluded, not scored
    }
  }
}
```
The `bool` query "takes a *more-matches-is-better* approach": scores of matching `must` and `should` clauses are added.[^2]

**In the job board** (the search page's query): the text goes in `multi_match`, everything the user can click goes in `filter`.
```http
GET /jobs/_search
{
  "_source": ["title", "seniority"],
  "query": {
    "bool": {
      "must": [
        { "multi_match": { "query": "postgres api", "fields": ["title^3", "description"] } }
      ],
      "filter": [
        { "term":  { "status": "open" } },                        // drafts and closed jobs never show
        { "terms": { "seniority": ["mid", "senior"] } },
        { "range": { "salaryMin": { "gte": 60000 } } },
        { "term":  { "remote": true } }
      ]
    }
  }
}
```
Real response (trimmed): `hits.total` = `{ "value": 3, "relation": "eq" }`, then `job_101` (`_score` 2.591725), `job_110` (1.1669592) and `job_103` (0.9725). `job_107` matches the text but earns 55,000, so the `range` drops it.

The production version of this query, with typed parameters, is in [[Elasticsearch Node.js Client]]. Tuning its scoring is [[Elasticsearch Relevance Tuning]].

### 7. Where `_score` comes from (BM25) #level/mid

Elasticsearch's default similarity is Okapi BM25, "a variation of the TF-IDF algorithm", based on term frequency, document frequency and document length.[^8] To see the arithmetic, ask for it: `GET /jobs/_explain/job_110` with the query in the body, or `"explain": true` in a search. Real output for `match description "postgres"` on `job_110`:

```text
1.167  weight(Synonym(description:postgr description:postgresql) in 9)
  2.2     boost
  1.0609  idf = log(1 + (N - n + 0.5) / (n + 0.5))    n = 4 docs contain the term, N = 12
  0.5     tf  = freq / (freq + k1 * (1 - b + b * dl / avgdl))
            freq 1.0, k1 1.2, b 0.75, dl 7.0 (this field), avgdl 9.0
```
`score = boost × idf × tf`. Read it as three levers:
- **idf**: a rare term is worth more. `kubernetes` appears in 1 of 12 descriptions (`idf` 2.1595); `postgres` in 4 (`idf` 1.0609).
- **tf**: more occurrences help, but saturate (`k1`).
- **length**: a match in a short field beats the same match in a long one (`b`, `dl` vs `avgdl`).

With `title^3` the same explain shows `6.6 boost` (3 × 2.2) and a `max of:` node, which is the `dis_max` that `best_fields` builds.

> [!tip] A negative explain is just as useful
> `GET /jobs/_explain/job_102` with `match description "kubernetes"` returns `"matched": false` and `0.0 no matching term`.

#### Scores are relative, not absolute #level/senior
The `explain` tree shows `N` (documents with the field) and `n` (documents with the term) as inputs, so the same document scores differently as the corpus changes. In the job board's 12-job index `kubernetes` has `idf` 2.1595; the numbers here will not look like production ones.

> [!ai] Added context, not from a source
> It follows that a score such as `5.7` means nothing on its own: compare scores only inside one result list. Not stated in the fetched pages.

## Gotchas

> [!warning] A scored clause that should be a filter
> `job_112` (draft) appeared in the first results because `status` wasn't filtered. Put `status: open` in `filter`, not `must`: it can't change the ranking, and it can be cached.

> [!warning] `should` is optional when a `must` or `filter` exists
> The docs: with at least one `should` and no `must`/`filter`, `minimum_should_match` defaults to `1`; otherwise `0`.[^2] Real: `filter: status=open` plus `should: [tags go, tags react]` returned all 10 open jobs (the matching ones just ranked higher); adding `"minimum_should_match": 1` returned 3.

> [!warning] `match` is OR by default
> `capital of Hungary` is `capital OR of OR Hungary`.[^3] A long query matches almost everything weakly. Tighten it with `operator: and` or `minimum_should_match` ([[Elasticsearch Relevance Tuning]]).

> [!tip] Name your clauses
> Add `"_name": "in_title"` to a clause and each hit reports `matched_queries`. Real: a `should` of `in_title` and `in_desc` returned `["in_desc", "in_title"]` for the top hit.[^2]

## Check yourself

> [!question]- Which `bool` slots add to `_score`?
> `must` and `should`. `filter` and `must_not` run in filter context: they include or exclude, and the score stays `0`.

> [!question]- Why does `term` on `title` for "Engineer" find nothing?
> `title` is a `text` field, so the index holds analyzed tokens (`engin`), not the original string. Use `match` for text, or `term` on a `keyword` field such as `title.raw`.

> [!question]- `best_fields` with `operator: and` finds nothing, though every word is somewhere in the document. Why?
> It builds one `match` per field, so all words must sit in a single field. `cross_fields` (same analyzer on every field) or `combined_fields` work per word instead.

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7)
> Every request and number above was run on a single-node 9.5.7 cluster against the 12-document `jobs` alias (read-only). Quoted outputs: the `match`/`match_phrase`/`term`/`terms`/`range` hit counts and scores, the `multi_match` score table (`best_fields` 5.7762 / 4.4097, with `tie_breaker` 0.3 6.8389 / 5.3338, `most_fields` 9.3186 / 7.49), the `cross_fields` results (2 hits with the same analyzer, 0 for `title` + `companyName`), the `_validate/query?explain=true` strings, the `_explain` trees for `job_110` and `job_106`, and the `bool` job board query (3 hits). `now-7d/d` was evaluated on 2026-12-01. Also run: `_analyze` for the token positions, and `slop` 0, 1 and 2. Not run: `combined_fields`, `dis_max`, `constant_score` beyond a single check (`constant_score` with `boost: 1.2` scored every match `1.2`).

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Mappings]] · [[Elasticsearch Text Analysis]] · [[Elasticsearch Relevance Tuning]] · [[Elasticsearch Pagination Sorting and Highlighting]] · [[Elasticsearch Aggregations]] · [[Elasticsearch Node.js Client]] · [[System Design Search]] (the Postgres version of this query) · [[_SQL|SQL]]

[^1]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-filter-context.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-bool-query.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-match-query.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-multi-match-query.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-match-query-phrase.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-term-query.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-range-query.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/full-text/how-full-text-works.md`

> [!lesson-nav] Elasticsearch · 6 of 15
> [[Elasticsearch Text Analysis|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Relevance Tuning|Next → Relevance Tuning]]
