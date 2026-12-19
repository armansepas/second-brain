---
type: map
status: draft
sources: ["[[src 2026-11-29 auth-concepts docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Auth Concepts, Auth Concepts map, authentication and authorization]
tags: [auth, security]
---

# Auth Concepts

> [!abstract] What this topic is
> The ideas behind signing users in and deciding what they may do, independent of any library: password hashing, sessions vs tokens, JWTs, refresh rotation, CSRF, XSS, OAuth/OIDC and RBAC. Built from OWASP's cheat sheets and the OAuth/JWT/OIDC specs (as of 2026-11).
> By the end you can design and review the auth of the job board: which credential lives where, what each check stops, and why.

## The running example

**Signing in to the [[_Job Board|Job Board]].** Ada is a candidate, Sam is an employer at Acme, and an attacker runs `evil.example`.
The web app and API share one origin (`https://jobs.example`, API under `/api`). Ada signs in with a password or "Sign in with Google", the candidate mobile app (added for this topic) uses tokens, and Sam must only ever touch Acme's jobs.
Each note adds one layer, with real code under `apps/api/src/auth/` and `packages/auth/`.

## The journey

```mermaid
flowchart LR
  subgraph why["Why"]
    A["Auth Concepts Overview"]
  end
  subgraph authn["Who are you? (authentication)"]
    B["Auth Concepts Password Hashing"] --> C["Auth Concepts Sessions and Cookies"] --> D["Auth Concepts CSRF and SameSite"]
  end
  subgraph tokens["Tokens"]
    E["Auth Concepts JWT"] --> F["Auth Concepts Access and Refresh Tokens"] --> G["Auth Concepts Token Storage and XSS"]
  end
  subgraph fed["Sign in with another provider"]
    H["Auth Concepts OAuth and OIDC"]
  end
  subgraph authz["What may you do? (authorization)"]
    I["Auth Concepts RBAC"]
  end
  A --> B
  D --> E
  G --> H
  H --> I
  class A,B,C,D,E,F,G,H,I internal-link
```
*Click a box to open that note. Read left to right: identity first, then the credentials that remember it, then permissions.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Auth Concepts Overview]] | authn vs authz, sessions vs tokens, the attack map | its auth design decisions |
| 2 | [[Auth Concepts Password Hashing]] | Argon2id, salt, pepper, rehash, timing-safe login | safe password storage |
| 3 | [[Auth Concepts Sessions and Cookies]] | session IDs, cookie attributes, fixation, timeouts | sign-in that survives across requests |
| 4 | [[Auth Concepts CSRF and SameSite]] | CSRF, Fetch Metadata, CSRF tokens, SameSite limits | a guard on every state-changing request |
| 5 | [[Auth Concepts JWT]] | structure, signing, claims, verification, revocation | access tokens for the mobile app |
| 6 | [[Auth Concepts Access and Refresh Tokens]] | two-token design, rotation, reuse detection | long sign-in for the app without long-lived access tokens |
| 7 | [[Auth Concepts Token Storage and XSS]] | localStorage vs HttpOnly cookies, what XSS can still do, BFF | credentials kept out of reach of injected scripts |
| 8 | [[Auth Concepts OAuth and OIDC]] | roles, auth code + PKCE, state/nonce, ID token validation | "Sign in with Google" |
| 9 | [[Auth Concepts RBAC]] | roles → permissions, ownership checks, deny by default | Sam limited to Acme's jobs |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[Auth Concepts Scenario - Revoke Access Immediately]] | Revoking access on the next request: stale JWT permission claims vs DB-fresh authorization, a per-user auth_version counter for "sign out everywhere", refresh-family revocation and the in-flight refresh race |
| Capstone | [[Auth Concepts Capstone - Job Board Token API]] | Building the job board API's mobile sign-in end to end in Hono + jose: a 10-min ES256 access token, a rotating refresh token with atomic claim, reuse detection that revokes the family, logout and idle expiry, and deny-by-default RBAC with ownership checks. All of it proven by 19 tests against real PostgreSQL. |

## Reference

- Source and verbatim quotes: [[src 2026-11-29 auth-concepts docs]]
- Library that implements most of this for you: [[_Better Auth|Better Auth]] (planned topic)

## Related topics

- [[_Web Platform|Web Platform]]: cookies, origins, CORS (planned)
- [[_Node Backend|Node Backend]] and [[_Hono|Hono]]: where the auth middleware runs (planned)
- [[_Next.js|Next.js]]: the web app that hosts the session cookie (planned)
- [[_PostgreSQL|PostgreSQL]] and [[_Drizzle ORM|Drizzle ORM]]: the `session` and `refresh_token` tables (planned)
- [[_Caching|Caching]]: session stores in Redis/Valkey (planned)
- [[_React|React]]: XSS escape hatches like `dangerouslySetInnerHTML` (planned)
- [[_TanStack Form|TanStack Form]] and [[_Zod|Zod]]: the login and sign-up forms
- Tools used without a topic: `argon2` (node-argon2), `jose`, `pg` (node-postgres), `jsdom`, all *no topic yet*

## Not covered yet

- MFA, passkeys and WebAuthn
- Password reset and account recovery flows; changing a registered email
- Login throttling, account lockout, CAPTCHA
- Sender-constrained tokens (DPoP, mTLS) and token introspection/revocation endpoints
- OAuth 2.1 (still an IETF draft), device flow, client credentials, SAML
- ABAC/ReBAC policy engines and multi-tenant authorization
- Content Security Policy in depth (belongs in Web Platform)

> [!lesson-nav] Auth Concepts
> [[Node Backend Testing|← Previous]] · [[index|All topics]] · [[Auth Concepts Overview|Next → Overview]]
