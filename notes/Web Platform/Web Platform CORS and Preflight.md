---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-platform docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [CORS, preflight, OPTIONS preflight, Access-Control-Allow-Origin, same-origin policy, simple request]
tags: [web, http, security]
---

# Web Platform CORS and Preflight

> [!abstract] In one breath
> Browsers block a page from **reading** responses from another origin. **CORS** (Cross-Origin Resource Sharing) is the server's opt-in: response headers that say "this origin may read me". For riskier requests the browser first asks permission with an `OPTIONS` **preflight**.

## The story

The job board's page is on `https://jobboard.example` and its API on `https://api.jobboard.example`: different hosts, so different origins.
The first deploy shows `Access to fetch … has been blocked by CORS policy` in the console, while the same call works in `curl`.
`curl` doesn't enforce CORS; browsers do. The API has to say which origins may read it, which methods and headers they may use, and whether cookies are allowed.

## The picture

```mermaid
sequenceDiagram
  participant P as Page (jobboard.example)
  participant B as Browser
  participant API as api.jobboard.example
  P->>B: fetch POST /applications<br/>Content-Type: application/json
  Note over B: not a "simple" request → preflight first
  B->>API: OPTIONS /applications<br/>Origin, Access-Control-Request-Method: POST,<br/>Access-Control-Request-Headers: content-type
  API-->>B: 204 + Allow-Origin, Allow-Methods,<br/>Allow-Headers, Allow-Credentials, Max-Age
  B->>API: POST /applications (+ Origin, + cookies)
  API-->>B: 201 + Access-Control-Allow-Origin + Allow-Credentials
  B-->>P: Response is readable
  Note over B: within Max-Age, the next POST skips the OPTIONS
```
*A preflight is the browser asking first. The real request is sent only if the answer allows it.*[^1]

## How it works

### 1. Simple vs preflighted
A request skips the preflight only if **all** of these hold. The Fetch spec dropped the name "simple request", but MDN still uses it.[^1]
- The method is `GET`, `HEAD` or `POST`.
- The only hand-set headers are CORS-safelisted (`Accept`, `Accept-Language`, `Content-Language`, `Content-Type`, `Range`), each value 128 bytes or less.[^2]
- `Content-Type`, if set, is `application/x-www-form-urlencoded`, `multipart/form-data` or `text/plain`.
- There's no `ReadableStream` body.

```mermaid
flowchart TD
  M{"GET, HEAD or POST?"} -->|no: PUT, DELETE, PATCH…| PF["Preflight (OPTIONS)"]
  M -->|yes| H{"Only safelisted headers?"}
  H -->|"no: Authorization, X-Anything"| PF
  H -->|yes| CT{"Content-Type form / multipart / text/plain?"}
  CT -->|"no: application/json"| PF
  CT -->|yes| S["Sent directly<br/>response still needs Allow-Origin"]
```
*In practice almost every JSON API call is preflighted: `application/json` alone triggers it.*[^1]

**In the job board:**
| Call | Preflight? | Why |
|---|---|---|
| `GET /jobs?tag=react` | no | safe method, no custom headers |
| `POST /applications` with JSON | **yes** | `Content-Type: application/json` |
| `PUT /me/saved-jobs/j1` | **yes** | `PUT` isn't a simple method |
| any call with `Authorization: Bearer …` | **yes** | `Authorization` isn't safelisted |

### 2. The response headers

| Header | Where | Meaning |
|---|---|---|
| `Access-Control-Allow-Origin` | every CORS response | the one origin allowed to read, or `*` |
| `Access-Control-Allow-Credentials: true` | preflight + real response | cookies may be sent and the response read |
| `Access-Control-Allow-Methods` | preflight | methods allowed for the real request |
| `Access-Control-Allow-Headers` | preflight | request headers allowed |
| `Access-Control-Max-Age` | preflight | seconds to cache this answer (default 5) |
| `Access-Control-Expose-Headers` | real response | extra response headers JS may read |
| `Vary: Origin` | real response | the answer depends on `Origin`, so caches must key on it |
[^1][^3]

**Pattern:** answer the preflight, then decorate every response.
```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://jobboard.example
Access-Control-Allow-Credentials: true
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type
Access-Control-Max-Age: 7200
Vary: Origin
```

**In the job board** (`apps/api/src/cors.ts`, written against the standard `Request`/`Response`, so it fits [[_Hono|Hono]] or any Fetch-style server):
```ts
const ALLOWED = new Set(["https://jobboard.example", "http://localhost:3000"]); // exact origins, no wildcard

export function withCors(req: Request, res: Response): Response {
  const origin = req.headers.get("Origin");
  const headers = new Headers(res.headers);
  headers.append("Vary", "Origin");                      // the answer depends on Origin: tell caches
  if (origin && ALLOWED.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);  // echo the one allowed origin
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Expose-Headers", "Location, Retry-After"); // let JS read these
  }
  return new Response(res.body, { status: res.status, headers });
}
```

> [!example]- `apps/api/src/cors.ts`: the full file, with the preflight handler
> ```ts
> const ALLOWED = new Set(["https://jobboard.example", "http://localhost:3000"]); // exact origins, no wildcard
>
> export function preflight(req: Request): Response {
>   const origin = req.headers.get("Origin");
>   if (!origin || !ALLOWED.has(origin)) return new Response(null, { status: 403 });
>   return new Response(null, {
>     status: 204,
>     headers: {
>       "Access-Control-Allow-Origin": origin,               // echo the one allowed origin
>       "Access-Control-Allow-Credentials": "true",          // the browser will send cookies
>       "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE",
>       "Access-Control-Allow-Headers": "Content-Type",      // what Access-Control-Request-Headers asked for
>       "Access-Control-Max-Age": "7200",                    // cache this answer (browsers cap it)
>       Vary: "Origin",
>     },
>   });
> }
>
> export function withCors(req: Request, res: Response): Response {
>   const origin = req.headers.get("Origin");
>   const headers = new Headers(res.headers);
>   headers.append("Vary", "Origin");                      // the answer depends on Origin: tell caches
>   if (origin && ALLOWED.has(origin)) {
>     headers.set("Access-Control-Allow-Origin", origin);
>     headers.set("Access-Control-Allow-Credentials", "true");
>     headers.set("Access-Control-Expose-Headers", "Location, Retry-After"); // let JS read these
>   }
>   return new Response(res.body, { status: res.status, headers });
> }
>
> // Session cookie for the API host: Lax works because web and api are the SAME SITE
> export function sessionCookie(id: string): string {
>   return [
>     `__Host-session=${id}`,   // __Host-: Secure, Path=/, no Domain, or the browser rejects it
>     "Path=/",
>     "Secure",                 // HTTPS only
>     "HttpOnly",               // invisible to document.cookie, so XSS can't read it
>     "SameSite=Lax",           // not sent on cross-site fetches or cross-site POSTs
>     "Max-Age=604800",         // 7 days, in seconds; wins over Expires
>   ].join("; ");
> }
> ```

**Why an allowlist and not echoing any `Origin`:** echoing every origin with credentials lets *any* site read signed-in users' data. The allowlist is the security decision. `*` lost because it's forbidden with credentials.

### 3. Credentials change the rules
With `credentials: "include"`:
- `Access-Control-Allow-Origin`, `-Headers`, `-Methods` and `-Expose-Headers` **must not** be `*`. They must be explicit.[^1]
- The response must carry `Access-Control-Allow-Credentials: true`, or the browser hides it.[^1]
- The preflight itself **never** carries cookies, so don't put auth checks on `OPTIONS`.[^1][^4]
- Third-party cookie policies still apply on top.[^1]

### 4. When `*` is fine
The Fetch spec says `Access-Control-Allow-Origin: *` is safe for anything a random device could already fetch with `curl` or `wget`: public data not protected by a firewall or IP allowlist.[^4]
**In the job board:** a public `GET /jobs` feed for partners could use `*` with no credentials. The signed-in API can't.

### 5. Preflight caching
`Access-Control-Max-Age` caps differ by browser: Firefox 24 hours (86400 s), Chromium 2 hours (7200 s) since v76. The default is 5 seconds.[^3]
The job board sends `7200`: Chromium caps anything higher at that value anyway, and a 2-hour-old preflight answer is short enough to roll out a CORS change.

## Gotchas

> [!warning] CORS doesn't stop the request reaching your server
> A simple `GET` or form-style `POST` is **sent**. Only the response is hidden from JS. Defend state-changing routes against CSRF with `SameSite` cookies and server checks (see [[Web Platform Cookies]]).

> [!warning] JS can't see why CORS failed
> "specifics about the error are not available to JavaScript": `fetch` rejects with a plain `TypeError`. Read the browser console, and check whether the `OPTIONS` reached the server.[^1]

> [!warning] Forgetting `Vary: Origin`
> If the API sends `Access-Control-Allow-Origin` only to some requests and omits `Vary: Origin`, a cache can serve a response without the header to a CORS request, and the browser blocks it.[^4]

> [!warning] Redirects after a preflight
> Some browsers still refuse to follow a redirect on a preflighted request. Call the final URL directly (no trailing-slash redirects on the API).[^1]

## Check yourself

> [!question]- Why does `POST /applications` with a JSON body trigger a preflight, but a plain HTML form post doesn't?
> `application/json` isn't one of the three simple content types. Forms could always post cross-origin, so they stay "simple".

> [!question]- The API answers `Access-Control-Allow-Origin: *` and the page uses `credentials: "include"`. What happens?
> The browser blocks the response. Credentialed requests need the exact origin and `Access-Control-Allow-Credentials: true`.

> [!question]- Does CORS protect `POST /applications` from a malicious site?
> Not by itself: the browser may still send the request. CSRF protection comes from `SameSite` cookies and server-side checks.

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1, TypeScript 7.0.2, Node 24.22.3)
> `cors.ts` passes `tsc --strict` and a Node test: the preflight answered `204` with the echoed origin, rejected `https://evil.example` with `403`, and `withCors` produced `Vary: Accept-Encoding, Origin`. In Chrome against a local API on another port: `GET /jobs` went with no preflight; `POST` JSON sent `OPTIONS` with `Access-Control-Request-Method: POST` and `Access-Control-Request-Headers: content-type`, and with `Max-Age: 600` the second `POST` skipped it; an `OPTIONS` without CORS headers made `fetch` reject with `TypeError: Failed to fetch` and the `POST` was never sent; `Allow-Origin: *` plus `credentials: "include"` was blocked while the same call without credentials returned `200`; a route without CORS headers was still logged by the server.

## Related

[[Web Platform Fetch API]] · [[Web Platform Cookies]] · [[Web Platform HTTP Headers]] · [[Web Platform Overview]] · [[_Hono|Hono]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 web-platform docs]]: CORS guide (Functional overview, Simple requests, Preflighted requests, Requests with credentials, response headers)
[^2]: [[src 2026-11-29 web-platform docs]]: Fetch spec (CORS-safelisted request-header: 128-byte limit), glossary/cors-safelisted_request_header
[^3]: [[src 2026-11-29 web-platform docs]]: Access-Control-Max-Age, Access-Control-Expose-Headers
[^4]: [[src 2026-11-29 web-platform docs]]: Fetch spec (CORS protocol and credentials, Basic safe CORS protocol setup, CORS protocol and HTTP caches)

> [!lesson-nav] Web Platform · 7 of 10
> [[Web Platform Cookies|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform Web Storage|Next → Web Storage]]
