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
aliases: [session cookie, server-side session, HttpOnly, __Host- prefix, session fixation, session timeout]
tags: [auth, security, sessions, cookies]
---

# Auth Concepts Sessions and Cookies

> [!abstract] In one breath
> A **session** is the server remembering "this browser is Ada". The browser holds only a long random **session ID** in a `Secure; HttpOnly; SameSite` cookie, and everything else lives in a server-side store.
> Logout, expiry and "sign out everywhere" become a row delete, which is why this is the default for a web app whose frontend and API share one domain.

## The story

Ada signs in on the job board, then saves three jobs and starts an application. Each of those requests must carry proof that it's her, without re-sending her password.
The job board's web app and API share one origin (`https://jobs.example`, API under `/api`), so a cookie the API sets is sent back on every request automatically. RFC 10017 calls OAuth "often not needed" between a frontend and backend like this; a server-side cookie session is enough.[^1]

## The picture

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API (/api)
  participant S as session table
  B->>A: POST /api/login (email, password)
  A->>A: checkLogin() with Argon2id
  A->>S: insert id, sha256(secret), user_id
  A-->>B: Set-Cookie: __Host-session=id.secret<br/>Path=/, Secure, HttpOnly, SameSite=Lax
  B->>A: GET /api/saved-jobs (cookie sent automatically)
  A->>S: select by id, compare sha256(secret)
  S-->>A: user_ada, still within idle + absolute limits
  A-->>B: 200 saved jobs
```
*The cookie holds no user data at all. The meaning stays on the server.*[^2]

## How it works

### 1. The session ID: long, random, meaningless
- At least **64 bits of entropy**, from a CSPRNG (a cryptographically secure random generator). If you make your own, use **128 bits** or more.[^2]
- The value must be meaningless: no user ID, role or email inside. All of that lives in the session store.[^2]
- Rename framework defaults like `PHPSESSID` or `JSESSIONID`; they reveal your stack.[^2]

### 2. Store a verifier, not the token
Anyone who can read a table of raw session IDs can reuse them. OWASP's option: split the cookie into a public **id** and a secret **verifier**, and store only `sha256(verifier)`.[^3]
"A fast hash is sufficient for these random verifiers; password hashing algorithms are unnecessary." A random 160-bit secret can't be guessed, unlike a human password.[^3]

**Pattern:** cookie = `id.secret` → DB row = `(id, sha256(secret), user_id)` → compare in constant time.

**In the job board** (`apps/api/src/auth/sessions.ts`):
```ts
export async function createSession(db: Pool, userId: string) {
  const id = randomBytes(16).toString("base64url")     // 128-bit lookup id
  const secret = randomBytes(20).toString("base64url") // 160-bit verifier, independent of the id
  await db.query("insert into session (id, secret_hash, user_id) values ($1, $2, $3)", [id, sha256(secret), userId])
  return `${id}.${secret}` // the cookie value; only the hash of `secret` is in the DB
}
```

### 3. The cookie attributes, one by one
```http
Set-Cookie: __Host-session=<id.secret>; Path=/; Secure; HttpOnly; SameSite=Lax
```

| Attribute | What it does | Without it |
|---|---|---|
| `Secure` | only sent over HTTPS | a network attacker can trick the browser into sending it in clear text |
| `HttpOnly` | `document.cookie` can't read it | one XSS bug reads and exfiltrates it |
| `SameSite=Lax` / `Strict` | not sent on cross-site POSTs (`Strict`: on any cross-site request) | CSRF is trivial; see [[Auth Concepts CSRF and SameSite]] |
| `__Host-` prefix | browser enforces `Secure`, `Path=/`, no `Domain` | a sibling subdomain could set or overwrite it |
| no `Domain` | sent only to the exact host | `Domain=jobs.example` leaks it to every subdomain |
| no `Max-Age`/`Expires` | a "session cookie": dropped when the browser session ends | persisted to disk until its expiry |

All from the OWASP Session Management cheat sheet (as of 2026-11).[^4]

OWASP prefers `SameSite=Strict`, and accepts `Lax`, but you must set it explicitly; browser defaults differ.[^4]
The job board picks **`Lax`** (see the [!ai] note below for why) and adds a real CSRF defense anyway.

### 4. Renew the ID when privilege changes
**Session fixation:** an attacker plants a session ID in the victim's browser *before* login, then rides the session after the victim logs in.
The fix: issue a **brand-new** session ID at login, and again on password change or role change. Never "upgrade" the anonymous session in place.[^5]
The job board's `createSession` runs inside the login handler, so every login gets a fresh ID.

### 5. Expire on the server: idle, absolute, logout
| Timeout | Means | OWASP range | Job board |
|---|---|---|---|
| Idle | no request for N minutes → signed out | 2–5 min high-value, 15–30 min low-risk | 30 min |
| Absolute | N hours after login, however active | 4–8 h for a working day | 8 h |

*(ranges from OWASP Session Management, as of 2026-11)*[^6]

Expiry must be enforced **server-side**; a client-side timer can be edited. And logout must delete the server record, because "deleting a cookie alone does not invalidate a stolen copy".[^6]
```ts
export async function destroySession(db: Pool, sessionId: string) {
  await db.query("delete from session where id = $1", [sessionId]) // the stolen copy dies here
  return `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0` // and the browser forgets it
}
```

## Sessions vs tokens

| Use a cookie session when | Use tokens (JWT + refresh) when |
|---|---|
| browser frontend and API on one site | a native/mobile app, or many separate APIs |
| you want instant logout and revocation | services must verify identity without calling the session store |
| one backend owns the users | a third party or another domain needs access |

RFC 10017 warns that "too often, simple applications are made needlessly complex by using OAuth to replace the concept of session management".[^1] Tokens: [[Auth Concepts JWT]], [[Auth Concepts Access and Refresh Tokens]].

## Real implementation

> [!example]- `packages/db/session.sql`: the session table
> ```sql
> create table if not exists session (
>   id           text primary key,            -- public lookup id (half of the cookie)
>   secret_hash  bytea not null,              -- sha256 of the secret half; the raw secret is never stored
>   user_id      text not null,
>   created_at   timestamptz not null default now(),
>   last_seen_at timestamptz not null default now()
> );
> ```

> [!example]- `apps/api/src/auth/sessions.ts`: create, validate (idle + absolute), destroy
> ```ts
> import { randomBytes, createHash, timingSafeEqual } from "node:crypto"
> import type { Pool } from "pg"
>
> const IDLE_MS = 30 * 60 * 1000          // 30 min without a request → signed out
> const ABSOLUTE_MS = 8 * 60 * 60 * 1000  // 8 h after sign-in → signed out, however active
> export const COOKIE = "__Host-session"  // __Host-: Secure, Path=/, no Domain, enforced by the browser
>
> const sha256 = (s: string) => createHash("sha256").update(s).digest()
>
> export async function createSession(db: Pool, userId: string) {
>   const id = randomBytes(16).toString("base64url")     // 128-bit lookup id
>   const secret = randomBytes(20).toString("base64url") // 160-bit verifier, independent of the id
>   await db.query("insert into session (id, secret_hash, user_id) values ($1, $2, $3)", [id, sha256(secret), userId])
>   return `${id}.${secret}` // the cookie value; only the hash of `secret` is in the DB
> }
>
> export function sessionCookie(value: string) {
>   // HttpOnly: JS can't read it. SameSite=Lax: not sent on cross-site POSTs. No Max-Age: gone when the browser session ends
>   return `${COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax`
> }
>
> export async function validateSession(db: Pool, cookieValue: string | undefined) {
>   const [id, secret] = cookieValue?.split(".") ?? []
>   if (!id || !secret) return null
>   const { rows } = await db.query("select * from session where id = $1", [id])
>   const row = rows[0]
>   if (!row) return null
>   const ok = timingSafeEqual(sha256(secret), row.secret_hash) // constant-time compare of equal-length hashes
>   const now = Date.now()
>   const expired = now - row.last_seen_at.getTime() > IDLE_MS || now - row.created_at.getTime() > ABSOLUTE_MS
>   if (!ok || expired) {
>     if (expired) await db.query("delete from session where id = $1", [id])
>     return null
>   }
>   await db.query("update session set last_seen_at = now() where id = $1", [id]) // slide the idle timer
>   return { sessionId: id, userId: row.user_id as string }
> }
>
> export async function destroySession(db: Pool, sessionId: string) {
>   await db.query("delete from session where id = $1", [sessionId]) // logout = delete the row; the cookie alone means nothing now
>   return `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`
> }
> ```
> `pg` is the node-postgres driver (*no topic yet*); the table belongs in [[_Drizzle ORM|Drizzle ORM]] / [[_PostgreSQL|PostgreSQL]] once those topics exist.

## Gotchas

> [!warning] Accept session IDs only from the cookie
> If the app also accepts `?sid=` in the URL, attackers can fix a session through a link. IDs in URLs also leak through history, logs and the Referer header.[^7]

> [!warning] Don't log raw session IDs
> Log a salted hash of the ID for correlation, never the ID itself.[^8]

> [!warning] Send `Cache-Control: no-store` on authenticated responses
> Otherwise private pages can sit in the browser cache after logout. `Clear-Site-Data` on logout wipes what's already cached.[^6]

> [!ai] Added context, not from a source
> **Why `Lax` and not `Strict` here:** with `Strict`, a candidate who clicks "Your application was viewed" in an email arrives *without* the cookie (it's a cross-site navigation) and looks signed out on the first page. `Lax` sends the cookie on top-level GET navigations only, which keeps email links working, while POSTs from other sites still go without it. This is a usability call; OWASP prefers `Strict`.
> The stores: a SQL table is fine at job-board scale. Many apps put sessions in Redis/Valkey for speed; see [[_Caching|Caching]] (planned).

> [!ai] Verified (2026-11-29, pg 8.23.1, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2)
> Both files pass `tsc --strict` and ran against a real PostgreSQL 19 database. Real results:
> - The DB row held the id and a SHA-256 hash; the raw secret appeared nowhere in the table.
> - A valid cookie returned `{ sessionId, userId: 'user_ada' }`. A forged secret, and the id alone without the secret, both returned `null`.
> - After setting `last_seen_at` 31 minutes back, validation returned `null` (idle timeout). After `destroySession`, the old cookie returned `null`.

## Check yourself

> [!question]- The session table leaks (read-only). Can the attacker sign in as Ada?
> Not with this design: the table holds only `sha256(secret)`, and the cookie needs the secret itself. With raw IDs in the table, yes.

> [!question]- Why issue a new session ID at login instead of keeping the anonymous one?
> To defeat session fixation: an ID the attacker planted before login becomes worthless after it.

> [!question]- Ada clicks "Log out". What must happen on the server, and why isn't clearing the cookie enough?
> Delete (or invalidate) the session row. A copy of the cookie stolen earlier would still work if only the browser forgot it.

## Related

[[Auth Concepts Password Hashing]] · [[Auth Concepts CSRF and SameSite]] · [[Auth Concepts Token Storage and XSS]] · [[Auth Concepts JWT]] · [[_Web Platform|Web Platform]] · [[_Hono|Hono]] · [[_Next.js|Next.js]] · [[_Better Auth|Better Auth]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: RFC 10017 §7.1 (Single-Domain Browser-Based Applications)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Session ID Properties: Name Fingerprinting, Entropy, Content)
[^3]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Server-Side Session Token Storage)
[^4]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Cookies: Secure, HttpOnly, SameSite, Cookie Name Prefixes, Domain and Path, Expire and Max-Age)
[^5]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Renew the Session ID After Any Privilege Level Change)
[^6]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Session Expiration; Web Content Caching and Clear-Site-Data)
[^7]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Session Management Implementation; Used vs. Accepted Session ID Exchange Mechanisms)
[^8]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Logging Sessions Life Cycle)

> [!lesson-nav] Auth Concepts · 3 of 11
> [[Auth Concepts Password Hashing|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts CSRF and SameSite|Next → CSRF and SameSite]]
