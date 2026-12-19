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
aliases: [relevance tuning, field boost, fuzziness, minimum_should_match, function_score, decay function, rank_eval, search quality, judgement list]
tags: [elasticsearch, search, relevance, function-score]
---

# Elasticsearch Relevance Tuning

> [!abstract] In one breath
> Relevance tuning is changing **which jobs come first** without changing which jobs match. Four levers do most of it: **field boosts** (`title^3`), **fuzziness** (typos), **`minimum_should_match`** (how many words must hit), and **`function_score`** (recency, remote). Then you **measure** with a judgement list and `_rank_eval`, because a tweak that fixes one query quietly breaks another.

## The story

Three complaints reach Ada in one week. Searching "engineer developer" puts *Engineering Manager* above *Go Developer*. Searching "reakt" finds nothing. And a job from 20 days ago ranks above one posted yesterday.
She could tweak the query until it "looks right" on those three searches. Instead she changes one lever at a time, and writes down ten searches with the jobs a human would expect, so the next change can be judged by numbers.

The query shapes are in [[Elasticsearch Query DSL]]. Why "building" matches "build" is [[Elasticsearch Text Analysis]].

## The picture

```mermaid
flowchart LR
  Q["user text"] --> A["1. match / multi_match<br/>boosts, operator, minimum_should_match, fuzziness"]
  A -->|"text score"| B["2. function_score<br/>recency decay, remote weight"]
  B -->|"final score"| C["ranked hits"]
  C --> D["3. _rank_eval<br/>judgement list, P@k, nDCG"]
  D -->|"better or worse?"| A
```
*Steps 1 and 2 change the order; step 3 is how you know the change helped.*[^1]

## How it works

### 1. Field boosts: not all fields are equal

A match in the title says more than a match in a 2,000-character description. `^` multiplies a field's score.[^2]

**Pattern:** `"fields": ["field^factor", "other"]`

**In the job board:** query `"engineer developer"` over `title` and `description`, open jobs only (real scores):

| Job | No boost | `title^3` |
|---|---|---|
| `job_111` Engineering Manager | **2.1595** (1st) | 2.1595 (5th) |
| `job_110` Go Developer | 1.0046 (2nd) | **3.0138** (1st) |
| `job_101` Senior Backend Engineer (Go) | 0.4904 (last) | 1.4712 (last) |

Without the boost, `job_111` wins because "engineers" appears in only one description, which makes the term rare (high `idf`, see [[Elasticsearch Query DSL]]). With `title^3`, a title hit outweighs it.

> [!tip] Start small, change one thing
> Boosts are relative, not absolute. `title^3` vs `title^2` is a judgement call, so make it measurable (step 5) instead of arguing about it.

### 2. Fuzziness: forgive typos

`fuzziness` allows a maximum **Levenshtein edit distance**: "the number of one character changes" needed to turn one word into another.[^3] `AUTO` picks the distance from the word length and "should generally be the preferred value".[^3]

| Word length | `AUTO` allows |
|---|---|
| 0 to 2 | exact match |
| 3 to 5 | 1 edit |
| more than 5 | 2 edits |

**Pattern**
```http
{ "match": { "description": { "query": "elasticsarch", "fuzziness": "AUTO" } } }   // prefix_length keeps the first N letters fixed; max_expansions caps candidate terms (default 50)
```

**In the job board** (real):

| Query on `description` | Without fuzziness | With `AUTO` |
|---|---|---|
| `elasticsarch` | 0 hits | 1 hit, `job_105` (1.8146) |
| `kubernets terraform` | n/a | `job_106` (4.5246) |
| `postgress` | n/a | 4 hits (`job_104`, `job_107` 0.8644; `job_111`; `job_101`) |
| `reakt` (5 letters, 1 edit) | n/a | `job_112` (1.4508) and `job_102` (1.209) |

The `reakt` result includes `job_112`, a draft. Fuzzy search doesn't know about status; the `status: open` filter does ([[Elasticsearch Query DSL]]).

> [!warning] Stemming already forgives some typos, and fuzziness works on the stems
> `match title "enginer"` finds 7 jobs **with no fuzziness** because the English stemmer turns both `engineer` and `enginer` into `engin`. `enginr` finds 0 without fuzziness and 7 with `AUTO`, because the fuzzy match is made against the *analyzed* tokens in the index.[^3] Check the analyzer first ([[Elasticsearch Text Analysis]]); don't assume a typo needs fuzziness.

`fuzziness` can't be combined with the `phrase` and `phrase_prefix` types of `multi_match`.[^4] It costs more than an exact match, since the engine first expands each word into similar terms: keep `max_expansions` and `prefix_length` in mind on big indices.

### 3. `minimum_should_match`: how many words must hit

A `match` on five words is five optional clauses. By default **one** is enough, so a long query matches almost everything.[^5]

| Value | Meaning (docs) |
|---|---|
| `2` | at least 2 clauses |
| `75%` | 75% of the clauses, "rounded down" |
| `-25%` | all but 25% (rounded down) |
| `3<90%` | up to 3 clauses all required; beyond 3, 90% |

**In the job board** (real; query `"build apis postgres go python"` on `description`, five clauses):

| Setting | Hits |
|---|---|
| default (OR) | 8 |
| `minimum_should_match: 2` | 6 |
| `minimum_should_match: "75%"` | 3 (`job_101` 5.3203, `job_107`, `job_103`) |

A combination such as `2<75%` expresses "all words when there are one or two, 75% when there are more".[^5]

> [!ai] Added context, not from a source
> A reasonable starting point for a search box is strict for long queries and lenient for short ones. The right numbers depend on your users, so test them with the judgement list in step 5.

### 4. `function_score`: business signals

`function_score` takes a query and modifies its score with functions. Each function's score is combined with `score_mode` (`multiply` is the default); the result is combined with the query score by `boost_mode` (`multiply` by default).[^6]

**Pattern**
```http
{ "function_score": {
    "query": { /* your text + filter bool */ },
    "functions": [ { "gauss": { "postedAt": { "origin": "now", "scale": "14d", "decay": 0.5 } } } ],   // a job posted 14 days ago scores half
    "boost_mode": "multiply"                                                                          // final = text score x function score
} }
```
A decay function "decays depending on the distance of a numeric field value of the document from a user given origin"; `scale` is the distance at which the score equals `decay`. For date fields the default `origin` is `now`.[^6] Choose `gauss` (normal decay), `exp` (exponential decay) or `linear` (which reaches `0` once the distance passes twice the scale).[^6]

**In the job board** (real; `"engineer developer"`, open jobs, `origin` pinned to 2026-12-01 so the numbers repeat; in production leave it out and it defaults to `now`):
```http
GET /jobs/_search
{
  "query": { "function_score": {
    "query": { "bool": {
      "must":   [ { "multi_match": { "query": "engineer developer", "fields": ["title^3", "description"] } } ],
      "filter": [ { "term": { "status": "open" } } ] } },
    "functions": [
      { "gauss": { "postedAt": { "origin": "2026-12-01", "scale": "14d", "decay": 0.5 } } },   // fresher is better
      { "filter": { "term": { "remote": true } }, "weight": 1.5 }                               // remote jobs x1.5
    ],
    "score_mode": "multiply", "boost_mode": "multiply"
  } }
}
```

| Job (posted) | Text only | + recency | + recency + remote |
|---|---|---|---|
| `job_110` Go Developer (11-24, remote) | 3.0138 | 2.6005 | **3.9007** |
| `job_107` Backend Developer (11-26, remote) | 2.6095 | 2.4259 | 3.6388 |
| `job_102` Frontend Developer (11-25, on-site) | 2.6095 | 2.3447 | 2.3447 |
| `job_106` Lead Platform Engineer (11-15, remote) | 1.6686 | 0.7037 | 1.0555 |
| `job_108` Machine Learning Engineer (11-10, on-site) | 1.6686 | 0.3867 | 0.3867 |

`job_108` fell from level with `job_106` to last because it is 21 days old; the remote weight lifted `job_106` back above it. The gauss formula is checkable: `job_105` was posted 3.42 days before the origin, `exp(-d²/2σ²)` with `σ² = -scale²/(2 ln 0.5)` gives 0.9596, and `1.6686 × 0.9596 = 1.601`, which is the `1.6011` the cluster returned.

> [!tip] A simpler way to boost remote jobs
> `bool.should: [ { "term": { "remote": { "value": true, "boost": 2 } } } ]` adds a scored clause without `function_score`. Real result: `job_110` 3.8636, `job_107` 3.4592. It adds to the text score instead of multiplying, so strong text matches gain more in absolute terms. Pick the one that matches the product rule you want ("remote jobs ×1.5" vs "+2 points").

#### Other ways to add a static signal #level/senior
The docs name two: `script_score` ("a lot of flexibility": you write the formula) and the `rank_feature` query, which "only exposes a couple ways to incorporate static signals" but relies on dedicated `rank_feature` fields that index values so the query can skip non-competitive documents.[^7] `rank_feature` needs the field mapped as `rank_feature`, which `jobs-v1` does not do, so I did not run it. Past hand-written formulas, learned ranking and semantic reranking exist for later: see [[Elasticsearch Vector and Hybrid Search]].

### 5. Measure: a judgement list and `_rank_eval`

The ranking evaluation API takes "a set of typical search queries" and "a list of manually rated documents", then returns metrics such as precision, mean reciprocal rank or DCG.[^8] The docs' warning explains why it matters: "improvements in the rankings for one particular query" must not "negatively affect the ranking for other types of queries".[^8]

**Pattern:** `requests[]` (each with an `id`, a `request` body and `ratings`) plus a `metric`.

**In the job board:** two queries and the ratings Ada wrote (0 to 3, 3 = perfect):
```http
GET /jobs/_rank_eval
{
  "requests": [
    { "id": "postgres_api",
      "request": { "query": { "bool": {
        "must":   [ { "multi_match": { "query": "postgres api", "fields": ["title^3", "description"] } } ],
        "filter": [ { "term": { "status": "open" } } ] } } },
      "ratings": [
        { "_index": "jobs-v1", "_id": "job_101", "rating": 3 },     // the concrete index name, not the alias
        { "_index": "jobs-v1", "_id": "job_107", "rating": 3 },
        { "_index": "jobs-v1", "_id": "job_110", "rating": 2 },
        { "_index": "jobs-v1", "_id": "job_103", "rating": 1 },
        { "_index": "jobs-v1", "_id": "job_104", "rating": 1 } ] },
    { "id": "react_typo",
      "request": { "query": { "bool": {
        "must":   [ { "multi_match": { "query": "reakt", "fields": ["title^3", "description"], "fuzziness": "AUTO" } } ],
        "filter": [ { "term": { "status": "open" } } ] } } },
      "ratings": [ { "_index": "jobs-v1", "_id": "job_102", "rating": 3 } ] }
  ],
  "metric": { "precision": { "k": 5, "relevant_rating_threshold": 1, "ignore_unlabeled": false } }
}
```
Real response: `metric_score` **0.9** (`postgres_api` 0.8, `react_typo` 1.0). The `postgres_api` result was `[job_107, job_101, job_110, job_104, job_111]`, and `job_111` had no rating, so with `ignore_unlabeled: false` it counts as irrelevant: 4 of 5. Switching the metric to `"dcg": { "k": 5, "normalize": true }` (nDCG, which rewards putting the 3-rated jobs first) gave **0.9859**.

What the numbers taught:
- **Removing `fuzziness`** from `react_typo` dropped the total to **0.4** (`react_typo` 0.0): the list catches regressions.
- **Removing `title^3`** left the score at **0.9**: two queries can't tell the two variants apart. A real judgement list needs dozens of queries from real search logs.

> [!warning] `_index` in ratings must be the concrete index
> With `"_index": "jobs"` (the alias) every hit counted as unrated and `metric_score` was `0.0`. The hits report `jobs-v1`, so the ratings must say `jobs-v1`.

## Gotchas

> [!warning] Tuned numbers go stale
> A boost tuned on 12 jobs may be wrong on 200,000. The `idf` and average-length inputs in the BM25 formula come from the data, so re-run the judgement list after big data changes, not only after query changes.

> [!warning] `function_score` runs on every matching document
> Decay and weights are computed for all hits of the inner query. The docs also note that `min_score` needs all documents "scored and then filtered out one by one".[^6] Keep the inner query tight (put filters in `filter`), and don't add `function_score` where a plain `should` is enough.

> [!warning] `cross_fields` and boosts
> The docs say `cross_fields` "is usually only useful on short string fields that all have a `boost` of `1`".[^4] If you tune with boosts, stay with `best_fields` or `combined_fields`.

## Check yourself

> [!question]- Why did "engineer developer" put *Engineering Manager* first, and what fixed it?
> "engineers" is in only one description, so the word is rare (high idf), and the description match outscored the title matches. Boosting `title^3` made a title hit worth three times as much.

> [!question]- `fuzziness: AUTO` on "reakt": how many edits are allowed, and why does it find "React"?
> Five letters falls in the 3 to 5 range, so 1 edit. `reakt` to `react` is a single substitution.

> [!question]- Your `_rank_eval` returns `0.0` and every doc is "unrated". What's wrong?
> The `_index` in `ratings` is the alias (`jobs`). It must be the concrete index the hits come from (`jobs-v1`).

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7)
> Run on the 12-document `jobs` alias: the boost comparison (`title` vs `title^3`), `fuzziness` cases (`elasticsarch`, `kubernets terraform`, `postgress`, `reakt`, `enginer`, `enginr`), `minimum_should_match` 2 and 75% (8, 6 and 3 hits), the two `function_score` variants with the scores in the table (the gauss arithmetic was checked by hand against `job_105`), the `bool.should` remote boost, and `_rank_eval` with precision@5 (0.9), nDCG (0.9859) and the no-fuzziness (0.4) and no-boost (0.9) variants. The judgement list (two queries) is a toy: its ratings are my own, not real user data. Not run: `rank_feature`, `script_score`, the `boosting` query, learning to rank.

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Query DSL]] · [[Elasticsearch Text Analysis]] · [[Elasticsearch Mappings]] · [[Elasticsearch Pagination Sorting and Highlighting]] · [[Elasticsearch Node.js Client]] · [[Elasticsearch Vector and Hybrid Search]] · [[System Design Search]]

[^1]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/full-text/how-full-text-works.md`; es reference `elasticsearch/rest-apis/search-rank-eval.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-multi-match-query.md` (`fields` and per-field boosting)
[^3]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/common-options.md` (Fuzziness); `query-dsl-match-query.md` (`fuzziness`)
[^4]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-dsl-multi-match-query.md` (phrase and fuzziness; `cross_fields`)
[^5]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-minimum-should-match.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-function-score-query.md` (`score_mode`, `boost_mode`, decay functions, `min_score`)
[^7]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/full-text/search-relevance/static-scoring-signals.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: es reference `elasticsearch/rest-apis/search-rank-eval.md`

> [!lesson-nav] Elasticsearch · 7 of 15
> [[Elasticsearch Query DSL|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Pagination Sorting and Highlighting|Next → Pagination Sorting and Highlighting]]
