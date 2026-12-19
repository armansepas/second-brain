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
aliases: [role-based access control, permissions, authorization checks, ABAC, ReBAC, IDOR, deny by default]
tags: [auth, security, authorization]
---

# Auth Concepts RBAC

> [!abstract] In one breath
> **RBAC** (role-based access control) gives each user a role and each role a set of permissions; code checks the *permission*, never the role name.
> Roles alone can't say "only *your* company's jobs", so every object access also needs an **ownership check**. Deny by default, and check on every request.

## The story

Authentication told the API "this is Sam, an employer at Acme" ([[Auth Concepts Overview]]). Now Sam sends `PATCH /api/jobs/j1`.
The handler checks "is Sam an employer?" and saves. But `j1` belongs to Globex, and Sam just edited a competitor's job post by changing one ID in the URL.
OWASP calls this **horizontal privilege escalation** ("being able to access another user's resources") and names it "an especially common weakness".[^1]

## The picture

```mermaid
flowchart TD
  REQ["Sam: PATCH /api/jobs/j1"] --> P{"Role has<br/>job:update-any?"}
  P -->|"yes (admin)"| OK["allow"]
  P -->|"no"| O{"Role has job:update-own<br/>AND job.companyId = user.companyId?"}
  O -->|"yes"| OK
  O -->|"no"| NO["403: deny (the default)"]
```
*Two questions: may this role do this kind of thing at all, and is this particular object theirs?*[^2][^3]

## How it works

### 1. Roles map to permissions
"Permissions are not directly assigned to an entity; rather, permissions are associated with a role and the entity inherits the permissions of any roles assigned to it."[^2]
The job board's roles come from the [[_Job Board|Job Board]] spec (`candidate`, `employer`, `admin`); the permission names are this note's design.

| Permission | candidate | employer | admin |
|---|---|---|---|
| `job:read` | ✅ | ✅ | ✅ |
| `application:create` | ✅ | | |
| `application:read-own` | ✅ | | |
| `savedJob:manage-own` | ✅ | | |
| `job:create` | | ✅ | |
| `job:update-own` | | ✅ | |
| `application:read-for-own-jobs` | | ✅ | |
| `job:update-any` | | | ✅ |
| `analytics:read` | | | ✅ |

**Why check permissions, not roles:** `if (user.role === "admin" || user.role === "employer")` checks spread through the code and drift. OWASP flags chained role checks like `hasAnyRole("SUPERUSER", "ADMIN", …)` as a source of too much *and* too little access.[^2]

**In the job board** (`packages/auth/rbac.ts`, shared so the web UI and the API ask the same question):
```ts
const PERMISSIONS = {
  candidate: ["job:read", "application:create", "application:read-own", "savedJob:manage-own"],
  employer:  ["job:read", "job:create", "job:update-own", "application:read-for-own-jobs"],
  admin:     ["job:read", "job:update-any", "analytics:read"],
} as const satisfies Record<Role, readonly string[]>   // TS: every role listed, typos caught

export function hasPermission(user: User, p: Permission): boolean {
  const granted: readonly string[] = Object.hasOwn(PERMISSIONS, user.role) ? PERMISSIONS[user.role] : [] // unknown role → nothing
  return granted.includes(p) // not listed → false: deny by default
}
```

### 2. Ownership: the check RBAC can't do
"Just because a user has access to an object of a particular type does not mean they should have access to every object of that particular type."[^3]
```ts
export function canUpdateJob(user: User, job: Job): boolean {
  if (hasPermission(user, "job:update-any")) return true
  return hasPermission(user, "job:update-own") && user.companyId === job.companyId // the object-level check
}
```
Real results: Acme employer edits Acme's job → `true`; Globex employer edits Acme's job → `false`; admin → `true`; candidate → `false`.

This is a small step towards what OWASP actually recommends: it says **ABAC** (attribute-based: decide on attributes of user, object and environment) and **ReBAC** (relationship-based: "allowing only the user who created a post to edit it") "should typically be preferred" over pure RBAC.[^2] `user.companyId === job.companyId` is a relationship rule.

### 3. Deny by default, check every request
- **Deny by default:** if no rule matches, the answer is no. Don't rely on framework defaults; configure it explicitly.[^4]
- **Every request:** "Permission should be validated correctly on every request", through one central mechanism (middleware), because "an attacker only needs to find one way in".[^4]
- **On the server:** hiding the "Edit" button in [[_React|React]] is UX, not security. The API makes the decision.[^5]
- **Look up by owner when you can:** "My applications" should query `where user_id = session.userId`, not trust an ID from the URL.[^3]

### 4. Fail safely, log, test
- When a check fails, stop cleanly with a 403 and no partial work.[^6]
- Log authorization failures in a consistent format; logs are how you detect malicious activity, like someone trying ID after ID.[^6]
- Write tests for the permission matrix, including the "should be denied" cases.[^6]

## Use it when / skip it when

| RBAC is enough when | Reach for ABAC/ReBAC when |
|---|---|
| a few fixed roles, mostly "can this role do this action" | rules depend on ownership, teams, tenants or time |
| you add ownership checks per object type | roles multiply ("role explosion") or vary per customer |

## Real implementation

> [!example]- `packages/auth/rbac.ts`: roles, permissions, ownership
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
> `Permission` is derived from the map, so `hasPermission(user, "job:delete")` is a type error until someone adds that permission.

## Gotchas

> [!warning] An unknown role must mean "nothing", not a crash
> The first version did `PERMISSIONS[user.role].includes(p)`. A forged role `"superuser"` made it **throw** (`Cannot read properties of undefined`) instead of returning `false`. OWASP asks that failed checks never leave the app "in an unpredictable state", however unlikely the input.[^6] The `Object.hasOwn` guard returns `false` instead.

> [!warning] Unguessable IDs are not access control
> Random UUIDs make IDs harder to guess, but OWASP says that's "generally not sufficient by itself". Check ownership anyway.[^3]

> [!ai] Added context, not from a source
> Where the role comes from matters. The job board reads `role` and `companyId` from the **database** via the session (`validateSession` → user row), so a role change applies on the next request. A role baked into a JWT ([[Auth Concepts JWT]]) stays stale until the token expires, which is another reason to keep access tokens short. OWASP also says to renew the session ID when a role changes ([[Auth Concepts Sessions and Cookies]]).

> [!ai] Verified (2026-11-29, TypeScript 7.0.2, Node 24.22.3)
> `rbac.ts` passes `tsc --strict` (with `noUncheckedIndexedAccess`). The four ownership results in step 2 and the forged-role result are real `tsx` output. The forged-role crash was found by running the first version.

## Check yourself

> [!question]- Sam is an employer. Why isn't `hasPermission(sam, "job:update-own")` enough to let him edit job `j1`?
> It only says employers may edit *their own* jobs. You still have to check that `j1.companyId` is Sam's company.

> [!question]- What does "deny by default" mean in code?
> Any role, permission or object not explicitly granted returns `false`, including unknown or forged roles.

> [!question]- The UI hides the "Edit job" button from candidates. Can you skip the server check?
> No. Anyone can send the request directly. Authorization is decided on the server, every request.

## Related

[[Auth Concepts Overview]] · [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts JWT]] · [[_Job Board|Job Board]] · [[_TypeScript|TypeScript]] · [[_Hono|Hono]] · [[_Better Auth|Better Auth]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Introduction)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Prefer Attribute and Relationship Based Access Control over RBAC)
[^3]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Ensure Lookup IDs are Not Accessible Even When Guessed or Cannot Be Tampered With)
[^4]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Deny by Default; Validate the Permissions on Every Request)
[^5]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Verify that Authorization Checks are Performed in the Right Location)
[^6]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authorization (Exit Safely when Authorization Checks Fail; Implement Appropriate Logging; Create Unit and Integration Test Cases)

> [!lesson-nav] Auth Concepts · 9 of 11
> [[Auth Concepts OAuth and OIDC|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts Scenario - Revoke Access Immediately|Next → Scenario - Revoke Access Immediately]]
