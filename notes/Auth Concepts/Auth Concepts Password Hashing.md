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
aliases: [argon2id, password storage, salt, pepper, bcrypt]
tags: [auth, security, passwords]
---

# Auth Concepts Password Hashing

> [!abstract] In one breath
> Never store passwords; store a **slow, salted, one-way hash** of them, so a leaked database doesn't leak the passwords. OWASP's first choice is **Argon2id**, with at least 19 MiB of memory, 2 iterations and 1 lane.
> At login, hash the attempt the same way and compare, taking the same time whether the email exists or not.

## The story

The job board's `user` table gets dumped through a bug. With plain `sha256(password)`, a rented GPU guesses billions of candidates per second and most of Ada's and Sam's passwords fall in hours.
With Argon2id, every single guess costs real memory and time, and every user has their own salt, so the attacker has to grind through each account separately.[^1]

## The picture

```mermaid
flowchart LR
  subgraph signup["Sign-up"]
    P1["password"] --> H1["Argon2id<br/>+ random salt<br/>m=19 MiB, t=2, p=1"] --> DB["user.password_hash<br/>$argon2id$v=19$m=19456,t=2,p=1$salt$hash"]
  end
  subgraph login["Login"]
    P2["typed password"] --> H2["Argon2id with the salt<br/>and params read from the stored string"] --> CMP{"same hash?"}
  end
  DB --> H2
  CMP -->|"yes"| IN["signed in"]
  CMP -->|"no"| OUT["generic error"]
```
*The stored string carries the algorithm, parameters and salt (the PHC format), so verifying needs nothing else.*[^2]

## How it works

### 1. Hash, don't encrypt
**Hashing** is one-way: you can't get the password back. **Encryption** is two-way: whoever steals the key gets every password. OWASP: passwords "should be securely hashed … rather than encrypted".[^1]
And the hash must be **slow**: "Fast hashing algorithms such as SHA‑256 are not suitable for password storage".[^1]

### 2. Salt (automatic) and pepper (optional)
- **Salt:** a random value per password, stored next to the hash. Same password, different hash, so precomputed tables are useless and one crack doesn't crack everyone. Libraries "automatically generate and manage salts internally".[^3]
- **Pepper:** one secret shared by all hashes and kept **outside** the database (a secrets vault). It helps when only the DB leaks. Rotating it forces every user to reset their password.[^3]

### 3. Pick the algorithm and parameters
| Choice | When | OWASP minimum |
|---|---|---|
| **Argon2id** | default for new apps | m=19456 KiB (19 MiB), t=2, p=1 |
| scrypt | Argon2id not available | N=2^17, r=8, p=1 |
| bcrypt | legacy systems only | work factor ≥ 10, input ≤ 72 bytes |
| PBKDF2 | FIPS-140 required | 600,000 iterations, HMAC-SHA-256 |

*(as of 2026-10, OWASP Password Storage commit `87a1faf18a`)*[^1]

Argon2id's three knobs are memory (`m`, KiB), passes (`t`) and parallelism (`p`). OWASP lists five equally strong combos, from 46 MiB × 1 pass to 7 MiB × 5 passes. The trade is RAM vs CPU. Benchmark on your server; "calculating a hash should take less than one second".[^2]

**Pattern:**
```ts
import * as argon2 from "argon2"   // node-argon2, no topic yet
const hash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 })
const ok = await argon2.verify(hash, attempt)   // reads salt + params from the hash string
```

### 4. Login without leaking who exists
The login must give **one generic error** whether the email is unknown, the password is wrong, or the account is locked.[^4]
It must also take **the same time**. A "quick exit" for unknown emails skips the slow hash, and that time difference tells an attacker which emails have accounts.[^4]

**In the job board** (`apps/api/src/auth/password.ts`, next to the other auth code the API owns):
```ts
// A hash of a random password, used when the email doesn't exist,
// so "unknown email" costs the same time as "wrong password"
const DUMMY_HASH = await hashPassword(crypto.randomUUID())

export async function checkLogin(user: UserRow | undefined, plain: string, saveNewHash: SaveFn) {
  const ok = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, plain) // always do the slow work
  if (!user || !ok) return null                                          // one generic failure
  if (argon2.needsRehash(user.passwordHash, PARAMS)) {
    await saveNewHash(user.id, await hashPassword(plain))                // upgrade old params now
  }
  return user.id
}
```
Measured: wrong password 18 ms, unknown email 18 ms.

### 5. Upgrade parameters over time
Hardware gets cheaper, so parameters must rise. The usual approach is to "wait until the user next authenticates, then re-hash".[^5]
`needsRehash` compares the stored string's parameters to today's, which is why `checkLogin` above re-hashes. Users who never log in again keep old hashes; for them OWASP suggests expiring the hash and forcing a reset.[^5]

## Real implementation

> [!example]- `apps/api/src/auth/password.ts`: hash, verify, constant-time login, rehash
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

## Gotchas

> [!warning] Pass `type` as the constant, not a string
> In `argon2` 0.45.2, `type` is typed as `0 | 1 | 2`. Write `type: argon2.argon2id`. Argon2id is also the default if you leave it out.

> [!warning] bcrypt silently ignores bytes after 72
> If you're stuck with bcrypt, cap password length at 72 bytes. Pre-hashing with plain SHA-512 to dodge the limit is dangerous ("password shucking"); OWASP's safe version needs an HMAC with a pepper.[^6]

> [!warning] Don't strip Unicode
> Hashing libraries must accept any Unicode, including emoji. Never reduce what the user typed before hashing.[^5]

> [!ai] Added context, not from a source
> The `argon2` package's own defaults are m=65536 (64 MiB), t=3, p=4, which is above OWASP's minimum (from its type declarations). Setting `PARAMS` explicitly makes `needsRehash` compare against *your* policy instead of a library default that can change. Node's built-in `node:crypto` also has Argon2 now, but per the `argon2` README it lacks PHC strings, verify and `needsRehash`, so the library is still simpler.

> [!ai] Verified (2026-11-29, argon2 0.45.2, Node 24.22.3, TypeScript 7.0.2)
> - The full file passes `tsc --strict` and was run with `tsx`.
> - Real output: the stored hash looked like `$argon2id$v=19$m=19456,t=2,p=1$…`; hashing the same password twice gave different strings (salt); the right password returned the user id, wrong password and unknown email both returned `null`.
> - A hash made with m=4096, t=1 was upgraded to `m=19456,t=2,p=1` on login. Timing was 18 ms for both failure paths on this machine.

## Check yourself

> [!question]- Why is SHA-256 wrong for passwords when it's a perfectly good hash?
> It's fast. Attackers can try billions of guesses per second. Password hashes must be deliberately slow and memory-hard.

> [!question]- What does the salt protect against, and is it secret?
> Precomputed tables and cracking many users at once. It isn't secret; it's stored inside the hash string.

> [!question]- Why does `checkLogin` hash against a dummy hash when the user doesn't exist?
> So both failure paths take the same time. Otherwise response time reveals which emails have accounts.

## Related

[[Auth Concepts Overview]] · [[Auth Concepts Sessions and Cookies]] · [[_Node Backend|Node Backend]] · [[_TanStack Form|TanStack Form]] (the login form) · [[_Better Auth|Better Auth]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: OWASP Password Storage (Introduction; Hashing vs Encryption)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP Password Storage (Argon2id; Using Work Factors; Upgrading Legacy Hashes → PHC string format)
[^3]: [[src 2026-11-29 auth-concepts docs]]: OWASP Password Storage (Salting; Peppering)
[^4]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authentication (Authentication Responses; Compare Password Hashes Using Safe Functions)
[^5]: [[src 2026-11-29 auth-concepts docs]]: OWASP Password Storage (Upgrading the Work Factor; Upgrading Legacy Hashes; International Characters)
[^6]: [[src 2026-11-29 auth-concepts docs]]: OWASP Password Storage (bcrypt → Input Limits, Pre-Hashing Passwords with bcrypt)

> [!lesson-nav] Auth Concepts · 2 of 11
> [[Auth Concepts Overview|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts Sessions and Cookies|Next → Sessions and Cookies]]
