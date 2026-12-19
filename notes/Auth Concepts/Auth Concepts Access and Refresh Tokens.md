---
type: concept
status: draft
sources: ["[[src 2026-11-29 auth-concepts docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [refresh token, access token, refresh token rotation, reuse detection, token family]
tags: [auth, security, tokens, oauth]
---

# Auth Concepts Access and Refresh Tokens

> [!abstract] In one breath
> Use **two** tokens: a short-lived **access token** sent to the API on every call, and a long-lived **refresh token** used only to get new access tokens.
> **Rotate** the refresh token on every use and remember the old ones. If an old one ever comes back, it was stolen, so revoke the whole chain.

## The story

The candidate mobile app holds a JWT access token ([[Auth Concepts JWT]]) that expires after 10 minutes. Making Ada type her password every 10 minutes is unacceptable; making the token last 30 days means a stolen one works for 30 days.
The fix splits the jobs: the access token is short and goes everywhere; the refresh token is long-lived but goes **only** to the auth endpoint, where it can be checked against a database and revoked.[^1]

## The picture

```mermaid
sequenceDiagram
  participant M as Mobile app
  participant Auth as /api/auth/refresh
  participant API as /api/* endpoints
  M->>API: GET /api/saved-jobs, Bearer AT1
  API-->>M: 200
  Note over M,API: 10 minutes later AT1 has expired
  M->>API: GET /api/saved-jobs, Bearer AT1
  API-->>M: 401 expired
  M->>Auth: POST refresh_token=RT1
  Auth->>Auth: mark RT1 used, issue RT2 in the same family
  Auth-->>M: AT2 (10 min) + RT2
  M->>API: GET /api/saved-jobs, Bearer AT2
  API-->>M: 200
```
*The API endpoints never see the refresh token. RFC 6749: refresh tokens "are never sent to resource servers".*[^1]

## How it works

### 1. Two tokens, two jobs
| | Access token | Refresh token |
|---|---|---|
| Sent to | every API call (`Authorization: Bearer`) | only the token/refresh endpoint |
| Lifetime | minutes | hours to days |
| Format here | JWT, verified without a DB lookup | opaque random string, looked up in the DB |
| If stolen | short-term impersonation, until `exp` | long-term impersonation, until rotated or revoked |

A stolen refresh token is the bigger prize: it "represent[s] the full scope of access granted" and lets the attacker mint access tokens.[^2]
RFC 10017's example uses a 10-minute access token and an 8-hour refresh token.[^3]

### 2. Rotation and reuse detection
RFC 9700: refresh tokens for **public clients** "MUST be sender-constrained or use refresh token rotation".[^4] A public client is one that can't keep a secret, such as "an installed native application or a web browser-based application"; our mobile app is one.[^5]

**Rotation:** every refresh returns a *new* refresh token and invalidates the old one, "but information about the relationship is retained". If the attacker and the real app both use a copy, one of them presents an invalidated token. The server can't tell which one is the thief, so it revokes the active token too, and the user signs in again.[^2]

```mermaid
stateDiagram-v2
  [*] --> Active: issued at sign-in (new family)
  Active --> Used: presented once, successor issued
  Used --> FamilyRevoked: presented AGAIN (reuse = theft)
  Active --> FamilyRevoked: logout, password change, reuse elsewhere in family
  Active --> Expired: family end date passed
  FamilyRevoked --> [*]
  Expired --> [*]
```
*A **family** is one sign-in on one device. Every token in it shares one end date, and reuse anywhere kills them all.*[^2][^3]

**In the job board** (`apps/api/src/auth/refresh.ts`): one SQL statement claims the old token *and* inserts its successor, so two racing refreshes can't both win.
```ts
const claimed = await db.query(
  `with claimed as (
     update refresh_token set used_at = now()
     where token_hash = $1 and used_at is null and revoked_at is null and expires_at > now()
     returning family_id, user_id, expires_at
   )
   insert into refresh_token (token_hash, family_id, user_id, expires_at)
   select $2, family_id, user_id, expires_at from claimed   -- same family, same end date
   returning user_id`,
  [sha256(presented), sha256(next)],
)
```
If nothing was claimed, look the token up. If `used_at` is set, it's **reuse**: revoke every token in that family.

The real scenario run against PostgreSQL:

| Step | Result |
|---|---|
| app refreshes with RT1 | ok, gets RT2 |
| attacker replays stolen RT1 | `reuse detected, family revoked` |
| app refreshes with RT2 (its newest) | `revoked or expired`, so Ada signs in again |
| after "change password" (revoke all for user) | `revoked or expired` |

### 3. Lifetimes that don't stretch forever
- Rotation must **not** extend the family: each new refresh token keeps the *first* token's end date. Otherwise a thief who keeps refreshing never runs out.[^3]
- Refresh tokens "SHOULD expire if the client has been inactive for some time".[^2]
- Revoke on security events such as password change or logout.[^2]

The job board: family lifetime 30 days, copied into each successor (`expires_at` from `claimed`).

### 4. Store only hashes
Like session IDs, refresh tokens are random 256-bit strings, so the table stores `sha256(token)` and a DB leak doesn't hand out live tokens. RFC 6749 requires refresh tokens to stay confidential "in transit and storage".[^2]

## Real implementation

> [!example]- `packages/db/refresh_token.sql`: one row per refresh token ever issued
> ```sql
> create table if not exists refresh_token (
>   token_hash  bytea primary key,           -- sha256(token); the raw token only lives on the device
>   family_id   uuid not null,               -- every rotation of one sign-in shares this
>   user_id     text not null,
>   expires_at  timestamptz not null,        -- copied from the first token: rotation never extends it
>   used_at     timestamptz,                 -- set when rotated; a second use = reuse = theft
>   revoked_at  timestamptz                  -- set on logout, password change or detected reuse
> );
> create index if not exists refresh_token_family on refresh_token (family_id);
> ```

> [!example]- `apps/api/src/auth/refresh.ts`: issue, rotate with reuse detection, revoke
> ```ts
> import { randomBytes, createHash, randomUUID } from "node:crypto"
> import type { Pool } from "pg"
>
> const FAMILY_LIFETIME = "30 days" // absolute cap for one sign-in, however often it refreshes
> const sha256 = (s: string) => createHash("sha256").update(s).digest()
> const newToken = () => randomBytes(32).toString("base64url") // opaque, 256 bits; not a JWT
>
> export async function issueFamily(db: Pool, userId: string) {
>   const token = newToken()
>   await db.query(
>     `insert into refresh_token (token_hash, family_id, user_id, expires_at)
>      values ($1, $2, $3, now() + $4::interval)`,
>     [sha256(token), randomUUID(), userId, FAMILY_LIFETIME],
>   )
>   return token
> }
>
> type RotateResult = { ok: true; userId: string; refreshToken: string } | { ok: false; reason: string }
>
> export async function rotate(db: Pool, presented: string): Promise<RotateResult> {
>   // One statement: claim the old token (only if unused) AND insert its successor.
>   // Only one caller can flip used_at from null, so two racing refreshes can't both win.
>   const next = newToken()
>   const claimed = await db.query(
>     `with claimed as (
>        update refresh_token set used_at = now()
>        where token_hash = $1 and used_at is null and revoked_at is null and expires_at > now()
>        returning family_id, user_id, expires_at
>      )
>      insert into refresh_token (token_hash, family_id, user_id, expires_at)
>      select $2, family_id, user_id, expires_at from claimed   -- same family, same end date
>      returning user_id`,
>     [sha256(presented), sha256(next)],
>   )
>   const row = claimed.rows[0]
>   if (row) return { ok: true, userId: row.user_id, refreshToken: next } // the caller also mints a new access token
>
>   // Not claimable: find out why
>   const { rows } = await db.query("select family_id, used_at from refresh_token where token_hash = $1", [sha256(presented)])
>   const known = rows[0]
>   if (known?.used_at) {
>     // REUSE: someone presented an already-rotated token. We can't tell who is the thief, so kill the whole family
>     await db.query("update refresh_token set revoked_at = now() where family_id = $1 and revoked_at is null", [known.family_id])
>     return { ok: false, reason: "reuse detected, family revoked" }
>   }
>   return { ok: false, reason: known ? "revoked or expired" : "unknown token" }
> }
>
> export async function revokeAllForUser(db: Pool, userId: string) {
>   // on logout-everywhere or password change
>   await db.query("update refresh_token set revoked_at = now() where user_id = $1 and revoked_at is null", [userId])
> }
> ```
> The refresh route calls `rotate()`, and on success also calls `mintAccessToken()` from [[Auth Concepts JWT]].

## Gotchas

> [!warning] Two refreshes at once look like theft
> In the test, two *concurrent* `rotate()` calls with the same token gave one success and one "reuse detected", which revoked the family. A mobile app that fires parallel requests on wake-up will log its own user out.
> Fix it in the client (one refresh in flight, others wait for it). Some servers add a few-seconds grace window for the just-rotated token; that's a deliberate trade against strict detection.

> [!warning] Don't round-trip timestamps through JavaScript
> A first version read `expires_at` into a JS `Date` and wrote it back. `Date` has millisecond precision and PostgreSQL `timestamptz` has microseconds, so successors got a *different* end date (the test counted 2 distinct end dates in one family). Copying the value inside SQL (the CTE above) fixed it.

> [!ai] Added context, not from a source
> The *mobile app* holding tokens is this topic's design choice. In the *web* app the job board doesn't use refresh tokens at all: the session cookie already gives revocable, long-lived sign-in ([[Auth Concepts Sessions and Cookies]]). Rotation is the server side; on the device the tokens belong in the OS keychain/keystore, not in plain app storage.
> The other RFC 9700 option, **sender-constrained** tokens (DPoP, mTLS), binds a token to a key the client holds. It's not covered here yet.

> [!ai] Verified (2026-11-29, pg 8.23.1, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2)
> Both files pass `tsc --strict` and ran against PostgreSQL 19. Every row of the scenario table is real output, including the concurrent-refresh result and `{ revoked: 2, total: 2, end_dates: 1 }` for the family after the fix (it was `end_dates: 2` before, which is how the timestamp gotcha was found).

## Check yourself

> [!question]- Why may the access token be a self-contained JWT while the refresh token is an opaque string in a database?
> The access token is checked on every call, so it should be cheap to verify; its short life limits damage. The refresh token is rare and powerful, so it must be looked up, rotated and revocable.

> [!question]- The attacker replays an old refresh token. Why does the *real* user get logged out too?
> The server only knows that someone reused a rotated token, not who. Revoking the whole family is the only way to make sure the thief's chain dies.

> [!question]- Why must rotation keep the first token's end date?
> Otherwise anyone holding a valid refresh token could refresh forever, and a stolen family would never expire.

## Related

[[Auth Concepts JWT]] · [[Auth Concepts OAuth and OIDC]] · [[Auth Concepts Token Storage and XSS]] · [[Auth Concepts Sessions and Cookies]] · [[_PostgreSQL|PostgreSQL]] · [[_Drizzle ORM|Drizzle ORM]] · [[_Better Auth|Better Auth]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §1.4 (Access Token), §1.5 (Refresh Token)
[^2]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §4.14 (Refresh Token Protection: Discussion, Recommendations)
[^3]: [[src 2026-11-29 auth-concepts docs]]: RFC 10017 §6.3.2.3 (Refresh Tokens)
[^4]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §2.2.2 (Refresh Tokens)
[^5]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §2.1 (Client Types)

> [!lesson-nav] Auth Concepts · 6 of 11
> [[Auth Concepts JWT|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts Token Storage and XSS|Next → Token Storage and XSS]]
