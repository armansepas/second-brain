---
type: concept
status: draft
sources: ["[[src 2026-11-29 caching docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [cache key, cache key design, key naming, key namespace]
tags: [caching, redis, valkey, http]
---

# Caching Keys

> [!abstract] In one breath
> A cache key must name **everything the answer depends on, and nothing else**. Miss something and users get the wrong answer; add noise and you get no hits.
> Build keys in one file: a namespace, a schema version, the entity and id, and a normalised hash for messy inputs like search filters.

## The story

Job detail is cached, so now you cache **search**: `GET /jobs?location=Berlin&tags=react`.
One user types `Berlin`, another ` berlin`, a third sends `tags=React,react`. Same question, three keys, three DB queries, three copies.
Worse: if the key forgets a filter, a "remote only" search can be answered with the "all jobs" page.

## The picture

```mermaid
flowchart LR
  K["jb:v1:jobs:search:2:6cdc24af8f15c3c4"]
  K --- A["jb<br/>app namespace"]
  K --- S["v1<br/>shape version"]
  K --- E["jobs:search<br/>what it is"]
  K --- V["2<br/>list version"]
  K --- H["6cdc…<br/>hash of normalised filters"]
```
*Each part has a job: avoid clashes, survive shape changes, group keys, retire lists in bulk, and fold messy input into one id.*[^1][^2]

## How it works

### 1. Name it like a path
Redis has no namespaces, so collisions are your problem. The convention is colon-separated sections from general to specific, like `user:1000:followers`.[^1] When several apps share a server, prefix with the app name.[^2]

**Pattern:** `app:version:type:id`

**In the job board** (`apps/api/src/cache/keys.ts`: every key is built here, never glued together at call sites, so a rename or version bump is one edit)
```ts
const APP = "jb"       // namespace: can't clash with another app on the same server
const SCHEMA = "v1"    // bump when the cached JSON shape changes: old entries are never read again

export const jobKey = (id: number) => `${APP}:${SCHEMA}:job:${id}`   // "jb:v1:job:42"
export const lockKey = (key: string) => `${key}:lock`               // see Caching Stampede Protection
```

### 2. Normalise before you key
Two requests that **mean** the same thing must produce the same key. Trim, lowercase, dedupe and sort, with a fixed field order.

```ts
export function normalizeSearch(q: JobSearch): NormalSearch {
  return {
    location: q.location?.trim().toLowerCase() || null,    // " Berlin" → "berlin", "" → null
    remote: q.remote ?? null,
    tags: [...new Set((q.tags ?? []).map((t) => t.trim().toLowerCase()))].sort(),  // ["React","react "] → ["react"]
  }
}
```

### 3. Hash long or messy parts
Very long keys waste memory and make lookups compare more bytes. Redis suggests hashing large values (it mentions SHA1) rather than using them raw.[^1] Very short cryptic keys are bad too: `user:1000:followers` beats `u1000flw`.[^1]

```ts
export function jobSearchKey(q: NormalSearch, listVersion: number): string {
  const digest = createHash("sha1").update(JSON.stringify(q)).digest("hex").slice(0, 16)  // short, fixed length, safe characters
  return `${APP}:${SCHEMA}:jobs:search:${listVersion}:${digest}`   // listVersion: see Caching TTL and Invalidation
}
```
Real output: `{ location: "Berlin", tags: ["React"] }` and `{ location: " berlin", tags: ["react ", "react"] }` both became `jb:v1:jobs:search:1:6cdc24af8f15c3c4`, and the second call was a hit.

### 4. Put every input of the answer in the key
| The response depends on… | So the key needs… | Job board example |
|---|---|---|
| the entity | its id | `job:42` |
| query filters | the normalised filters | search hash |
| the language | the locale | `…:job:42:de` |
| who is asking | the user or role, **or don't share it at all** | an employer's dashboard |
| the data shape | a schema version | `v1` → `v2` |

> [!warning] The personal-data leak
> If an answer depends on the user and the key doesn't include them, user B gets user A's page. In HTTP caches this is exactly why personal responses need `Cache-Control: private`: without it a shared cache can reuse them "for multiple users, which can cause personal information to leak."[^3]

### 5. HTTP caches build the key for you
For HTTP, the cache key is at least the **method and target URI**. When the response varies by a request header, the `Vary` response header adds that header's value to the key.[^4]
So `Vary: Accept-Language` stores one copy per language.[^3] In practice many caches only store `GET`, so the key is just the URI.[^4] More in [[Caching CDNs and Shared Caches]].

## Gotchas

> [!warning] Normalise once, use it twice
> In the first test run, the key used the normalised filters but the SQL used the raw ones. `tags: ["React"]` didn't match the DB's `react`, so 0 results were cached under the shared key, and every variant got 0 jobs. Fix: compute `normalizeSearch(q)` once and pass the **same object** to both `jobSearchKey` and the query.

> [!warning] Cluster: multi-key operations need hashtags
> In a Redis Cluster, keys are spread over hash slots. To keep related keys in one slot, hash only part of the key with braces: `{person}:1` and `{person}:2` land together.[^1]

## Check yourself

> [!question]- Why put a schema version (`v1`) in every key?
> When the cached JSON shape changes, you bump it and new code never reads old-shaped entries. The old ones just expire.

> [!question]- Two searches mean the same thing but are spelled differently. What do you do?
> Normalise (trim, lowercase, dedupe, sort, fixed field order), hash the result, and run the query from the same normalised object.

> [!question]- An answer depends on the logged-in user. What are your two safe options?
> Put the user (or their role) in the key, or don't put it in a shared cache at all (`Cache-Control: private` for HTTP).

> [!ai] Verified (2026-11-29, Valkey 9.2.1 and Redis 8.12.0, node-redis 6.4.0, Node 24.22.3, TypeScript 7.0.2)
> `keys.ts` passes `tsc --strict`. Both messy search inputs produced the key `jb:v1:jobs:search:1:6cdc24af8f15c3c4` and returned 1 job with 1 DB read on both servers. The "normalise once" gotcha is a real bug from the first run.

## Related

[[Caching Patterns]] · [[Caching TTL and Invalidation]] · [[Caching CDNs and Shared Caches]] · [[_Auth Concepts|Auth Concepts]]

[^1]: [[src 2026-11-29 caching docs]]: Redis Keys and values (Content of keys, Hashtags)
[^2]: [[src 2026-11-29 caching docs]]: Redis cache-aside node-redis guide (Namespace cache keys in shared Redis deployments)
[^3]: [[src 2026-11-29 caching docs]]: MDN Cache-Control (`private`) and MDN HTTP caching (Vary)
[^4]: [[src 2026-11-29 caching docs]]: RFC 9111 §2 and §4.1

> [!lesson-nav] Caching · 3 of 11
> [[Caching Patterns|← Previous]] · [[_Caching|Topic map]] · [[Caching TTL and Invalidation|Next → TTL and Invalidation]]
