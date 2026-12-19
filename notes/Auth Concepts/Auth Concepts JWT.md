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
aliases: [JSON Web Token, JWT claims, JWT signing, exp iss aud, alg none, at+jwt]
tags: [auth, security, jwt, tokens]
---

# Auth Concepts JWT

> [!abstract] In one breath
> A **JWT** (JSON Web Token) is three base64url parts, `header.claims.signature`. The signature proves the claims weren't changed and who issued them, but **anyone can read them**.
> A JWT is only safe if the verifier pins the algorithm and checks `iss`, `aud`, `exp` (and the token type) on every request.

## The story

The job board adds a **candidate mobile app** (added for this topic; not in the Job Board spec). The app calls `https://jobs.example/api` with an `Authorization: Bearer <token>` header instead of a cookie.
The API wants to know "this is Ada, a candidate, until 10:42" without a database lookup on every call. A signed JWT carries exactly that.
The catch: if the API accepts a token it shouldn't (unsigned, expired, meant for another service), anyone can be Ada.

## The picture

```mermaid
flowchart TB
  H["header<br/>alg: ES256, typ: at+jwt"] --> E1["base64url"]
  C["claims<br/>iss, aud, sub, exp, iat, jti, role"] --> E2["base64url"]
  E1 --> J["eyJhbGci… . eyJyb2xl… . MEUCIQ…"]
  E2 --> J
  E1 --> SIG["sign(header.claims)<br/>with the issuer's private key"]
  E2 --> SIG
  SIG --> J
```
*The signature covers header and claims together. Encoding is not encryption: the first two parts decode to plain JSON.*[^1]

## How it works

### 1. Structure
`{base64url(json(header))}.{base64url(json(claims))}.{base64url(signature)}`.[^1]
- **Header:** the algorithm (`alg`) and token type (`typ`).
- **Claims:** statements about the subject, such as user ID, role or expiry.
- **Signature:** a digital signature (private/public key pair) or a MAC (shared secret) over both.

> [!warning] Signed is not secret
> "The payload is only base64url encoded, not encrypted, so anyone who obtains the token can read every claim." Put an ID and a role in it, never an email address, salary expectation or anything private.[^2]

### 2. Signing: public key vs shared secret
| | Digital signature (`ES256`, `EdDSA`, `PS256`) | MAC (`HS256`) |
|---|---|---|
| Signs with | issuer's private key | shared secret |
| Verifies with | public key, safe to publish | the **same** secret |
| Good when | several services verify, or keys rotate | issuer and verifier are the same service |
| Risk | — | any verifier can also *forge* tokens |

OWASP marks ECDSA (`ES256`…) and RSASSA-PSS as recommended, `RS256` as "not recommended", and HMAC-SHA-2 as recommended for MACs.[^3]
An `HS256` secret must be random, at least 256 bits, and never a password.[^3]
The job board uses **`ES256`**: only the auth code holds the private key, and any future service can verify with the public key.

### 3. The claims that matter
| Claim | Means | Verifier must |
|---|---|---|
| `iss` | issuer: who minted it | match exactly |
| `aud` | audience: who it's for | find its own identifier, or reject |
| `sub` | subject: who it's about | use it as the user ID |
| `exp` | expiry (seconds since 1970) | reject at or after it, with a small skew leeway |
| `nbf` | not valid before | reject before it |
| `iat` | issued at | use for age and logs |
| `jti` | unique token ID | use for logs or a deny list |

RFC 7519 makes every one of them **optional**. Requiring them is your deployment decision, and OWASP recommends requiring `iss`, `aud` and `exp` where you rely on them.[^4][^5]

### 4. Mint
**Pattern:** `new SignJWT(claims).setProtectedHeader({ alg, typ }).setIssuer().setAudience().setSubject().setExpirationTime().sign(key)` with `jose` (*no topic yet*).

**In the job board** (`apps/api/src/auth/jwt.ts`):
```ts
export async function mintAccessToken(privateKey: CryptoKey, user: { id: string; role: string }) {
  return new SignJWT({ role: user.role })               // custom claim: readable by anyone, so nothing secret
    .setProtectedHeader({ alg: "ES256", typ: "at+jwt" }) // typ: this is an access token, not an ID token
    .setIssuer(ISSUER).setAudience(AUDIENCE)
    .setSubject(user.id)                                // sub: who the token is about
    .setIssuedAt()
    .setExpirationTime("10m")                           // short life limits a stolen token's damage
    .setJti(crypto.randomUUID())                        // unique id, for logs and deny lists
    .sign(privateKey)
}
```

### 5. Verify: every check, every time
```ts
const { payload } = await jwtVerify(token, publicKey, {
  algorithms: ["ES256"],          // allowlist: "none" and HS256 tricks are refused
  issuer: ISSUER,                 // exact-match iss
  audience: AUDIENCE,             // our identifier must be in aud
  typ: "at+jwt",                  // refuse ID tokens or other JWT kinds
  requiredClaims: ["exp", "sub"], // the RFC makes claims optional; we don't
  clockTolerance: 30,             // seconds of clock skew allowed on exp/nbf
})
```

Each attack below was run against `verifyAccessToken` (real `jose` error codes):

| Forgery | Why it fails | Rejected with |
|---|---|---|
| change `role` to `admin`, keep the signature | signature covers the claims | `ERR_JWS_SIGNATURE_VERIFICATION_FAILED` |
| `alg: none`, no signature | not in the allowlist | `ERR_JOSE_ALG_NOT_ALLOWED` |
| `HS256` token (algorithm confusion) | not in the allowlist | `ERR_JOSE_ALG_NOT_ALLOWED` |
| token for `https://analytics.example` | `aud` isn't ours | `ERR_JWT_CLAIM_VALIDATION_FAILED` |
| expired 10 minutes ago | `exp` passed | `ERR_JWT_EXPIRED` |
| same claims, no `typ` (like an ID token) | wrong token type | `ERR_JWT_CLAIM_VALIDATION_FAILED` |

These map to OWASP's named threats: unsecured JWTs (`alg: none`), key/algorithm confusion, audience confusion, and cross-JWT confusion.[^6]

### 6. The revocation problem
A JWT stays valid until `exp`, even after logout or a password change. Your options:[^7]
- **Short expiry** (minutes) plus a refresh token you *can* revoke. This is the job board's choice; see [[Auth Concepts Access and Refresh Tokens]].
- A **deny list** keyed by `jti` + `iss`. Never key it by the raw token or its hash, because a modified-but-valid encoding of the same token can slip past.
- A **Token Status List** (an IETF draft) for issuer-driven revocation.

## Use it when / skip it when

| Use a JWT when | Skip it when |
|---|---|
| several services verify identity without calling one store | one web app talks to its own API on one site (use a session) |
| a mobile app or third party calls your API | you need instant logout everywhere |
| tokens are short-lived and paired with a revocable refresh token | you'd be tempted to put private data in the claims |

OWASP: JWTs as "stateless" user sessions are "frowned upon"; consider "a plain session system" first.[^7]

## Real implementation

> [!example]- `apps/api/src/auth/jwt.ts`: mint and verify ES256 access tokens
> ```ts
> import { SignJWT, jwtVerify, type CryptoKey, type JWTPayload } from "jose"
>
> export const ISSUER = "https://jobs.example"          // who minted it
> export const AUDIENCE = "https://jobs.example/api"    // who may accept it
>
> export async function mintAccessToken(privateKey: CryptoKey, user: { id: string; role: string }) {
>   return new SignJWT({ role: user.role })             // custom claim: readable by anyone, so nothing secret
>     .setProtectedHeader({ alg: "ES256", typ: "at+jwt" }) // typ: this is an access token, not an ID token
>     .setIssuer(ISSUER)
>     .setAudience(AUDIENCE)
>     .setSubject(user.id)                              // sub: who the token is about
>     .setIssuedAt()
>     .setExpirationTime("10m")                         // short life limits a stolen token's damage
>     .setJti(crypto.randomUUID())                      // unique id, for logs and deny lists
>     .sign(privateKey)
> }
>
> export async function verifyAccessToken(publicKey: CryptoKey, token: string): Promise<JWTPayload> {
>   const { payload } = await jwtVerify(token, publicKey, {
>     algorithms: ["ES256"],          // allowlist: "none" and HS256 tricks are refused
>     issuer: ISSUER,                 // exact-match iss
>     audience: AUDIENCE,             // our identifier must be in aud
>     typ: "at+jwt",                  // refuse ID tokens or other JWT kinds
>     requiredClaims: ["exp", "sub"], // RFC 7519 makes every claim optional; we don't
>     clockTolerance: 30,             // seconds of clock skew allowed on exp/nbf
>   })
>   return payload
> }
> ```
> Keys come from `generateKeyPair("ES256")` at deploy time. The private key lives in a secrets store; the public key can be published as a JWKS (a JSON list of public keys) for other services.

## Gotchas

> [!warning] Never take the key from the token
> Headers like `jwk`, `jku` and `x5u` can point at the *attacker's* key. Use keys you configured (a pinned key or the issuer's published `jwks_uri`); use `kid` only to pick among them.[^6]

> [!warning] Don't decode and trust
> `decodeJwt()` reads claims without checking anything. It's for debugging. Authorization decisions use `jwtVerify()` output only.

> [!ai] Added context, not from a source
> `typ: "at+jwt"` comes from RFC 9068 (JWT access tokens), which OWASP cites but which isn't in the source set. `jose` checks `typ` case-insensitively and accepts the `application/` prefix (read in its source, `normalizeTyp` in 6.2.18), matching what OWASP describes for RFC 7515.

> [!ai] Verified (2026-11-29, jose 6.2.18, Node 24.22.3, TypeScript 7.0.2)
> `jwt.ts` passes `tsc --strict`. Running it printed the decoded header `{ alg: 'ES256', typ: 'at+jwt' }` and the full claims *without any key*, which proves the "readable by anyone" point. Every row of the forgery table is a real `jose` error code from the test run.

## Check yourself

> [!question]- Someone base64url-decodes the middle part of Ada's token. What do they learn, and is that a vulnerability?
> Every claim: `sub`, `role`, `exp`… That's by design. It's only a vulnerability if you put private data in there.

> [!question]- Why pass `algorithms: ["ES256"]` when the header already says `ES256`?
> The header is attacker-controlled. Without an allowlist, a token saying `alg: none` or `HS256` could be accepted.

> [!question]- The analytics service and the API trust the same issuer. What stops a token minted for analytics being used on the API?
> The `aud` check: the API requires its own identifier in `aud`.

## Related

[[Auth Concepts Access and Refresh Tokens]] · [[Auth Concepts OAuth and OIDC]] (ID tokens are JWTs) · [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts Token Storage and XSS]] · [[_Hono|Hono]] · [[_Better Auth|Better Auth]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Token Structure; Example)
[^2]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Signed JWTs are not confidential)
[^3]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Public-key Signatures vs. MAC; Public-key Signatures table; MAC)
[^4]: [[src 2026-11-29 auth-concepts docs]]: RFC 7519 §4.1 (Registered Claim Names)
[^5]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Claims table; Issuer and audience confusion → mitigations)
[^6]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Unsecured JWTs; Key type confusion; Trusting key material named in the token header; Issuer and audience confusion; Cross-JWT confusion)
[^7]: [[src 2026-11-29 auth-concepts docs]]: OWASP JWT (Introduction; Not using JWTs; JWT revocation; Replay protection → JWT denylist)

> [!lesson-nav] Auth Concepts · 5 of 11
> [[Auth Concepts CSRF and SameSite|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts Access and Refresh Tokens|Next → Access and Refresh Tokens]]
