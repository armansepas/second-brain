---
type: scenario
status: draft
sources: ["[[src 2026-11-29 auth-concepts docs]]"]
topics: ["[[_Auth Concepts|Auth Concepts]]"]
uses: ["jose (no topic yet)", "pg (no topic yet)", "[[_PostgreSQL|PostgreSQL]]", "[[_Caching|Caching]]"]
level: senior
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [sign out everywhere, log out all devices, revoke JWT immediately, JWT revocation scenario, remove user access instantly]
tags: [scenario, auth, security, jwt, sessions]
---

# Auth Concepts Scenario - Revoke Access Immediately

> [!abstract] In one breath
> Two asks that sound alike: "an employer removed from a company loses access **now**" and "sign out of all devices works **now**", even though mobile access tokens are JWTs valid for 10 minutes.
> The first is an **authorization** change, fixed by reading permissions from the database on every request. The second is **authentication** revocation, fixed by one per-user counter (`auth_version`) that is checked against a `ver` claim, plus revoking sessions and refresh families in one transaction.
> It trains: JWT revocation, refresh-token families, server-side sessions, and authorization on every request.

## The situation

> [!quote] The ask
> "Last week Acme removed Sam from their company in the employer dashboard. For the next few minutes he kept editing Acme's job posts from the mobile app, because the API read `companyId` from his access token.
> The same week Ada, a candidate whose phone was stolen, pressed 'Sign out of all devices'. The thief's app kept working until the access token expired.
> Security wants both to take effect on the next request. How would you do it?"

- **What exists today:** the [[_Job Board|Job Board]] as built in this topic. The web app uses a server-side session cookie ([[Auth Concepts Sessions and Cookies]]). The mobile app (in this scenario it has an employer mode too) uses a 10-minute ES256 JWT access token ([[Auth Concepts JWT]]) plus rotating refresh-token families ([[Auth Concepts Access and Refresh Tokens]]). Permissions use `canUpdateJob()` from [[Auth Concepts RBAC]], one API (`apps/api`) and one PostgreSQL database.
- **What "done" means:**
  - after `removeFromCompany(sam, acme)`, Sam's *unexpired* token gets `403` on `PATCH /api/jobs/j1`;
  - after `signOutEverywhere(ada)`, her session cookie, her unexpired access token and her refresh token are all refused on their next use;
  - a fresh sign-in after that works normally.
- **Constraints:** shipped mobile app versions can't be force-updated, so the fix must be server-side. Most endpoints already read the database.

## Questions to ask first

| Question | Why it matters | We assume |
|---|---|---|
| How fast is "immediately"? | "Next request" and "within 1 minute" lead to different designs | the next request |
| Does any service other than our API verify these access tokens? | If many services verify offline, a DB check per request is expensive for all of them | no: one API, one database |
| Should Sam be logged out when he leaves Acme? | Decides whether this is an authn or an authz change | no: he's still a valid user, he just owns no Acme jobs |
| Should "sign out everywhere" keep the current device signed in? | The UI flow after the button | no for this note; re-issuing one fresh session afterwards is a small add-on |
| Can we change the mobile client? | Rules out client-side fixes | no, server-side only |

## The options

```mermaid
flowchart TD
  P["Revoke access on the next request"] --> A["A · shorter access tokens"]
  P --> B["B · jti deny list in Valkey"]
  P --> C["C · opaque access tokens,<br/>looked up every request"]
  P --> D["D · Token Status List"]
  P --> E["E · tell the device to log out"]
  P --> F["F · an auth library or hosted provider"]
  P --> G["G · DB-fresh authorization<br/>+ per-user auth_version"]
  G --> W["✓ chosen"]
```
*Seven honest ways in. The table says why G wins here, with one API and one database.*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| **A · Shorter access tokens** (1 min) | Less time for a stolen or stale token | No new state; OWASP lists short expiry as a mitigation for token reuse[^1] | It's still a window, refresh traffic goes up 10×, and the `companyId` claim is still stale for that minute | ✗ not "next request" |
| **B · `jti` deny list** (in Valkey) | On revoke, store each token's `jti` + `iss` until its `exp`; check it per request[^1] | Revoking exactly one token; a fast key lookup | "All devices" means knowing every outstanding `jti`, so you must record every token you mint; it adds a store to run; keying it by `SHA-256(token)` is bypassable[^1] | ✗ fits single-token logout |
| **C · Opaque access tokens** | The access token is a random string with a DB row, like a session | Revoke = delete rows; the client doesn't care, since access tokens are "usually opaque to the client"[^7] | A row written per mint, a new verify path, and no offline verification if a second service appears | ✗ close second |
| **D · Token Status List** | The JWT points at an issuer-published status list; consumers fetch it[^1] | Many consumers, issuer-driven revocation | It's an IETF draft, built for scale we don't have, and consumers only see changes on their next fetch | ✗ overkill |
| **E · Push "log out" to the device** | Send a push message; the app deletes its tokens | Nice UX on the real user's phone | A stolen device or a copied token simply ignores it; nothing changes on the server | ✗ not security |
| **F · Auth library or hosted provider** | Let [[_Better Auth|Better Auth]] (planned) or a provider manage sessions | Maintained, reviewed code | It doesn't answer the question: you still have to know what gets checked on each request | ✗ as an answer; fine as the implementation later |
| **G · DB-fresh authorization + `auth_version`** | Tokens say only *who* (`sub`) and *which generation* (`ver`); every request loads the user row and compares | One write revokes every token; authorization is never stale; no client change | Every request reads the user row (one primary-key read; cache it if it ever hurts) | ✓ chosen |

**Why G:**
- Sam's bug is stale **authorization**, and the only real fix is to stop trusting claims for permissions. Once we load the user row on every request anyway, comparing one integer is free.
- One `update … set auth_version = auth_version + 1` kills every access token the user holds, on every device, without listing them (B can't do that without a token table).
- Shipped apps keep working. A token without `ver` fails verification, and the app already handles that `401` by refreshing ([[Auth Concepts Access and Refresh Tokens]]).

> [!ai] About options C and F
> C and G are close cousins: G is "C with one row per user instead of one per token". In an interview, saying C would also work is a good sign. G wins here only because the user row is already needed for authorization.
> The vault has no Better Auth source yet, so F is kept general on purpose.

## Thinking it through

1. **We notice** the two incidents look alike, but Sam is *still a valid user*, **which means** logging him out is the wrong tool. **So** we treat "left the company" as an authorization change and "sign out everywhere" as authentication revocation.
2. **We notice** the API decided Sam's access from a `companyId` claim minted up to 10 minutes earlier, **which means** any claim-based permission is stale by up to the token's lifetime. **So** tokens carry only `sub` and `ver`, and permissions come from the DB row on every request. OWASP names exactly this trade: send only the user ID and look up roles, at the cost of "the latency of every request".[^2]
3. **We notice** a user holds three kinds of credential (session rows, refresh families, access tokens on devices), **which means** "everywhere" must reach all three. **So** delete the sessions, revoke the families, and make the access tokens stale, all in one transaction. OWASP wants the IDs of one logical session "revoked together".[^3]
4. **If we** compared the token's `iat` with a `revoked_at` timestamp instead of a counter, **it would break**, because `iat` is in whole seconds.[^6] A token minted earlier in the same second slips through (run 5a below). **So** we use an integer version: equal or not, no clocks.
5. **We notice** a refresh can be *in flight* while the revoke runs, **which means** its successor token can land after the `update … where user_id` and escape it. OWASP calls this out: revocation "also applies to IDs issued by renewal … already in progress".[^3] **So** each refresh token stores the `auth_version` it was born under, and `rotate()` only accepts the current one.
6. **We notice** the same revoke is what a password change needs, since RFC 9700 allows revoking refresh tokens on "password change or logout" and OWASP lists password and permission changes as times to renew the session.[^5][^4] **So** `signOutEverywhere()` is one function, called from three places: the button, password change and password reset.

## The plan

```mermaid
flowchart TB
  S1["1 · migration:<br/>auth_version columns"] --> S2["2 · mint and require ver"]
  S2 --> S3["3 · current-user.ts:<br/>one place, DB-fresh user"]
  S3 --> S4["4 · rotate() checks<br/>the version"]
  S4 --> S5["5 · signOutEverywhere()<br/>and removeFromCompany()"]
```
*Schema first, so old rows get version 0 and nothing breaks. Then the check (steps 2–4), and only then the functions that bump the version.*

**Where the code goes:**

```text
packages/
├─ db/
│  └─ revocation.sql          # migration: auth_version on app_user and refresh_token
└─ auth/
   └─ rbac.ts                 # unchanged: canUpdateJob() now gets a DB-fresh user
apps/api/src/auth/
├─ jwt.ts                     # changed: mint `ver` instead of `role`, require `ver`
├─ current-user.ts            # NEW: the one place a request becomes a User
├─ refresh.ts                 # changed: rotate() checks and carries auth_version
├─ revoke.ts                  # NEW: signOutEverywhere(), removeFromCompany()
└─ sessions.ts                # unchanged (from the Sessions lesson)
```

| File | Its job | Why it lives there |
|---|---|---|
| `packages/db/revocation.sql` | Adds the two `auth_version` columns | Schema is shared by the API and any worker, so it lives with the other tables |
| `packages/auth/rbac.ts` | Permissions + ownership | Shared by web UI and API; it must not know where the user came from |
| `apps/api/src/auth/jwt.ts` | Mint and verify access tokens | Only the API holds the signing key |
| `apps/api/src/auth/current-user.ts` | Cookie or bearer → verified, DB-fresh `User` | One central mechanism, as OWASP asks for permission checks[^2] |
| `apps/api/src/auth/refresh.ts` | Rotation with reuse detection and version check | The refresh endpoint is the only place refresh tokens go |
| `apps/api/src/auth/revoke.ts` | The two revoking actions | Called from three routes (button, password change, reset), so not inside any one of them |

## Build it, step by step

### Step 1: the migration · `packages/db/revocation.sql`

**Why this step:** the counter has to exist, with a value for every existing user and refresh token, before any code reads it.

```sql
alter table app_user add column auth_version integer not null default 0;     -- bump = revoke everything
alter table refresh_token add column auth_version integer not null default 0; -- existing families: version 0
alter table refresh_token alter column auth_version drop default;            -- new rows must say which version
create index refresh_token_by_user on refresh_token (user_id);                -- revoke-all is "where user_id = $1"
create index session_by_user on session (user_id);                            -- same for sessions
```

**Check:** existing refresh tokens and their users both read `0`, so every family still rotates (run on lesson-shaped tables: `matches = t`).

> [!warning] `session_user` is a reserved word
> The first version named the index `session_user`, and PostgreSQL refused it with `syntax error at or near "session_user"` (it's a built-in SQL function). Hence `session_by_user`.

### Step 2: tokens say who and which generation · `apps/api/src/auth/jwt.ts`

**Why this step:** a claim the API trusts for permissions is stale for the token's whole life. `ver` is the one thing the server can compare with "now".

**Pattern**
```ts
new SignJWT({ ver: user.authVersion })      // which generation of this user's credentials
  .setSubject(user.id)                      // who: the only identity claim we trust
// verify: requiredClaims: ["exp", "sub", "ver"]
```

**Here** (the changes to the lesson's file)
```ts
export async function mintAccessToken(privateKey: CryptoKey, user: { id: string; authVersion: number }) {
  return new SignJWT({ ver: user.authVersion })         // was { role }: permissions now come from the DB
    .setProtectedHeader({ alg: "ES256", typ: "at+jwt" })
    .setIssuer(ISSUER).setAudience(AUDIENCE)
    .setSubject(user.id)
    .setIssuedAt().setExpirationTime("10m").setJti(crypto.randomUUID())
    .sign(privateKey)
}
// in verifyAccessToken:
//   requiredClaims: ["exp", "sub", "ver"]  // a token minted before this deploy has no ver → 401 → the app refreshes
```

**Check:** a lesson-style token without `ver` returns `null` from `userFromBearer` (run step 3a below).

### Step 3: one place turns a request into a user · `apps/api/src/auth/current-user.ts`

**Why this step:** OWASP wants permissions validated "on every request" through one application-wide mechanism, "an attacker only needs to find one way in".[^2] This file is that mechanism, for both cookies and bearer tokens.

```mermaid
flowchart TD
  R["Request"] --> K{"Credential?"}
  K -->|"__Host-session cookie"| S["validateSession()<br/>row exists, not expired"]
  K -->|"Bearer JWT"| J["verifyAccessToken()<br/>alg, iss, aud, typ, exp, ver present"]
  S --> U["loadUser(): role, company_id,<br/>auth_version from app_user"]
  J --> U
  U --> V{"bearer: ver = auth_version?"}
  V -->|"no"| E401["401"]
  V -->|"yes, or cookie"| AZ["canUpdateJob(user, job)<br/>with DB-fresh companyId"]
  AZ -->|"false"| E403["403"]
  AZ -->|"true"| OK["handler runs"]
```
*Both credential kinds end in the same DB row. Authentication answers "who, and still valid?"; the row answers "allowed, as of now?".*

**Here**
```ts
export async function userFromBearer(db: Pool, publicKey: CryptoKey, header: string | undefined) {
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined
  if (!token) return null
  let claims
  try {
    claims = await verifyAccessToken(publicKey, token) // all the JWT lesson's checks
  } catch {
    return null                                        // → 401
  }
  if (!claims.sub) return null                         // required above; this narrows the type
  const user = await loadUser(db, claims.sub)          // one primary-key read: role, company_id, auth_version
  if (!user || user.authVersion !== claims.ver) return null // revoked since this token was minted → 401
  return user                                          // permissions as of NOW, not as of mint time
}
```
The web side needs no version: deleting the session row already kills the cookie, so `userFromSession` is `validateSession()` + `loadUser()`.

> [!example]- Full code: `apps/api/src/auth/current-user.ts`
> ```ts
> import type { Pool } from "pg"
> import type { CryptoKey } from "jose"
> import type { Role, User } from "../../../../packages/auth/rbac.ts" // a workspace package import in the real repo
> import { verifyAccessToken } from "./jwt.ts"
> import { validateSession } from "./sessions.ts"
>
> // The ONE place a request becomes a User. Credentials say WHO; this row says what they may do, as of now.
> async function loadUser(db: Pool, userId: string): Promise<(User & { authVersion: number }) | null> {
>   const { rows } = await db.query<{ id: string; role: Role; company_id: string | null; auth_version: number }>(
>     "select id, role, company_id, auth_version from app_user where id = $1", // primary-key read
>     [userId],
>   )
>   const row = rows[0]
>   if (!row) return null // deleted user: treat like no credential
>   return { id: row.id, role: row.role, companyId: row.company_id ?? undefined, authVersion: row.auth_version }
> }
>
> // Mobile app: Authorization: Bearer <jwt>
> export async function userFromBearer(db: Pool, publicKey: CryptoKey, header: string | undefined) {
>   const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined
>   if (!token) return null
>   let claims
>   try {
>     claims = await verifyAccessToken(publicKey, token) // signature, alg, iss, aud, typ, exp: as in the JWT lesson
>   } catch {
>     return null // → 401
>   }
>   if (!claims.sub) return null // required above; this narrows the type
>   const user = await loadUser(db, claims.sub)
>   if (!user || user.authVersion !== claims.ver) return null // revoked since this token was minted → 401
>   return user
> }
>
> // Web app: __Host-session cookie (the session row is already server-side, so deleting it is enough)
> export async function userFromSession(db: Pool, cookieValue: string | undefined) {
>   const session = await validateSession(db, cookieValue)
>   return session ? loadUser(db, session.userId) : null
> }
> ```

**Check:** after `removeFromCompany(sam, acme)`, Sam's *same* token still authenticates (`{ id: "sam", companyId: null }`) but `PATCH /api/jobs/j1` returns `403`.

### Step 4: refreshes can't outlive a revoke · `apps/api/src/auth/refresh.ts`

**Why this step:** a refresh that was already running when the revoke started can insert a successor token the revoke never saw. Tying each family to its version closes that.[^3]

**Pattern:** claim the old token only if `refresh_token.auth_version = app_user.auth_version`, and copy that version into the successor.

**Here** (the changed statement in the lesson's `rotate()`)
```ts
const claimed = await db.query(
  `with claimed as (
     update refresh_token rt set used_at = now()
     from app_user u
     where rt.token_hash = $1 and rt.used_at is null and rt.revoked_at is null and rt.expires_at > now()
       and u.id = rt.user_id and rt.auth_version = u.auth_version   -- a family from before a revoke is dead
     returning rt.family_id, rt.user_id, rt.expires_at, rt.auth_version
   )
   insert into refresh_token (token_hash, family_id, user_id, auth_version, expires_at)
   select $2, family_id, user_id, auth_version, expires_at from claimed  -- successor keeps the version
   returning user_id, auth_version`,
  [sha256(presented), sha256(next)],
)
// on success: mintAccessToken(privateKey, { id: row.user_id, authVersion: row.auth_version })
```

**Check:** in the race test, the successor inserted during the revoke was **not** revoked (`not_revoked: true`). The lesson's `rotate()` would have accepted it; this one refuses it with `signed out everywhere since issue`.

### Step 5: the two actions · `apps/api/src/auth/revoke.ts`

**Why this step:** each ask gets its own function, so nobody logs Sam out to fix an authorization problem.

```mermaid
sequenceDiagram
  participant U as Ada (web, settings)
  participant API as /api/account/sign-out-everywhere
  participant DB as PostgreSQL
  participant T as Thief's app (stolen phone)
  U->>API: POST (session cookie, CSRF guard)
  API->>DB: BEGIN
  API->>DB: app_user.auth_version 0 → 1
  API->>DB: revoke every refresh_token of ada
  API->>DB: delete every session of ada
  API->>DB: COMMIT
  T->>API: GET /api/applications, Bearer AT (ver 0, not expired)
  API->>DB: load ada: auth_version = 1
  API-->>T: 401
  T->>API: POST /api/auth/refresh (old RT)
  API-->>T: refused: signed out everywhere since issue
```
*The access token is never deleted (it lives on the phone). It just stops matching.*[^3][^5]

**Here**
```ts
export async function signOutEverywhere(db: Pool, userId: string) {
  const c = await db.connect()
  try {
    await c.query("begin")
    // 1. access tokens: they live on devices, so make their `ver` stale
    await c.query("update app_user set auth_version = auth_version + 1 where id = $1", [userId])
    // 2. refresh tokens: revoke every family
    await c.query("update refresh_token set revoked_at = now() where user_id = $1 and revoked_at is null", [userId])
    // 3. web sessions: delete the rows; a stolen cookie copy now points at nothing
    await c.query("delete from session where user_id = $1", [userId])
    await c.query("commit")
  } catch (e) {
    await c.query("rollback"); throw e          // all three or none
  } finally {
    c.release()
  }
}

export async function removeFromCompany(db: Pool, userId: string, companyId: string) {
  // authorization change only: Sam stays signed in and loses Acme on his next request
  const r = await db.query("update app_user set company_id = null where id = $1 and company_id = $2", [userId, companyId])
  return r.rowCount === 1
}
```
The route for the button is a state-changing `POST`, so it sits behind the CSRF guard from [[Auth Concepts CSRF and SameSite]]. OWASP recommends offering users a way "to remotely terminate sessions manually".[^3]

**Check:** the run below, step 2. (The snippet is trimmed; the full file also returns the counts shown in run 2b.)

> [!example]- Full code: `apps/api/src/auth/revoke.ts`
> ```ts
> import type { Pool } from "pg"
>
> // "Sign out of all devices", and the same call after a password change or reset.
> // One transaction: every credential kind this user holds dies together.
> export async function signOutEverywhere(db: Pool, userId: string) {
>   const c = await db.connect()
>   try {
>     await c.query("begin")
>     // 1. Access tokens: can't be deleted (they live on devices), so make their `ver` stale
>     const { rows } = await c.query<{ auth_version: number }>(
>       "update app_user set auth_version = auth_version + 1 where id = $1 returning auth_version", [userId])
>     // 2. Refresh tokens: revoke every family (rows inserted by an in-flight rotate are caught by the version check)
>     const rt = await c.query("update refresh_token set revoked_at = now() where user_id = $1 and revoked_at is null", [userId])
>     // 3. Web sessions: delete the rows; a stolen cookie copy now points at nothing
>     const s = await c.query("delete from session where user_id = $1", [userId])
>     await c.query("commit")
>     return { authVersion: rows[0]?.auth_version, refreshRevoked: rt.rowCount, sessionsDeleted: s.rowCount }
>   } catch (e) {
>     await c.query("rollback")
>     throw e
>   } finally {
>     c.release()
>   }
> }
>
> // An employer leaves their company. This is an AUTHORIZATION change: Sam stays signed in,
> // he just stops owning Acme's jobs on his very next request, because every check reads this row.
> export async function removeFromCompany(db: Pool, userId: string, companyId: string) {
>   const r = await db.query("update app_user set company_id = null where id = $1 and company_id = $2", [userId, companyId])
>   return r.rowCount === 1
> }
> ```

### The run, end to end

Run against PostgreSQL 19 with the real files (`scripts/scenario.ts` in the scratch project):

| # | Step | Result |
|---|---|---|
| 1a | Sam's token, `PATCH /api/jobs/j1` (new design) | `200` |
| 1b | same, with the old "trust the claims" design | `200` |
| 1c | `removeFromCompany(sam, acme)` | `true` |
| 1d | Sam's same token still authenticates? | `{ id: "sam", companyId: null }` |
| 1e | Sam's same token, `PATCH j1` (new design) | **`403`** |
| 1f | old design, same moment | `200` (the incident) |
| 2a | Ada's cookie and bearer before | both valid |
| 2b | `signOutEverywhere(ada)` | `{ authVersion: 1, refreshRevoked: 1, sessionsDeleted: 1 }` |
| 2c | her cookie after | `null` |
| 2d | her unexpired access token after | `null` (→ 401) |
| 2e | her old refresh token after | `signed out everywhere since issue` |
| 2f–g | she signs in again: rotate, then new bearer | `ver 1`, valid |
| 3a | a token minted before the deploy (no `ver`) | `null` (→ 401 → app refreshes) |
| 4a | race: successor token inserted while the revoke ran | not revoked, `auth_version 1` vs user's `2` |
| 4b | lesson `rotate()` would accept it? | `true` (the hole) |
| 4c | scenario `rotate()` | refused |
| 5a | rule `iat < revokedSec`: rejects a token minted 0.5 s before the revoke? | `false` (it slips through) |
| 5b | rule `iat <= revokedSec`: rejects a fresh login 0.2 s after it? | `true` (wrongly logged out) |
| 6 | cost per request, this machine, local DB | verify only `0.08 ms`, verify + user row `0.18 ms` |

## Bad practices

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| Authorize from `payload.role` / `payload.companyId` | Permissions are frozen at mint time for the token's whole life (run 1f) | Tokens carry `sub` (+ `ver`); load permissions from the DB per request |
| Compare `iat` with a `revoked_at` timestamp | `iat` is whole seconds.[^6] With `iat < revokedSec`, a token minted 0.5 s *before* the revoke passes (run 5a). With `<=`, a fresh login 0.2 s *after* is refused (5b) | An integer `auth_version`: equal or not |
| Key a deny list by the token or `SHA-256(token)` | OWASP: "not safe", a re-encoded token can pass verification and miss the list[^1] | If you need a deny list, key it by `jti` + `iss` |
| "Log out" by deleting tokens on the device | A stolen phone or a copied token never runs your logout code | Revoke on the server; the device clean-up is UX |
| Revoke in three separate requests or without the version on refresh tokens | A failure in the middle, or a refresh in flight, leaves a live credential (run 4a–4b) | One transaction, and refresh tokens carry their version |
| Put the version check inside each route handler (folder mistake) | One forgotten route is "one way in"[^2] | One `current-user.ts` that every route goes through |

> [!warning]- The bad version, for contrast
> ```ts
> // apps/api/src/routes/jobs.ts, before: the incident (route wiring left out)
> export async function patchJobBad(publicKey: CryptoKey, token: string, job: { id: string; companyId: string }) {
>   const { payload } = await jwtVerify<{ role: Role; companyId: string }>(token, publicKey, {
>     algorithms: ["ES256"], issuer: ISSUER, audience: AUDIENCE, typ: "at+jwt", // every JWT check is right…
>   })
>   const user = { id: payload.sub!, role: payload.role, companyId: payload.companyId } // ✗ …but permissions are frozen at mint time
>   return canUpdateJob(user, job) ? 200 : 403 // ✗ can't see that Sam left Acme, or that Ada signed out everywhere
> }
> ```
> The lesson is that a perfectly verified token can still carry stale *permissions*. Verification proves who minted it, not that it's still true.

## Supporting tools used

| Tool | What it does here | Learn it |
|---|---|---|
| `jose` | Mints and verifies the ES256 access tokens, with `requiredClaims` for `ver` | *no topic yet* |
| `pg` (node-postgres) | Runs the queries and the revoke transaction | *no topic yet* |
| PostgreSQL | Holds `app_user`, `session`, `refresh_token`; the `update … from` join does the version check | [[_PostgreSQL|PostgreSQL]] |
| Valkey / Redis | Not built: where B's deny list, or a cache of user rows, would live | [[_Caching|Caching]] |

## If they push further

> [!question]- "The user-row read is now on every request. What if traffic grows 10×?"
> Measure first: here it added about 0.1 ms on a local database. If it hurts, cache `{ role, company_id, auth_version }` per user in Valkey with a short TTL, and **delete the key** in `signOutEverywhere()` and `removeFromCompany()` so revocation stays instant. See [[Caching TTL and Invalidation]].

> [!question]- "A second service (analytics) starts verifying our tokens. Now what?"
> It can't afford our DB. Either it accepts up to 10 minutes of staleness for read-only data (document that), or it asks the API, or you move to issuer-driven revocation like a Token Status List.[^1] This is the point where JWTs earn their keep again.

> [!question]- "Logout on *one* device only?"
> Already there: delete that session row, or revoke that one refresh family. The access token on that device lives up to 10 minutes; if that's too long, add B's `jti` deny list just for this case.

> [!question]- "Should removing Sam from Acme also renew his session?"
> OWASP lists "permission changes" among the times to renew the session ID.[^4] Here his privileges only went *down* and are already enforced per request, so it's optional. If policy wants a clean slate, call `signOutEverywhere(sam)` as well.

> [!question]- "What would you test?"
> The table above, as integration tests against a real database: the 403 after removal, all three credentials dead after sign-out, the legacy token, and the race. The race is the one people skip.

## Say it in 30 seconds

> [!success] The answer, interview-ready
> These are two problems. Removing Sam from Acme is authorization, so I stop reading permissions from token claims and load them from the user row on every request; his next request is a 403, and he doesn't need to be logged out.
> "Sign out everywhere" is revocation. Access tokens carry a `ver` claim that must equal the user's `auth_version`; one transaction bumps it, revokes every refresh family and deletes every session. Refresh tokens carry their version too, so a refresh already in flight can't sneak a live token past the revoke.
> I rejected shorter tokens (still a window) and a jti deny list (you'd have to track every token). Opaque tokens would also work; the counter won because the user row was needed anyway.

## Related

[[_Auth Concepts|Auth Concepts]] · [[Auth Concepts Overview]] · [[Auth Concepts JWT]] · [[Auth Concepts Access and Refresh Tokens]] · [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts RBAC]] · [[Auth Concepts CSRF and SameSite]] · [[Auth Concepts Token Storage and XSS]] · [[_Job Board|Job Board]] · [[_PostgreSQL|PostgreSQL]] · [[_Caching|Caching]] · [[_Better Auth|Better Auth]]

> [!ai] Verified (2026-11-29, jose 6.2.18, pg 8.23.1, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2, tsx 4.23.15)
> - The four TypeScript files (`jwt.ts`, `current-user.ts`, `refresh.ts`, `revoke.ts`), the lessons' unchanged `sessions.ts` and `rbac.ts`, and the "bad version" function all pass `tsc --strict` with `noUncheckedIndexedAccess`.
> - Every row of "The run, end to end" is real output of `scripts/scenario.ts` against a fresh PostgreSQL 19 database. That includes the race: a second connection held an uncommitted `rotate` while `signOutEverywhere` ran, and the successor token it inserted escaped the revoke.
> - `revocation.sql` (step 1) ran as written on lesson-shaped tables and left existing families rotatable (`matches = t`). The `session_user` error is real.
> - Rows 5a and 5b are plain arithmetic on whole-second `iat` values, not a jose run. Row 6 is one local run (2000 iterations each), not a benchmark.
> - Not verified: the Valkey cache idea, the route wiring (no HTTP framework was used; handlers were called as functions), and the mobile client's refresh-on-401 behavior, which is assumed from the refresh-token lesson.

[^1]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Not using JWTs; JWT revocation → Token Status List; Replay protection → JWT denylist)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Validate the Permissions on Every Request; Prefer ABAC and ReBAC over RBAC → Speed)
[^3]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Manual Session Expiration → Logout Button; Simultaneous Session Logons)
[^4]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Renew the Session ID After Any Privilege Level Change)
[^5]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §4.14.2 (Refresh Token Protection: revocation on security events)
[^6]: [[src 2026-11-29 auth-concepts docs]]: RFC 7519 §2 (NumericDate: seconds since the epoch)
[^7]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §1.4 (Access Token)

> [!lesson-nav] Auth Concepts · 10 of 11
> [[Auth Concepts RBAC|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts Capstone - Job Board Token API|Next → Capstone - Job Board Token API]]
