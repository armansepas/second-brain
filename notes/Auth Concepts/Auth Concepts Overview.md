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
aliases: [authentication vs authorization, authn vs authz, what is auth]
tags: [auth, security]
---

# Auth Concepts Overview

> [!abstract] In one breath
> **Authentication** (authn) answers "who are you?" and **authorization** (authz) answers "are you allowed to do this?". Every request to the job board goes through both, in that order.
> The rest of this topic is the machinery in between: storing passwords, remembering who's signed in (sessions or tokens), keeping that memory from being stolen or abused, and signing in with another provider.

## The story

The [[_Job Board|Job Board]] has three kinds of users: **candidates** apply to jobs, **employers** post jobs and read applications, **admins** see analytics.
Ada (a candidate) signs in once, then makes dozens of requests: browse, save, apply. Sam (an employer at Acme) edits Acme's job posts, and must never touch Globex's.
HTTP itself is stateless, so the server has to *remember* Ada between requests, *prove* each request is really hers, and *check* what she may do.[^1]

## The picture

```mermaid
flowchart TB
  R["Request:<br/>PATCH /api/jobs/j1"] --> AN{"Authentication<br/>who is this?"}
  AN -->|"no valid session or token"| E401["401: sign in"]
  AN -->|"Sam, employer at Acme"| AZ{"Authorization<br/>may Sam edit j1?"}
  AZ -->|"j1 belongs to Globex"| E403["403: forbidden"]
  AZ -->|"j1 belongs to Acme"| OK["Handler runs"]
```
*Authentication always comes first: you can't decide what someone may do before you know who they are.*[^1]

## How it works

### 1. Authentication: proving identity
Authentication verifies that someone "is who or what it claims to be" by checking an **authenticator**, such as a password, a security key or a fingerprint.[^1]
On the job board: Ada types her email and password, or clicks "Sign in with Google". See [[Auth Concepts Password Hashing]] and [[Auth Concepts OAuth and OIDC]].

### 2. Remembering who's signed in
After login, the server hands the browser a credential it sends on every request. That credential "is temporarily equivalent to the strongest authentication method used", so stealing it is as good as stealing the password.[^2]
There are two families:

| | Session ID (cookie + server store) | Self-contained token (JWT) |
|---|---|---|
| What the client holds | a random, meaningless ID | signed claims: who, role, expiry |
| Where the truth lives | a row in the server's session store | inside the token itself |
| Logout / revoke | delete the row, done | hard: valid until `exp` unless you add a deny list |
| Read by | only your server | any service that has the verification key |
| Notes | [[Auth Concepts Sessions and Cookies]] | [[Auth Concepts JWT]], [[Auth Concepts Access and Refresh Tokens]] |

OWASP warns that JWT "stateless sessions" need a revocation solution, and once you add one "user sessions won't be completely stateless anymore".[^3]

### 3. Authorization: deciding what's allowed
Authorization is "verifying that a requested action or service is approved for a specific entity", and it is a separate step from authentication.[^4]
A signed-in user "is often not authorized to access every resource". Sam is authenticated, but editing Globex's job is still forbidden. See [[Auth Concepts RBAC]].[^4]

### 4. The attacks that shape every decision
| Attack | What it abuses | Note |
|---|---|---|
| Password database leak | fast or unsalted hashes | [[Auth Concepts Password Hashing]] |
| Session hijacking | a stolen session ID or token | [[Auth Concepts Sessions and Cookies]] |
| CSRF | the browser auto-sending cookies | [[Auth Concepts CSRF and SameSite]] |
| XSS | attacker JavaScript running in your page | [[Auth Concepts Token Storage and XSS]] |
| Token replay | a stolen refresh or access token | [[Auth Concepts Access and Refresh Tokens]] |

## The job board's choices

These are this topic's design decisions for the running example, each justified in its note:

| Part | Choice | Why (short) |
|---|---|---|
| Web app (`apps/web` + `apps/api` on one origin, `https://jobs.example`) | server-side **session cookie** | same-domain apps don't need OAuth between frontend and backend[^5] |
| Passwords | **Argon2id** | OWASP's first choice[^6] |
| "Sign in with Google" | **OIDC authorization code + PKCE**, run by our server | a confidential client keeps tokens off the browser[^5] |
| Candidate mobile app (added for this topic; not in the Job Board spec) | short **JWT access token** + rotating **refresh token** | a native app has no cookie jar shared with the web |
| Permissions | **roles + ownership checks** | RBAC alone can't express "only your company's jobs"[^4] |

> [!ai] Added context, not from a source
> - **401 vs 403:** by HTTP convention, `401 Unauthorized` means "not authenticated" (send credentials) and `403 Forbidden` means "authenticated, but not allowed". The names are historically confusing; 401 is about authn.
> - **Don't hand-roll this in production.** These notes build each piece by hand so you understand it. A real app should use a maintained library, such as [[_Better Auth|Better Auth]] (planned topic). OWASP gives the same advice for sessions and CSRF: use the framework's built-in implementation.[^2]

> [!ai] Verified (2026-11-29)
> This note has no code. Each row of "The job board's choices" is built and run in its own note (sessions, Argon2id, OIDC + PKCE, tokens, RBAC), each with its own Verified callout. The diagram's 401/403 split is HTTP convention (see the [!ai] callout above), not from the sources.

## Check yourself

> [!question]- Sam is signed in as an Acme employer and tries to edit a Globex job. Is that an authentication or an authorization failure?
> Authorization. The server knows exactly who Sam is (authn succeeded); Sam just isn't allowed to touch that object.

> [!question]- Why is a stolen session cookie as bad as a stolen password?
> Because once signed in, the session ID stands in for the password on every request. Whoever holds it *is* the user until it expires.

> [!question]- What does "stateless JWT sessions" cost you?
> Easy logout. A JWT stays valid until `exp`, so revoking one needs a deny list, which brings back server state.

## Related

[[_Auth Concepts|Auth Concepts]] · [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts RBAC]] · [[_Job Board|Job Board]] · [[_Better Auth|Better Auth]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authentication (Introduction); OWASP Session Management (Introduction: HTTP is stateless)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP Session Management (Introduction; Built-in Session Management Implementations)
[^3]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Not using JWTs)
[^4]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Introduction; Prefer ABAC and ReBAC over RBAC)
[^5]: [[src 2026-11-29 auth-concepts docs]]: RFC 10017 §6.1 (BFF) and §7.1 (single-domain apps)
[^6]: [[src 2026-11-29 auth-concepts docs]]: OWASP Password Storage (Introduction)

> [!lesson-nav] Auth Concepts · 1 of 11
> [[_Auth Concepts|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts Password Hashing|Next → Password Hashing]]
