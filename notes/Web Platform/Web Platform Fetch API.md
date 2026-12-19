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
aliases: [fetch, fetch(), Response.ok, AbortSignal.timeout, fetch credentials]
tags: [web, http, javascript]
---

# Web Platform Fetch API

> [!abstract] In one breath
> `fetch(url, options)` sends an HTTP request and resolves with a `Response` as soon as the headers arrive. It **rejects only when the request itself fails** (network, CORS, abort), never on 404 or 500, so every call needs an `ok` check, and the body can be read only once.

## The story

The job board's search page needs jobs from `https://api.jobboard.example`. The first version is one line, `await (await fetch(url)).json()`.
Then it shows a blank list on a 404, crashes on an HTML error page, hangs forever on a slow server, and never sends the session cookie.
This note builds the one wrapper, `api()`, that every job board call goes through.

## The picture

```mermaid
sequenceDiagram
  participant UI as Search page
  participant F as fetch()
  participant API as api.jobboard.example
  UI->>F: fetch("/jobs?tag=react", options)
  F->>API: GET /jobs?tag=react (+ Origin, + cookies if allowed)
  alt network down / CORS refused / aborted
    F-->>UI: promise REJECTS (TypeError / AbortError / TimeoutError)
  else any HTTP status, even 404 or 500
    API-->>F: status + headers
    F-->>UI: promise RESOLVES with Response (ok = 200–299)
    UI->>F: await res.json()
    API-->>F: body streams in
    F-->>UI: parsed data (body now used up)
  end
```
*Two awaits, two different failures: the request can fail, and separately the status can be bad.*[^1]

## How it works

### 1. The basic call, with the `ok` check
**Pattern** (straight from MDN):
```ts
const response = await fetch(url);
if (!response.ok) {                                  // 404, 500… do NOT reject
  throw new Error(`Response status: ${response.status}`);
}
const result = await response.json();               // reading the body is a second await
```
[^1]

**In the job board:**
```ts
const res = await fetch("https://api.jobboard.example/jobs/nope");
res.ok;      // false: no exception was thrown
res.status;  // 404
await res.json();  // { error: "job_not_found" }: error bodies are readable too
```

### 2. Sending data
Set `method`, `headers` and `body`. A body can be a string, `FormData`, `URLSearchParams`, `Blob`, `ArrayBuffer`, a typed array or a stream.[^2]

```ts
await fetch("https://api.jobboard.example/applications", {
  method: "POST",
  headers: { "Content-Type": "application/json" },   // otherwise it goes as text/plain
  body: JSON.stringify({ jobId: "j1", email: "ada@example.com" }),
});
```
Query strings come from `URLSearchParams`, because `GET` has no body (see [[Web Platform HTTP Methods]]).

### 3. Read the body once
Bodies are streams: once read, they're gone. Use `res.clone()` before the first read if you need two copies.[^2]
```ts
const res = await fetch(url);
await res.json();
await res.json();  // TypeError: Failed to execute 'json' on 'Response': body stream already read
```

### 4. Credentials and mode
| Option | Values | Default | For the job board |
|---|---|---|---|
| `credentials` | `omit`, `same-origin`, `include` | `same-origin` | `include`: the API is another origin and needs the session cookie |
| `mode` | `cors`, `same-origin`, `no-cors` | `cors` | leave it; `no-cors` gives an unreadable *opaque* response |
[^2]

Credentials are cookies, TLS client certificates and the `Authorization` header.[^2]
Even with `include`, a `SameSite=Strict` or `Lax` cookie isn't sent **cross-site**. The API must also answer with `Access-Control-Allow-Credentials: true` and an exact origin.[^2] Details in [[Web Platform Cookies]] and [[Web Platform CORS and Preflight]].

### 5. Cancel and time out
`fetch` has no timeout option. Pass a `signal` instead.[^3]
```ts
await fetch(url, { signal: AbortSignal.timeout(5000) });  // rejects with name "TimeoutError"

const c = new AbortController();
fetch(url, { signal: c.signal });
c.abort();                                                // rejects with name "AbortError"

AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);   // whichever fires first
```

### 6. Errors you can tell apart
| What failed | How it shows up |
|---|---|
| network down, DNS, CORS refused | promise rejects with `TypeError` ("Failed to fetch" in Chrome) |
| `AbortSignal.timeout` fired | rejects, `err.name === "TimeoutError"` |
| `controller.abort()` | rejects, `err.name === "AbortError"` |
| server answered 4xx/5xx | resolves, `res.ok === false` |
| body isn't JSON | `res.json()` rejects with `SyntaxError` |
[^3][^4]

## Real implementation

The wrapper the job board uses. It sets `Accept`, encodes JSON, sends cookies, adds a timeout, throws a typed error on non-2xx, and skips the body on `204`.

> [!example]- `apps/web/src/lib/api-client.ts`: the one fetch wrapper
> ```ts
> export const API_URL = "https://api.jobboard.example";
>
> export class ApiError extends Error {
>   readonly status: number;             // the HTTP status, e.g. 409
>   readonly body: unknown;              // the parsed error body, if any
>   readonly retryAfter: string | null;  // only readable if the API exposes it
>   constructor(status: number, body: unknown, retryAfter: string | null) {
>     super(`API responded ${status}`);
>     this.name = "ApiError";
>     this.status = status;
>     this.body = body;
>     this.retryAfter = retryAfter;
>   }
> }
>
> type ApiInit = Omit<RequestInit, "body"> & { json?: unknown; timeoutMs?: number };
>
> export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
>   const { json, timeoutMs = 10_000, headers, signal, ...rest } = init;
>   const timeout = AbortSignal.timeout(timeoutMs);           // rejects with TimeoutError when slow
>   const h = new Headers(headers);
>   h.set("Accept", "application/json");                      // ask for JSON back
>   if (json !== undefined) h.set("Content-Type", "application/json"); // describe what we send
>
>   const res = await fetch(`${API_URL}${path}`, {
>     ...rest,
>     headers: h,
>     body: json === undefined ? undefined : JSON.stringify(json),
>     credentials: "include",                       // send the session cookie cross-origin
>     signal: signal ? AbortSignal.any([signal, timeout]) : timeout, // caller's cancel OR the timeout
>   });
>
>   // fetch only rejects on network/CORS failure; 4xx/5xx arrive here as normal responses
>   if (!res.ok) {
>     const isJson = res.headers.get("Content-Type")?.includes("application/json");
>     const body = isJson ? await res.json() : await res.text();
>     throw new ApiError(res.status, body, res.headers.get("Retry-After"));
>   }
>   if (res.status === 204) return undefined as T;  // No Content: there is no body to parse
>   return (await res.json()) as T;
> }
> ```

**Why it lives in `apps/web/src/lib/`:** every feature imports it, so the cookie, timeout and error rules are written once. Its callers are in `apps/web/src/features/jobs/jobs-api.ts` (see [[Web Platform HTTP Methods]]).

> [!tip] Validate what comes back
> `as T` is a promise to the compiler, not a check. Parse responses with a [[_Zod|Zod]] schema from `packages/validators` when the API isn't fully trusted. A data-fetching library like [[_TanStack Query|TanStack Query]] would call `api()` and add caching and retries on top.

## Use it when / skip it when

| Use a fetch wrapper when | Skip it when |
|---|---|
| many calls share a base URL, auth and error rules | a one-off script calls one URL |
| you need typed errors the UI can switch on | a library already wraps fetch for you |

## Gotchas

> [!warning] A CORS failure looks like a network failure
> Both reject with the same `TypeError`, and JS gets no detail. The reason is only in the browser console.[^5]

> [!warning] Don't call `res.json()` on a `204`
> There's no body. The wrapper returns early for that reason.

> [!warning] An HTML error page breaks `res.json()`
> A proxy's 502 page is HTML. Real Chrome error: `SyntaxError: Unexpected token '<', "<!doctype "... is not valid JSON`. Check `Content-Type` before parsing, as the wrapper does.

## Check yourself

> [!question]- `fetch` resolved. Does that mean the request succeeded?
> No. It means a response arrived. Check `res.ok` (status 200–299).

> [!question]- The API is on another origin and needs the session cookie. What option?
> `credentials: "include"`, and the API must allow it with `Access-Control-Allow-Credentials: true` and an exact `Access-Control-Allow-Origin`.

> [!question]- How do you give `fetch` a 5-second limit?
> `signal: AbortSignal.timeout(5000)`. It rejects with a `TimeoutError`.

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1, TypeScript 7.0.2, Node 24.22.3)
> `api-client.ts` passes `tsc --strict` (DOM lib). Its type-stripped build ran in Chrome against a local API: `404` threw `ApiError` with the body, `429` exposed `retryAfter: "30"`, a 300 ms `timeoutMs` on a 3 s route rejected with `TimeoutError`, a caller's `abort()` rejected with `AbortError`, and a no-CORS route rejected with `TypeError: Failed to fetch`. The error strings in this note are real Chrome output. In Node 24, a refused connection rejected with `TypeError: fetch failed`.

## Related

[[Web Platform HTTP Status Codes]] · [[Web Platform HTTP Headers]] · [[Web Platform CORS and Preflight]] · [[Web Platform Cookies]] · [[_TanStack Query|TanStack Query]] · [[_TypeScript|TypeScript]]

[^1]: [[src 2026-11-29 web-platform docs]]: Using the Fetch API (intro, Handling the response), Window: fetch() method
[^2]: [[src 2026-11-29 web-platform docs]]: Using the Fetch API (Setting a body, Making cross-origin requests, Including credentials, Locked and disturbed streams)
[^3]: [[src 2026-11-29 web-platform docs]]: Using the Fetch API (Canceling a request), AbortSignal.timeout()
[^4]: [[src 2026-11-29 web-platform docs]]: Window: fetch() method (Exceptions)
[^5]: [[src 2026-11-29 web-platform docs]]: CORS guide (Functional overview)

> [!lesson-nav] Web Platform · 5 of 10
> [[Web Platform HTTP Headers|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform Cookies|Next → Cookies]]
