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
aliases: [OAuth 2, OAuth2, OpenID Connect, OIDC, PKCE, authorization code flow, ID token, Sign in with Google, state nonce]
tags: [auth, security, oauth, oidc]
---

# Auth Concepts OAuth and OIDC

> [!abstract] In one breath
> **OAuth 2.0** lets an app get *access to an API* on a user's behalf without seeing their password. **OpenID Connect (OIDC)** is a thin layer on top that adds *login*: an **ID token** saying who the user is.
> Use the **authorization code flow with PKCE**, check `state` and `nonce`, validate the ID token, and identify the user by `iss` + `sub`.

## The story

Candidates want "Sign in with Google" so they don't need another password. The job board must learn *who* they are from Google, and never see their Google password.
Done carelessly, an attacker could inject their own authorization code, replay an old ID token, or link their Google account to Ada's job board account by matching emails.[^1]

## The picture

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Job board API (client)
  participant P as Provider (authorization server)
  B->>A: GET /api/auth/google
  A->>A: make state, nonce, code_verifier and keep them
  A-->>B: 302 to provider /authorize?response_type=code<br/>&state&nonce&code_challenge (S256)&scope=openid email
  B->>P: user signs in, consents
  P-->>B: 302 to /api/auth/callback?code=…&state=…
  B->>A: GET /api/auth/callback?code&state
  A->>A: state matches?
  A->>P: POST /token code + code_verifier + client secret
  P-->>A: id_token (JWT) + access_token
  A->>A: validate id_token: signature, iss, aud, exp, nonce
  A-->>B: Set-Cookie: __Host-session (our own session)
```
*The code travels through the browser (front channel); the tokens come back server-to-server (back channel). The browser ends up with only our session cookie.*[^2][^3]

## How it works

### 1. Four roles, and OAuth vs OIDC
| Role (RFC 6749) | On the job board |
|---|---|
| **Resource owner**: can grant access | Ada |
| **Client**: the app asking for access | the job board API (`apps/api`) |
| **Authorization server**: issues tokens after authenticating the user | Google's sign-in |
| **Resource server**: hosts the protected API | a Google API, only if we call one (plain login doesn't need it) |

*Roles from RFC 6749 §1.1.*[^4]

OAuth is "an **authorization** framework for delegated access to APIs". OIDC is "an identity layer **on top of OAuth**". "Use **OIDC for authentication/SSO**; use **OAuth for authorization** to APIs."[^5]
A request becomes OIDC by including the `openid` scope, which makes the provider return an ID token.[^6]

**Client types:** a **confidential** client can keep a secret (our server); a **public** client can't (a SPA or mobile app).[^7] The job board's API is confidential, which is the BFF pattern from [[Auth Concepts Token Storage and XSS]].

### 2. The redirect: `state`, `nonce`, PKCE
Three one-time values, each with its own job:

| Value | Sent | Protects against |
|---|---|---|
| `state` | to `/authorize`, echoed back on the callback | CSRF on the callback: a callback the user's browser didn't start[^8] |
| `nonce` | to `/authorize`, copied into the ID token | replayed or injected ID tokens[^6] |
| PKCE `code_verifier` / `code_challenge` | challenge up front, verifier at `/token` | a stolen or injected code being redeemed[^9] |

**PKCE** (Proof Key for Code Exchange): the client makes a random `code_verifier` (43–128 chars), sends `code_challenge = BASE64URL(SHA256(verifier))` on the redirect, and the raw verifier on the token request. A thief with only the code can't redeem it.[^10]
RFC 9700: public clients MUST use PKCE, confidential clients SHOULD, and `S256` is the only acceptable method.[^9]

**Pattern:**
```ts
const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)))  // 32 bytes → 43 chars
const challenge = base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)))
```

**In the job board** (`apps/api/src/auth/oidc.ts`, step 1 of the login route):
```ts
url.search = new URLSearchParams({
  response_type: "code",                          // authorization code flow; never "token" (implicit)
  client_id: PROVIDER.clientId,
  redirect_uri: PROVIDER.redirectUri,             // registered exactly; compared as an exact string
  scope: "openid email profile",                  // "openid" is what makes it OIDC
  state: tx.state,                                // ties the callback to this browser
  nonce: tx.nonce,                                // ties the ID token to this login
  code_challenge: await pkceChallenge(tx.codeVerifier),
  code_challenge_method: "S256",                  // never "plain"
}).toString()
// tx is stored in a short-lived HttpOnly cookie or the pre-login session
```
`pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")` returns `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`, the exact value in RFC 7636's worked example.

### 3. The callback: check `state`, exchange the code
The code is short-lived (10 minutes max is recommended) and single-use.[^11]
```ts
if (params.get("state") !== tx.state) throw new Error("state mismatch") // not the login this browser started
const res = await fetch(tokenEndpoint, {
  method: "POST",                                                        // back channel: server to server
  headers: { authorization: "Basic " + btoa(`${clientId}:${clientSecret}`) }, // confidential client authenticates
  body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri, code_verifier: tx.codeVerifier }),
})
```

### 4. Validate the ID token before trusting a single claim
The ID token is a JWT ([[Auth Concepts JWT]]). OIDC Core requires the client to check:[^12]
- `iss` **exactly** matches the provider's issuer;
- `aud` contains **our** `client_id`;
- the signature, with the provider's published keys;
- `exp` is in the future;
- `nonce` equals the one we sent.

```ts
const { payload } = await jwtVerify(idToken, providerKeys, {
  issuer: PROVIDER.issuer, audience: PROVIDER.clientId, algorithms: ["RS256", "ES256"],
})
if (payload.nonce !== expectedNonce) throw new Error("nonce mismatch")
return { issuer: payload.iss!, subject: payload.sub! }  // the account key is (iss, sub), never email
```
Real results with a fake provider: good token → `{ issuer, subject }`; token for another client → `unexpected "aud" claim value`; other issuer → `unexpected "iss" claim value`; old nonce → `nonce mismatch`.

### 5. Link the account by `iss` + `sub`, never by email
`sub` is "a locally unique and never reassigned identifier within the Issuer", so the pair (`iss`, `sub`) identifies the person.[^6]
OWASP: "Do not automatically link accounts solely because their `email` … match." Ada linking Google to an existing password account must first be signed in to that account (and re-authenticate).[^1]

### 6. What not to use
- **Implicit grant** (`response_type=token`): tokens in the URL fragment, leaks through history and scripts. RFC 9700: SHOULD NOT; OWASP: deprecated, removed in OAuth 2.1.[^13]
- **Password grant** (the app collects the user's password and sends it to the provider): MUST NOT be used.[^13]
- **Fuzzy redirect URIs:** the authorization server MUST compare redirect URIs by exact string, and no open redirectors.[^8]

## Use it when / skip it when

| Use OAuth/OIDC when | Skip it when |
|---|---|
| users sign in with another provider (Google, GitHub, a company SSO) | your own frontend calls your own API on one site: a session cookie is simpler[^3] |
| a third-party app needs scoped access to your API | you're tempted to use it *as* your session mechanism |

## Real implementation

> [!example]- `apps/api/src/auth/oidc.ts`: start login, handle callback, validate the ID token
> ```ts
> import { jwtVerify, type JWTVerifyGetKey } from "jose"
>
> export const PROVIDER = {
>   issuer: "https://id.example",                       // from the provider's discovery document
>   authorizationEndpoint: "https://id.example/authorize",
>   clientId: "jobboard-web",
>   redirectUri: "https://jobs.example/api/auth/callback", // registered exactly; the AS compares strings exactly
> }
>
> const b64url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url")
> const random = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)))
>
> // PKCE: verifier = 43–128 random chars; challenge = BASE64URL(SHA256(verifier))
> export async function pkceChallenge(verifier: string) {
>   const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))
>   return b64url(new Uint8Array(digest))
> }
>
> // Step 1: build the redirect to the provider, and remember the secrets server-side
> export async function startLogin() {
>   const tx = { state: random(), nonce: random(), codeVerifier: random() } // 32 bytes → 43 chars each
>   const url = new URL(PROVIDER.authorizationEndpoint)
>   url.search = new URLSearchParams({
>     response_type: "code",                          // authorization code flow; never "token" (implicit)
>     client_id: PROVIDER.clientId,
>     redirect_uri: PROVIDER.redirectUri,
>     scope: "openid email profile",                  // "openid" is what makes it OIDC
>     state: tx.state,                                // ties the callback to this browser
>     nonce: tx.nonce,                                // ties the ID token to this login
>     code_challenge: await pkceChallenge(tx.codeVerifier),
>     code_challenge_method: "S256",                  // never "plain"
>   }).toString()
>   return { url: url.toString(), tx }                // store tx in a short-lived, HttpOnly cookie or server session
> }
>
> // Step 3: after the token exchange, validate the ID token before trusting anything in it
> export async function validateIdToken(idToken: string, keys: JWTVerifyGetKey, expectedNonce: string) {
>   const { payload } = await jwtVerify(idToken, keys, {
>     issuer: PROVIDER.issuer,       // MUST exactly match
>     audience: PROVIDER.clientId,   // MUST contain our client_id
>     algorithms: ["RS256", "ES256"],
>   })
>   if (payload.nonce !== expectedNonce) throw new Error("nonce mismatch") // replayed or injected ID token
>   return { issuer: payload.iss!, subject: payload.sub! } // the account key is (iss, sub), never email
> }
>
> // Step 2: the provider redirected back to /api/auth/callback?code=…&state=…
> type Tx = { state: string; nonce: string; codeVerifier: string }
> export async function handleCallback(callbackUrl: string, tx: Tx, keys: JWTVerifyGetKey, clientSecret: string) {
>   const params = new URL(callbackUrl).searchParams
>   if (params.get("state") !== tx.state) throw new Error("state mismatch") // not the login this browser started
>   const code = params.get("code")
>   if (!code) throw new Error(params.get("error") ?? "no code")
>   const res = await fetch("https://id.example/token", {   // back channel: server to server, not through the browser
>     method: "POST",
>     headers: {
>       "content-type": "application/x-www-form-urlencoded",
>       authorization: "Basic " + btoa(`${PROVIDER.clientId}:${clientSecret}`), // confidential client authenticates
>     },
>     body: new URLSearchParams({
>       grant_type: "authorization_code",
>       code,
>       redirect_uri: PROVIDER.redirectUri,
>       code_verifier: tx.codeVerifier,                       // proves we started this flow
>     }),
>   })
>   if (!res.ok) throw new Error(`token endpoint said ${res.status}`)
>   const tokens = (await res.json()) as { id_token: string; access_token: string }
>   return validateIdToken(tokens.id_token, keys, tx.nonce)
> }
> ```
> `id.example` stands in for the real provider. In production, read the endpoints and `jwks_uri` from the provider's discovery document and build `keys` with `jose`'s `createRemoteJWKSet`. After `handleCallback`, look up or create the user by (`iss`, `sub`) and call `createSession()` from [[Auth Concepts Sessions and Cookies]].

## Gotchas

> [!warning] More than one provider? Defend against mix-up
> With Google *and* GitHub, an attacker can try to make you send one provider's code to the other. Check the `iss` in the response (or use a distinct redirect URI per provider).[^8]

> [!warning] The ID token is for *you*, not for your API
> Its `aud` is your `client_id`. Don't forward it to other services as an access token; that's the cross-JWT confusion from [[Auth Concepts JWT]].

> [!ai] Added context, not from a source
> - Specific providers (Google, GitHub, Microsoft) each publish their own issuer URL, endpoints and quirks; read their discovery document instead of hard-coding them. Values here are placeholders.
> - A library such as [[_Better Auth|Better Auth]] (planned topic) implements this whole flow, including state/nonce/PKCE storage and account linking.

> [!ai] Verified (2026-11-29, jose 6.2.18, Node 24.22.3, TypeScript 7.0.2)
> `oidc.ts` passes `tsc --strict`. Real runs:
> - `pkceChallenge` reproduced RFC 7636 Appendix B's challenge exactly; generated verifiers were 43 characters.
> - With a fake provider (own ES256 key, local JWKS) the ID-token checks gave the four results listed in step 4.
> - `handleCallback` against a fake token endpoint that enforces PKCE like RFC 7636 §4.6: happy path returned `{ issuer, subject }`; a forged `state` threw `state mismatch`; the right code with the wrong verifier got `token endpoint said 400`.
> Not run against a real provider.

## Check yourself

> [!question]- What's the difference between `state`, `nonce` and PKCE?
> `state` ties the callback to the browser that started it (CSRF). `nonce` ties the ID token to this login (replay). PKCE ties the code to the client that asked for it (code theft and injection).

> [!question]- Why must you not link a Google login to an existing account just because the email matches?
> Email isn't a stable, unique identity guarantee. The identity is (`iss`, `sub`); linking needs the user signed in to the existing account first.

> [!question]- Does the job board's own web app need OAuth between its frontend and API?
> No. Same site, so a server-side session cookie is enough. OIDC is only for signing in *with* another provider.

## Related

[[Auth Concepts JWT]] · [[Auth Concepts Token Storage and XSS]] · [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts Access and Refresh Tokens]] · [[Auth Concepts CSRF and SameSite]] · [[_Better Auth|Better Auth]] · [[_Hono|Hono]]

[^1]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authentication (Secure Federated Account Linking)
[^2]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §4.1 (Authorization Code Grant, Figure 3)
[^3]: [[src 2026-11-29 auth-concepts docs]]: RFC 10017 §6.1.1 (BFF architecture) and §7.1 (Single-Domain apps)
[^4]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §1.1 (Roles)
[^5]: [[src 2026-11-29 auth-concepts docs]]: OWASP Authentication (OAuth 2.0 and 2.1; OpenID Connect)
[^6]: [[src 2026-11-29 auth-concepts docs]]: OIDC Core §2 (ID Token: iss, sub, aud, exp, nonce), §3.1.2.1 (openid scope)
[^7]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §2.1 (Client Types)
[^8]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §2.1 (Protecting Redirect-Based Flows: exact matching, open redirectors, CSRF, mix-up)
[^9]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §2.1.1 (Authorization Code Grant); OWASP OAuth2 (PKCE)
[^10]: [[src 2026-11-29 auth-concepts docs]]: RFC 7636 §4.1–4.2, §4.6, Appendix B
[^11]: [[src 2026-11-29 auth-concepts docs]]: RFC 6749 §4.1.2 (Authorization Response)
[^12]: [[src 2026-11-29 auth-concepts docs]]: OIDC Core §3.1.3.7 (ID Token Validation)
[^13]: [[src 2026-11-29 auth-concepts docs]]: RFC 9700 §2.1.2, §2.4; OWASP OAuth2 (Implicit Grant: deprecated)

> [!lesson-nav] Auth Concepts · 8 of 11
> [[Auth Concepts Token Storage and XSS|← Previous]] · [[_Auth Concepts|Topic map]] · [[Auth Concepts RBAC|Next → RBAC]]
