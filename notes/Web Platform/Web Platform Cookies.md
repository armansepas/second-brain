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
aliases: [cookies, Set-Cookie, HttpOnly, SameSite, Partitioned cookies, CHIPS, cookie prefixes, __Host-]
tags: [web, http, security, auth]
---

# Web Platform Cookies

> [!abstract] In one breath
> A cookie is a small value the **server** sets with `Set-Cookie` and the **browser** sends back automatically in a `Cookie` header. Its attributes decide who can read it (`HttpOnly`), over what (`Secure`), to which hosts and paths (`Domain`, `Path`), from which sites (`SameSite`), in which embedding context (`Partitioned`) and for how long (`Max-Age`, `Expires`).

## The story

A candidate signs in to the job board. The API must remember them on every later request, but HTTP itself is stateless.[^1]
The session ID has to travel with each call to `api.jobboard.example`, stay out of reach of any injected script, and never ride along when some other site makes the browser call our API.
That's a cookie with the right attributes.

## The picture

```mermaid
sequenceDiagram
  participant B as Browser (jobboard.example)
  participant API as api.jobboard.example
  B->>API: POST /login (email + password)
  API-->>B: 204 + Set-Cookie: __Host-session=… (Secure, HttpOnly, SameSite=Lax, Max-Age=604800)
  Note over B: stored in the cookie jar, invisible to document.cookie
  B->>API: GET /me (credentials: "include")
  Note right of B: Cookie: __Host-session=… added by the browser
  API-->>B: 200 {id, role}
  B->>API: POST /logout
  API-->>B: Set-Cookie: __Host-session= (Max-Age=0)
  Note over B: cookie deleted
```
*The server sets it, the browser stores and sends it, and the server deletes it by setting it again with `Max-Age=0`.*[^1]

## How it works

### 1. Set and send
**Pattern:**
```http
Set-Cookie: <name>=<value>; <Attribute>; <Attribute>=<value>   # one header per cookie
Cookie: name1=value1; name2=value2                              # browser → server
```
A response sets several cookies with several `Set-Cookie` headers.[^2]

**In the job board:** the API's session cookie (`apps/api/src/cors.ts`).
```ts
export function sessionCookie(id: string): string {
  return [
    `__Host-session=${id}`,   // __Host-: Secure, Path=/, no Domain, or the browser rejects it
    "Path=/",
    "Secure",                 // HTTPS only
    "HttpOnly",               // invisible to document.cookie, so XSS can't read it
    "SameSite=Lax",           // not sent on cross-site fetches or cross-site POSTs
    "Max-Age=604800",         // 7 days, in seconds; wins over Expires
  ].join("; ");
}
```

### 2. The attributes

| Attribute | What it does | Job board choice |
|---|---|---|
| `HttpOnly` | JS can't read it (`document.cookie`), but it's still sent with `fetch` | **on** for the session |
| `Secure` | sent only over `https:` (localhost excepted) | **on** |
| `Domain` | omitted = host-only cookie; set = that domain **and all subdomains** | **omit** (only the API host needs it) |
| `Path` | URL path prefix that must match; not a security boundary | `/` |
| `SameSite` | `Strict`, `Lax` or `None`: when to send on cross-site requests | `Lax` |
| `Partitioned` | store per top-level site (CHIPS); requires `Secure` | only for the embeddable widget |
| `Max-Age` / `Expires` | lifetime; neither = session cookie | `Max-Age=604800` |
[^2][^3]

### 3. `SameSite`: the CSRF brake
**Cross-site** means a different registrable domain (or scheme) than the page the user is on (see [[Web Platform Overview]]).[^3]

| Value | Sent on same-site requests | Sent on cross-site requests |
|---|---|---|
| `Strict` | yes | never |
| `Lax` | yes | only top-level navigations with a safe method (clicking a link). **Not** `fetch`, `<img>`, iframes, or cross-site `POST` forms |
| `None` | yes | always, but `Secure` is required |
[^2]

**In the job board:** `jobboard.example` and `api.jobboard.example` are the **same site**, so `Lax` cookies flow on every `fetch` from our page. A form on `evil.example` that posts to our API doesn't carry them.
Some browsers apply `Lax` when `SameSite` is missing, but don't rely on the default: set it explicitly.[^2]

> [!tip] `SameSite` is a partial CSRF defence
> MDN's cookie security guide calls `Strict`/`Lax` "a partial defense against CSRF". Keep the server's own checks too.[^4]

### 4. Lifetime and deletion
- No `Max-Age`/`Expires` → **session cookie**, cleared when the browser decides the session ended. *Session restore* can keep it alive indefinitely.[^1]
- `Max-Age` is seconds from now and beats `Expires` (an absolute date that's relative to the client's clock).[^1]
- **Delete:** send the same name, path and domain with `Max-Age=0` (or an `Expires` in the past).[^1]
- Re-issue the session cookie on every sign-in, which prevents *session fixation* (an attacker planting a known session ID).[^1]

### 5. Prefixes: rules the browser enforces
| Prefix | Requires |
|---|---|
| `__Secure-` | `Secure`, set from HTTPS |
| `__Host-` | `Secure`, `Path=/`, **no** `Domain` (locked to this exact host) |
| `__Http-` | `Secure` + `HttpOnly` (so it can't be set from JS) |
| `__Host-Http-` | all of the above |
[^2]
The browser rejects a prefixed cookie that breaks its rule, and the server must check the full name including the prefix.[^1]

### 6. `Partitioned` (CHIPS): cookies for embeds
**CHIPS** (Cookies Having Independent Partitioned State) gives a third-party cookie a separate jar per **top-level site**. The cookie is keyed by the site that set it *and* the top-level site.[^5]

**In the job board:** you offer a "Jobs at Acme" widget, an iframe from `widget.jobboard.example` embedded on `acme.example`. The widget remembers the visitor's filters:
```http
Set-Cookie: __Host-widgetPrefs=remote; Secure; Path=/; SameSite=None; Partitioned
```
On `acme.example` it reads its own copy. Embedded on `beta.example`, it gets a different, empty jar, so the widget can't track people across sites.[^5]

## Gotchas

> [!warning] JS can't see `Set-Cookie`, and CORS drops it without credentials
> `res.headers.get("set-cookie")` is always `null` in frontend code. On a CORS request, the browser ignores `Set-Cookie` unless the request used `credentials: "include"`.[^2]

> [!warning] Cookies don't isolate by port
> *(Observed, see Verified.)* A cookie set by `localhost:4001` showed up in `document.cookie` on `localhost:4000`. Two apps on one host share non-`HttpOnly` cookies.

> [!warning] Cookies aren't storage
> About 4 KB each, a per-domain count limit, and they ride on **every** request. Use [[Web Platform Web Storage]] or [[Web Platform IndexedDB]] for client data.[^1]

> [!warning] Third-party cookies may be blocked anyway
> Browsers and extensions can block third-party cookies, whatever your `SameSite` says. The job board's own API is same-site, so it isn't affected.[^1]

## Check yourself

> [!question]- Why does the session cookie need `HttpOnly` if the site has no XSS bugs?
> Defence in depth: if a script does get injected, it still can't read the session ID. The browser keeps sending the cookie with `fetch`, so nothing breaks.

> [!question]- The page is on `jobboard.example` and the API on `api.jobboard.example`. Will a `SameSite=Lax` cookie be sent on `fetch`?
> Yes, they're the same site. You still need `credentials: "include"` and CORS with credentials, because they're different origins.

> [!question]- What does `Partitioned` change for an embedded widget?
> Its cookie is stored per top-level site, so the same widget on two different sites sees two separate cookies.

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1, Node 24.22.3)
> A local API on `http://localhost:4001` set the session cookie above (the `__Host-` prefix was accepted on localhost) plus `theme=dark; SameSite=Lax` and `nonesite=1; Secure; SameSite=None`. Results: `document.cookie` on `localhost:4000` was `"theme=dark; nonesite=1"` (no session, no port isolation). `fetch("/me")` without credentials got `401`; with `credentials: "include"` the server saw all three cookies and returned `200`. From the cross-site page `http://127.0.0.1:4002`, only `nonesite=1` was sent and `/me` returned `401`. `sessionCookie("abc123")` printed exactly the header above. `Partitioned` was not exercised.

## Related

[[Web Platform CORS and Preflight]] · [[Web Platform Fetch API]] · [[Web Platform Web Storage]] · [[_Auth Concepts|Auth Concepts]] · [[_Better Auth|Better Auth]]

[^1]: [[src 2026-11-29 web-platform docs]]: Using HTTP cookies (guide: uses, lifetime, removal, security, prefixes, privacy)
[^2]: [[src 2026-11-29 web-platform docs]]: Set-Cookie reference (attributes, prefixes, warning box)
[^3]: [[src 2026-11-29 web-platform docs]]: glossary/site
[^4]: [[src 2026-11-29 web-platform docs]]: Security implementation guide: cookies
[^5]: [[src 2026-11-29 web-platform docs]]: Partitioned cookies (CHIPS)

> [!lesson-nav] Web Platform · 6 of 10
> [[Web Platform Fetch API|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform CORS and Preflight|Next → CORS and Preflight]]
