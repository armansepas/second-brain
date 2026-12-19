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
aliases: [Elasticsearch analyzers, text analysis, tokenizer, token filter, stemming, synonyms, synonym_graph, _analyze, job_text, search analyzer, index analyzer]
tags: [elasticsearch, search, analysis, analyzers, stemming, synonyms]
---

# Elasticsearch Text Analysis

> [!abstract] In one breath
> **Analysis** turns text into the **tokens** that go into the inverted index: an analyzer is one **tokenizer** (split into words) wrapped by optional **character filters** (before) and **token filters** (after: lowercase, drop stop words, stem, add synonyms). The same analysis runs on documents and on queries, which is why "building" finds "Build"; the job board adds **search-time synonyms** so "postgres" finds "PostgreSQL". (as of 2026-12, ES 9.5)

## The story

In [[System Design Search]], Postgres full-text search had one loose end: `'postgres'` became the lexeme `postgr` while `'PostgreSQL'` stayed `postgresql`, so searching "postgres" missed every "PostgreSQL" job.
Elasticsearch has the same trap, and a better tool for it. Ada defines two analyzers for `title` and `description` in `jobs-v1`: `job_text` when indexing and `job_text_search` when searching, which is `job_text` plus a list of tech synonyms. This note shows how each token is made and why the pieces are in that order.

## The picture

```mermaid
flowchart LR
  T["text: The team's Building APIs"] --> CF["character filters<br/>0 or more (none here)"]
  CF --> TK["tokenizer: standard<br/>exactly 1"]
  TK --> F1["english_possessive<br/>team's → team"]
  F1 --> F2["lowercase"]
  F2 --> F3["english_stop<br/>drops 'the'"]
  F3 --> F4["english_stemmer<br/>building → build, apis → api"]
  F4 --> OUT["tokens: team, build, api"]
```
*The `job_text` analyzer on a real sentence: one tokenizer, then token filters in order. Output copied from `_analyze` with `explain: true`.*[^1]

```mermaid
flowchart TB
  subgraph idx["Index time: job_text"]
    D1["job_103: Own our Postgres to warehouse pipelines"] --> I1["tokens: own, our, postgr, warehous..."]
    D2["job_101: Build APIs in Go and PostgreSQL"] --> I2["tokens: build, api, go, postgresql"]
  end
  subgraph srch["Search time: job_text_search"]
    Q["query: postgres"] --> Q1["tokens at the SAME position: postgresql OR postgr"]
  end
  I1 --> M["inverted index"]
  I2 --> M
  Q1 --> M
  M --> R["both jobs match"]
```
*The index stores `postgr` for "Postgres" and `postgresql` for "PostgreSQL". Synonyms are added only to the query, which then looks up both.*[^2]

## How it works

### 1. Tokenize, then normalize

"Analysis makes full-text search possible through *tokenization*: breaking a text down into smaller chunks, called *tokens*." Tokenizing alone is not enough: a search for `Quick` would not match `quick`, and `foxes` would not match `fox`, so analysis also **normalizes** tokens: lowercasing, stemming, synonyms.[^3] And "to ensure search terms match these words as intended, you can apply the same tokenization and normalization rules to the query string".[^3]

### 2. Anatomy of an analyzer

An analyzer "is a package which contains three lower-level building blocks":[^1]

| Block | How many | Job |
|---|---|---|
| **Character filters** | zero or more, in order | change the raw characters first (strip `<b>`, map `:)` to `_happy_`) |
| **Tokenizer** | exactly one | split into tokens and record each token's position and character offsets |
| **Token filters** | zero or more, in order | add, remove or change tokens (`lowercase`, `stop`, `stemmer`, `synonym_graph`) |

Token filters "are not allowed to change the position or character offsets of each token".[^1]

Real output: a character filter and token filters on `Is this <b>déjà vu</b>?`:
```http
POST /_analyze
{ "char_filter": ["html_strip"], "tokenizer": "standard",
  "filter": ["lowercase", "asciifolding"], "text": "Is this <b>déjà vu</b>?" }
```
Tokens: `is, this, deja, vu`. The docs show the same result for their custom analyzer.[^4]

### 3. Built-in analyzers on one job-board sentence

The same text, `Senior Backend Engineers: Building APIs with Node.js, CI/CD and PostgreSQL (full-stack)`, through four built-ins (real output):

| Analyzer | Tokens |
|---|---|
| `standard` (the default) | senior, backend, engineers, building, apis, with, node.js, ci, cd, and, postgresql, full, stack |
| `english` | senior, backend, engin, build, api, node.j, ci, cd, postgresql, full, stack |
| `whitespace` | Senior, Backend, Engineers:, Building, APIs, with, Node.js,, CI/CD, and, PostgreSQL, (full-stack) |
| `keyword` | one token: the whole sentence |

"The `standard` analyzer is the default analyzer which is used if none is specified"; it does Unicode-based tokenization and lowercasing but no stemming and no stop words by default.[^5] The `english` analyzer adds possessive stripping, stop words and stemming, and the docs show it "could be reimplemented as a `custom` analyzer" from `standard` tokenizer + `english_possessive_stemmer` + `lowercase` + `english_stop` + `english_stemmer`.[^6] That is exactly the skeleton of `job_text`.

Look at `node.js` in the English output: it becomes **`node.j`**. See Gotchas.

### 4. Test with `_analyze`

"The `analyze` API is an invaluable tool for viewing the terms produced by an analyzer."[^7] It also reports each token's `position` and `start_offset`/`end_offset`, "used for phrase queries or word proximity queries" and "for highlighting search snippets".[^7]

**Pattern:** three ways to point it at an analyzer.
```http
POST /_analyze                       // a built-in analyzer, or tokenizer + filters inline
{ "analyzer": "english", "text": "Quick fox" }

POST /jobs-v1/_analyze               // an analyzer defined in the index settings
{ "analyzer": "job_text_search", "text": "postgres" }

POST /jobs-v1/_analyze               // "whatever this field uses"
{ "field": "title", "text": "Senior Backend Engineer (Go)" }
```
For the last request the real tokens were `senior, backend, engin, go`; with `"field": "title.raw"` (a `keyword`) the single token `Senior Backend Engineer (Go)`.[^7]

### 5. `job_text`, filter by filter

The `jobs-v1` settings (full definition in [[Elasticsearch Mappings]]):
```json
"analyzer": {
  "job_text":        { "tokenizer": "standard",
                       "filter": ["english_possessive", "lowercase", "english_stop", "english_stemmer"] },
  "job_text_search": { "tokenizer": "standard",
                       "filter": ["english_possessive", "lowercase", "tech_synonyms", "english_stop", "english_stemmer"] } }
```
Step by step, real `_analyze` with `"explain": true` on `The team's Building APIs`:

| After… | Tokens |
|---|---|
| `standard` tokenizer | The, team's, Building, APIs |
| `english_possessive` | The, team, Building, APIs |
| `lowercase` | the, team, building, apis |
| `english_stop` | team, building, apis |
| `english_stemmer` | team, build, api |

#### Order matters #level/mid

Token filters run "in order", so a different order is a different analyzer. Real output:

| Chain | Input | Tokens |
|---|---|---|
| `stop` only | `The team AND the plan` | The, team, AND, plan (only lowercase `the` was removed) |
| `lowercase`, `stop` | same | team, plan |
| `stemmer`, `lowercase` | `Engineering Engineers` | engineer, engineer |
| `lowercase`, `stemmer` | same | engin, engin |

So `lowercase` goes before `stop` and before the stemmer, and the stemmer sits last so that synonyms and stop words see whole words. Synonym order has its own rule in section 7.

### 6. Stemming

"Stemming is the process of reducing a word to its root form. This ensures variants of a word match during a search."[^8] The root may not be a word (`jumping` and `jumpiness` both become `jumpi`), "it doesn't matter for search" as long as all variants reduce to the same form.[^8]

Real stems from the `english` analyzer: `engineer, engineering, engineers → engin`; `Search, Searching, Searches, Searched → search`; `data → data` but `database → databas`; `jobs are running → job, run`. That is how "building" finds "Build" in [[Elasticsearch Query DSL]].

> [!warning] Stemming can over-reduce
> `university` and `universe` both became `univers`, so a search for one finds the other. The docs give the same warning (`skies` and `skiing` both → `ski`) and name the controls: `stemmer_override` ("rules for stemming specific tokens"), `keyword_marker` ("tokens marked as keywords are not stemmed") and `conditional`.[^8] Real output with a `stemmer_override` rule `universe => universe`: `univers, universe`.

"Because stemming changes tokens, we recommend using the same stemmer token filters during index and search analysis."[^8] That is why `job_text` and `job_text_search` share the stemmer.

### 7. Synonyms: "postgres" finds "PostgreSQL"

"Synonyms are words or phrases that have the same or similar meaning… a search for one term automatically matches documents that use an equivalent term." Rules come in two formats: **equivalent** (`ipod, i-pod, i pod`, commas) and **explicit** (`i-pod, i pod => ipod`, one-way).[^9]

**Pattern:** a `synonym_graph` filter in the **search** analyzer only.
```json
"tech_synonyms": { "type": "synonym_graph",
  "synonyms": ["postgres, postgresql", "golang, go", "k8s, kubernetes", "js, javascript"] }
```
**Why search time:** "Use search-time synonyms in most use cases for their balance of overall performance and flexibility", because you can change rules without reindexing; index-time synonyms add to "indexing work and storage and affect the term statistics used for relevance scoring", and need a reindex to change. And `synonym_graph` "is designed to be used as part of a search analyzer only"; for index time the docs say to use the plain `synonym` filter.[^9][^10]

**In the job board:** real `_analyze` output.

| Text | `job_text` (index) | `job_text_search` (query), same position |
|---|---|---|
| `postgres` | postgr | postgresql, postgr |
| `PostgreSQL` | postgresql | postgr, postgresql |
| `golang` | golang | go, golang |
| `Go` | go | golang, go |
| `k8s` | k8 | kubernet, k8 |
| `JS` | js | javascript, js |

The query side produces **both** forms at one position, so it matches whichever form was indexed. The indexed side stays as written (`postgr` for "Postgres", `postgresql` for "PostgreSQL").

Real search on `description` over the seed jobs:

| Query | Analyzer used | Hits |
|---|---|---|
| `postgres` | `job_text_search` (the field default) | 6 |
| `PostgreSQL` | `job_text_search` | 6 (same six jobs) |
| `postgres` | forced to `job_text` (no synonyms) | 2 (`job_110`, `job_103`) |
| `PostgreSQL` | forced to `job_text` | 4 (`job_104`, `job_107`, `job_111`, `job_101`) |

2 + 4 = the 6 that the synonym finds: without it, "postgres" misses four "PostgreSQL" jobs, the gap seen in Postgres FTS. (A `multi_match` for `golang` over `title` and `description` found `job_110` ("Golang") and `job_101` ("Go"); `k8s` found `job_106`.) The scores and query shapes are in [[Elasticsearch Query DSL]].

**Where the filter sits.** "Text will be processed first through filters preceding the synonym filter", and those same filters are used "to parse the entries" of the synonym rules.[^10] So the synonym rules go through `english_possessive` and `lowercase`, but not through `english_stop` or the stemmer, which come after. A stop filter placed *before* the synonym filter can remove words from your rules and cause errors.[^10]

**Multi-word synonyms** need a graph: tokens of the synonym can "span multiple positions". With the rule `domain name system, dns` the real output for `dns` was `domain` (position 0), `dns` (position 0, `positionLength` 3), `name` (1), `system` (2).[^11]

#### Changing synonyms later #level/senior

The job board's synonyms are written **inline** in the index settings. Analysis settings are static, so a real attempt to change them on the open index returned `400`: "Can't update non dynamic setting(s) `[[index.analysis.filter.tech_synonyms.type, …]]` for open indices … You can either resubmit the update with `?reopen=true`, or create a new index with the desired setting(s) and reindex your data." The docs call inline synonyms "useful for testing, but not recommended for production", and "many inline synonyms increase cluster size unnecessarily".[^9]

The production route is a **synonym set**, managed through an API: "synonym sets can only be loaded into search-time analyzers", so the filter needs `updateable: true`. Real run on a scratch index:
```http
PUT /_synonyms/tech-synonyms
{ "synonyms_set": [ { "id": "pg", "synonyms": "postgres, postgresql" } ] }

PUT /my-index        // search_analyzer filter: { "type": "synonym_graph", "synonyms_set": "tech-synonyms", "updateable": true }
PUT /_synonyms/tech-synonyms/k8s
{ "synonyms": "k8s, kubernetes" }     // before: search "k8s" → 0 hits; right after: 1 hit
```
The response of the second `PUT` listed `reloaded_analyzers: ["syn_search"]`: "changes to your synonym sets automatically reload the associated analyzers", and `POST /my-index/_reload_search_analyzers` also worked.[^9] The set must exist *before* an index references it, or the index "becomes inoperable".[^9] Moving the job board to a synonym set is a reindex, see [[Elasticsearch Aliases and Reindexing]].

### 8. Index analyzer vs search analyzer

"In most cases, the same analyzer should be used at index and search time. This ensures the values and query strings for a field are changed into the same form of tokens."[^2] A separate search analyzer is for cases like synonyms (above) and for avoiding unintended matches (the docs' example indexes every prefix of a word, `Apple` → `a, ap, app, appl, apple`, so the query `appli` must not be expanded into prefixes too).[^2]

How Elasticsearch picks the **search** analyzer, in order:[^12]
1. the `analyzer` parameter in the query,
2. the field's `search_analyzer`,
3. the index setting `analysis.analyzer.default_search`,
4. the field's `analyzer`,

and `standard` if none is set. "If a search analyzer is provided, the index analyzer must also be specified." The docs also warn: "In most cases, specifying a different search analyzer is unnecessary. Doing so could negatively impact relevancy", so test it with `_analyze`.[^12]

That first rule is how we forced `job_text` in the table above: `{"match": {"description": {"query": "postgres", "analyzer": "job_text"}}}`.

## Gotchas

> [!warning] `Node.js` is stemmed to `node.j`, and "nodejs" doesn't match it
> Real output: `job_text` turns `Node.js and Next.js` into `node.j, next.j`, and `nodejs node` into `nodej, node`. A `match` on `description` for `Node.js` found `job_104` and `job_107`, but for `nodejs` and for `node` it found **nothing**. The words are in `tags` as `node`, which is why exact `tags` filters still work.
> A fix we checked with `_analyze`: add the rule `nodejs, node.js` to the synonym list, and `nodejs` then expands to `node.j` and `nodej`, which meets the indexed `node.j`. Because that changes analysis settings, it means a new index version and a reindex ([[Elasticsearch Aliases and Reindexing]]).

> [!warning] Changing an analyzer means reindexing
> Analyzers decide what is *stored* in the inverted index, so changing `job_text` leaves old documents with old tokens. In the mapping, "Cannot update parameter [analyzer] from [job_text] to [standard]" (see [[Elasticsearch Mappings]]).

> [!warning] A separate search analyzer can quietly hurt relevance
> Keep index and search analyzers the same unless you can name the reason (synonyms are the usual one), and check both with `_analyze` first.[^12]

> [!ai] Added context, not from a source
> `synonym_graph` in an *index* analyzer was accepted without an error on 9.5.7 (an index with it in `analyzer` was created and a document was indexed), and `_analyze` then showed both `postgresql` and `postgres` at one position. The docs advise against it ("designed to be used as part of a search analyzer only"), so treat "it didn't error" as a trap, not a feature.

## Check yourself

> [!question]- Why does "building apis" match a job that says "Build APIs"?
> Both the document and the query go through the same analysis: lowercase, then the stemmer turns `building` and `Build` into `build` and `apis` into `api`, so the tokens meet in the inverted index.

> [!question]- Why are the synonyms in `job_text_search` and not in `job_text`?
> Search-time synonyms can be changed without reindexing the data, and index-time synonyms inflate the index and the scoring statistics. `synonym_graph` is designed for search analyzers.

> [!question]- You put `stop` before `lowercase`. What goes wrong?
> The stop filter compares case-sensitively by default, so `The` and `AND` survive (`The, team, AND, plan`). Lowercase first.

## Related

[[_Elasticsearch|Elasticsearch]] · previous: [[Elasticsearch Mappings]] · next: [[Elasticsearch Query DSL]] · [[Elasticsearch Relevance Tuning]] · [[Elasticsearch Aliases and Reindexing]] · [[System Design Search]] · [[_SQL|SQL]] · [[_Job Board|Job Board]]

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7)
> Every token list, table and hit count above is real output from the cluster: `_analyze` with built-in analyzers (`standard`, `english`, `whitespace`, `keyword`), with inline `char_filter`/`tokenizer`/`filter` chains, with `explain: true` on `jobs-v1`'s `job_text`, and by `field`; the order experiments; `stemmer_override` and `keyword_marker` (inline); `synonym_graph` with a multi-word rule (`positionLength` 3); `match` queries on `description` with the default and a forced `job_text` search analyzer (6, 6, 2, 4 hits); the inline-settings change attempt (400 with the `?reopen=true` hint); a synonym set (`PUT _synonyms/...`), a search analyzer with `synonyms_set` + `updateable: true`, a rule update (0 → 1 hit) and `_reload_search_analyzers` on a scratch index (deleted afterwards, as was the synonym set). **Not run:** `?reopen=true`, file-based synonyms, `synonym` (non-graph) at index time, multiplexer, language analyzers other than `english`, custom stop-word lists. Node.js caveat: the `node.j` stem is how Lucene's English stemmer treated the trailing `s` of `js`; we did not look into why.

[^1]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis/anatomy-of-an-analyzer.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis/index-search-analysis.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis/create-custom-analyzer.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: reference `text-analysis/analysis-standard-analyzer.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: reference `text-analysis/analysis-lang-analyzer.md` (english analyzer)
[^7]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis/test-an-analyzer.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis/stemming.md`
[^9]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/full-text/search-with-synonyms.md`
[^10]: [[src 2026-12-01 elasticsearch docs]]: reference `text-analysis/analysis-synonym-graph-tokenfilter.md`
[^11]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis/token-graphs.md`
[^12]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/text-analysis/specify-an-analyzer.md`

> [!lesson-nav] Elasticsearch · 5 of 15
> [[Elasticsearch Mappings|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Query DSL|Next → Query DSL]]
