---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Caching docs, HTTP caching docs, Redis caching docs]
tags: [caching, http, redis, valkey]
---

# Caching docs

## Origin

- **What:** the specs and official docs behind the [[_Caching|Caching]] topic, fetched on 2026-11-29.
- **HTTP specs (IETF, plain text from rfc-editor.org):**
  - **RFC 9111** *HTTP Caching* (June 2022, Fielding, Nottingham, Reschke; obsoletes RFC 7234): <https://www.rfc-editor.org/rfc/rfc9111>
  - **RFC 5861** *HTTP Cache-Control Extensions for Stale Content* (May 2010, M. Nottingham; Informational): <https://www.rfc-editor.org/rfc/rfc5861>
  - **RFC 9110** *HTTP Semantics*, only §8.8 (validators, ETag), §13.1.2 (If-None-Match) and §15.4.5 (304) were used: <https://www.rfc-editor.org/rfc/rfc9110>
- **MDN (raw markdown from `mdn/content`, main branch, repo commit `f57bb8c446`, 2026-11-28):**
  - *HTTP caching* guide, `files/en-us/web/http/guides/caching/index.md` (last changed `b13e73fdf1`, 2026-08-14)
  - *Cache-Control* reference, `files/en-us/web/http/reference/headers/cache-control/index.md` (last changed `d15e4dc0a8`, 2026-09-17)
  - *ETag*, *304 Not Modified* and *Vary* reference pages
- **Redis docs (raw markdown from `redis/docs`, main branch, commit `553fd9c55a`, 2026-11-29):** use cases *cache-aside* (plus its node-redis guide) and *prefetch cache*; reference pages *Key eviction*, *Client-side caching*, *Keys and values*; commands `SET`, `EXPIRE`, `DELEX`; *Distributed locks*; the *FusionCache* integration page; *Write-behind* (a **preview** page, marked `draft: true` in the repo).
- **Valkey docs (raw markdown from `valkey-io/valkey-doc`, main branch, commit `7c5512ae34`, 2026-11-26):** topics *Key eviction* (`lru-cache.md`), *Client-side caching*, *Distributed locks*; commands `SET`, `EXPIRE`, `DELIFEQ`, `DELEX`. Plus the Valkey repo `README.md` and command JSON (`src/commands/*.json`, `unstable` branch) for "since" versions.
- **Library docs:** `lru-cache` README and its shipped type docs (`dist/esm/index.d.ts`, v11.5.4); `node-redis` README.
- **Versions at capture:** Redis **8.12.0** (released 2026-11-22) · Valkey **9.2.1** (released 2026-11-26) · npm `redis` (node-redis) **6.4.0** · `lru-cache` **11.5.4** (published 2026-11-29).
- **Raw copy:** `raw/2026-11-29 caching-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

A cache keeps a copy of a slow answer close to where it's needed. HTTP caches (browser, proxy, CDN) follow RFC 9111: a response is *fresh* while its age is under its freshness lifetime (`s-maxage` → `max-age` → `Expires` → heuristic), and a stale response is *validated* with a conditional request (`If-None-Match` → `304`).
RFC 5861 adds `stale-while-revalidate` and `stale-if-error`. MDN turns all this into a few patterns: fingerprinted assets with a long `max-age` and `immutable`, HTML and APIs with `no-cache` plus an `ETag`, and `private` for anything personal.
Redis and Valkey docs cover the application side: cache-aside with a TTL and delete-on-write, single-flight locks against stampedes, prefetch caches, write-behind, eviction policies under `maxmemory`, and client-side caching with invalidation messages.

## Key quotes

**RFC 9111**
- "A cache stores cacheable responses to reduce the response time and network bandwidth consumption on future equivalent requests." (§1)
- "A 'shared cache' is a cache that stores responses for reuse by more than one user … A 'private cache', in contrast, is dedicated to a single user" (§1)
- "The 'cache key' is the information a cache uses to choose a response and is composed from, at a minimum, the request method and target URI" (§2)
- "Caches differentiate these responses by incorporating some of the original request's header fields into the cache key as well, using information in the Vary response header field" (§2)
- "A cache MUST NOT store a response to a request unless: … the no-store cache directive is not present in the response … if the cache is shared: the private response directive is either not present …" (§3)
- "This enables a cache to 'collapse requests' -- or combine multiple incoming requests into a single forward request upon a cache miss -- thereby reducing load on the origin server and network." (§4)
- "response_is_fresh = (freshness_lifetime > current_age)" (§4.2)
- "If the cache is shared and the s-maxage response directive … is present, use its value, or If the max-age response directive … is present, use its value, or If the Expires response header field … is present, use its value minus the value of the Date response header field" (§4.2.1)
- "If directives conflict (e.g., both max-age and no-cache are present), the most restrictive directive should be honored." (§4.2.1)
- "caches are encouraged to use a heuristic expiration value that is no more than some fraction of the interval since that time. A typical setting of this fraction might be 10%." (§4.2.2)
- "A cache MUST NOT generate a stale response unless it is disconnected or doing so is explicitly permitted by the client or origin server" (§4.2.4)
- "If-None-Match takes precedence over If-Modified-Since." (§4.3.2)
- "A cache MUST invalidate the target URI … when it receives a non-error status code in response to an unsafe request method" (§4.4)
- "Note that this does not guarantee that all appropriate responses are invalidated globally; a state-changing request would only invalidate responses in the caches it travels through." (§4.4)
- "The no-cache response directive, in its unqualified form …, indicates that the response MUST NOT be used to satisfy any other request without forwarding it for validation and receiving a successful response" (§5.2.2.4)
- "This directive is not a reliable or sufficient mechanism for ensuring privacy." (§5.2.2.5, no-store)
- "The s-maxage directive incorporates the semantics of the proxy-revalidate response directive … for a shared cache." (§5.2.2.10)
- "Such 'cache poisoning' attacks happen when an attacker uses implementation flaws, elevated privileges, or other techniques to insert a response into a cache." (§7.1)
- "Note that the Set-Cookie response header field [COOKIE] does not inhibit caching" (§7.3)

**RFC 5861**
- "The stale-if-error HTTP Cache-Control extension allows a cache to return a stale response when an error -- e.g., a 500 Internal Server Error, a network segment, or DNS failure -- is encountered, rather than returning a 'hard' error." (§1)
- "The stale-while-revalidate HTTP Cache-Control extension allows a cache to immediately return a stale response while it revalidates it in the background, thereby hiding latency" (§1)
- "Cache-Control: max-age=600, stale-while-revalidate=30 indicates that it is fresh for 600 seconds, and it may continue to be served stale for up to an additional 30 seconds while an asynchronous validation is attempted." (§3.1)
- "Generally, servers will want to set the combination of max-age and stale-while-revalidate to the longest total potential freshness lifetime that they can tolerate. For example, with both set to 600, the server must be able to tolerate the response being served from cache for up to 20 minutes." (§3.1)
- "If the window is too small, or traffic is too sparse, some requests will fall outside of it, and block until the server can validate the cached response." (§3.1)
- "In this context, an error is any situation that would result in a 500, 502, 503, or 504 HTTP response status code being returned." (§4)

**RFC 9110**
- "A 'strong validator' is representation metadata that changes value whenever a change occurs to the representation data that would be observable in the content of a 200 (OK) response to GET." (§8.8.1)
- "An entity tag consists of an opaque quoted string, possibly prefixed by a weakness indicator." (§8.8.3)
- "A recipient MUST use the weak comparison function when comparing entity tags for If-None-Match" (§13.1.2)
- "the origin server MUST respond with either a) the 304 (Not Modified) status code if the request method is GET or HEAD or b) the 412 (Precondition Failed) status code for all other request methods." (§13.1.2)
- "The server generating a 304 response MUST generate any of the following header fields that would have been sent in a 200 (OK) response to the same request: Content-Location, Date, ETag, and Vary; Cache-Control and Expires" (§15.4.5)
- "A 304 response is terminated by the end of the header section; it cannot contain content or trailers." (§15.4.5)

**MDN, HTTP caching guide**
- "Heuristic caching is a workaround that came before `Cache-Control` support became widely adopted, and basically all responses should explicitly specify a `Cache-Control` header."
- "If both `Expires` and `Cache-Control: max-age` are available, `max-age` is defined to be preferred."
- "the `User-Agent` request header generally has a very large number of variations, which drastically reduces the chance that the cache will be reused."
- "For applications that employ cookies to prevent others from reusing cached personalized content, you should specify `Cache-Control: private` instead of specifying a cookie for `Vary`."
- "The `no-cache` directive does not prevent the storing of responses but instead prevents the reuse of responses without revalidation."
- "The `no-store` directive prevents a response from being stored, but does not delete any already-stored response for the same URL."
- "it's not recommended to grant `no-store` liberally, because you lose many advantages that HTTP and browsers have, including the browser's back/forward cache."
- "There is no way to delete responses on an intermediate server that have been stored with a long `max-age`."
- "Request collapse occurs when requests are arriving at the same time, so even if `max-age=0` or `no-cache` is given in the response, it will be reused."
- "for resources that _do_ change, it is a common best practice to change the URL each time the content changes, so that the URL unit can be cached for a longer period."
- "The `public` directive should only be used if there is a need to store the response when the `Authorization` header is set."
- "a CDN that allows cache purging via an API or dashboard operation would allow for a more aggressive caching strategy by storing the main resource and explicitly purging the relevant cache only when an update occurs on the server."

**MDN, Cache-Control reference**
- "`max-age` is not the elapsed time since the response was received; it is the elapsed time since the response was generated on the origin server."
- "The `s-maxage` directive is ignored by private caches, and overrides the value specified by the `max-age` directive or the `Expires` header for shared caches, if they are present."
- "Note that `no-cache` does not mean 'don't cache'."
- "If you forget to add `private` to a response with personalized content, then that response can be stored in a shared cache and end up being reused for multiple users, which can cause personal information to leak."
- "`immutable` tells a cache that the response is immutable while it's fresh and avoids those kinds of unnecessary conditional requests to the server."
- "Note that the major browsers do not support requests with `max-stale`." · "stale-if-error [request directive] is not supported by any browser"

**Redis docs**
- "When a popular cached key expires under high concurrency, dozens of processes simultaneously query the database for the same record — a cache stampede that amplifies the exact load spike caching was supposed to prevent." (cache-aside)
- "An in-process cache solves this for a single instance but breaks across multiple stateless services: each instance warms independently, duplicates memory, and cannot be invalidated consistently." (cache-aside)
- "This use case is distinct from write-through or write-behind caching, where the cache mirrors the full dataset on every write." (cache-aside)
- "each cached entity is stored under a key like `cache:{entity}:{id}`, with a TTL that bounds how long stale data can be served. … On updates, the application writes the primary and invalidates the cache key." (cache-aside)
- "The TTL is the upper bound on how long a stale value can be served. Shorter TTLs mean lower hit rates and more primary load; longer TTLs mean higher hit rates and more stale reads between writes." (cache-aside, node-redis guide)
- "When the underlying record changes, delete the cache key rather than rewriting it." (node-redis guide)
- "you may want to cache 'not found' sentinels with a short TTL … while making sure the sentinel is shorter than the positive cache entry" (node-redis guide)
- "The lock TTL needs to be longer than the worst-case primary read latency so a slow loader does not lose the lock midway." (node-redis guide)
- "If multiple applications share a Redis deployment, prefix cache keys with the application name" (node-redis guide)
- "Cache-aside guarantees cold-start misses" · "It is also distinct from write-through caching, where every write to the application writes both the cache and the primary in lock-step" (prefetch cache)
- "Write-behind captures any changes to a selected set of key patterns in a Redis keyspace and asynchronously writes them in small batches to the downstream database." · "Write-behind guarantees *at-least once* delivery." (write-behind architecture, preview)
- "Since cache entries are copies of persistently-stored data, it is usually safe to evict them when the cache runs out of memory" (eviction)
- "`noeviction`: Keys are not evicted but the server will return an error when you try to execute commands that cache new data." (eviction)
- "`allkeys-lru` is a good default option if you have no reason to prefer any others." (eviction)
- "Starting with Redis 8.6, the Least Recently Modified (LRM) eviction policy is available." (eviction)
- "keyspace_hits / (keyspace_hits + keyspace_misses) * 100" (eviction, hit-rate formula)
- "Redis doesn't support namespaces or other categories for keys, so you must take care to avoid name collisions." · "Very long keys are not a good idea." · "The maximum allowed key size is 512 MB." (keys and values)
- "Any previous time to live associated with the key is discarded on successful `SET` operation." (SET)
- "altering the field value of a hash with `HSET` are all operations that will leave the timeout untouched." (EXPIRE)
- "Redis keys are expired in two ways: a passive way and an active way." (EXPIRE)
- "When clients receive invalidation messages, they are required to remove the corresponding keys, in order to avoid serving stale data." (client-side caching)
- "`RemoveByTagAsync('product')` doesn't scan or delete entries. It writes one extra entry … that holds a timestamp." (FusionCache)
- "That protection is per node." · "The locker is an optimization to avoid duplicate work, not a lock to protect correctness. Keep your factory safe to run more than once." (FusionCache)

**Valkey docs**
- "This project was forked from the open source Redis project right before the transition to their new source available licenses." (README)
- "Use the **allkeys-lru** policy when you expect a power-law distribution in the popularity of your requests. … **This is a good pick if you are unsure**." (key eviction)
- "Valkey LRU algorithm is not an exact implementation. … by sampling a small number of keys, and evicting the one that is the best (with the oldest access time) among the sampled keys" (key eviction)
- "setting a TTL value to a key costs memory, so using a policy like **allkeys-lru** is more memory efficient" (key eviction)
- "`DELIFEQ` enables an atomic check-and-delete operation to safely release a lock only if the process still holds it." (DELIFEQ, since 9.0.0) · `DELEX` "Delete a key conditionally based on its value." (since 9.2.0)

**lru-cache 11.5.4**
- "This is not primarily a TTL cache, and does not make strong TTL guarantees." (README)
- "At least one of 'max', 'ttl', or 'maxSize' is required, to prevent unsafe unbounded storage." (README)
- "This cache never stores undefined values" (README)
- "If multiple fetches for the same key are issued, then they will all be coalesced into a single call to fetchMethod." (`fetch()` type docs)
- "If called with `allowStale`, and an asynchronous fetch is currently in progress to reload a stale value, then the former stale value will be returned." (`fetch()` type docs)

## Notes created

[[_Caching|Caching]] (entry) · [[Caching Overview]] · [[Caching Patterns]] · [[Caching Keys]] · [[Caching TTL and Invalidation]] · [[Caching Stampede Protection]] · [[Caching In-Memory LRU vs Redis]] · [[Caching HTTP Cache-Control]] · [[Caching HTTP Validation with ETag]] · [[Caching CDNs and Shared Caches]]

## Not captured yet

RFC 9213 (`CDN-Cache-Control`) · RFC 8246 (`immutable`) · the Fetch standard's cache modes · service worker Cache API · specific CDN docs (purge APIs, `Surrogate-Control`) · Redis client-side caching in node-redis (`clientSideCache`) · Redlock
