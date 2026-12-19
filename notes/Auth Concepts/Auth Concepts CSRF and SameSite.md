---
type: concept
status: draft
sources: ["[[src 2026-11-29 auth-concepts docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [CSRF, cross-site request forgery, SameSite, Fetch Metadata, Sec-Fetch-Site, double-submit cookie, CSRF token]
tags: [auth, security, csrf, cookies]
---

# Auth Concepts CSRF and SameSite

> [!abstract] In one breath
> **CSRF** (cross-site request forgery) is another site making *your* browser send a request to the job board, cookie attached, so it runs as you.
> Block cross-site state-changing requests on the server (Fetch Metadata + an `Origin` fallback, or a CSRF token), keep GETs read-only, and treat `SameSite` as an extra layer, not the defense.

## The story

Ada is signed in to the job board. She opens a page on `evil.example` that contains a hidden form posting to `https://jobs.example/api/applications/a42/withdraw`, auto-submitted by script.
Her browser attaches the session cookie, because browsers "automatically include all cookies including session cookies". The server sees a valid session and withdraws her application.[^1]
Cookie-based sessions ([[Auth Concepts Sessions and Cookies]]) make this possible, so they need a CSRF defense.

## The picture

```mermaid
sequenceDiagram
  participant E as evil.example page
  participant B as Ada's browser
  participant A as jobs.example API
  E->>B: hidden form, auto-submit
  B->>A: POST /api/applications/a42/withdraw<br/>Cookie (if SameSite allows)<br/>Sec-Fetch-Site: cross-site, Origin: https://evil.example
  alt no CSRF defense
    A-->>B: 200 withdrawn (forged!)
  else Fetch Metadata check
    A-->>B: 403 cross-site POST blocked
  end
```
*The attacker never sees the cookie; they just make the browser use it. The browser's own headers give the forgery away.*[^1][^2]

## How it works

### 1. Rule zero: GET never changes state
"**Do not use GET requests for state changing operations.**" Every defense below lets safe-method requests through, and `SameSite=Lax` sends cookies on cross-site GET navigations, so a state-changing GET is unprotected.[^1][^3]

### 2. Fetch Metadata: the browser says where the request came from
Modern browsers add `Sec-Fetch-Site` to every request: `same-origin`, `same-site`, `cross-site` or `none` (typed URL, bookmark). Page JavaScript can't forge it. It's "supported in all major browsers since March 2023".[^2]
OWASP's policy: reject non-safe methods when `Sec-Fetch-Site: cross-site`; treat `same-site` as untrusted too, unless you trust every sibling subdomain. Fall back to the `Origin` header when `Sec-Fetch-*` is missing; that fallback is "a mandatory requirement".[^2]

**Pattern:**
```ts
if (SAFE.has(req.method)) return true              // GET/HEAD/OPTIONS pass (they must not change state)
const site = req.headers.get("sec-fetch-site")
if (site) return site === "same-origin"            // primary signal
return req.headers.get("origin") === APP_ORIGIN    // fallback for older browsers; missing Origin → block
```

**In the job board** (`apps/api/src/auth/csrf.ts`, run as middleware before every `/api` handler). Real results:

| Request | Result |
|---|---|
| POST from our own page (`same-origin`) | allow |
| POST from an `evil.example` form (`cross-site`) | **block** |
| POST from `blog.jobs.example` (`same-site`) | **block** (we don't trust siblings) |
| POST, old browser, `Origin: https://jobs.example` | allow |
| POST, old browser, `Origin: https://evil.example` | **block** |
| POST with neither header | **block** (fail safe) |
| GET link from `evil.example` | allow (read-only) |

### 3. CSRF tokens: a secret the attacker can't read
A **CSRF token** is a random value the server gives the page, which the page sends back in a header or form field. The attacker's site can't read it, so its forged request can't include it.[^4]
- **Synchronizer token** (stateful): store the token in the server session and compare. Recommended when you have sessions.[^4]
- **Signed double-submit** (stateless): the token is `nonce.HMAC(secret, sessionId + nonce)`, so it's bound to the session and can't be minted by someone who only can write cookies. The *naive* double-submit (same random value in cookie and header) is discouraged.[^4]

**In the job board:** the HMAC token, checked in constant time.
```ts
export function makeCsrfToken(secret: Buffer, sessionId: string): string {
  const nonce = randomBytes(16).toString("base64url")
  const mac = createHmac("sha256", secret)
    .update(`${sessionId.length}:${sessionId}:${nonce}`)   // length-prefixed: no ambiguous joins
    .digest("base64url")
  return `${nonce}.${mac}`
}
// checkCsrfToken recomputes the HMAC for the current session and timingSafeEqual()s it
```
Real results: right session → `true`; same token with another session → `false`; missing or malformed → `false`.

### 4. SameSite: the browser holds the cookie back
| Value | Cookie sent on cross-site… | Cost |
|---|---|---|
| `Strict` | nothing | links from email or other sites arrive signed out |
| `Lax` | top-level navigations with safe methods (clicking a link) | state-changing GETs are exposed |
| `None` | everything (requires `Secure`) | no CSRF help at all |

*(OWASP CSRF cheat sheet, as of 2026-11)*[^3]

Why it's only defense in depth:[^3]
- **Site ≠ origin.** `SameSite` works on the registrable domain. `blog.jobs.example` counts as same-site with `jobs.example`, so a hijacked subdomain bypasses it.
- **Defaults differ.** Chromium treats a missing attribute as `Lax`; Firefox and Safari don't. Always set it explicitly.
- **Client-side CSRF** (your own JS tricked into sending the request) isn't cross-site at all.

### 5. What the job board runs
1. Every state change is POST/PUT/PATCH/DELETE.
2. Session cookie: `SameSite=Lax; __Host-` (see [[Auth Concepts Sessions and Cookies]]).
3. Fetch Metadata + Origin middleware on all `/api` routes.
4. The signed CSRF token on the most sensitive forms (change email, delete account), with re-authentication on top, as OWASP's authentication guidance asks for sensitive changes.[^5]

## Real implementation

> [!example]- `apps/api/src/auth/csrf.ts`: Fetch Metadata guard + signed double-submit token
> ```ts
> import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
>
> const SAFE = new Set(["GET", "HEAD", "OPTIONS"])
> const APP_ORIGIN = "https://jobs.example"
>
> // Layer 1: Fetch Metadata, with an Origin-header fallback for browsers that don't send it
> export function isAllowedRequest(req: Request): boolean {
>   if (SAFE.has(req.method)) return true                  // GETs must never change state, so they pass
>   const site = req.headers.get("sec-fetch-site")
>   if (site) return site === "same-origin"                // we don't trust sibling subdomains: same-site is not enough
>   const origin = req.headers.get("origin")
>   if (origin) return origin === APP_ORIGIN               // fallback: the browser sets Origin, page JS can't forge it
>   return false                                           // no signal at all on a POST: fail safe
> }
>
> // Layer 2: signed double-submit token, bound to the session
> export function makeCsrfToken(secret: Buffer, sessionId: string): string {
>   const nonce = randomBytes(16).toString("base64url")
>   const mac = createHmac("sha256", secret).update(`${sessionId.length}:${sessionId}:${nonce}`).digest("base64url") // length-prefixed: unambiguous
>   return `${nonce}.${mac}`
> }
>
> export function checkCsrfToken(secret: Buffer, sessionId: string, submitted: string | null): boolean {
>   const [nonce, mac, extra] = submitted?.split(".") ?? []
>   if (!nonce || !mac || extra !== undefined) return false
>   const expected = createHmac("sha256", secret).update(`${sessionId.length}:${sessionId}:${nonce}`).digest()
>   const got = Buffer.from(mac, "base64url")
>   return got.length === expected.length && timingSafeEqual(got, expected) // constant time, same length first
> }
> ```
> It uses the standard `Request` type, so it drops into a [[_Hono|Hono]] middleware or a [[_Next.js|Next.js]] route handler unchanged.

## Gotchas

> [!warning] XSS beats every CSRF defense
> Script running on your own page sends same-origin requests and can read CSRF tokens. "XSS can defeat all CSRF mitigation techniques." See [[Auth Concepts Token Storage and XSS]].[^1]

> [!warning] Login forms need CSRF protection too
> A forged login signs the victim into the *attacker's* account, so whatever they do next (like uploading a CV) lands with the attacker. OWASP lists this as its own case.[^6]

> [!warning] Webhooks and public APIs are cross-site on purpose
> Exempt those specific routes from the Fetch Metadata block and protect them another way (signatures, API keys, CORS rules).[^2]

> [!ai] Added context, not from a source
> CSRF only exists because the browser attaches credentials automatically. An API that only accepts `Authorization: Bearer …` headers (like the mobile app's API in [[Auth Concepts Access and Refresh Tokens]]) isn't CSRF-able that way, because no browser adds that header on its own. The trade is that the token now has to live somewhere JavaScript can reach it.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2)
> `csrf.ts` passes `tsc --strict`. Each table row in step 2 is real output from `isAllowedRequest` on a standard `Request` with those headers. The HMAC token checks in step 3 are real output too.
> Not tested in a real browser: that browsers actually send these `Sec-Fetch-Site` values is taken from the OWASP sheet.

## Check yourself

> [!question]- The attacker can't read Ada's cookie. How does CSRF still work?
> They don't need to read it. They make Ada's browser send a request, and the browser attaches the cookie by itself.

> [!question]- Why does the job board block `Sec-Fetch-Site: same-site` POSTs?
> Same-site includes every subdomain of `jobs.example`. One compromised subdomain could otherwise forge requests.

> [!question]- Is `SameSite=Lax` enough on its own?
> Only in narrow cases (no state-changing GETs, no untrusted subdomains, every browser enforcing it). Otherwise combine it with Fetch Metadata or a CSRF token.

## Related

[[Auth Concepts Sessions and Cookies]] · [[Auth Concepts Token Storage and XSS]] · [[Auth Concepts OAuth and OIDC]] (`state` is CSRF protection for the login redirect) · [[_Web Platform|Web Platform]] · [[_Hono|Hono]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: OWASP CSRF (Introduction)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP CSRF (Fetch Metadata headers; How to treat Fetch Metadata headers on the server-side)
[^3]: [[src 2026-11-29 auth-concepts docs]]: OWASP CSRF (SameSite; Limitations of SameSite; When SameSite May Be Sufficient On Its Own)
[^4]: [[src 2026-11-29 auth-concepts docs]]: OWASP CSRF (Synchronizer Token Pattern; Signed Double-Submit Cookie; Naive Double-Submit Cookie)
[^5]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authentication (Require Re-authentication for Sensitive Features)
[^6]: [[src 2026-11-29 auth-concepts docs]]: OWASP CSRF (Possible CSRF Vulnerabilities in Login Forms)

> [!lesson-nav] Auth Concepts · 4 of 11
> [[Auth Concepts Sessions and Cookies|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts JWT|Next → JWT]]
