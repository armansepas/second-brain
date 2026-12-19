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
aliases: [HTTP status codes, 401 vs 403, 400 vs 422, response.ok]
tags: [web, http, api-design]
---

# Web Platform HTTP Status Codes

> [!abstract] In one breath
> A status code is the server's one-number verdict, grouped by the first digit: 2xx worked, 3xx look elsewhere, 4xx the client got something wrong, 5xx the server failed. Picking the precise code lets the client react without parsing error text.

## The story

The apply button on the job board can fail in five different ways: not signed in, already applied, an invalid email, too many attempts, or the server crashed.
If the API answers `400` or `500` for all of them, the UI can only say "Something went wrong". With precise codes the client shows the right message, or retries only when retrying can help.

## The picture

```mermaid
flowchart TD
  S{"Did it work?"} -->|yes| C2{"What happened?"}
  C2 -->|"read data"| A200["200 OK"]
  C2 -->|"created something"| A201["201 Created + Location"]
  C2 -->|"done, nothing to return"| A204["204 No Content"]
  S -->|"client's fault"| C4{"Why?"}
  C4 -->|"who are you?"| A401["401: not authenticated"]
  C4 -->|"I know you, but no"| A403["403: not allowed"]
  C4 -->|"no such thing"| A404["404 Not Found"]
  C4 -->|"clashes with current state"| A409["409 Conflict"]
  C4 -->|"parsed fine, invalid values"| A422["422 Unprocessable Content"]
  C4 -->|"slow down"| A429["429 + Retry-After"]
  S -->|"server's fault"| A5["500 / 502 / 503 / 504"]
```
*Walk the tree from "did it work?" to the most specific code that's true.*[^1]

## How it works

### 1. The five classes
| Range | Class | Client should… |
|---|---|---|
| 100–199 | informational | ignore (the browser handles them) |
| 200–299 | success | use the result |
| 300–399 | redirection | follow `Location` (`fetch` does this by default) |
| 400–499 | client error | fix the request; retrying unchanged won't help |
| 500–599 | server error | maybe retry later |
[^1]

In `fetch`, `response.ok` is `true` exactly for 200–299. The Fetch spec calls that range an "ok status".[^2]

### 2. Success codes for the job board API

| Route | Code | Why |
|---|---|---|
| `GET /jobs` | `200 OK` | the body is the job list |
| `POST /applications` | `201 Created` + `Location: /applications/a1` | a new resource exists, and `Location` says where |
| `PUT /me/saved-jobs/j1`, `DELETE …` | `204 No Content` | done, nothing to send back |
| `GET /jobs/j1` with `If-None-Match` | `304 Not Modified` | the cached copy is still good (see [[_Caching\|Caching]]) |
[^1]

> [!warning] `204` and `304` never have a body
> The Fetch spec lists 101, 103, 204, 205 and 304 as "null body" statuses.[^2] Calling `res.json()` on a `204` throws, so the wrapper in [[Web Platform Fetch API]] returns early on `204`.

### 3. Client errors: pick the precise one

| Code | Meaning (per MDN) | Job board case |
|---|---|---|
| `400 Bad Request` | malformed request (syntax, framing) | the body isn't valid JSON |
| `401 Unauthorized` | really means **unauthenticated**: identify yourself | no session cookie on `POST /applications` |
| `403 Forbidden` | identity is known, but no access rights | a candidate tries `PATCH /jobs/j1` |
| `404 Not Found` | no such resource (also used to hide one) | `GET /jobs/nope` |
| `409 Conflict` | conflicts with the server's current state | already applied to this job |
| `422 Unprocessable Content` | well-formed, but semantically invalid | `email` missing (the [[_Zod\|Zod]] schema failed) |
| `429 Too Many Requests` | rate limited | 20 applications in a minute |
[^1][^3]

**Pattern:** one code per failure, plus a small JSON body for details.
```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/json

{"error":"validation","fields":{"email":"Required"}}
```

**In the job board:** the client maps codes to messages (`apps/web/src/features/jobs/jobs-api.ts`).
```ts
export async function applyAndExplain(jobId: string, email: string): Promise<string> {
  try {
    const { id } = await apply(jobId, email);
    return `Applied (${id})`;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return "Sign in to apply";
    if (e instanceof ApiError && e.status === 409) return "You already applied";
    if (e instanceof ApiError && e.status === 422) return "Fix the highlighted fields";
    if (e instanceof ApiError && e.status === 429) return `Too many tries, wait ${e.retryAfter ?? "a bit"}s`;
    if (e instanceof DOMException && e.name === "TimeoutError") return "The server is slow, try again";
    if (e instanceof TypeError) return "Network or CORS error (see the console)"; // fetch itself rejected
    throw e;
  }
}
```

### 4. Redirects: keep or change the method?

| Code | Permanent? | Method on the follow-up |
|---|---|---|
| `301 Moved Permanently` | yes | may change `POST` to `GET` |
| `302 Found` | no | may change `POST` to `GET` |
| `303 See Other` | no | always `GET` (classic "after POST, show this page") |
| `307 Temporary Redirect` | no | **must not** change |
| `308 Permanent Redirect` | yes | **must not** change |
[^1][^5]

> [!tip] Moving an API route
> Use `308` when `POST /apply` moves to `POST /applications` for good. A `301` lets clients turn the `POST` into a `GET`, and the application is lost.

### 5. Server errors
`500` is the generic "something broke". `502`/`504` mean a gateway got a bad response or none in time. `503` means temporarily unavailable, ideally with `Retry-After`, and MDN says such responses should usually not be cached.[^1]

## Gotchas

> [!warning] `fetch` does not throw on 404 or 500
> The promise resolves with `ok: false`. You must check `res.ok` yourself.[^4] Real Chrome 158 result for `GET /jobs/nope`: `{ status: 404, ok: false }`.

> [!warning] `422` means "don't retry unchanged"
> MDN: clients that get a 422 "should expect that repeating the request without modification will fail with the same error."[^3] Only `429`, `503` and network errors are worth an automatic retry.

## Check yourself

> [!question]- Signed-in candidate opens the employer dashboard. 401 or 403?
> `403`. The server knows who they are; they just aren't allowed. `401` is for "no or invalid credentials".

> [!question]- The email field is missing in an otherwise valid JSON body. 400 or 422?
> `422`: the syntax is fine, the content fails validation. `400` is for a body that can't even be parsed.

> [!question]- Which header should go with a `201` and with a `429`?
> `Location` (where the new resource lives) and `Retry-After` (how long to wait).

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1, TypeScript 7.0.2)
> `applyAndExplain` type-checks under `tsc --strict` and returned "Applied (a1)", "You already applied" and "Fix the highlighted fields" against a local API returning `201`, `409` and `422`. A `429` with `Retry-After: 30` reached the wrapper as `retryAfter: "30"` only once the API sent `Access-Control-Expose-Headers` (see [[Web Platform CORS and Preflight]]).

## Related

[[Web Platform HTTP Methods]] · [[Web Platform HTTP Headers]] · [[Web Platform Fetch API]] · [[_Auth Concepts|Auth Concepts]] · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 web-platform docs]]: HTTP response status codes (all classes)
[^2]: [[src 2026-11-29 web-platform docs]]: Fetch spec (ok status, null body status)
[^3]: [[src 2026-11-29 web-platform docs]]: status/401, status/403, status/409, status/422, status/429
[^4]: [[src 2026-11-29 web-platform docs]]: Window: fetch() method
[^5]: [[src 2026-11-29 web-platform docs]]: methods/query (Redirection: "Historically, clients following a 301 or 302 redirect have been allowed to change a POST request into a GET request.")

> [!lesson-nav] Web Platform · 3 of 10
> [[Web Platform HTTP Methods|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform HTTP Headers|Next → HTTP Headers]]
