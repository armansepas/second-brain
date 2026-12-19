---
type: scenario
status: draft
sources: ["[[src 2026-11-29 web-platform docs]]"]
topics: ["[[_Web Platform|Web Platform]]"]
uses: ["[[_Hono|Hono]]", "[[_Next.js|Next.js]]", "playwright (no topic yet)"]
level: mid
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Postman works but browser doesn't, cross-origin sign-in, credentialed CORS scenario, session cookie across subdomains]
tags: [scenario, web, cors, cookies, http]
---

# Web Platform Scenario - Sign-In Works in Postman but Not in the Browser

> [!abstract] In one breath
> The job board's page (`jobboard.example`) and API (`api.jobboard.example`) are different origins. Sign-in works in Postman, but in the browser the session never sticks. You read each symptom, then fix it on purpose: `credentials: "include"` on the client, credentialed CORS with an exact allowlist, an `HttpOnly` host-only session cookie, and an origin guard for state changes.
> It trains: [[Web Platform Fetch API|fetch credentials]], [[Web Platform CORS and Preflight|CORS and preflight]], [[Web Platform Cookies|cookie attributes]] and same-site vs same-origin.

## The situation

> [!quote] The ask
> "Our web app is on `https://jobboard.example` and the Hono API is on `https://api.jobboard.example`. In Postman, `POST /login` returns `204` with a `Set-Cookie`, and `GET /me` returns the user.
> In the browser, the console said 'blocked by CORS policy'. Someone added `Access-Control-Allow-Origin: *` and the error went away, but now login 'succeeds' and `/me` still returns `401`.
> Find out why and fix it properly. And tell us honestly: should we just put a token in `localStorage`?"

- **What exists today:** `apps/web` (Next.js) calls `apps/api` (Hono on Node) with plain `fetch`. The API sets a session cookie on login. The CORS config is `cors()` with its defaults.
- **What "done" means:**
  - in Chrome, sign in → `getMe()` returns the user → sign out → `getMe()` returns `null`;
  - the session cookie is invisible to page JavaScript (`document.cookie` is empty);
  - an origin we don't own can neither **read** `/me` nor **forge** a `POST`, even a sibling subdomain.
- **Constraints:** web and API deploy separately (the [[_Job Board|Job Board]] keeps them as two apps). The marketing blog runs on `blog.jobboard.example`, hosted by a CMS vendor.

## Questions to ask first

| Question | Why it matters | We assume |
|---|---|---|
| Are web and API on the **same site** (one registrable domain)? | `SameSite=Lax` cookies flow between same-site origins, but not cross-site[^6] | Yes: both under `jobboard.example` |
| Which browser origins must call the API? | That's the CORS allowlist, and it's a security decision | `https://jobboard.example` in prod, `http://localhost:3000` in dev |
| Do other subdomains exist that we don't fully control? | Same-site protection means trusting **every** subdomain[^7] | Yes: `blog.jobboard.example` |
| Must the API stay directly reachable (not only through the web server)? | Decides whether a same-origin proxy is an option | Yes: it scales and deploys on its own |

## The options

```mermaid
flowchart TD
  P["Session doesn't stick:<br/>web and API are different origins"] --> A["A · Same-origin proxy<br/>jobboard.example/api/* → API"]
  P --> B["B · Bearer token in localStorage<br/>+ Authorization header"]
  P --> C["C · Credentialed CORS<br/>+ HttpOnly cookie + origin guard"]
  P --> D["D · Make the error go away<br/>(*, reflect any Origin, no-cors)"]
  C --> W["✓ chosen"]
```
*Four ways out. A and C are both legitimate; B moves the problem; D is a security hole.*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| **A · Same-origin proxy** | The web host forwards `/api/*` to the API, so the browser only ever talks to one origin | No CORS, no preflights, a plain first-party cookie. [[_Auth Concepts\|Auth Concepts]] uses this layout ([[Auth Concepts Sessions and Cookies]]) | Every API call hops through the web tier, and the API must still speak CORS for any other browser origin | ✗ close second; ✓ if the API were on **another site** |
| **B · Token in `localStorage`** | Login returns a token; `api()` sends `Authorization: Bearer …` | No cookie rules; the same scheme works for native apps | Any injected script reads the token (OWASP: "Do not store session identifiers in local storage")[^9]; `Authorization` isn't safelisted, so every call is preflighted anyway[^4] | ✗ |
| **C · Credentialed CORS + cookie** | `credentials: "include"`, exact-origin CORS with `Allow-Credentials`, `HttpOnly` cookie, `Origin` check on writes | Keeps the session out of JS; API stays independent; uses the browser as designed | The API moves to a different site (then `Lax` cookies stop flowing, see "If they push further") | ✓ |
| **D · `*`, reflect any `Origin`, `mode: "no-cors"`** | Silence the console error | Nothing | `*` + cookies is blocked by the browser; reflecting any origin lets any site read signed-in data; `no-cors` gives an unreadable response | ✗ never |

**Why C:**
- The two hosts are **same-site**, so a `SameSite=Lax` cookie on the API host flows on our own `fetch` calls. All we're missing is the CORS + credentials handshake.[^5][^6]
- The API must stay directly reachable (constraint), which rules out making the proxy the only path.
- The session stays in an `HttpOnly` cookie, which answers the `localStorage` question: no.[^9]

> [!ai] About option A, not from a source
> A proxy is usually a rewrite rule in the web host (for example a Next.js rewrite, an nginx `location`, or a CDN route). It's a strong choice, and in an interview, saying "if the API were on another domain I'd proxy it" shows you know where C stops working.

## Thinking it through

First read the symptoms. Each one points at exactly one missing rule.

```mermaid
flowchart TD
  S0["Postman OK, browser fails"] --> Q1{"Console: 'blocked by CORS policy'?"}
  Q1 -->|"No 'Access-Control-Allow-Origin'"| F1["API sends no CORS headers<br/>→ add CORS for our origin"]
  Q1 -->|"no error, login 204, /me 401"| F2["fetch sent no credentials,<br/>so Set-Cookie was ignored<br/>→ credentials: 'include'"]
  Q1 -->|"'must not be the wildcard *'"| F3["credentials need an exact origin<br/>→ echo the allowed origin"]
  Q1 -->|"Allow-Credentials is '' … must be 'true'"| F4["→ Access-Control-Allow-Credentials: true"]
  F1 --> OK["login 204 → cookie stored → /me 200"]
  F2 --> OK
  F3 --> OK
  F4 --> OK
```
*The three console messages are real Chrome 158 output (see Verified). The "no error but 401" case is the sneaky one.*[^1][^2][^3]

1. **We notice** Postman works and the browser doesn't, **which means** the server is fine and the browser is enforcing a rule. Postman, like `curl`, doesn't enforce CORS ([[Web Platform Overview]]). **So we** debug in the browser's console and Network tab, not in Postman.
2. **We notice** that after `*`, login returns `204` but `/me` is `401`, **which means** the cookie was never stored. `fetch` defaults to `credentials: "same-origin"`, and on a CORS request "browsers will ignore `Set-Cookie` headers … unless the request includes credentials".[^1][^2] **So** `api()` sends `credentials: "include"`.
3. **If we** keep `*` and add `include`, **it breaks**: credentialed requests need an explicit origin and `Access-Control-Allow-Credentials: true`.[^3] **So** CORS echoes only origins from an exact allowlist.
4. **We notice** `POST /login` with JSON is preflighted, and "CORS-preflight requests must never include credentials".[^3][^4] **So** CORS runs **before** any auth middleware, and `OPTIONS` never needs a session.
5. **We notice** web and API are the same site, **which means** `SameSite=Lax` still flows, and the cookie can stay host-only on `api.jobboard.example` (no `Domain`).[^5][^6] **So** we use `__Host-session` with `Secure`, `HttpOnly`, `SameSite=Lax`.
6. **If we** "allowed every origin to be safe", **then** `blog.jobboard.example` (same site, so it gets the `Lax` cookie) could read `/me`. **So** the allowlist is exact, and it lives in one file.
7. **We notice** CORS only hides responses: a plain form `POST` from the blog is still **sent**, with the cookie.[^7] **So** an origin guard rejects state-changing requests whose `Origin` isn't ours (`403`) or that aren't JSON (`415`), since forms can only send the three "simple" content types.[^4][^8]
8. **We notice** our own page's requests arrive with `Sec-Fetch-Site: same-site`, not `same-origin` (observed). **So** the "same-origin only" Fetch Metadata rule from [[Auth Concepts CSRF and SameSite]] would block our own app here. The exact `Origin` check is the right tool for a split-origin setup.

## The plan

```mermaid
flowchart TB
  S1["1 · client sends<br/>credentials"] --> S2["2 · one origin list"] --> S3["3 · credentialed CORS"]
  S3 --> S4["4 · session cookie"] --> S5["5 · origin guard"] --> S6["6 · wire + prove in Chrome"]
```
*Client first (it's one line and unlocks the cookie), then the API's rules in the order a request meets them.*

**Where the code goes:**

```text
apps/
├─ web/src/
│  ├─ lib/api-client.ts            # the one fetch wrapper: credentials: "include"
│  └─ features/auth/auth-api.ts    # login, logout, getMe
└─ api/src/
   ├─ origins.ts                   # ALLOWED_ORIGINS: read by CORS AND the guard
   ├─ session.ts                   # session store + Set-Cookie strings
   ├─ middleware/
   │  ├─ cors.ts                   # credentialed CORS config
   │  └─ origin-guard.ts           # blocks writes from origins we don't own
   ├─ auth-routes.ts               # /login, /me, /logout, /applications
   ├─ app.ts                       # middleware order + routes
   └─ server.ts                    # starts Node
```

| File | Its job | Why it lives there |
|---|---|---|
| `apps/web/src/lib/api-client.ts` | sends every request with cookies, typed errors | one place for cross-origin rules ([[Web Platform Fetch API]]) |
| `apps/web/src/features/auth/auth-api.ts` | the auth calls the UI uses | feature code, next to its UI |
| `apps/api/src/origins.ts` | the allowlist, from an env var | two middlewares must agree; one list can't drift |
| `apps/api/src/session.ts` | creates sessions, builds cookie strings | cookie rules are auth, not CORS |
| `apps/api/src/middleware/cors.ts` | the CORS answer | cross-cutting, runs on every route |
| `apps/api/src/middleware/origin-guard.ts` | CSRF brake for writes | cross-cutting, runs after CORS |
| `apps/api/src/auth-routes.ts` | the handlers | business logic stays out of middleware |
| `apps/api/src/app.ts` | the middleware order | the order **is** the security model, so it's visible in one place |
| `apps/api/src/server.ts` | `serve()` on a port | keeps `app` importable by tests |

## Build it, step by step

### Step 1: send credentials · `apps/web/src/lib/api-client.ts`

**Why this step:** without it the browser neither sends the cookie nor **stores** the one the API sets.[^1][^2]

**Pattern**
```ts
await fetch(otherOriginUrl, { credentials: "include" }); // default is "same-origin": nothing cross-origin
```

**Here:** the wrapper from [[Web Platform Fetch API]] already has it. This is the line that was missing in the old code.
```ts
const res = await fetch(`${API_URL}${path}`, {
  ...rest,
  headers: h,
  body: json === undefined ? undefined : JSON.stringify(json),
  credentials: "include",          // send AND accept cookies on cross-origin calls
  signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
});
```
Its only other change: `API_URL` comes from `process.env.NEXT_PUBLIC_API_URL`, so dev can point at `http://localhost:4000`.

Then the auth calls (`apps/web/src/features/auth/auth-api.ts`):
```ts
// 204 + Set-Cookie: nothing to return, the browser keeps the cookie
export const login = (email: string, password: string) =>
  api<void>("/login", { method: "POST", json: { email, password } });

export const logout = () => api<void>("/logout", { method: "POST" });

// "Who am I?": null means signed out (401), anything else is a real error
export async function getMe(): Promise<Me | null> {
  try {
    return await api<Me>("/me");
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}
```

**Check:** on its own this turns the silent `401` into a loud console error ("must not be the wildcard `*`"). That's progress: the server now has to opt in.

### Step 2: one origin list · `apps/api/src/origins.ts`

**Why this step:** CORS and the guard ask the same question ("is this origin ours?"), so they read the same list.

```ts
// The ONE list of browser origins allowed to call the API with cookies.
export const ALLOWED_ORIGINS: readonly string[] = (process.env.WEB_ORIGINS ?? "https://jobboard.example")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean); // dev: WEB_ORIGINS=http://localhost:3000
```
An origin is scheme + host + port, so `http://localhost:3000` and `http://localhost:3001` are two entries.[^6]

### Step 3: credentialed CORS · `apps/api/src/middleware/cors.ts`

**Why this step:** the browser reads a credentialed response only if it names our exact origin and allows credentials.[^3]

**Pattern:** the preflight answer the browser needs ([[Web Platform CORS and Preflight]]).
```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://jobboard.example   # exact, never * with cookies
Access-Control-Allow-Credentials: true
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type
Access-Control-Max-Age: 7200
Vary: Origin
```

**Here:** Hono's built-in middleware, configured with what the lessons teach. Hono's default `origin` is `*`, which is exactly the team's bug.[^11]
```ts
import { cors } from "hono/cors";
import { ALLOWED_ORIGINS } from "../origins.ts";

export const corsMiddleware = cors({
  origin: [...ALLOWED_ORIGINS],              // echoed back only when the request's Origin is in the list
  credentials: true,                         // Access-Control-Allow-Credentials: true
  allowMethods: ["GET", "POST", "PUT", "DELETE"],
  allowHeaders: ["Content-Type"],            // explicit: left empty, Hono echoes whatever the browser asks for
  exposeHeaders: ["Location", "Retry-After"],// let api() read these on cross-origin responses
  maxAge: 7200,                              // Chromium caps preflight caching at 2 h anyway
});
```
`7200` because Chromium caps `Access-Control-Max-Age` at two hours and Firefox at 24.[^10]

**Check:** the real preflight answer from the running server:
```http
HTTP/1.1 204 No Content
access-control-allow-credentials: true
access-control-allow-headers: Content-Type
access-control-allow-methods: GET,POST,PUT,DELETE
access-control-allow-origin: http://localhost:3000
access-control-expose-headers: Location,Retry-After
access-control-max-age: 7200
vary: Origin, Access-Control-Request-Headers
```
From `https://blog.jobboard.example` the same preflight has **no** `Access-Control-Allow-Origin`, so the browser stops there.

### Step 4: the session cookie · `apps/api/src/session.ts`

**Why this step:** the cookie must reach only the API host, never JavaScript, and never cross-site requests.[^5]

**Pattern**
```http
Set-Cookie: __Host-session=<random>; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=604800
Set-Cookie: __Host-session=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0   # sign-out: same name + path
```

**Here**
```ts
export function sessionCookie(id: string): string {
  return [
    `${SESSION_COOKIE}=${id}`,   // "__Host-session": Secure, Path=/, no Domain, or the browser rejects it
    "Path=/",
    "Secure",                    // HTTPS only (localhost is exempt, so dev still works)
    "HttpOnly",                  // page JS can't read it: XSS can't steal it
    "SameSite=Lax",              // web and api are the SAME SITE, so Lax still flows on our fetches
    "Max-Age=604800",            // 7 days
  ].join("; ");
}
```
- **No `Domain`:** with `Domain=jobboard.example` the cookie would also go to `blog.jobboard.example`.[^5] `__Host-` makes the browser enforce that.
- **New id on every sign-in**, which prevents session fixation.[^13]

> [!example]- Full code: `apps/api/src/session.ts`
> ```ts
> import { randomBytes } from "node:crypto";
>
> export const SESSION_COOKIE = "__Host-session"; // __Host-: browser enforces Secure, Path=/, no Domain
>
> export type User = { id: string; email: string; role: "candidate" | "employer" | "admin" };
> const sessions = new Map<string, User>(); // in-memory for the scenario; a real API uses a DB or Redis
>
> export function createSession(user: User): string {
>   const id = randomBytes(32).toString("base64url"); // a fresh, unguessable id on every sign-in
>   sessions.set(id, user);
>   return id;
> }
>
> export function destroySession(id: string | null): void {
>   if (id) sessions.delete(id);
> }
>
> export function userFor(id: string | null): User | null {
>   return id ? sessions.get(id) ?? null : null;
> }
>
> // Set-Cookie value for the session: host-only on api.jobboard.example
> export function sessionCookie(id: string): string {
>   return [
>     `${SESSION_COOKIE}=${id}`,
>     "Path=/",
>     "Secure",          // HTTPS only (localhost is exempt, so dev still works)
>     "HttpOnly",        // page JS can't read it: XSS can't steal it
>     "SameSite=Lax",    // web and api are the SAME SITE, so Lax still flows on our fetches
>     "Max-Age=604800",  // 7 days
>   ].join("; ");
> }
>
> // Same name and path, Max-Age=0: the browser deletes it
> export const clearedSessionCookie = `${SESSION_COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`;
>
> // Read our cookie from the raw Cookie header ("a=1; __Host-session=xyz")
> export function readSessionId(cookieHeader: string | undefined): string | null {
>   for (const part of (cookieHeader ?? "").split(";")) {
>     const [name, ...rest] = part.trim().split("=");
>     if (name === SESSION_COOKIE) return rest.join("=") || null;
>   }
>   return null;
> }
> ```

### Step 5: the origin guard · `apps/api/src/middleware/origin-guard.ts`

**Why this step:** MDN's CSRF guide says a site that only writes through `fetch` can defend itself by making sure state-changing requests are never "simple". It also warns that CORS undoes this for every origin it allows with credentials.[^7] So we check both: the origin, and that the body is JSON.

**Pattern**
```ts
if (!SAFE.has(method) && !ALLOWED.includes(origin)) return 403;  // the browser sets Origin; JS can't forge it
if (!SAFE.has(method) && contentType && !isJson) return 415;     // forms can't send application/json
```

**Here**
```ts
import type { MiddlewareHandler } from "hono";
import { ALLOWED_ORIGINS } from "../origins.ts";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

export const originGuard: MiddlewareHandler = async (c, next) => {
  if (SAFE.has(c.req.method)) return next();             // reads must never change state anyway

  const origin = c.req.header("Origin");                  // browsers add it to cross-origin and to non-GET requests
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) {     // missing, "null", a sibling subdomain, evil.example
    return c.json({ error: "origin_not_allowed" }, 403);
  }

  const type = c.req.header("Content-Type");
  if (type && !type.startsWith("application/json")) {    // forms can only send the 3 "simple" types
    return c.json({ error: "json_only" }, 415);
  }
  return next();
};
```
- **Why a missing `Origin` is blocked:** browsers add `Origin` to every CORS request and to same-origin `POST`/`PUT`/`PATCH`/`DELETE`. Some form posts arrive with `Origin: null`.[^8] A write with no `Origin` isn't one of our pages, so we fail safe.
- **Status codes:** `403` because we know who's asking but refuse; `415 Unsupported Media Type` for a body format we don't accept.[^14]

### Step 6: wire it and prove it · `apps/api/src/app.ts`

**Why this step:** the middleware **order** is the fix. CORS has to answer the preflight before anything asks for a session.[^3][^11]

```ts
export const app = new Hono()
  .use("*", corsMiddleware) // FIRST: answers OPTIONS preflights before any auth runs
  .use("*", originGuard)    // then: block state changes from origins we don't own
  .route("/", authRoutes);
```

```mermaid
sequenceDiagram
  participant P as Page (jobboard.example)
  participant B as Browser
  participant API as api.jobboard.example
  P->>B: login() → fetch POST /login, JSON, credentials "include"
  B->>API: OPTIONS /login (Origin, no cookies)
  API-->>B: 204 + Allow-Origin: jobboard.example, Allow-Credentials: true
  B->>API: POST /login (Origin, JSON body)
  Note over API: originGuard: Origin allowed, JSON → next()
  API-->>B: 204 + Set-Cookie: __Host-session=… (HttpOnly)
  Note over B: stored, because the request had credentials
  P->>B: getMe() → fetch GET /me
  B->>API: GET /me + Cookie (same site, so Lax sends it, no preflight)
  API-->>B: 200 {id, email, role} + Allow-Origin + Allow-Credentials
  B-->>P: readable Response
```
*One preflight for the JSON `POST`, none for the `GET`, and the cookie appears only after a credentialed response.* This is the exact order the API logged in Chrome.[^3][^4]

> [!example]- Full code: `apps/api/src/auth-routes.ts`
> ```ts
> import { Hono } from "hono";
> import {
>   clearedSessionCookie, createSession, destroySession, readSessionId, sessionCookie, userFor, type User,
> } from "./session.ts";
>
> const ADA: User = { id: "u1", email: "ada@example.com", role: "candidate" };
>
> export const authRoutes = new Hono()
>   .post("/login", async (c) => {
>     const body = await c.req.json<{ email?: string; password?: string }>().catch(() => null);
>     if (!body) return c.json({ error: "bad_json" }, 400);
>     // Placeholder check: real hashing lives in Auth Concepts Password Hashing
>     if (body.email !== ADA.email || body.password !== "correct horse") {
>       return c.json({ error: "invalid_credentials" }, 401);
>     }
>     destroySession(readSessionId(c.req.header("Cookie"))); // drop any old session: no fixation
>     c.header("Set-Cookie", sessionCookie(createSession(ADA)));
>     return c.body(null, 204);                             // done; the cookie is the whole result
>   })
>   .get("/me", (c) => {
>     const user = userFor(readSessionId(c.req.header("Cookie")));
>     return user ? c.json(user) : c.json({ error: "not_signed_in" }, 401);
>   })
>   .post("/logout", (c) => {
>     destroySession(readSessionId(c.req.header("Cookie")));
>     c.header("Set-Cookie", clearedSessionCookie);         // Max-Age=0 deletes it in the browser
>     return c.body(null, 204);
>   })
>   .post("/applications", async (c) => {
>     const user = userFor(readSessionId(c.req.header("Cookie")));
>     if (!user) return c.json({ error: "not_signed_in" }, 401);
>     c.header("Location", "/applications/a1");
>     return c.json({ id: "a1", by: user.email }, 201);
>   });
> ```
> The password check is a placeholder. Real hashing is in [[Auth Concepts Password Hashing]].

> [!example]- Full code: `apps/api/src/server.ts` and `apps/api/src/app.ts`
> ```ts
> // apps/api/src/server.ts: Node entry point (Node 24 runs the .ts directly)
> import { serve } from "@hono/node-server";
> import { app } from "./app.ts";
>
> serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 4000) }, (info) => {
>   console.log(`api listening on http://localhost:${info.port}`);
> });
> ```
> ```ts
> // apps/api/src/app.ts: the order of middleware is the security model
> import { Hono } from "hono";
> import { authRoutes } from "./auth-routes.ts";
> import { corsMiddleware } from "./middleware/cors.ts";
> import { originGuard } from "./middleware/origin-guard.ts";
>
> export const app = new Hono()
>   .use("*", corsMiddleware) // FIRST: answers OPTIONS preflights before any auth runs
>   .use("*", originGuard)    // then: block state changes from origins we don't own
>   .route("/", authRoutes);
> ```
> `serve({ fetch, port })` is the `@hono/node-server` adapter's API.[^12]

**Check:** in Chrome (real results, see Verified):

| Test | Result |
|---|---|
| `getMe()` before sign-in | `null` (API `401`) |
| `login()` then `getMe()` | `{ id: "u1", email: "ada@example.com", role: "candidate" }` |
| `document.cookie` after sign-in | `""`: the cookie is `HttpOnly` |
| wrong password | `ApiError` with `status: 401`, body `{ error: "invalid_credentials" }` |
| sibling origin (stand-in for `blog.`) `fetch("/me", { credentials: "include" })` | `TypeError: Failed to fetch`. The server **did** get the cookie and answered `200`; the browser hid it |
| sibling origin form `POST /applications` | `403 {"error":"origin_not_allowed"}` |
| `logout()` then `getMe()` | `null`, and the cookie is gone from the jar |

## Bad practices

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| `Access-Control-Allow-Origin: *` to silence the console | Without credentials the session cookie is never stored; with them the browser blocks the response[^2][^3] | Exact origins + `Allow-Credentials: true` |
| Reflect whatever `Origin` arrives, with credentials | Any origin the cookie reaches can read signed-in data (real result below) | An allowlist in `origins.ts` |
| Auth middleware before CORS | The preflight carries no cookies, so it gets `401` and every JSON call fails[^3] | `cors` first in `app.ts` |
| Trust CORS to stop CSRF | Simple requests (forms) are still sent with the cookie; CORS only hides the answer[^7] | `originGuard` on every write |
| `Domain=jobboard.example` on the session cookie | Sent to every subdomain, including the vendor's blog[^5] | Host-only `__Host-` cookie |
| Token in `localStorage` "to avoid CORS" | XSS reads it, and `Authorization` triggers preflights anyway[^4][^9] | `HttpOnly` cookie |
| Allowed origins written twice (CORS file and guard file) | One gets updated, the other doesn't: random `403`s, or a hole | One `origins.ts`, read by both |

> [!warning]- The bad version, for contrast: reflect any origin, no guard
> ```ts
> const bad = new Hono()
>   .use("/v4/*", cors({ origin: (o) => o, credentials: true })) // ✗ echoes EVERY Origin back
>   .route("/v4", authRoutes);                                    // ✗ and no originGuard
> ```
> Real Chrome results, with Ada signed in from `localhost:3000`:
> - **A same-site sibling** (`localhost:3002`, standing in for `blog.jobboard.example`) read `/me` → `200 {"id":"u1","email":"ada@example.com",…}`. Its form `POST /applications` created `{"id":"a1","by":"ada@example.com"}`.
> - **A cross-site page** (`127.0.0.1:3001`) got `401` for both, because `SameSite=Lax` held the cookie back.
>
> So `SameSite` saved us from strangers, but not from our own subdomains. MDN: "if you rely on same-site protection, you have to trust all your site's subdomains."[^7]

## Supporting tools used

| Tool | What it does here | Learn it |
|---|---|---|
| Hono (`hono/cors`, `@hono/node-server`) | The API framework; its `cors()` middleware writes the CORS headers, and `serve()` runs it on Node | [[_Hono\|Hono]] |
| Next.js | Hosts `apps/web`; gives the client its API URL through an env var | [[_Next.js\|Next.js]] |
| Playwright | Drove real Chrome against local servers to prove each symptom and fix | *no topic yet* |

## If they push further

> [!question]- "Next year the API moves to `api.jobboard.io`. Does this still work?"
> No. That's a different **site**, so a `SameSite=Lax` cookie isn't sent on our `fetch` calls, even with `credentials: "include"`.[^1][^6] `SameSite=None` would make it a third-party cookie, which browsers and extensions may block.[^13]
> Then option A wins: proxy the API under `jobboard.example`, so the cookie is first-party again.

> [!question]- "Why not the Fetch Metadata check from Auth Concepts?"
> In this layout our own page's requests arrive with `Sec-Fetch-Site: same-site` (observed in Chrome). A "same-origin only" rule ([[Auth Concepts CSRF and SameSite]]) would block our app, and allowing `same-site` trusts the blog too.
> You could add it as an early filter (reject `cross-site` writes), but the exact `Origin` allowlist is still the decisive check.

> [!question]- "A native mobile app needs the API too."
> Its requests have no `Origin`, so `originGuard` refuses them. Give it its own auth flow (tokens, see [[Auth Concepts Access and Refresh Tokens]]) on separate routes, rather than loosening the browser rules.

> [!question]- "Isn't a preflight on every call slow?"
> Only non-simple calls are preflighted: `GET /me` wasn't. The answer is cached for `Access-Control-Max-Age` seconds, up to Chromium's 2-hour cap.[^4][^10]

> [!question]- "What would you test?"
> - **Unit:** `app.fetch(new Request(…))` for the preflight headers, a foreign origin getting no `Allow-Origin`, `403`/`415` from the guard, and the exact `Set-Cookie` strings.
> - **Browser:** the table in Step 6, in a real browser. Only a browser enforces CORS and `SameSite`, so Postman or `curl` tests prove nothing here.

## Say it in 30 seconds

> [!success] The answer, interview-ready
> Postman doesn't enforce CORS or cookie rules; the browser does. Web and API are different origins but the same site.
> - **Why it fails:** `fetch` doesn't send credentials cross-origin by default, so the browser ignored `Set-Cookie`. `*` can't be combined with cookies.
> - **The fix:** `credentials: "include"` in our one fetch wrapper. On the API, CORS with an exact origin allowlist and `Allow-Credentials: true`, registered before auth. A host-only `__Host-` cookie that's `HttpOnly`, `Secure` and `SameSite=Lax`, plus an `Origin` check on every write, because CORS doesn't stop form posts.
> - **Not `localStorage`:** XSS could read the token.
>
> If the API ever moves to another domain, I'd proxy it under the web origin instead.

> [!ai] Verified (2026-11-29)
> Versions: hono 4.13.23, @hono/node-server 2.1.11, TypeScript 7.0.2, Node 24.22.3, Bun 1.2.15 (bundled the web files for the browser), Playwright 1.65.1 driving Google Chrome 158.0.8127.36.
> - **Types:** every file in this note passed `tsc --strict`: the API with `nodenext`, the web files with `bundler` resolution and the DOM lib. So did the test server, including the "bad version" config.
> - **Node tests (4/4 passed), via `app.fetch`:**
>   - the preflight headers shown in Step 3;
>   - a `blog.jobboard.example` preflight got no `Allow-Origin`;
>   - `Set-Cookie` matched `__Host-session=<43 chars>; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=604800`;
>   - sign-out sent `Max-Age=0`, and `/me` with the old cookie was `401`;
>   - the guard gave `403` for a sibling origin, for no `Origin` and for `Origin: null`, and `415` for `text/plain` (with `Allow-Origin` still present, so our page can read it).
> - **Chrome (page `localhost:3000`, API `localhost:4000`: same site, cross-origin):**
>   - With `cors()` defaults and no credentials: login `204`, but no cookie was stored and `/me` was `401`.
>   - With `credentials: "include"` and `*`, or exact origin without `Allow-Credentials`: `TypeError: Failed to fetch`. The console messages are the ones quoted in the diagram. The `POST` was never sent after the failed preflight, while the simple `GET /me` still reached the server.
>   - Everything in the Step 6 table and the bad-version box is real output. The API log showed `OPTIONS /login` before `POST /login`, no preflight for `GET /me`, and `Sec-Fetch-Site: same-site` on all our own calls.
>   - `node apps/api/src/server.ts` started and answered the preflight over HTTP with `curl`.
> - **Not reproduced:** "auth middleware before CORS" (it follows from the preflight-without-credentials rule), real HTTPS domains (localhost stood in for them, with `localhost:3002` as the sibling subdomain), and other browsers.

## Related

[[Web Platform CORS and Preflight]] · [[Web Platform Cookies]] · [[Web Platform Fetch API]] · [[Web Platform Overview]] · [[Web Platform HTTP Status Codes]] · [[Web Platform Web Storage]] · [[Auth Concepts CSRF and SameSite]] · [[Auth Concepts Sessions and Cookies]] · [[_Web Platform|Web Platform]] · [[_Hono|Hono]]

[^1]: [[src 2026-11-29 web-platform docs]]: Using the Fetch API (Including credentials): "By default, credentials are only included in same-origin requests." and the `SameSite` note ("will not be sent cross-site, even if `credentials` is set to `include`")
[^2]: [[src 2026-11-29 web-platform docs]]: Set-Cookie reference (warning box): "browsers will ignore `Set-Cookie` headers present in the server's response unless the request includes credentials."
[^3]: [[src 2026-11-29 web-platform docs]]: CORS guide (Requests with credentials, Preflight requests and credentials): no `*` with credentials; "CORS-preflight requests must never include credentials."
[^4]: [[src 2026-11-29 web-platform docs]]: CORS guide (Simple requests, Preflighted requests); glossary/cors-safelisted_request_header
[^5]: [[src 2026-11-29 web-platform docs]]: Set-Cookie reference (`HttpOnly`, `Secure` "except on localhost", `Domain` host-only, `SameSite`, `__Host-`, `Max-Age`)
[^6]: [[src 2026-11-29 web-platform docs]]: glossary/origin, glossary/site
[^7]: [[src 2026-11-29 web-platform docs]]: CSRF attacks (Avoiding simple requests, Non-simple requests and CORS, Defense in depth: SameSite cookies)
[^8]: [[src 2026-11-29 web-platform docs]]: Origin header reference (Description: when browsers add `Origin`, when it's `null`)
[^9]: [[src 2026-11-29 web-platform docs]]: OWASP HTML5 Security Cheat Sheet (Local Storage)
[^10]: [[src 2026-11-29 web-platform docs]]: Access-Control-Max-Age (Firefox 86400 s, Chromium 7200 s since v76, default 5 s)
[^11]: Hono docs, CORS Middleware, https://hono.dev/docs/middleware/builtin/cors (fetched 2026-11-29 from `honojs/website` commit `fdcb40a`; hono 4.13.23): options, `origin` default `*`, "CORS should be called before the route". The echo of `Access-Control-Request-Headers` when `allowHeaders` is empty was read in hono 4.13.23's `middleware/cors` source.
[^12]: `@hono/node-server` README, https://github.com/honojs/node-server (fetched 2026-11-29, commit `3c19634`; v2.1.11): `serve({ fetch: app.fetch, port })`
[^13]: [[src 2026-11-29 web-platform docs]]: Using HTTP cookies (regenerate session cookies on authentication, third-party cookie blocking)
[^14]: [[src 2026-11-29 web-platform docs]]: HTTP response status codes (401, 403, 415)

> [!lesson-nav] Web Platform · 10 of 10
> [[Web Platform IndexedDB|← Previous]] · [[_Web Platform|Topic map]] · [[_JavaScript|Next → JavaScript]]
