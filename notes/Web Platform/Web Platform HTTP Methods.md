---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-platform docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [HTTP verbs, safe methods, idempotent, GET vs POST, PUT vs PATCH, QUERY method]
tags: [web, http, api-design]
---

# Web Platform HTTP Methods

> [!abstract] In one breath
> The method tells the server what you intend: read (`GET`), create (`POST`), replace (`PUT`), patch (`PATCH`) or remove (`DELETE`). Two properties matter most: **safe** (read-only) and **idempotent** (repeating it has the same effect as doing it once), because they decide what may be retried, prefetched and cached.

## The story

You're designing the routes of `apps/api` for the job board. A candidate double-clicks "Save job", their phone drops the connection mid-request and the app retries, and Google's crawler follows every link on the page.
Pick the wrong method and one of these creates duplicate saved jobs, or deletes data when a crawler visits.

## The picture

```mermaid
flowchart TD
  Q{"Does the request change<br/>server state?"}
  Q -->|no| G["GET (or HEAD)<br/>safe + idempotent"]
  Q -->|yes| R{"Would sending it twice<br/>leave the same result?"}
  R -->|"yes: set to a known state"| P["PUT / DELETE<br/>idempotent, safe to retry"]
  R -->|"no: each call adds something"| PO["POST<br/>not idempotent: guard duplicates"]
  R -->|"partial update"| PA["PATCH<br/>not guaranteed idempotent"]
```
*Ask two questions: does it change anything, and is repeating it harmless?*[^1]

## How it works

### 1. The methods you'll use

| Method | Meaning (per MDN) | Safe | Idempotent | Cacheable |
|---|---|---|---|---|
| `GET` | requests a representation of the resource | yes | yes | yes |
| `HEAD` | like `GET` but no response body | yes | yes | yes |
| `OPTIONS` | describes the communication options (CORS preflight uses it) | yes | yes | no |
| `POST` | submits an entity, often causing a change | no | no | only with explicit freshness info |
| `PUT` | replaces the target resource with the request content | no | yes | no |
| `PATCH` | applies partial modifications | no | no | only with explicit freshness info |
| `DELETE` | deletes the resource | no | yes | no |
[^1]

**Safe** means the client asks for no change, so browsers can prefetch and crawlers can follow it.[^2]
**Idempotent** means one request and ten identical requests have the same *intended* effect, so a client can retry when unsure the first one arrived.[^3]

> [!warning] The server has to keep the promise
> Nothing in HTTP stops a `GET /jobs/j1/delete` route. The docs say it's the application's job to implement safe semantics, and "an application should not allow GET requests to alter its state."[^2]

### 2. Choose by intent

**Pattern:**
```http
GET    /things            # list (safe)
GET    /things/{id}       # read one (safe)
POST   /things            # create: server picks the id (not idempotent)
PUT    /things/{id}       # create-or-replace at a known id (idempotent)
PATCH  /things/{id}       # change some fields (not guaranteed idempotent)
DELETE /things/{id}       # remove (idempotent)
```

**In the job board** (`apps/api` routes):
```http
GET    /jobs?tag=react             # search: bookmarkable, cacheable
GET    /jobs/j1                    # job detail
POST   /applications               # apply: each call creates a new application
PUT    /me/saved-jobs/j1           # save: the job is saved afterwards, however many clicks
DELETE /me/saved-jobs/j1           # unsave: same end state on retry
PATCH  /jobs/j1                    # employer edits the title only
```

> [!example]- Why `PUT /me/saved-jobs/{jobId}` beat `POST /saved-jobs`
> With `POST /saved-jobs {jobId}` a double-click or a retry can insert two rows. With `PUT` the URL names the end state ("job j1 is saved"), so ten calls leave one saved job. A client can retry it blindly after a network error.[^3]

### 3. `POST` needs a duplicate guard
`POST /applications` isn't idempotent, so a retry may apply twice. The API rejects the second one with `409 Conflict` (see [[Web Platform HTTP Status Codes]]).

```ts
// apps/web/src/features/jobs/jobs-api.ts: verbs map 1:1 to routes
export const saveJob = (id: string) => api<void>(`/me/saved-jobs/${id}`, { method: "PUT" });     // idempotent
export const unsaveJob = (id: string) => api<void>(`/me/saved-jobs/${id}`, { method: "DELETE" }); // idempotent
export const apply = (jobId: string, email: string) =>
  api<{ id: string }>("/applications", { method: "POST", json: { jobId, email } });            // not idempotent
```
`api()` is the wrapper built in [[Web Platform Fetch API]].

### 4. `GET` carries data in the URL
A `GET` has no body. Search filters go into the query string.[^4]

```ts
const qs = new URLSearchParams({ tag: "react", remote: "true" }); // encodes safely
await fetch(`https://api.jobboard.example/jobs?${qs}`);           // GET is the default method
```

### 5. New: `QUERY` (dated, as of 2026-11)
MDN now documents `QUERY` (RFC 10008): safe and idempotent like `GET`, but the query travels in the **body**, so it isn't limited by URL length and is less likely to be logged.[^5]
MDN still says that when a query fits in the URL, `GET` remains a good choice, because the URL can be bookmarked, linked and cached.[^5]

> [!ai] Added context, not from a source
> For the job board, keep `GET /jobs?…` for normal search (shareable URLs). `QUERY` would only fit something like a saved-search builder with huge structured filters. In Chrome 158, `fetch(url, { method: "QUERY" })` sent a CORS preflight first (it isn't a CORS-safelisted method), so the API must list it in `Access-Control-Allow-Methods`. Server and framework support is **TBD**: check before relying on it.

## Gotchas

> [!warning] `DELETE` twice returns different statuses, and that's fine
> The first `DELETE` may return `200`, later ones `404`. It's still idempotent: the *effect* (gone) is the same.[^3]

> [!warning] `fetch` refuses a `GET` with a body
> Real Chrome 158 error: `TypeError: Failed to execute 'fetch' on 'Window': Request with GET/HEAD method cannot have body.`

## Check yourself

> [!question]- A mobile client lost the response to `POST /applications`. Can it just resend?
> Not blindly: `POST` isn't idempotent, so it might apply twice. The API needs a duplicate guard (`409`), or the client checks first.

> [!question]- Why is "Save job" a `PUT` to `/me/saved-jobs/{id}` and not a `POST`?
> `PUT` sets a known end state, so double-clicks and retries are harmless (idempotent).

> [!question]- Is it OK for `GET /jobs/j1` to increment a view counter?
> Yes. Safe means the client didn't *request* a change; logging and stats are allowed. Deleting or buying something on `GET` is not.

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1, TypeScript 7.0.2)
> The route helpers type-check under `tsc --strict`. Against a local test API in Chrome, `PUT /me/saved-jobs/j1` twice left one saved job (`["j1"]`), a repeated `POST /applications` returned `409`, and the `GET`-with-body and `QUERY` preflight behaviours above are real output.

## Related

[[Web Platform HTTP Status Codes]] · [[Web Platform Fetch API]] · [[Web Platform CORS and Preflight]] · [[_Hono|Hono]] · [[_Caching|Caching]]

[^1]: [[src 2026-11-29 web-platform docs]]: HTTP request methods (list + "Safe, idempotent, and cacheable request methods" table)
[^2]: [[src 2026-11-29 web-platform docs]]: glossary/safe
[^3]: [[src 2026-11-29 web-platform docs]]: glossary/idempotent
[^4]: [[src 2026-11-29 web-platform docs]]: Using the Fetch API (Sending data in a GET request)
[^5]: [[src 2026-11-29 web-platform docs]]: methods/query

> [!lesson-nav] Web Platform · 2 of 10
> [[Web Platform Overview|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform HTTP Status Codes|Next → HTTP Status Codes]]
