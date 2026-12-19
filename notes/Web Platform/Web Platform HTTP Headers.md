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
aliases: [HTTP headers, Content-Type, forbidden headers, HTTP message anatomy]
tags: [web, http]
---

# Web Platform HTTP Headers

> [!abstract] In one breath
> Headers are the `Name: value` lines that carry a message's metadata: the body's type, what the client accepts, cookies, caching rules, CORS permissions. Some are set only by the browser, and JavaScript can read only some of a cross-origin response's headers.

## The story

The job board's apply call works in Postman but not in the browser. Then it works, but `res.headers.get("Location")` is `null` even though the Network tab clearly shows the header.
Both are header rules: which ones a script may **set**, and which ones it may **read**.

## The picture

```mermaid
flowchart TB
  subgraph req["Request"]
    R1["Start line: POST /applications HTTP/1.1"]
    R2["Headers: Host, Content-Type, Accept, Origin, Cookie"]
    R3["(empty line)"]
    R4["Body: JSON application"]
    R1 --> R2 --> R3 --> R4
  end
  subgraph res["Response"]
    S1["Status line: HTTP/1.1 201 Created"]
    S2["Headers: Content-Type, Location, Access-Control-*"]
    S3["(empty line)"]
    S4["Body: {id}"]
    S1 --> S2 --> S3 --> S4
  end
  req -- "network" --> res
```
*Both messages share one shape: start line, headers, a blank line, then an optional body.*[^1]

## How it works

### 1. Syntax
A header is a case-insensitive name, a colon, then the value. HTTP/2 sends names in lowercase, which is why DevTools shows `content-type`.[^2]
The `X-` prefix for custom headers was deprecated in 2012 (RFC 6648), so name new ones plainly.[^2]

**Pattern:**
```http
POST /applications HTTP/1.1
Host: api.jobboard.example
Content-Type: application/json      # what I'm sending
Accept: application/json            # what I want back
Content-Length: 44

{"jobId":"j1","email":"ada@example.com"}
```

**In the job board:** the API's reply.
```http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /applications/a1                         # where the new resource lives
Access-Control-Allow-Origin: https://jobboard.example
Access-Control-Expose-Headers: Location, Retry-After
Vary: Origin

{"id":"a1"}
```

### 2. The headers that matter for the job board

| Header | Direction | Job | Learn more |
|---|---|---|---|
| `Content-Type` | both | media type of the body (`application/json`) | here |
| `Accept` | request | media types the client wants back | here |
| `Authorization` | request | credentials, e.g. `Bearer …` | [[_Auth Concepts\|Auth Concepts]] |
| `Cookie` / `Set-Cookie` | request / response | send / set cookies | [[Web Platform Cookies]] |
| `Location` | response | redirect target, or URL of a created resource | [[Web Platform HTTP Status Codes]] |
| `Retry-After` | response | how long to wait (`429`, `503`) | [[Web Platform HTTP Status Codes]] |
| `Cache-Control`, `ETag`, `If-None-Match` | both | caching and revalidation | [[_Caching\|Caching]] |
| `Vary` | response | which request headers change the response (caches key on them) | [[Web Platform CORS and Preflight]] |
| `Origin` | request | where a fetch comes from (set by the browser) | [[Web Platform CORS and Preflight]] |
| `Allow` | response | methods a resource supports (with `405`) | [[Web Platform HTTP Methods]] |
[^2]

### 3. Setting headers from JavaScript
Pass an object or a `Headers` instance. `Headers` lowercases names and trims values.[^3]

```ts
const h = new Headers({ "Content-TYPE": "application/json" });
[...h.keys()];            // ["content-type"]: names are normalised
h.get("content-type");    // "application/json": lookup ignores case
```

### 4. Headers a script may not set
**Forbidden request headers** belong to the browser: `Cookie`, `Host`, `Origin`, `Referer`, `Content-Length`, `Connection` and others, plus any name starting with `Sec-` or `Proxy-`.[^4]
When you build a `Request`, the browser quietly drops them.

```ts
const req = new Request("https://api.jobboard.example/jobs", {
  headers: { Cookie: "x=1", "X-Trace": "1" },  // trying to forge a cookie
});
[...req.headers.keys()];   // ["x-trace"]: Cookie was silently removed
```

### 5. Headers a script may read
For a cross-origin (CORS) response, JavaScript sees only the **CORS-safelisted response headers**: `Cache-Control`, `Content-Language`, `Content-Length`, `Content-Type`, `Expires`, `Last-Modified`, `Pragma`. Everything else stays hidden unless the server lists it in `Access-Control-Expose-Headers`.[^5]
`Set-Cookie` is never readable from frontend code.[^6]

**In the job board:** without the expose header, `Location` is invisible.
```ts
const res = await fetch("https://api.jobboard.example/applications", { method: "POST", /* … */ });
res.status;                    // 201
res.headers.get("Location");   // null, unless the API sends Access-Control-Expose-Headers: Location
```

## Gotchas

> [!warning] "The header is in DevTools but `get()` returns null"
> DevTools shows the raw response. JS sees the filtered one. Add the header to `Access-Control-Expose-Headers` on the API.

> [!warning] A string body without `Content-Type` is sent as `text/plain`
> `fetch(url, { method: "POST", body: JSON.stringify(data) })` goes out as `text/plain;charset=UTF-8` (real Chrome 158 result). Many servers then refuse to parse it as JSON. Set `Content-Type: application/json` yourself.

> [!ai] Added context, not from a source: don't hand-set `Content-Type` for `FormData`
> With a `FormData` body (the job board's CV upload), let the browser write the header. In Chrome 158 the automatic value was `multipart/form-data; boundary=----WebKitFormBoundary…`, while a hand-written `multipart/form-data` arrived **without a boundary**, so the server can't split the parts.

## Check yourself

> [!question]- Can frontend code set `Origin` to pretend to be another site?
> No. `Origin` is a forbidden request header: the browser owns it and drops a script's value.

> [!question]- Your API returns `X-Total-Count` for pagination but the client reads `null`. Fix?
> Add `Access-Control-Expose-Headers: X-Total-Count` on the API. It isn't CORS-safelisted.

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1)
> In Chrome, `new Headers({"Content-TYPE": …})` gave `["content-type"]`. The exact `Request` snippet above kept only `["x-trace"]`. `res.headers.get("location")` on a cross-origin `201` was `null` without `Access-Control-Expose-Headers` and `"/applications/a1"` with it. `res.headers.get("set-cookie")` was `null`.

## Related

[[Web Platform Fetch API]] · [[Web Platform CORS and Preflight]] · [[Web Platform Cookies]] · [[_Caching|Caching]]

[^1]: [[src 2026-11-29 web-platform docs]]: HTTP messages (Anatomy of an HTTP message)
[^2]: [[src 2026-11-29 web-platform docs]]: HTTP headers (intro and header list)
[^3]: [[src 2026-11-29 web-platform docs]]: Using the Fetch API (Setting headers)
[^4]: [[src 2026-11-29 web-platform docs]]: Fetch spec (forbidden request-header), glossary/forbidden_request_header
[^5]: [[src 2026-11-29 web-platform docs]]: glossary/cors-safelisted_response_header
[^6]: [[src 2026-11-29 web-platform docs]]: Set-Cookie (warning box)

> [!lesson-nav] Web Platform · 4 of 10
> [[Web Platform HTTP Status Codes|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform Fetch API|Next → Fetch API]]
