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
aliases: [Elasticsearch mapping, dynamic mapping, explicit mapping, dynamic strict, text vs keyword, multi-fields, Elasticsearch field types, jobs-v1 mapping]
tags: [elasticsearch, search, mapping, field-types]
---

# Elasticsearch Mappings

> [!abstract] In one breath
> A **mapping** says what type each field of a document has and how it is indexed. Dynamic mapping guesses the types for you (handy for exploring, risky for production), so the job board uses an **explicit mapping with `dynamic: strict`**. The choice that matters most is **`text`** (analysed, for full-text search) versus **`keyword`** (exact, for filters, sorting and facets), and most fields of a type **cannot be changed after creation**. (as of 2026-12, ES 9.5)

## The story

Before the real index exists, Sam wires the search page to a quick test: he indexes a few jobs into a fresh index with no set-up, and it "just works". Then he tries to sort by title and gets an error, `seniority: Senior` finds nothing, and the `id` he stored as a string became a full-text field.
Elasticsearch guessed every type from the first values it saw. Ada replaces the guess with a mapping, written down once, in `apps/api/src/search/jobs-index.ts`.

## The picture

```mermaid
flowchart TD
  F["JSON string field<br/>e.g. title: Data Engineer"] --> T{"Which type?"}
  T -->|"people search inside it"| TX["text<br/>analysed into tokens:<br/>data, engin"]
  T -->|"exact value: filter, sort, count"| KW["keyword<br/>one token: Data Engineer"]
  T -->|"both"| MF["text + sub-field<br/>title and title.raw"]
  TX --> II["inverted index<br/>(match, phrase)"]
  KW --> II2["inverted index + doc values<br/>(term, sort, aggregations)"]
  MF --> TX
  MF --> KW
```
*One string, three mappings. A `text` field is for relevance, a `keyword` field for exact matching, and a multi-field gives you both.*[^1]

```mermaid
flowchart LR
  N["New field in a document"] --> D{"dynamic setting"}
  D -->|"true (default)"| A["added to the mapping,<br/>type guessed"]
  D -->|"runtime"| RT["added as a runtime field"]
  D -->|"false"| IG["ignored: stays in _source,<br/>not searchable"]
  D -->|"strict"| RJ["document rejected: 400"]
```
*The four values of `dynamic`. `jobs-v1` uses `strict`.*[^2]

## How it works

### 1. What a mapping is

"Mapping is the process of defining how a document and the fields it contains are stored and indexed." Each field has a data type, and the mapping also covers metadata fields such as `_source`.[^3] An index's mapping is part of the index, next to its settings.[^4]

### 2. Dynamic mapping: guess, then regret

With no mapping, "Elasticsearch automatically detects the data types of fields in your documents and creates mappings for you".[^3] The docs' table of guesses:[^5]

| JSON value | Dynamic type |
|---|---|
| `true` / `false` | `boolean` |
| a floating number | `float` |
| an integer | `long` |
| a string that looks like a date | `date` |
| any other string | `text` **with a `.keyword` sub-field** |
| an array | depends on the first non-null value |

**In the job board** (real output): one job indexed into an empty index, then `GET /a-dyn/_mapping`:
```json
{ "properties": {
    "id":          { "type": "text", "fields": { "keyword": { "type": "keyword", "ignore_above": 256 } } },
    "title":       { "type": "text", "fields": { "keyword": { "type": "keyword", "ignore_above": 256 } } },
    "tags":        { "type": "text", "fields": { "keyword": { "type": "keyword", "ignore_above": 256 } } },
    "location":    { "type": "text", "fields": { "keyword": { "type": "keyword", "ignore_above": 256 } } },
    "remote":      { "type": "boolean" },
    "salaryMin":   { "type": "long" },
    "postedAt":    { "type": "date" },
    "embedding":   { "type": "float" } } }
```
What went wrong: `id`, `tags` and `location` are analysed `text` (plus a duplicate `keyword`) when they should be exact keywords; `salaryMin` is `long`, not `integer`; the four-number `embedding` is a plain `float` array, not a `dense_vector` ("Unmapped array fields of float elements with size between 128 and 4096 are dynamically mapped as `dense_vector`", and ours has 4).[^6] Sorting by `title` failed with "Fielddata is disabled on [title]… Please use a keyword field instead."

Dynamic mapping "helps you get started quickly, but might yield suboptimal results"; explicit mapping "is recommended for production use cases, because you have full control".[^3]

### 3. Explicit mapping and the `dynamic` setting

**Pattern:** declare the fields at index creation, then decide what happens to unknown ones.
```http
PUT /my-index
{
  "mappings": {
    "dynamic": "strict",                 // true | runtime | false | strict
    "properties": { "email": { "type": "keyword" }, "name": { "type": "text" } }
  }
}
```
The four values, from the docs:[^2]

| `dynamic` | New field in a document |
|---|---|
| `true` (default) | "added to the mapping" |
| `runtime` | "added to the mapping as runtime fields… loaded from `_source` at query time" |
| `false` | "ignored. These fields will not be indexed or searchable, but will still appear in the `_source`" |
| `strict` | "an exception is thrown and the document is rejected" |

Real outputs: with `dynamic: false`, a document `{"title":"Go Developer","salary":5}` was accepted, `match` on `salary` found nothing, and the hit's `_source` still contained `"salary": 5`; the mapping stayed `{"title": {"type":"text"}}`. With `strict`, the same document returned `400 strict_dynamic_mapping_exception`: "mapping set to strict, dynamic introduction of [salary] within [_doc] is not allowed".

Why the job board picks `strict`: the sync worker is the only writer, so an unknown field is a bug in code, and a loud `400` beats a silently unsearchable field (`false`) or a permanent wrong type (`true`).

### 4. The types in `jobs-v1`

| Field | Type | Why | Real check |
|---|---|---|---|
| `id`, `companyId` | `keyword` | identifiers are looked up exactly, never analysed[^7] | |
| `title`, `description`, `companyName` | `text` | humans search words *inside* them | `match` finds "engineer" in "Data Engineer" |
| `location`, `seniority`, `status`, `currency`, `tags` | `keyword` | exact values for filters and facets; `tags` is an array of keywords, no special type | `term` `location: Berlin` → 4 hits, `berlin` → 0; `terms` on `tags` `["go","react"]` → 4 |
| `remote` | `boolean` | | `term` `remote: true` → 8 |
| `salaryMin`, `salaryMax` | `integer` | whole currency units; 32-bit holds ±2.1 billion[^8] | `range` `salaryMin ≥ 80000` → 5 |
| `postedAt` | `date` | | `range` `postedAt ≥ 2026-11-27` → 4 |
| `embedding` | `dense_vector`, `dims: 4` | similarity search; **a toy vector**, real models give 384 to 1024+ dimensions | |

(Hit counts are real output on the seed jobs, which include the closed `job_109` and the draft `job_112`: filtering by `status` is the query's job, see [[Elasticsearch Query DSL]].)

**Dates.** "JSON doesn't have a date data type": a date is a string or a number of epoch milliseconds, and the default format is `strict_date_optional_time||epoch_millis`.[^9] Real output on `postedAt`: `"2026-11-28"`, `"2026-11-28T09:00:00Z"`, `"2026-11-28T09:00:00+02:00"` and the number `1796130626000` were all accepted; `"yesterday"` and `"28/11/2026"` gave `400 … failed to parse field [postedAt] of type [date]`.

**Booleans** also accept the strings `"true"` and `"false"`.[^10]

**`embedding`.** `dims: 4` is enforced: a three-number vector was refused with "has a different number of dimensions [3] than defined in the mapping [4]". Reading the mapping back shows defaults Elasticsearch added (`"index": true`, `"index_options": {"type": "int8_hnsw", ...}`); the docs say that without `index_options` it "automatically selects a default indexing strategy". Vectors are not returned in `_source` by default (see [[Elasticsearch Documents and Indexing]]). The vector search itself is in [[Elasticsearch Vector and Hybrid Search]].[^6]

### 5. `text` or `keyword`? #level/mid

The docs' rule: `text` fields "are analyzed", "not used for sorting and seldom used for aggregations"; if the content is "structured content such as email addresses, hostnames, status codes, or tags, it is likely that you should rather use a `keyword` field". The keyword page adds: "Avoid using keyword fields for full-text search."[^7][^11]

**Real output, same data, different type** (on `jobs-v1`):

| Request | Hits |
|---|---|
| `term` on `title` (text), value `"Data Engineer"` | 0: the index holds the tokens `data` and `engin`, not the phrase |
| `term` on `title.raw` (keyword), value `"Data Engineer"` | 1 (`job_103`) |
| `match` on `title`, `"data engineer"` | 8 |
| `match` on `seniority` (keyword), `"Senior"` | 0: the exact value is lowercase `senior` |
| `match` on `seniority`, `"senior"` | 3 |
| sort by `title` (text) | `400`: "Fielddata is disabled on [title]… Text fields are not optimised for operations that require per-document field data like aggregations and sorting" |
| sort by `title.raw` | works: Backend Developer (Node.js), Data Engineer, DevOps Engineer… |

Why: sorting and aggregations need the other direction of lookup, "look up the document and find the terms that it has in a field", which is what **doc values** are, an on-disk structure that exists for most types "excluding `text`".[^12]

### 6. Multi-fields: one value, two uses

"It is often useful to index the same field in different ways for different purposes": `title` is `text` for search and `title.raw` is `keyword` for sorting and aggregations.[^1]
```json
"title": { "type": "text", "fields": { "raw": { "type": "keyword" } } }
```
The sub-field is read as `title.raw` in queries; the document you send still has only `title`.

### 7. The full `jobs-v1` mapping, annotated

> [!example]- `apps/api/src/search/jobs-index.ts`: settings and mappings in TypeScript (type-checked; creates the same index as the JSON)
> ```ts
> import type { estypes } from "@elastic/elasticsearch";
> import { es } from "./client.js";
>
> // Settings: how text is analysed. Mirrors apps/api/src/search/jobs-v1.json (see Elasticsearch Text Analysis).
> export const jobsSettings: estypes.IndicesIndexSettings = {
>   number_of_shards: 1, // fixed at creation; one shard is plenty for thousands of jobs
>   number_of_replicas: 1, // can change later
>   analysis: {
>     filter: {
>       english_stop: { type: "stop", stopwords: "_english_" },
>       english_stemmer: { type: "stemmer", language: "english" },
>       english_possessive: { type: "stemmer", language: "possessive_english" },
>       tech_synonyms: {
>         type: "synonym_graph",
>         synonyms: ["postgres, postgresql", "golang, go", "k8s, kubernetes", "js, javascript"],
>       },
>     },
>     analyzer: {
>       job_text: {
>         type: "custom", // the TypeScript types require it; the JSON file may omit it
>         tokenizer: "standard",
>         filter: ["english_possessive", "lowercase", "english_stop", "english_stemmer"],
>       },
>       job_text_search: {
>         type: "custom",
>         tokenizer: "standard",
>         filter: ["english_possessive", "lowercase", "tech_synonyms", "english_stop", "english_stemmer"],
>       },
>     },
>   },
> };
>
> // Mappings: which type each field has. "strict" rejects any field not listed here.
> export const jobsMappings: estypes.MappingTypeMapping = {
>   dynamic: "strict",
>   properties: {
>     id: { type: "keyword" },
>     companyId: { type: "keyword" },
>     companyName: { type: "text", fields: { raw: { type: "keyword" } } },
>     title: {
>       type: "text",
>       analyzer: "job_text", // used when indexing
>       search_analyzer: "job_text_search", // used when searching: adds synonyms
>       fields: { raw: { type: "keyword" } }, // title.raw: exact value, for sorting and aggregations
>     },
>     description: { type: "text", analyzer: "job_text", search_analyzer: "job_text_search" },
>     location: { type: "keyword" },
>     remote: { type: "boolean" },
>     seniority: { type: "keyword" },
>     salaryMin: { type: "integer" },
>     salaryMax: { type: "integer" },
>     currency: { type: "keyword" },
>     tags: { type: "keyword" }, // an array of keywords needs no special type
>     postedAt: { type: "date" },
>     status: { type: "keyword" },
>     embedding: { type: "dense_vector", dims: 4, similarity: "cosine" }, // 4 dims: a toy vector, real models use 384+
>   },
> };
>
> // Create the index if it is missing. Safe to call on every deploy.
> export async function createJobsIndex(index = "jobs-v1"): Promise<"created" | "exists"> {
>   if (await es.indices.exists({ index })) return "exists";
>   await es.indices.create({ index, settings: jobsSettings, mappings: jobsMappings });
>   return "created";
> }
> ```

How to read the choices:
- **`title` has two analyzers**: `job_text` at index time, `job_text_search` at search time (it adds synonyms). Why, and how they work, is [[Elasticsearch Text Analysis]].
- **`number_of_shards: 1`**: the job board's estimate is about 1 GB of jobs ([[System Design Requirements and Estimates]]), a small index. The alternative, several shards, can't be undone without a reindex, and shard sizing is covered in [[Elasticsearch Shards Replicas and Scaling]].
- **No `salary` field, no `company` object**: the mapping lists exactly the fields of the `Job` type from [[_Job Board|Job Board]] plus `companyName`.

`createJobsIndex()` ran twice against the cluster: the first call returned `created`, the second `exists`, and `GET /<index>/_mapping` of the result was identical to the canonical `jobs-v1` mapping.

### 8. What you can change later, and what you can't #level/mid

The docs: "In most cases, you can't change mappings for fields that are already mapped. These changes require reindexing". You can add new fields, add new multi-fields, and update "some mapping parameters".[^3]

| Change on a live index | Allowed? | Real result |
|---|---|---|
| add a field (`applyUrl: keyword, index: false`) | yes | `acknowledged: true`; new documents may use it |
| add a multi-field (`location.text`) | yes, but **old documents don't get it** | before: `match` on `location.text` → 0 hits; after `POST /_update_by_query` (19 docs updated) → 4 hits |
| change a type (`salaryMin` integer → long) | no | `400`: "mapper [salaryMin] cannot be changed from type [integer] to [long]" |
| change an analyzer (`description` → `standard`) | no | `400`: "Cannot update parameter [analyzer] from [job_text] to [standard]" |
| change `number_of_shards` | no | `400`: "cannot be modified on an index once it is created" |
| change `number_of_replicas` | yes (dynamic) | `acknowledged: true` |
| change analysis settings (synonyms) of an open index | no | `400`: "Can't update non dynamic setting(s) … You can either resubmit the update with `?reopen=true`, or create a new index with the desired setting(s) and reindex" |

"Changing an existing field could invalidate data that's already indexed."[^13] The way out is a new index and a reindex, behind an alias: [[Elasticsearch Aliases and Reindexing]]. To rename a field, add a field `alias` instead.[^13]

## Gotchas

> [!warning] `dynamic: true` in production creates fields you never planned
> Every new key in a document adds a field to the mapping, and "Defining too many fields in an index can lead to a mapping explosion, which can cause out of memory errors and difficult situations from which to recover." There are mapping limit settings (`index.mapping.total_fields.limit`), but `strict` avoids the problem at the source.[^14]

> [!warning] A multi-field added later is empty for old documents
> "Documents indexed before the mapping update will not have values for the new multi-fields until they are updated or reindexed", for example with `_update_by_query`.[^13]

> [!warning] `keyword` is case-sensitive and exact
> `"Senior"` ≠ `"senior"`, `"Berlin"` ≠ `"berlin"`. Normalise values when you write them (the seed jobs store lowercase `seniority`) or use a `normalizer`.

> [!warning] The mapping is part of the index, not your code
> Changing `jobs-index.ts` does not change a live index. The file only applies when the index is created, which is why deploys call `createJobsIndex()` and why real changes need a new index version (`jobs-v2`).

## Check yourself

> [!question]- Why does `term` on `title` for "Data Engineer" find nothing, but on `title.raw` finds a job?
> `title` is `text`: it is stored as analysed tokens (`data`, `engin`). `term` looks for the exact string "Data Engineer", which only the `keyword` sub-field `title.raw` holds.

> [!question]- You add a new multi-field `location.text` to an index with 1 million jobs. Why do searches miss most of them?
> The sub-field is only filled when a document is indexed. Old documents need `_update_by_query` or a reindex.

> [!question]- Why `dynamic: strict` for `jobs-v1` rather than `false`?
> `false` accepts unknown fields and silently doesn't search them; `strict` rejects the document, so a bug in the sync code shows up at once.

## Related

[[_Elasticsearch|Elasticsearch]] · previous: [[Elasticsearch Documents and Indexing]] · next: [[Elasticsearch Text Analysis]] · [[Elasticsearch Aliases and Reindexing]] · [[Elasticsearch Query DSL]] · [[Elasticsearch Aggregations]] · [[_SQL|SQL]] · [[_TypeScript|TypeScript]] · [[_Job Board|Job Board]]

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, @elastic/elasticsearch 9.5.1)
> Run on scratch indices (`a-dyn`, `a-dynfalse`, `a-jobs-v1`, `a-jobs-ts`), all deleted afterwards. Dynamic mapping of one job produced the mapping above (`id`/`title`/`tags`/`location` as `text` + `keyword` with `ignore_above: 256`, `salaryMin` `long`, `postedAt` `date`, `embedding` `float`). `dynamic: false` and `strict` behaved as quoted. Queries on the seed jobs gave the counts in the tables (`term` `location` 4 / 0, `remote:true` 8, `salaryMin ≥ 80000` 5, `postedAt ≥ 2026-11-27` 4, `tags` `["go","react"]` 4, `term` on `title.raw` 1, `match` on `title` 8, `seniority` `Senior` 0 vs `senior` 3). Date inputs, the 3-dimension vector and every "can't change" error were produced as quoted; adding the multi-field `location.text` and running `_update_by_query` moved 0 → 4 hits. `jobs-index.ts` type-checks (`tsc --noEmit`, strict) and `createJobsIndex()` returned `created` then `exists`, with a mapping equal to `GET /jobs-v1/_mapping`. TypeScript note: the client types require `type: "custom"` on custom analyzers, the JSON in the canonical file omits it. **Not run:** `runtime` dynamic mode, dynamic templates, `index: false` queries (we only added the field), `ignore_above` changes, `normalizer`, mapping limit settings, `?reopen=true` (the error message suggests it; we didn't follow it).

[^1]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/multi-fields.md` and `text.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/dynamic.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/mapping.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/index-basics.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/mapping/dynamic-field-mapping.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/dense-vector.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/keyword.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/number.md`
[^9]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/date.md`
[^10]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/boolean.md`
[^11]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/text.md`
[^12]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/doc-values.md`
[^13]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/mapping/explicit-mapping.md` and `update-mappings-examples.md`
[^14]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/mapping.md` (Prevent mapping explosions)

> [!lesson-nav] Elasticsearch · 4 of 15
> [[Elasticsearch Documents and Indexing|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Text Analysis|Next → Text Analysis]]
