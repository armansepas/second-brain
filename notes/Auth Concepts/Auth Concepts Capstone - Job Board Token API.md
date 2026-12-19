---
type: capstone
status: draft
sources: ["[[src 2026-11-29 auth-concepts docs]]"]
topics: ["[[_Auth Concepts|Auth Concepts]]"]
uses: ["[[_Hono|Hono]]", "[[_PostgreSQL|PostgreSQL]]", "[[_Node Backend|Node Backend]]", "jose (no topic yet)", "pg (no topic yet)", "argon2 (no topic yet)", "Vitest (no topic yet)"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Auth capstone, Job board token API, Refresh token rotation capstone]
tags: [capstone, auth, security, jwt, tokens, rbac]
---

# Auth Concepts Capstone - Job Board Token API

> [!abstract] What we're building
> The job board API's sign-in for the mobile app: a 10-minute JWT access token, a rotating refresh token with reuse detection, and role + ownership checks so candidates and employers only touch what's theirs. A 19-test suite against real PostgreSQL proves it.
> It puts the topic together: password login, JWT minting and verification, access/refresh tokens, rotation, reuse detection, deny-by-default RBAC, and ownership checks.

## The project

- **Who it's for:** the job board's mobile app. Ada (candidate) browses her saved jobs; Sam (employer at Acme) posts and edits Acme's jobs; Gus (employer at Globex) must never touch Acme's.
- **What it does:** `POST /api/auth/login` returns two tokens. Every other `/api/*` route needs `Authorization: Bearer <access token>`. `POST /api/auth/refresh` swaps a refresh token for a fresh pair, and `POST /api/auth/logout` ends the sign-in.
- **Stack (as of 2026-11-29):** Node 24.22.3, [[_Hono|Hono]] 4.13.23 + `@hono/node-server` 2.1.11, `jose` 6.2.18, `pg` 8.23.1 on [[_PostgreSQL|PostgreSQL]] 19.0, `argon2` 0.45.2, Vitest 5.1.2, TypeScript 7.0.2. `jose`, `pg`, `argon2` and Vitest have *no topic yet*.
- **Slice boundaries:** the [[_Job Board|Job Board]] spec puts the API in `apps/api` (Hono on Node), and that's where this lives. Users, jobs and saved jobs are a stub array (`stub-data.ts`); the real tables belong to the [[_Drizzle ORM|Drizzle ORM]] slice in `packages/db`. Only the `refresh_token` table is real here, because rotation *is* database behavior.
- **Added for this slice:** the mobile app is used by employers too (the topic's lessons only had candidates on it), and `refresh_token` gains an `issued_at` column for the idle limit.

| Feature | Concept it uses | Learn it in |
|---|---|---|
| Email + password sign-in, same error for every failure | Argon2id, generic errors, dummy hash | [[Auth Concepts Password Hashing]] |
| A 10-minute, ES256-signed access token | JWT claims, `typ: at+jwt`, verification options | [[Auth Concepts JWT]] |
| Signed in for weeks without a long-lived access token | access vs refresh tokens | [[Auth Concepts Access and Refresh Tokens]] |
| A replayed refresh token kills the sign-in | rotation, families, reuse detection | [[Auth Concepts Access and Refresh Tokens]] |
| Tokens kept out of web storage; no CSRF defense needed here | Bearer header vs cookies, keychain | [[Auth Concepts Token Storage and XSS]] · [[Auth Concepts CSRF and SameSite]] |
| Candidates and employers see different routes | roles → permissions, deny by default | [[Auth Concepts RBAC]] |
| Sam edits only Acme's jobs | ownership check (ReBAC-style rule) | [[Auth Concepts RBAC]] |
| Why the web app doesn't do this | sessions vs tokens | [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts Overview]] |

OAuth/OIDC has no feature here ([[Auth Concepts OAuth and OIDC]]). It comes back in Chapter 1's warning, because it is the stricter way to do the login step.

## The finished shape

```mermaid
flowchart LR
  APP["Mobile app<br/>tokens in the OS keychain"] -->|"email + password"| LOGIN["POST /api/auth/login<br/>auth/routes.ts"]
  APP -->|"refresh_token"| REF["POST /api/auth/refresh<br/>POST /api/auth/logout"]
  APP -->|"Bearer access token"| MW["requireAuth<br/>auth/middleware.ts"]
  LOGIN --> PW["password.ts<br/>Argon2id"]
  LOGIN --> MINT["jwt.ts<br/>mintAccessToken"]
  LOGIN --> FAM["refresh.ts<br/>issueFamily"]
  REF --> ROT["refresh.ts<br/>rotate / revokeFamilyOf"]
  REF --> MINT
  FAM --> DB[("PostgreSQL<br/>refresh_token")]
  ROT --> DB
  MW --> VER["jwt.ts<br/>verifyAccessToken"]
  MW --> JOBS["jobs/routes.ts"]
  JOBS --> RBAC["packages/auth/rbac.ts<br/>hasPermission, canUpdateJob"]
```
*Refresh tokens only ever reach the `/api/auth` routes and the database; the job routes see only the access token. RFC 6749: refresh tokens "are never sent to resource servers".*[^1]

```text
job-board/
├─ package.json                  # npm workspaces: apps/*, packages/*
├─ packages/
│  ├─ auth/
│  │  ├─ package.json            # @job-board/auth, exports ./rbac
│  │  └─ rbac.ts                 # roles → permissions, ownership (from the RBAC lesson, unchanged)
│  └─ db/
│     └─ refresh_token.sql       # the one real table this slice owns
└─ apps/api/
   ├─ package.json               # dependencies and scripts
   ├─ tsconfig.json              # strict type-check, no emit
   ├─ src/
   │  ├─ server.ts               # Node entry: pool, keys, serve()
   │  ├─ app.ts                  # createApp(): public routes, then the auth wall
   │  ├─ stub-data.ts            # users, jobs, saved jobs (Drizzle slice owns the real ones)
   │  ├─ auth/
   │  │  ├─ password.ts          # Argon2id login (from the Password Hashing lesson, unchanged)
   │  │  ├─ jwt.ts               # mint and verify access tokens
   │  │  ├─ refresh.ts           # issue, rotate (atomic), detect reuse, revoke
   │  │  ├─ middleware.ts        # requireAuth, requirePermission
   │  │  └─ routes.ts            # /login, /refresh, /logout
   │  └─ jobs/
   │     └─ routes.ts            # /saved-jobs, /jobs, /jobs/:id
   └─ test/
      └─ auth-flow.test.ts       # 19 tests over HTTP, real PostgreSQL
```

| File | Its job | Why it lives there |
|---|---|---|
| `package.json` (root) | declares the workspaces | so `@job-board/auth` resolves as a package, like in the real monorepo |
| `packages/auth/package.json` | names the package and its `./rbac` export | the web app can import the same rules later |
| `packages/auth/rbac.ts` | the permission map and `canUpdateJob` | shared: the web UI and the API must ask the same question |
| `packages/db/refresh_token.sql` | the `refresh_token` table | schema lives with the database package, per the spec |
| `apps/api/package.json` | pinned dependencies, `dev`/`typecheck`/`test` scripts | one deployable app, its own dependencies |
| `apps/api/tsconfig.json` | strict settings for `tsc` | per app, since the web app needs different ones |
| `apps/api/src/server.ts` | wires the pool and keys, starts the server | the only file that touches `process.env` and the network |
| `apps/api/src/app.ts` | builds the app from its parts | tests call `createApp()` with their own keys and DB |
| `apps/api/src/stub-data.ts` | fake rows | one file to delete when the Drizzle slice lands |
| `apps/api/src/auth/password.ts` | Argon2id hashing and login check | auth code the API owns |
| `apps/api/src/auth/jwt.ts` | access token format, in one place | mint and verify must agree on every claim |
| `apps/api/src/auth/refresh.ts` | every refresh-token SQL statement | the rotation rules are easiest to audit in one file |
| `apps/api/src/auth/middleware.ts` | "who is this?" and "may they?" | reused by every protected route |
| `apps/api/src/auth/routes.ts` | the three public endpoints | the only routes that see passwords and refresh tokens |
| `apps/api/src/jobs/routes.ts` | job endpoints with their permission checks | one file per feature area |
| `apps/api/test/auth-flow.test.ts` | the end-to-end proof | outside `src/`, so it never ships |

## The build, as a story

Each chapter goes: **we want → first idea → why it breaks → so instead → the file → now we have**.

### Chapter 1: Sign in once, stay signed in for weeks

- **We want:** Ada opens the app on Monday and is still signed in next week, without typing her password every 10 minutes.
- **First idea:** at login, return one JWT that lasts 30 days.
- **Why it breaks:** a JWT stays valid until `exp`, even after logout or a password change.[^2] A token stolen from a backup or a log works for the rest of the 30 days, and the server has no row to delete.
- **So instead:** two tokens with two jobs.[^1]
  - **Access token:** a 10-minute ES256 JWT sent on every call and checked without a DB lookup.
  - **Refresh token:** a random 256-bit string, stored only as a hash, sent only to `/api/auth/refresh`.
  - Each sign-in starts a **family** with a 30-day end date that rotation never extends.[^3]

Thinking, one decision per line:
- The access token is checked on every request → it must be cheap to verify → a signed JWT, verified with the public key.
- The refresh token is used rarely but is the bigger prize → it must be revocable → an opaque string looked up in PostgreSQL.
- Claims are readable by anyone with the token[^4] → only `sub`, `role` and `company_id` go in, never an email.

**Create `packages/db/refresh_token.sql`:** the table from [[Auth Concepts Access and Refresh Tokens]], plus `issued_at` for the idle limit in Chapter 5.
```sql
  issued_at   timestamptz not null default now(),  -- new in this slice: the idle limit counts from here
  expires_at  timestamptz not null,                -- copied from the first token: rotation never extends it
  used_at     timestamptz,                         -- set when rotated; a second use = reuse = theft
```

**Create `apps/api/src/auth/jwt.ts`:** the lesson's minting code, plus the `company_id` claim that ownership checks need.
```ts
export const ACCESS_TTL_SECONDS = 600              // 10 min: the longest a stolen or stale token works

  // role and company_id ride in the token so each request needs no DB lookup.
  // Anyone can read them, so nothing private goes here. A missing companyId is dropped by JSON.
  return new SignJWT({ role: user.role, company_id: user.companyId })
    .setProtectedHeader({ alg: "ES256", typ: "at+jwt" }) // typ: an access token, not an ID token
    // … iss, aud, sub, iat, jti as in the JWT lesson
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
```

**Create `apps/api/src/auth/routes.ts`:** the login route reuses `checkLogin` from [[Auth Concepts Password Hashing]] unchanged, so a wrong password and an unknown email cost the same time and get the same answer.[^5]
```ts
    .post("/login", async (c) => {
      const body = await readBody(c)
      const user = users.find((u) => u.email === str(body.email))
      const userId = await checkLogin(user, str(body.password), /* rehash callback */)
      // One answer for "no such email" and "wrong password", so emails can't be probed
      if (!user || !userId) return c.json({ error: "invalid_credentials" }, 401)
      return tokenResponse(c, keys, user, await issueFamily(db, user.id)) // a new family per sign-in
    })
```
The response borrows the field names of an OAuth token response (`access_token`, `token_type`, `expires_in`, `refresh_token`)[^6], so nothing about it is a custom format. It also sends `Cache-Control: no-store`, which RFC 6749 requires on any response carrying tokens.[^6]

> [!warning] A password login that returns tokens is close to a forbidden OAuth grant
> RFC 9700: "The resource owner password credentials grant MUST NOT be used", because the app handles the user's password and the flow can't do multi-step sign-in like MFA.[^7]
> Here the app and the API are both ours, so this is a first-party login, not a third party asking for Ada's password. The same weaknesses still apply. The stricter design runs the authorization code flow with PKCE in the system browser ([[Auth Concepts OAuth and OIDC]]). Everything from Chapter 2 on is identical either way, since it only starts once tokens exist.

**Now we have:** `POST /api/auth/login` returns `{ access_token, token_type: "Bearer", expires_in: 600, refresh_token }`. Test: *success returns a 10-minute ES256 access token and an opaque refresh token, uncached*.

### Chapter 2: Check the token on every request, deny by default

- **We want:** every job route knows who is calling, and nothing slips through unchecked.
- **First idea:** each handler reads the `Authorization` header and calls `decodeJwt()`.
- **Why it breaks:** `decodeJwt()` checks nothing, so a token with `alg: none` and `role: admin` would pass ([[Auth Concepts JWT]]). And a per-handler check is one forgotten line away from an open route. OWASP: check "on every request", through one central mechanism.[^8]
- **So instead:** one middleware that runs `jwtVerify` with every option from the JWT lesson, mounted once in front of everything except `/api/auth`.

**Pattern** (Hono middleware that adds a typed variable; see the Hono docs on `createMiddleware`[^9]):
```ts
export const requireX = createMiddleware<{ Variables: { x: X } }>(async (c, next) => {
  const x = await check(c.req.header("Authorization"))  // throws if not valid
  c.set("x", x)                                          // handlers read c.get("x")
  await next()                                           // returning a Response instead stops the chain
})
```

**Create `apps/api/src/auth/middleware.ts`:**
```ts
export const requireAuth = (publicKey: CryptoKey) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    const [scheme, token] = (c.req.header("Authorization") ?? "").split(" ")
    if (scheme !== "Bearer" || !token) return c.json({ error: "unauthenticated" }, 401)
    try {
      c.set("user", await verifyAccessToken(publicKey, token))
    } catch {
      return c.json({ error: "invalid_token" }, 401) // expired, forged, wrong audience: one answer
    }
    await next()
  })
```

**Create `apps/api/src/app.ts`:** where the wall goes up.
```ts
  const app = new Hono().basePath("/api")
  // Public: login, refresh, logout. Registered FIRST, because Hono runs handlers in registration order
  app.route("/auth", authRoutes(deps))
  // Deny by default: every route registered after this line needs a valid access token,
  // including paths that don't exist (401, not 404, for anonymous callers)
  app.use(requireAuth(deps.keys.publicKey))
  app.route("/", jobRoutes)
```

> [!warning] Found by breaking it: the order of two lines is a security decision
> Hono runs "handlers or middleware … in registration order".[^9] Swapping the two lines above put the wall in front of `/login` too. 15 of the 19 tests failed at once, because nobody could get a token.
> The reverse mistake is worse and silent: a public route registered *after* `app.use(requireAuth(...))` becomes protected, and a protected route mounted *before* it becomes public.

**The alternative:** Hono ships its own `hono/jwt` middleware, with `alg`, `iss`, `aud` and `typ` checks and less code to write.[^9] We use `jose` because the JWT lesson's `verifyAccessToken` already does the job, and one verifier means one place to audit.

**Now we have:** a missing, garbage, expired, `alg: none` or attacker-signed token gets a 401, and so does a refresh token sent as a Bearer token. Tests: the four in *access token checks*.

> [!tip] Why there's no CSRF token here
> The API reads credentials only from the `Authorization` header, which no browser adds on its own. CSRF needs a credential the browser sends automatically, like a cookie ([[Auth Concepts CSRF and SameSite]]). The price is that the app must store the tokens itself: in the OS keychain, never in web storage ([[Auth Concepts Token Storage and XSS]]).

### Chapter 3: Candidates and employers, and only your own company's jobs

- **We want:** Ada can list her saved jobs but can't post jobs. Sam can post and edit Acme's jobs. Gus can't touch Acme's.
- **First idea:** in each handler, `if (user.role !== "employer") return 403`.
- **Why it breaks:** a role check says "employers may edit jobs", so Gus (an employer) could edit Acme's job by changing the ID in the URL. OWASP calls this horizontal privilege escalation, "an especially common weakness".[^10] And role-name checks drift as roles are added.
- **So instead:** two questions, both from [[Auth Concepts RBAC]], with `packages/auth/rbac.ts` reused unchanged:
  1. Does the role have the **permission**? `requirePermission("job:create")` as route middleware.
  2. Is this **object** theirs? `canUpdateJob(user, job)` compares `user.companyId` with `job.companyId`.

```mermaid
flowchart TD
  R["PATCH /api/jobs/j_acme_1<br/>Bearer token"] --> A{"requireAuth:<br/>valid access token?"}
  A -->|"no"| E401["401"]
  A -->|"yes: user from claims"| F{"job exists?"}
  F -->|"no"| E404["404"]
  F -->|"yes"| C{"canUpdateJob:<br/>job:update-any, or<br/>job:update-own AND same company?"}
  C -->|"no"| E403["403 + log"]
  C -->|"yes"| OK["200: update"]
```
*Authentication first, then the permission, then the object. Anything not explicitly allowed is denied.*[^8][^11]

**Add `requirePermission` to `apps/api/src/auth/middleware.ts`:** it denies, logs, and stops before the handler runs. OWASP asks for consistent logging of authorization failures.[^12]
```ts
    if (!hasPermission(user, permission)) {
      console.warn("authz denied", { userId: user.id, role: user.role, permission, path: c.req.path })
      return c.json({ error: "forbidden" }, 403) // stop here: the handler never runs
    }
```

**Create `apps/api/src/jobs/routes.ts`:** three routes, three kinds of check.
```ts
  .get("/saved-jobs", requirePermission("savedJob:manage-own"), (c) => {
    const me = c.get("user")
    return c.json(savedJobs.filter((s) => s.userId === me.id)) // look up by owner, never by an ID from the URL
  })
  .post("/jobs", requirePermission("job:create"), async (c) => {
    // … read me and body, 400 if the title is missing
    // companyId comes from the token, never from the body: Sam can't post "as" Globex
    const job = { id: crypto.randomUUID(), companyId: me.companyId, title: body.title, status: "draft" as const }
    // … save, 201
  })
  .patch("/jobs/:id", async (c) => {
    // … read me, find the job, 404 if missing
    if (!canUpdateJob(me, job)) {
      // … log the denial
      return c.json({ error: "forbidden" }, 403)
    }
    // … apply the change, 200
  })
```
"My saved jobs" queries by the caller's ID, as OWASP recommends, so there's no ID to tamper with.[^13]

**Now we have:**

| Request | Ada (candidate) | Sam (Acme) | Gus (Globex) |
|---|---|---|---|
| `GET /api/saved-jobs` | 200, only her row | 403 | — |
| `POST /api/jobs` (body says `companyId: "c_globex"`) | 403 | 201, saved as `c_acme` | — |
| `PATCH /api/jobs/j_acme_1` | 403 | 200 | 403, logged |

Every cell is a test result.

> [!warning] The role in the token is up to 10 minutes stale
> Role and company come from the token, so changing them in the database doesn't reach requests right away. The test *a company change reaches the token at the next refresh* moves Sam to Globex. His old token could still edit Acme's job (200). After one refresh, the new token said `c_globex`: Acme's job gave 403, Globex's gave 200.
> That 10-minute window is the price of not reading the DB on every request ([[Auth Concepts RBAC]], [!ai] box). The refresh route re-reads the user row, so the window never exceeds the access token's life.

### Chapter 4: Refresh, and rotate on every use

- **We want:** when the access token expires, the app gets a new one silently.
- **First idea:** keep the refresh token valid for its 30 days and accept it as often as it's presented.
- **Why it breaks:** a copied refresh token then works for 30 days alongside the real app, and nothing ever notices. For public clients like a mobile app, RFC 9700 says refresh tokens "MUST be sender-constrained or use refresh token rotation".[^14][^15]
- **So instead:** **rotation.** Every refresh marks the presented token used, issues a successor in the same family with the same end date, and returns it.[^16][^3]

Then the first idea for *rotating* breaks too:
- **First idea:** `select` the row, check `used_at is null` in JavaScript, then `update` it and `insert` the successor.
- **Why it breaks:** two requests can both read "unused" before either writes. Run directly against PostgreSQL, 50 pairs of parallel calls to that version: **49 forked the family**, leaving two live tokens in one sign-in.
- **So instead:** one SQL statement that claims and inserts together. Only one caller can flip `used_at` from null. The same 50 pairs against this version: **0 forks**.

**Create `apps/api/src/auth/refresh.ts`:** the lesson's `rotate`, plus the idle limit and typed reasons.
```ts
  const claimed = await db.query<{ user_id: string }>(
    `with claimed as (
       update refresh_token set used_at = now()
       where token_hash = $1 and used_at is null and revoked_at is null
         and expires_at > now()                  -- the family's absolute end
         and issued_at > now() - $3::interval    -- the idle limit
       returning family_id, user_id, expires_at
     )
     insert into refresh_token (token_hash, family_id, user_id, expires_at)
     select $2, family_id, user_id, expires_at from claimed   -- same family, same end date
     returning user_id`,
    [sha256(presented), sha256(next), IDLE_LIFETIME],
  )
```
The end date is copied inside SQL. The lesson found that a round trip through a JS `Date` loses PostgreSQL's microseconds and quietly changes it.

**Now we have:** each refresh returns a new refresh token and a working access token. After three rotations the family has 4 tokens and exactly 1 end date (test: *rotation never extends the family's end date*).

### Chapter 5: Catch the thief, log out, expire idle sign-ins

- **We want:** if a stolen refresh token is ever used, the attacker's access ends, and we hear about it.
- **First idea:** reject the old token with an error and carry on.
- **Why it breaks:** the server can't tell who presented the old token: the thief or the real app. If the thief refreshed first, the thief now holds the live token, and rejecting the real app's attempt just logs out the wrong person.
- **So instead:** a used token coming back means theft, so **revoke the whole family**. Both parties lose the sign-in, and Ada logs in again.[^16]

```mermaid
sequenceDiagram
  participant App as Ada's app
  participant T as Thief (copied RT1)
  participant API as /api/auth/refresh
  participant DB as refresh_token
  App->>API: refresh_token=RT1
  API->>DB: claim RT1, insert RT2 (same family)
  API-->>App: 200, AT2 + RT2
  T->>API: refresh_token=RT1
  API->>DB: RT1 already used, so revoke the family
  API-->>T: 400 invalid_grant (and log the reuse)
  App->>API: refresh_token=RT2
  API->>DB: RT2 revoked
  API-->>App: 400 invalid_grant, so Ada signs in again
```
*Whoever comes second presents a used token, and that's the signal. The server can't tell thief from owner, so the whole family dies.*[^16]

**In `apps/api/src/auth/refresh.ts`:** when the claim fails, look the token up to learn why.
```ts
  if (known.used_at) {
    // REUSE: an already-rotated token came back. We can't tell thief from owner, so kill the whole family
    await db.query("update refresh_token set revoked_at = now() where family_id = $1 and revoked_at is null", [
      known.family_id,
    ])
    return { ok: false, reason: "reuse", familyId: known.family_id, userId: known.user_id }
  }
```

**In `apps/api/src/auth/routes.ts`:** every failure gets the same `400 invalid_grant`, which RFC 6749 defines for a refresh token that is "invalid, expired, revoked".[^17] Only reuse is logged, because only reuse means theft.
```ts
      if (!result.ok) {
        if (result.reason === "reuse") {
          console.warn("refresh token reuse: family revoked", { familyId: result.familyId, userId: result.userId })
        }
        return c.json({ error: "invalid_grant" }, 400) // RFC 6749 §5.2. The app's only move: sign in again
      }
```

Three more rules from the sources, all in the same file:
- **Logout** revokes the presented token's family (`revokeFamilyOf`), so this device is signed out and Ada's tablet isn't. RFC 9700 lists logout as a moment to revoke refresh tokens.[^16]
- **Idle limit:** a token not used for 7 days is dead. RFC 9700: refresh tokens "SHOULD expire if the client has been inactive for some time".[^16] An idle token is just dead, not reused, so it's not logged.
- **One family per sign-in:** reuse on the phone leaves the tablet's family alone.

**Now we have:** the theft scenario above, run for real (tests *a replayed old token revokes the whole family, and it is logged*, *reuse in one family leaves the user's other devices signed in*, *a token idle for more than 7 days is dead*, *logout kills the refresh token*).

> [!warning] Logout doesn't kill the access token
> After logout, the refresh token is dead, but the access token still gets 200 until its `exp`. The test asserts this on purpose. It's the JWT revocation problem ([[Auth Concepts JWT]]), bounded here by the 10-minute life. If that's too long, add a `jti` deny list.[^2]

> [!warning] Your own app can trip the alarm
> Two refreshes fired at once with the same token: one won, the other looked like reuse and revoked the family (test *two refreshes racing with the same token*). The fix is in the client: only one refresh in flight, and other requests wait for it ([[Auth Concepts Access and Refresh Tokens]]).

### Chapter 6: Prove it with tests

- **We want:** proof that every chapter's promise holds, rerunnable after every change.
- **First idea:** unit-test `rotate()` with a mocked `pg` client.
- **Why it breaks:** the parts most likely to be wrong are database behavior: the atomic claim, the copied end date, the race. A mock returns whatever we tell it, so those tests would pass against the broken select-then-update version.
- **So instead:** one test file that drives the real app through `app.request()` (Hono's in-process request helper[^18]) against a real PostgreSQL database, plus one test that calls `rotate()` directly in parallel.

**Create `apps/api/test/auth-flow.test.ts`:**
```ts
if (!process.env.DATABASE_URL) throw new Error("set DATABASE_URL to a throwaway test database")
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const keys = await generateKeyPair("ES256")
const app = createApp({ db, keys }) // the same app server.ts serves, with test keys

  test("rotate() under a real race: 20 parallel pairs, never two winners", async () => {
    for (let i = 0; i < 20; i++) {
      const token = await issueFamily(db, "u_ada")
      const results = await Promise.all([rotate(db, token), rotate(db, token)])
      expect(results.filter((r) => r.ok)).toHaveLength(1) // a fork would leave two live tokens in one family
    }
  })
```

The suite was checked by breaking the code on purpose. Each break was caught:

| Deliberate bug | Tests that failed |
|---|---|
| `app.use(requireAuth(...))` moved above the auth routes | 15 of 19 (nobody could log in) |
| reuse detected but the family not revoked | 2 (replay and racing-refresh tests) |
| `companyId` taken from the request body | 1 (posting a job) |
| select-then-update `rotate()` | 2 (the direct race test, and the idle test, since that version also skipped the idle check) |

> [!warning] The HTTP-level race test didn't catch the broken rotate
> The test that fires two `/refresh` requests at once still passed against the select-then-update version (5 runs out of 5). Through the whole request pipeline, the two calls rarely reached the database at the same moment. Only calling `rotate()` directly, in parallel, failed it. A race test proves something only once you've seen it fail against the broken version.

**Now we have:** 19 passing tests; the list is in the Verified box below.

## Run it

```bash
# job-board/: the root package.json declares the workspaces
npm i
npm install-scripts approve argon2 esbuild && npm rebuild argon2 esbuild  # npm 11 asks before native install scripts run
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/job_board_test
psql "$DATABASE_URL" -f packages/db/refresh_token.sql
cd apps/api
npm run typecheck   # tsc -p .
npm test            # vitest run: 19 tests (they truncate refresh_token, so use a throwaway DB)
npm run dev         # http://localhost:8787/api
```

**You should see** (real output from `curl` against the running server):

| Request | Response |
|---|---|
| `POST /api/auth/login` as Ada | `{"access_token":"eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCJ9…", …}` |
| `GET /api/saved-jobs` with her token | `[{"userId":"u_ada","jobId":"j_acme_1",…}] 200` |
| `POST /api/jobs` with her token | `{"error":"forbidden"} 403`, and the server logs `authz denied { userId: 'u_ada', … permission: 'job:create' }` |
| `POST /api/auth/refresh` with RT1 | a new pair with RT2 |
| the same RT1 again | `{"error":"invalid_grant"} 400`, and the server logs `refresh token reuse: family revoked` |
| RT2 | `{"error":"invalid_grant"} 400` |

## Verified

> [!ai] Verified (2026-11-29): type-checked, tested and run
> **Versions:** Node 24.22.3, TypeScript 7.0.2, hono 4.13.23, @hono/node-server 2.1.11, jose 6.2.18, pg 8.23.1, argon2 0.45.2, vitest 5.1.2, tsx 4.23.15, @types/node 26.6.11, @types/pg 8.23.1, PostgreSQL 19.0, in an npm-workspaces copy of the tree above.
> - `tsc -p .` (strict, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`) passes with no errors over `src/` and `test/`.
> - `vitest run`: **19/19 passed**. Login: same answer for wrong password and unknown email · 10-minute ES256 `at+jwt` token, opaque refresh token, `Cache-Control: no-store` · no `company_id` for candidates. Access token: no token, garbage, or refresh token as Bearer → 401 · unknown path → 401 without a token, 404 with one · expired 15 min ago → 401 · `alg: none` and attacker-key tokens → 401. RBAC: saved jobs (own rows only; employer 403) · posting (candidate 403; body `companyId` ignored) · editing (owner 200, other company 403 and logged, candidate 403, missing 404) · company change applies at next refresh. Refresh: rotation · replay revokes the family and is logged · other devices unaffected · 4 tokens, 1 end date · idle 8 days → dead, not logged · logout kills refresh, access token still 200 · racing refreshes: one 200, one 400, family revoked · direct `rotate()` race: 20 pairs, always one winner.
> - The four deliberate bugs in Chapter 6 were each applied, run and reverted. The 49/50 vs 0/50 fork counts come from a separate script calling the naive and the real `rotate()` 50 times each.
> - `server.ts` ran under `tsx` and answered the `curl` requests in "Run it" with the outputs shown.
> - Every "Full code" box below is byte-identical to the files that passed. `rbac.ts` and `password.ts` are byte-identical to their lessons.
> - **Not verified:** a real mobile client, keychain storage, or behavior behind a proxy or load balancer. The `npm install-scripts approve` step is what npm 11.19.1 asked for here; other npm versions may not ask.

## The code

> [!example]- Full code: `package.json`: workspaces root
> ```json
> {
>   "name": "job-board",
>   "private": true,
>   "type": "module",
>   "workspaces": [
>     "apps/*",
>     "packages/*"
>   ],
>   "allowScripts": {
>     "argon2@0.45.2": true,
>     "esbuild@0.28.2": true
>   }
> }
> ```

> [!example]- Full code: `packages/auth/package.json`: the shared auth package
> ```json
> {
>   "name": "@job-board/auth",
>   "private": true,
>   "type": "module",
>   "exports": { "./rbac": "./rbac.ts" }
> }
> ```

> [!example]- Full code: `packages/auth/rbac.ts`: roles, permissions, ownership (unchanged from [[Auth Concepts RBAC]])
> ```ts
> export type Role = "candidate" | "employer" | "admin"
> export type User = { id: string; role: Role; companyId?: string }
>
> // 1. Roles → permissions. Code checks permissions, never role names.
> const PERMISSIONS = {
>   candidate: ["job:read", "application:create", "application:read-own", "savedJob:manage-own"],
>   employer:  ["job:read", "job:create", "job:update-own", "application:read-for-own-jobs"],
>   admin:     ["job:read", "job:update-any", "analytics:read"],
> } as const satisfies Record<Role, readonly string[]>
>
> export type Permission = (typeof PERMISSIONS)[Role][number]
>
> export function hasPermission(user: User, p: Permission): boolean {
>   const granted: readonly string[] = Object.hasOwn(PERMISSIONS, user.role) ? PERMISSIONS[user.role] : [] // unknown role → nothing
>   return granted.includes(p) // not listed → false: deny by default
> }
>
> // 2. Ownership: RBAC alone can't say "only YOUR company's jobs"
> type Job = { id: string; companyId: string }
> export function canUpdateJob(user: User, job: Job): boolean {
>   if (hasPermission(user, "job:update-any")) return true
>   return hasPermission(user, "job:update-own") && user.companyId === job.companyId // the object-level check
> }
> ```

> [!example]- Full code: `packages/db/refresh_token.sql`: the refresh token table
> ```sql
> create table if not exists refresh_token (
>   token_hash  bytea primary key,                   -- sha256(token); the raw token only lives on the device
>   family_id   uuid not null,                       -- every rotation of one sign-in shares this
>   user_id     text not null,
>   issued_at   timestamptz not null default now(),  -- new in this slice: the idle limit counts from here
>   expires_at  timestamptz not null,                -- copied from the first token: rotation never extends it
>   used_at     timestamptz,                         -- set when rotated; a second use = reuse = theft
>   revoked_at  timestamptz                          -- set on logout or detected reuse
> );
> create index if not exists refresh_token_family on refresh_token (family_id);
> ```

> [!example]- Full code: `apps/api/package.json`: dependencies and scripts
> ```json
> {
>   "name": "@job-board/api",
>   "private": true,
>   "type": "module",
>   "scripts": {
>     "dev": "tsx watch src/server.ts",
>     "typecheck": "tsc -p .",
>     "test": "vitest run"
>   },
>   "dependencies": {
>     "@hono/node-server": "2.1.11",
>     "@job-board/auth": "*",
>     "argon2": "0.45.2",
>     "hono": "4.13.23",
>     "jose": "6.2.18",
>     "pg": "8.23.1"
>   },
>   "devDependencies": {
>     "@types/node": "26.6.11",
>     "@types/pg": "8.23.1",
>     "tsx": "4.23.15",
>     "typescript": "7.0.2",
>     "vitest": "5.1.2"
>   }
> }
> ```

> [!example]- Full code: `apps/api/tsconfig.json`: strict type-check
> ```json
> {
>   "compilerOptions": {
>     "target": "ES2024",
>     "lib": ["ES2024"],
>     "module": "ESNext",
>     "moduleResolution": "bundler",
>     "types": ["node"],
>     "strict": true,
>     "noUncheckedIndexedAccess": true,
>     "verbatimModuleSyntax": true,
>     "skipLibCheck": true,
>     "noEmit": true
>   },
>   "include": ["src", "test"]
> }
> ```

> [!example]- Full code: `apps/api/src/server.ts`: Node entry
> ```ts
> import { serve } from "@hono/node-server"
> import { generateKeyPair } from "jose"
> import pg from "pg"
> import { createApp } from "./app"
>
> const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
> // Dev only: a fresh key pair per start, so every access token dies on restart.
> // Production loads the private key from a secrets store (see the JWT lesson).
> const keys = await generateKeyPair("ES256")
>
> const port = Number(process.env.PORT ?? 8787)
> serve({ fetch: createApp({ db, keys }).fetch, port })
> console.log(`job board API on http://localhost:${port}/api`)
> ```

> [!example]- Full code: `apps/api/src/app.ts`: public routes, then the auth wall
> ```ts
> import { Hono } from "hono"
> import { requireAuth } from "./auth/middleware"
> import { authRoutes, type Deps } from "./auth/routes"
> import { jobRoutes } from "./jobs/routes"
>
> export function createApp(deps: Deps) {
>   const app = new Hono().basePath("/api")
>   // Public: login, refresh, logout. Registered FIRST, because Hono runs handlers in registration order
>   app.route("/auth", authRoutes(deps))
>   // Deny by default: every route registered after this line needs a valid access token,
>   // including paths that don't exist (401, not 404, for anonymous callers)
>   app.use(requireAuth(deps.keys.publicKey))
>   app.route("/", jobRoutes)
>   return app
> }
> ```

> [!example]- Full code: `apps/api/src/stub-data.ts`: stand-in users, jobs and saved jobs
> ```ts
> import type { User } from "@job-board/auth/rbac"
> import { hashPassword } from "./auth/password"
>
> // Stand-ins for packages/db: the Drizzle ORM slice owns the real tables.
> // Only the fields this slice reads; names follow the Job Board spec.
> export type UserRow = User & { email: string; name: string; passwordHash: string }
> type JobRow = { id: string; companyId: string; title: string; status: "draft" | "open" | "closed" }
> type SavedJobRow = { userId: string; jobId: string; savedAt: string }
>
> export const users: UserRow[] = [
>   { id: "u_ada", email: "ada@example.com", name: "Ada", role: "candidate", passwordHash: await hashPassword("ada-correct-horse") },
>   { id: "u_sam", email: "sam@acme.example", name: "Sam", role: "employer", companyId: "c_acme", passwordHash: await hashPassword("sam-battery-staple") },
>   { id: "u_gus", email: "gus@globex.example", name: "Gus", role: "employer", companyId: "c_globex", passwordHash: await hashPassword("gus-tr0ub4dor") },
> ]
>
> export const jobs: JobRow[] = [
>   { id: "j_acme_1", companyId: "c_acme", title: "Backend Engineer", status: "open" },
>   { id: "j_globex_1", companyId: "c_globex", title: "Data Analyst", status: "open" },
> ]
>
> export const savedJobs: SavedJobRow[] = [
>   { userId: "u_ada", jobId: "j_acme_1", savedAt: "2026-11-28T10:00:00Z" },
>   { userId: "u_other", jobId: "j_globex_1", savedAt: "2026-11-28T11:00:00Z" }, // someone else's: must never leak
> ]
> ```

> [!example]- Full code: `apps/api/src/auth/password.ts`: Argon2id login (unchanged from [[Auth Concepts Password Hashing]])
> ```ts
> import * as argon2 from "argon2"
>
> // OWASP minimum config #2: m=19456 KiB (19 MiB), t=2, p=1
> const PARAMS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const
>
> export async function hashPassword(plain: string): Promise<string> {
>   return argon2.hash(plain, PARAMS) // salt is generated for you and stored inside the PHC string
> }
>
> // A hash of a random password, used when the email doesn't exist,
> // so "unknown email" costs the same time as "wrong password"
> const DUMMY_HASH = await hashPassword(crypto.randomUUID())
>
> type UserRow = { id: string; passwordHash: string }
>
> export async function checkLogin(
>   user: UserRow | undefined,
>   plain: string,
>   saveNewHash: (userId: string, hash: string) => Promise<void>,
> ): Promise<string | null> {
>   const ok = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, plain) // always do the slow work
>   if (!user || !ok) return null // one generic failure, whatever the reason
>   if (argon2.needsRehash(user.passwordHash, PARAMS)) {
>     await saveNewHash(user.id, await hashPassword(plain)) // upgrade old params while we have the plaintext
>   }
>   return user.id
> }
> ```

> [!example]- Full code: `apps/api/src/auth/jwt.ts`: mint and verify access tokens
> ```ts
> import { SignJWT, jwtVerify, type CryptoKey } from "jose"
> import type { Role, User } from "@job-board/auth/rbac"
>
> export const ISSUER = "https://jobs.example"       // who minted it
> export const AUDIENCE = "https://jobs.example/api" // who may accept it
> export const ACCESS_TTL_SECONDS = 600              // 10 min: the longest a stolen or stale token works
>
> export type KeyPair = { privateKey: CryptoKey; publicKey: CryptoKey }
>
> export async function mintAccessToken(privateKey: CryptoKey, user: User): Promise<string> {
>   // role and company_id ride in the token so each request needs no DB lookup.
>   // Anyone can read them, so nothing private goes here. A missing companyId is dropped by JSON.
>   return new SignJWT({ role: user.role, company_id: user.companyId })
>     .setProtectedHeader({ alg: "ES256", typ: "at+jwt" }) // typ: an access token, not an ID token
>     .setIssuer(ISSUER)
>     .setAudience(AUDIENCE)
>     .setSubject(user.id)
>     .setIssuedAt()
>     .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
>     .setJti(crypto.randomUUID())
>     .sign(privateKey)
> }
>
> export async function verifyAccessToken(publicKey: CryptoKey, token: string): Promise<User> {
>   const { payload } = await jwtVerify(token, publicKey, {
>     algorithms: ["ES256"],          // allowlist: "none" and HS256 tricks are refused
>     issuer: ISSUER,
>     audience: AUDIENCE,
>     typ: "at+jwt",
>     requiredClaims: ["exp", "sub"],
>     clockTolerance: 30,             // seconds of clock skew allowed on exp/nbf
>   })
>   // jose checked the signature and the registered claims. Our own claims we check by hand.
>   if (typeof payload.sub !== "string" || typeof payload.role !== "string") throw new Error("malformed claims")
>   const companyId = typeof payload.company_id === "string" ? payload.company_id : undefined
>   // The cast is safe to make: an unknown role gets no permissions (hasPermission denies it)
>   return { id: payload.sub, role: payload.role as Role, companyId }
> }
> ```

> [!example]- Full code: `apps/api/src/auth/refresh.ts`: issue, rotate, detect reuse, revoke
> ```ts
> import { randomBytes, createHash, randomUUID } from "node:crypto"
> import type { Pool } from "pg"
>
> const FAMILY_LIFETIME = "30 days" // absolute cap for one sign-in, however often it refreshes
> const IDLE_LIFETIME = "7 days"    // a token not used for this long dies (the app sat unused)
> const sha256 = (s: string) => createHash("sha256").update(s).digest()
> const newToken = () => randomBytes(32).toString("base64url") // opaque, 256 bits; not a JWT
>
> export async function issueFamily(db: Pool, userId: string): Promise<string> {
>   const token = newToken()
>   await db.query(
>     `insert into refresh_token (token_hash, family_id, user_id, expires_at)
>      values ($1, $2, $3, now() + $4::interval)`,
>     [sha256(token), randomUUID(), userId, FAMILY_LIFETIME],
>   )
>   return token
> }
>
> export type RotateResult =
>   | { ok: true; userId: string; refreshToken: string }
>   | { ok: false; reason: "reuse"; familyId: string; userId: string } // theft signal: log it
>   | { ok: false; reason: "dead" | "unknown" }                         // revoked, expired, idle, or never ours
>
> export async function rotate(db: Pool, presented: string): Promise<RotateResult> {
>   // One statement: claim the old token (only if still live) AND insert its successor.
>   // Only one caller can flip used_at from null, so two racing refreshes can't both win.
>   const next = newToken()
>   const claimed = await db.query<{ user_id: string }>(
>     `with claimed as (
>        update refresh_token set used_at = now()
>        where token_hash = $1 and used_at is null and revoked_at is null
>          and expires_at > now()                  -- the family's absolute end
>          and issued_at > now() - $3::interval    -- the idle limit
>        returning family_id, user_id, expires_at
>      )
>      insert into refresh_token (token_hash, family_id, user_id, expires_at)
>      select $2, family_id, user_id, expires_at from claimed   -- same family, same end date
>      returning user_id`,
>     [sha256(presented), sha256(next), IDLE_LIFETIME],
>   )
>   const row = claimed.rows[0]
>   if (row) return { ok: true, userId: row.user_id, refreshToken: next }
>
>   // Not claimable: find out why
>   const { rows } = await db.query<{ family_id: string; user_id: string; used_at: Date | null }>(
>     "select family_id, user_id, used_at from refresh_token where token_hash = $1",
>     [sha256(presented)],
>   )
>   const known = rows[0]
>   if (!known) return { ok: false, reason: "unknown" }
>   if (known.used_at) {
>     // REUSE: an already-rotated token came back. We can't tell thief from owner, so kill the whole family
>     await db.query("update refresh_token set revoked_at = now() where family_id = $1 and revoked_at is null", [
>       known.family_id,
>     ])
>     return { ok: false, reason: "reuse", familyId: known.family_id, userId: known.user_id }
>   }
>   return { ok: false, reason: "dead" }
> }
>
> export async function revokeFamilyOf(db: Pool, presented: string): Promise<void> {
>   // Logout: end this one sign-in (this device), not the user's other devices
>   await db.query(
>     `update refresh_token set revoked_at = now()
>      where revoked_at is null
>        and family_id = (select family_id from refresh_token where token_hash = $1)`,
>     [sha256(presented)],
>   )
> }
> ```

> [!example]- Full code: `apps/api/src/auth/middleware.ts`: requireAuth and requirePermission
> ```ts
> import { createMiddleware } from "hono/factory"
> import type { CryptoKey } from "jose"
> import { hasPermission, type Permission, type User } from "@job-board/auth/rbac"
> import { verifyAccessToken } from "./jwt"
>
> // What the auth middleware hands to every handler after it: c.get("user")
> export type AuthEnv = { Variables: { user: User } }
>
> export const requireAuth = (publicKey: CryptoKey) =>
>   createMiddleware<AuthEnv>(async (c, next) => {
>     const [scheme, token] = (c.req.header("Authorization") ?? "").split(" ")
>     if (scheme !== "Bearer" || !token) return c.json({ error: "unauthenticated" }, 401)
>     try {
>       c.set("user", await verifyAccessToken(publicKey, token))
>     } catch {
>       return c.json({ error: "invalid_token" }, 401) // expired, forged, wrong audience: one answer
>     }
>     await next()
>   })
>
> export const requirePermission = (permission: Permission) =>
>   createMiddleware<AuthEnv>(async (c, next) => {
>     const user = c.get("user")
>     if (!hasPermission(user, permission)) {
>       console.warn("authz denied", { userId: user.id, role: user.role, permission, path: c.req.path })
>       return c.json({ error: "forbidden" }, 403) // stop here: the handler never runs
>     }
>     await next()
>   })
> ```

> [!example]- Full code: `apps/api/src/auth/routes.ts`: login, refresh, logout
> ```ts
> import { Hono, type Context } from "hono"
> import type { Pool } from "pg"
> import { users, type UserRow } from "../stub-data"
> import { ACCESS_TTL_SECONDS, mintAccessToken, type KeyPair } from "./jwt"
> import { checkLogin } from "./password"
> import { issueFamily, revokeFamilyOf, rotate } from "./refresh"
>
> export type Deps = { db: Pool; keys: KeyPair }
>
> // Bodies come from the network: read them as unknown and pick strings out by hand
> async function readBody(c: Context): Promise<Record<string, unknown>> {
>   const body: unknown = await c.req.json().catch(() => null)
>   return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {}
> }
> const str = (v: unknown) => (typeof v === "string" ? v : "")
>
> async function tokenResponse(c: Context, keys: KeyPair, user: UserRow, refreshToken: string) {
>   c.header("Cache-Control", "no-store") // RFC 6749 §5.1: token responses must never be cached
>   c.header("Pragma", "no-cache")
>   return c.json({
>     access_token: await mintAccessToken(keys.privateKey, user), // role + company read from the user row NOW
>     token_type: "Bearer",
>     expires_in: ACCESS_TTL_SECONDS,
>     refresh_token: refreshToken,
>   })
> }
>
> export function authRoutes({ db, keys }: Deps) {
>   return new Hono()
>     .post("/login", async (c) => {
>       const body = await readBody(c)
>       const user = users.find((u) => u.email === str(body.email))
>       const userId = await checkLogin(user, str(body.password), async (id, hash) => {
>         const row = users.find((u) => u.id === id)
>         if (row) row.passwordHash = hash // rehash on login when the Argon2 params were raised
>       })
>       // One answer for "no such email" and "wrong password", so emails can't be probed
>       if (!user || !userId) return c.json({ error: "invalid_credentials" }, 401)
>       return tokenResponse(c, keys, user, await issueFamily(db, user.id)) // a new family per sign-in
>     })
>     .post("/refresh", async (c) => {
>       const result = await rotate(db, str((await readBody(c)).refresh_token))
>       if (!result.ok) {
>         if (result.reason === "reuse") {
>           console.warn("refresh token reuse: family revoked", { familyId: result.familyId, userId: result.userId })
>         }
>         return c.json({ error: "invalid_grant" }, 400) // RFC 6749 §5.2. The app's only move: sign in again
>       }
>       const user = users.find((u) => u.id === result.userId)
>       if (!user) return c.json({ error: "invalid_grant" }, 400) // account deleted since sign-in
>       return tokenResponse(c, keys, user, result.refreshToken)
>     })
>     .post("/logout", async (c) => {
>       await revokeFamilyOf(db, str((await readBody(c)).refresh_token))
>       return c.body(null, 204) // same answer whatever was sent
>     })
> }
> ```

> [!example]- Full code: `apps/api/src/jobs/routes.ts`: job routes with permission and ownership checks
> ```ts
> import { Hono } from "hono"
> import { canUpdateJob } from "@job-board/auth/rbac"
> import { requirePermission, type AuthEnv } from "../auth/middleware"
> import { jobs, savedJobs } from "../stub-data"
>
> // Every route here runs after requireAuth (see app.ts), so c.get("user") is always set
> export const jobRoutes = new Hono<AuthEnv>()
>   .get("/saved-jobs", requirePermission("savedJob:manage-own"), (c) => {
>     const me = c.get("user")
>     return c.json(savedJobs.filter((s) => s.userId === me.id)) // look up by owner, never by an ID from the URL
>   })
>   .post("/jobs", requirePermission("job:create"), async (c) => {
>     const me = c.get("user")
>     const body: { title?: unknown } = await c.req.json().catch(() => ({}))
>     if (typeof body.title !== "string" || !me.companyId) return c.json({ error: "invalid_request" }, 400)
>     // companyId comes from the token, never from the body: Sam can't post "as" Globex
>     const job = { id: crypto.randomUUID(), companyId: me.companyId, title: body.title, status: "draft" as const }
>     jobs.push(job)
>     return c.json(job, 201)
>   })
>   .patch("/jobs/:id", async (c) => {
>     const me = c.get("user")
>     const job = jobs.find((j) => j.id === c.req.param("id"))
>     if (!job) return c.json({ error: "not_found" }, 404)
>     if (!canUpdateJob(me, job)) {
>       // role check AND ownership check, in one function from packages/auth
>       console.warn("authz denied", { userId: me.id, role: me.role, jobId: job.id, path: c.req.path })
>       return c.json({ error: "forbidden" }, 403)
>     }
>     const body: { title?: unknown } = await c.req.json().catch(() => ({}))
>     if (typeof body.title === "string") job.title = body.title
>     return c.json(job)
>   })
> ```

> [!example]- Full code: `apps/api/test/auth-flow.test.ts`: the 19 tests
> ```ts
> import { readFile } from "node:fs/promises"
> import { SignJWT, decodeJwt, decodeProtectedHeader, generateKeyPair } from "jose"
> import pg from "pg"
> import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
> import { createApp } from "../src/app"
> import { AUDIENCE, ISSUER } from "../src/auth/jwt"
> import { issueFamily, rotate } from "../src/auth/refresh"
> import { users } from "../src/stub-data"
>
> // A real PostgreSQL database: the atomic claim and the race are DB behavior, so no mocks
> if (!process.env.DATABASE_URL) throw new Error("set DATABASE_URL to a throwaway test database")
> const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
> const keys = await generateKeyPair("ES256")
> const app = createApp({ db, keys })
>
> beforeAll(async () => {
>   await db.query(await readFile(new URL("../../../packages/db/refresh_token.sql", import.meta.url), "utf8"))
> })
> beforeEach(async () => {
>   await db.query("truncate refresh_token")
>   vi.restoreAllMocks()
> })
> afterAll(() => db.end())
>
> // ---- helpers: what the mobile app would send ----
> type Tokens = { access_token: string; token_type: string; expires_in: number; refresh_token: string }
> const ADA = { email: "ada@example.com", password: "ada-correct-horse" }
> const SAM = { email: "sam@acme.example", password: "sam-battery-staple" }
> const GUS = { email: "gus@globex.example", password: "gus-tr0ub4dor" }
>
> const post = (path: string, body: unknown, token?: string) =>
>   app.request(path, {
>     method: "POST",
>     headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
>     body: JSON.stringify(body),
>   })
> const patch = (path: string, body: unknown, token: string) =>
>   app.request(path, {
>     method: "PATCH",
>     headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
>     body: JSON.stringify(body),
>   })
> const get = (path: string, token?: string) =>
>   app.request(path, token ? { headers: { Authorization: `Bearer ${token}` } } : {})
>
> async function login(who: { email: string; password: string }): Promise<Tokens> {
>   const res = await post("/api/auth/login", who)
>   expect(res.status).toBe(200)
>   return (await res.json()) as Tokens
> }
> const refresh = (refreshToken: string) => post("/api/auth/refresh", { refresh_token: refreshToken })
>
> describe("login", () => {
>   test("wrong password and unknown email get the same answer", async () => {
>     const wrong = await post("/api/auth/login", { ...ADA, password: "nope" })
>     const unknown = await post("/api/auth/login", { email: "who@example.com", password: "nope" })
>     expect(wrong.status).toBe(401)
>     expect(unknown.status).toBe(401)
>     expect(await wrong.json()).toEqual(await unknown.json())
>   })
>
>   test("success returns a 10-minute ES256 access token and an opaque refresh token, uncached", async () => {
>     const res = await post("/api/auth/login", SAM)
>     expect(res.headers.get("Cache-Control")).toBe("no-store")
>     const t = (await res.json()) as Tokens
>     expect(t.token_type).toBe("Bearer")
>     expect(t.expires_in).toBe(600)
>     expect(decodeProtectedHeader(t.access_token)).toEqual({ alg: "ES256", typ: "at+jwt" })
>     const claims = decodeJwt(t.access_token) // readable without any key: nothing secret inside
>     expect(claims).toMatchObject({ sub: "u_sam", role: "employer", company_id: "c_acme", iss: ISSUER, aud: AUDIENCE })
>     expect(claims.exp! - claims.iat!).toBe(600)
>     expect(t.refresh_token.split(".")).toHaveLength(1) // not a JWT: a random string the DB knows
>   })
>
>   test("a candidate's token has no company_id claim", async () => {
>     const t = await login(ADA)
>     expect(decodeJwt(t.access_token)).not.toHaveProperty("company_id")
>   })
> })
>
> describe("access token checks", () => {
>   test("no token, a garbage token, or a refresh token as Bearer: 401", async () => {
>     const t = await login(ADA)
>     expect((await get("/api/saved-jobs")).status).toBe(401)
>     expect((await get("/api/saved-jobs", "garbage")).status).toBe(401)
>     expect((await get("/api/saved-jobs", t.refresh_token)).status).toBe(401)
>   })
>
>   test("deny by default: unknown paths need a token too", async () => {
>     const t = await login(ADA)
>     expect((await get("/api/does-not-exist")).status).toBe(401)
>     expect((await get("/api/does-not-exist", t.access_token)).status).toBe(404)
>   })
>
>   test("expired 15 minutes ago (beyond the 30 s leeway): 401", async () => {
>     const now = Math.floor(Date.now() / 1000)
>     const expired = await new SignJWT({ role: "candidate" })
>       .setProtectedHeader({ alg: "ES256", typ: "at+jwt" })
>       .setIssuer(ISSUER).setAudience(AUDIENCE).setSubject("u_ada")
>       .setIssuedAt(now - 1500).setExpirationTime(now - 900)
>       .sign(keys.privateKey) // OUR key: only the expiry is wrong
>     const res = await get("/api/saved-jobs", expired)
>     expect(res.status).toBe(401)
>     expect(await res.json()).toEqual({ error: "invalid_token" })
>   })
>
>   test("forged admin tokens (alg none, attacker's own key): 401", async () => {
>     const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url")
>     const claims = { sub: "u_ada", role: "admin", iss: ISSUER, aud: AUDIENCE, exp: Math.floor(Date.now() / 1000) + 600 }
>     const algNone = `${b64({ alg: "none", typ: "at+jwt" })}.${b64(claims)}.`
>     const attacker = await generateKeyPair("ES256")
>     const otherKey = await new SignJWT(claims).setProtectedHeader({ alg: "ES256", typ: "at+jwt" }).sign(attacker.privateKey)
>     expect((await get("/api/saved-jobs", algNone)).status).toBe(401)
>     expect((await get("/api/saved-jobs", otherKey)).status).toBe(401)
>   })
> })
>
> describe("RBAC: permissions, then ownership", () => {
>   test("saved jobs: candidates only, and only their own rows", async () => {
>     const ada = await login(ADA)
>     const sam = await login(SAM)
>     const res = await get("/api/saved-jobs", ada.access_token)
>     expect(res.status).toBe(200)
>     expect(await res.json()).toEqual([{ userId: "u_ada", jobId: "j_acme_1", savedAt: "2026-11-28T10:00:00Z" }])
>     expect((await get("/api/saved-jobs", sam.access_token)).status).toBe(403)
>   })
>
>   test("posting a job: employers only, and the company comes from the token, not the body", async () => {
>     vi.spyOn(console, "warn").mockImplementation(() => {})
>     const ada = await login(ADA)
>     const sam = await login(SAM)
>     expect((await post("/api/jobs", { title: "Spy" }, ada.access_token)).status).toBe(403)
>     const res = await post("/api/jobs", { title: "Frontend Engineer", companyId: "c_globex" }, sam.access_token)
>     expect(res.status).toBe(201)
>     expect(await res.json()).toMatchObject({ companyId: "c_acme", title: "Frontend Engineer" })
>   })
>
>   test("editing a job: only the owning company's employer", async () => {
>     const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
>     const [ada, sam, gus] = [await login(ADA), await login(SAM), await login(GUS)]
>     expect((await patch("/api/jobs/j_acme_1", { title: "Senior Backend Engineer" }, sam.access_token)).status).toBe(200)
>     expect((await patch("/api/jobs/j_acme_1", { title: "Hacked" }, gus.access_token)).status).toBe(403)
>     expect((await patch("/api/jobs/j_acme_1", { title: "Hacked" }, ada.access_token)).status).toBe(403)
>     expect((await patch("/api/jobs/nope", { title: "x" }, sam.access_token)).status).toBe(404)
>     expect(warn).toHaveBeenCalledWith("authz denied", expect.objectContaining({ userId: "u_gus", jobId: "j_acme_1" }))
>   })
>
>   test("a company change reaches the token at the next refresh, not before", async () => {
>     const sam = users.find((u) => u.id === "u_sam")!
>     const before = await login(SAM)
>     sam.companyId = "c_globex" // Sam moves to Globex (in the DB)
>     try {
>       // the OLD access token still says c_acme until it expires: the 10-minute window
>       expect((await patch("/api/jobs/j_acme_1", {}, before.access_token)).status).toBe(200)
>       const after = (await (await refresh(before.refresh_token)).json()) as Tokens
>       expect(decodeJwt(after.access_token).company_id).toBe("c_globex")
>       vi.spyOn(console, "warn").mockImplementation(() => {})
>       expect((await patch("/api/jobs/j_acme_1", {}, after.access_token)).status).toBe(403)
>       expect((await patch("/api/jobs/j_globex_1", {}, after.access_token)).status).toBe(200)
>     } finally {
>       sam.companyId = "c_acme"
>     }
>   })
> })
>
> describe("refresh: rotation and reuse detection", () => {
>   test("each refresh returns a NEW refresh token and a working access token", async () => {
>     const t1 = await login(ADA)
>     const res = await refresh(t1.refresh_token)
>     expect(res.status).toBe(200)
>     expect(res.headers.get("Cache-Control")).toBe("no-store")
>     const t2 = (await res.json()) as Tokens
>     expect(t2.refresh_token).not.toBe(t1.refresh_token)
>     expect((await get("/api/saved-jobs", t2.access_token)).status).toBe(200)
>   })
>
>   test("a replayed old token revokes the whole family, and it is logged", async () => {
>     const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
>     const t1 = await login(ADA)
>     const t2 = (await (await refresh(t1.refresh_token)).json()) as Tokens // the app rotates: RT1 -> RT2
>     const replay = await refresh(t1.refresh_token)                       // the thief replays RT1
>     expect(replay.status).toBe(400)
>     expect(await replay.json()).toEqual({ error: "invalid_grant" })
>     expect((await refresh(t2.refresh_token)).status).toBe(400) // the app's newest token is dead too
>     expect(warn).toHaveBeenCalledWith("refresh token reuse: family revoked", expect.objectContaining({ userId: "u_ada" }))
>   })
>
>   test("reuse in one family leaves the user's other devices signed in", async () => {
>     vi.spyOn(console, "warn").mockImplementation(() => {})
>     const phone = await login(ADA)
>     const tablet = await login(ADA) // a second sign-in = a second family
>     await refresh(phone.refresh_token)
>     await refresh(phone.refresh_token) // reuse on the phone's family
>     expect((await refresh(tablet.refresh_token)).status).toBe(200)
>   })
>
>   test("rotation never extends the family's end date", async () => {
>     let t = await login(ADA)
>     for (let i = 0; i < 3; i++) t = (await (await refresh(t.refresh_token)).json()) as Tokens
>     const { rows } = await db.query("select count(*)::int as tokens, count(distinct expires_at)::int as end_dates from refresh_token")
>     expect(rows[0]).toEqual({ tokens: 4, end_dates: 1 })
>   })
>
>   test("a token idle for more than 7 days is dead, and that is not reuse", async () => {
>     const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
>     const t = await login(ADA)
>     await db.query("update refresh_token set issued_at = now() - interval '8 days'")
>     expect((await refresh(t.refresh_token)).status).toBe(400)
>     expect(warn).not.toHaveBeenCalled()
>   })
>
>   test("logout kills the refresh token; the access token lives on until exp", async () => {
>     const t = await login(ADA)
>     expect((await post("/api/auth/logout", { refresh_token: t.refresh_token })).status).toBe(204)
>     expect((await refresh(t.refresh_token)).status).toBe(400)
>     expect((await get("/api/saved-jobs", t.access_token)).status).toBe(200) // the honest limit of JWTs
>   })
>
>   test("two refreshes racing with the same token: one wins, the other looks like theft", async () => {
>     vi.spyOn(console, "warn").mockImplementation(() => {})
>     const t = await login(ADA)
>     const [a, b] = await Promise.all([refresh(t.refresh_token), refresh(t.refresh_token)])
>     expect([a.status, b.status].sort()).toEqual([200, 400])
>     const winner = (await (a.status === 200 ? a : b).json()) as Tokens
>     expect((await refresh(winner.refresh_token)).status).toBe(400) // family revoked: the app must single-flight
>   })
>
>   test("rotate() under a real race: 20 parallel pairs, never two winners", async () => {
>     for (let i = 0; i < 20; i++) {
>       const token = await issueFamily(db, "u_ada")
>       const results = await Promise.all([rotate(db, token), rotate(db, token)])
>       expect(results.filter((r) => r.ok)).toHaveLength(1) // a fork would leave two live tokens in one family
>     }
>   })
> })
> ```

## Mistakes we avoided

| Tempting shortcut | Where it would have bitten us | Chapter |
|---|---|---|
| One 30-day JWT | can't revoke; a stolen token works for a month | 1 |
| Email or salary in the JWT | anyone holding the token reads it | 1 |
| Different errors for "no such email" and "wrong password" | attackers learn who has an account | 1 |
| `decodeJwt()` in handlers | `alg: none` with `role: admin` gets in | 2 |
| `requireAuth` before the public routes, or a public route after it | nobody can log in, or a route is silently open | 2 |
| Refresh token in `localStorage` (a web build of the app) | one XSS bug ships it to the attacker | 2 |
| `if (role === "employer")` in the PATCH handler | Gus edits Acme's job | 3 |
| `companyId` from the request body | Sam posts jobs as Globex | 3 |
| Refresh tokens reusable until expiry | a copied token works silently for 30 days | 4 |
| Select, check in JS, then update | 49 of 50 races forked the family | 4 |
| Successor gets `now() + 30 days` | a thief who keeps refreshing never runs out | 4 |
| Rejecting a reused token without revoking the family | the thief keeps the live token | 5 |
| Logging every failed refresh as an attack | idle and logged-out tokens bury the real alarms | 5 |
| Mocking `pg` in tests | the race and the end-date bug pass the tests | 6 |

## What we'd do next

- **Revoke on password change:** call a `revokeAllForUser` (as in [[Auth Concepts Access and Refresh Tokens]]) from the change-password route, once that route exists.
- **Real keys:** load the ES256 private key from a secrets store and publish the public key as a JWKS with a `kid`, so keys can rotate without logging everyone out.
- **Client single-flight:** in the mobile app, share one in-flight refresh promise, so the race in Chapter 5 never happens.
- **Rate-limit `/login` and `/refresh`** (OWASP's throttling guidance isn't in the source set yet).
- **Swap `stub-data.ts`** for the [[_Drizzle ORM|Drizzle ORM]] slice's queries, and move the users table's role and `company_id` there.
- **Sender-constrained tokens** (DPoP), the other option RFC 9700 allows instead of rotation, which this topic doesn't cover yet.

## Check yourself

> [!question]- The thief replays RT1 after the app already used it. Why does Ada get logged out too?
> The server only knows that a used token came back, not who sent it. Revoking the whole family is the only way to be sure the thief's chain dies, so RT2 dies too.

> [!question]- Why does `PATCH /api/jobs/:id` call `canUpdateJob` instead of using `requirePermission("job:update-own")` as middleware?
> The permission alone says "employers may edit *their own* jobs". Only the handler has the job, so only it can check `job.companyId` against the token's `company_id`.

> [!question]- Sam is moved from Acme to Globex in the database. How long can he still edit Acme's jobs, and why?
> Until his current access token expires, at most 10 minutes. The company is a claim in the token; the next refresh re-reads his row and mints a token with `c_globex`.

> [!question]- Why did the race test need to call `rotate()` directly?
> Over HTTP, the two requests rarely reached the database at the same moment, so the broken version still passed. Calling `rotate()` in parallel made the queries overlap, and the broken version failed.

## Related

[[_Auth Concepts|Auth Concepts]] · [[Auth Concepts Access and Refresh Tokens]] · [[Auth Concepts JWT]] · [[Auth Concepts RBAC]] · [[Auth Concepts Password Hashing]] · [[Auth Concepts Token Storage and XSS]] · [[Auth Concepts CSRF and SameSite]] · [[Auth Concepts OAuth and OIDC]] · [[_Job Board|Job Board]] · [[_Hono|Hono]] · [[_PostgreSQL|PostgreSQL]] · [[_Drizzle ORM|Drizzle ORM]] · [[_Better Auth|Better Auth]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §1.4 (Access Token), §1.5 (Refresh Token)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Not using JWTs; JWT revocation)
[^3]: [[src 2026-11-29 auth-concepts docs]]: RFC 10017 §6.3.2.3 (Refresh Tokens: no lifetime extension on rotation)
[^4]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Signed JWTs are not confidential)
[^5]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authentication (Authentication Responses)
[^6]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §5.1 (Successful Response)
[^7]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §2.4 (Resource Owner Password Credentials Grant)
[^8]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Deny by Default; Validate the Permissions on Every Request)
[^9]: Hono docs, fetched 2026-11-29 for hono 4.13.23 (Hono has no source note yet): <https://hono.dev/docs/guides/middleware> (createMiddleware, execution order), <https://hono.dev/docs/api/routing> ("Routing priority"), <https://hono.dev/docs/middleware/builtin/jwt> (JWT middleware options)
[^10]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Introduction)
[^11]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Prefer ABAC and ReBAC over RBAC; Lookup IDs)
[^12]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Implement Appropriate Logging)
[^13]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Ensure Lookup IDs are Not Accessible Even When Guessed or Cannot Be Tampered With)
[^14]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §2.2.2 (Refresh Tokens)
[^15]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §2.1 (Client Types: native apps are public clients)
[^16]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §4.14.2 (Refresh Token Protection: Recommendations)
[^17]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §5.2 (Error Response: `invalid_grant`)
[^18]: Hono docs, fetched 2026-11-29: <https://hono.dev/docs/guides/testing> (`app.request`)

> [!lesson-nav] Auth Concepts · 11 of 11
> [[Auth Concepts Scenario - Revoke Access Immediately|← Previous]] · [[_Auth Concepts|Topic map]] · [[_SQL|Next → SQL]]
