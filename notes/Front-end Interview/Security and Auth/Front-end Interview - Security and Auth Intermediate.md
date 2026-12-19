---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Auth Concepts JWT]]", "[[Auth Concepts Token Storage and XSS]]", "[[Auth Concepts Access and Refresh Tokens]]", "[[Web Platform Fetch API]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, security-and-auth]
---

# Front-end Interview - Security and Auth Intermediate

> [!abstract] What this covers
> Token-based auth in the client: what a JWT is, where to store it, refreshing it safely, and validation. Azki names JWT, Keycloak and refresh tokens, and SnappShop names input validation and sanitizing ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q4 · medium · What's inside a JWT, and where do you store tokens? #level/mid

> [!success]- Answer
> **Short answer:** A JWT is `base64url(header).base64url(payload).signature`. The header names the algorithm, and the payload holds claims (`sub`, `exp`, `iat`, `iss`, `aud`, roles). It is **signed, not encrypted**, so anyone can read it. Only the server's signature check makes it trustworthy. For storage, `httpOnly; Secure; SameSite` cookies keep tokens away from JS (XSS can't read them). `localStorage` is readable by any script that runs on your page. A common compromise for SPAs is the access token **in memory** with the refresh token in an `httpOnly` cookie.
>
> **Why:** The trade-off is XSS exposure vs CSRF exposure:
>
> | Where | Readable by injected JS? | Sent automatically (CSRF)? | Survives reload? |
> |---|---|---|---|
> | localStorage | yes | no | yes |
> | memory (JS variable) | only while the page runs | no | no, so refresh on load |
> | httpOnly cookie | no | yes, so add SameSite/CSRF defense | yes |
>
> Rules: never put secrets or personal data in the payload; keep access tokens short-lived (minutes); the server validates `exp`, `aud`, `iss` and the algorithm (reject `alg: none`, pin the expected algorithm); the client may *decode* the payload for UI (showing the user's name), but must never use it for authorization.
>
> **Example: a real Keycloak access token, and verifying it on the API**
>
> ```ts
> // Decoded payload of a Keycloak access token (readable by anyone):
> // { "exp": 1796548200, "iss": "https://auth.example.ir/realms/shop",
> //   "aud": "orders-api", "sub": "f3c1…", "azp": "web",
> //   "realm_access": { "roles": ["customer"] },
> //   "preferred_username": "sara", "email": "sara@example.ir" }
>
> // ✗ Bug: the API trusts the payload without checking the signature
> const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
> if (claims.realm_access.roles.includes("admin")) deleteOrder(id); // forgeable
>
> // ✓ Fix: verify signature, issuer, audience and algorithm (jose)
> import { createRemoteJWKSet, jwtVerify } from "jose";
> const JWKS = createRemoteJWKSet(
>   new URL("https://auth.example.ir/realms/shop/protocol/openid-connect/certs"));
> const { payload } = await jwtVerify(token, JWKS, {
>   issuer: "https://auth.example.ir/realms/shop",
>   audience: "orders-api",           // needs an audience mapper in Keycloak
>   algorithms: ["RS256"],
> });
> // Edited payload → throws JWSSignatureVerificationFailed → respond 401
> ```
>
> Anyone can change `"customer"` to `"admin"` and re-encode it. Only `jwtVerify` against Keycloak's public keys makes the claims trustworthy. The frontend may decode the token to show the user's name, never to decide access.
>
> **Common wrong answer:** "JWTs are encrypted, so it's fine to put data in them." That's JWS. Encryption is a different format, JWE.
>
> **Follow-ups:** "How do you revoke a JWT?" → You can't directly. Use short expiry plus refresh-token revocation, or a denylist checked on sensitive calls.
>
> **Learn it:** [[Auth Concepts JWT]] · [[Auth Concepts Token Storage and XSS]]

### Q5 · medium · How do you handle a 401 when many requests are in flight? #level/mid

> [!success]- Answer
> **Short answer:** Keep **one shared refresh promise**. The first 401 starts the refresh, every other failing request waits on the same promise, and then each retries **once** with the new token. If the refresh fails, clear the session and redirect to login. With **refresh token rotation**, each refresh returns a new refresh token, and reusing an old one should revoke the whole session (reuse detection).
>
> **Why:** Without coordination, ten parallel 401s fire ten refreshes. With rotation, the second refresh uses a token that's already been used, the server sees it as theft and logs the user out.
>
> ```ts
> let refreshing: Promise<string> | null = null;
>
> async function refreshToken() {
>   refreshing ??= fetch('/auth/refresh', { method: 'POST', credentials: 'include' })
>     .then(r => { if (!r.ok) throw new Error('refresh failed'); return r.json(); })
>     .then(d => (accessToken = d.accessToken))
>     .finally(() => { refreshing = null; });
>   return refreshing;
> }
>
> export async function api(input: string, init: RequestInit = {}, retried = false): Promise<Response> {
>   const res = await fetch(input, { ...init, headers: { ...init.headers, Authorization: `Bearer ${accessToken}` } });
>   if (res.status !== 401 || retried) return res;
>   try { await refreshToken(); } catch { logout(); throw new Error('session expired'); }
>   return api(input, init, true);
> }
> ```
>
> Extras: refresh proactively shortly before `exp`, coordinate across tabs (`BroadcastChannel` or the Web Locks API) so two tabs don't both rotate the token, and with axios use one interceptor with the same single-flight pattern.
>
> **Example: the same fix as an axios interceptor, and what the Network tab shows**
>
> ```ts
> let refreshing: Promise<string> | null = null;
>
> api.interceptors.response.use(undefined, async (error) => {
>   const original = error.config;
>   if (error.response?.status !== 401 || original._retry) throw error;
>   original._retry = true;
>
>   refreshing ??= axios
>     .post("/auth/refresh", null, { withCredentials: true })
>     .then((r) => r.data.accessToken as string)
>     .finally(() => { refreshing = null; });
>
>   try {
>     const token = await refreshing;               // every 401 waits here
>     original.headers.Authorization = `Bearer ${token}`;
>     return api(original);                         // retry once
>   } catch (e) { logout(); throw e; }
> });
>
> // Dashboard loads 6 widgets with an expired token:
> //  before: 6× 401 → 6× POST /auth/refresh → 1× 200, 5× 400 invalid_grant
> //          (rotated token reused) → user logged out
> //  after:  6× 401 → 1× POST /auth/refresh 200 → 6× retries 200
> ```
>
> The `??=` line is the whole trick: only the first failing request creates the refresh promise. The `_retry` flag stops an endless loop when the new token is rejected too.
>
> **Common wrong answer:** Retrying forever, or refreshing once per failing request.
>
> **Follow-ups:** "And across browser tabs?" → Use a lock (`navigator.locks.request('refresh', …)`) or let one leader tab refresh and broadcast the new token.
>
> **Learn it:** [[Auth Concepts Access and Refresh Tokens]] · [[Web Platform Fetch API]]

### Q6 · medium · Why validate on both client and server? #level/mid

> [!success]- Answer
> **Short answer:** Client validation is for **UX**: instant feedback and fewer bad requests. Server validation is for **security and integrity**, because the client can be bypassed with DevTools or curl. Share one schema (for example Zod) so the rules don't drift, and **encode output** for the place it's used (HTML, attribute, URL, SQL handled by parameterized queries).
>
> **Why:** SnappShop's posting says to validate and sanitize all input before it reaches backend services. In practice that means a schema on the client, the same schema re-run on the server or BFF, and then context-aware encoding when the data is rendered.
>
> ```ts
> import { z } from 'zod';
> export const Address = z.object({
>   phone: z.string().regex(/^09\d{9}$/, 'Enter a valid mobile number'),
>   postalCode: z.string().length(10),
>   note: z.string().max(300).optional(),
> });
> // client: form resolver uses Address; server action / route handler:
> const parsed = Address.safeParse(await req.json());
> if (!parsed.success) return Response.json(parsed.error.flatten(), { status: 400 });
> ```
>
> Validation vs sanitization: **validation** rejects bad input. **Sanitization** cleans input you have to accept (rich text through DOMPurify). Prefer validate-and-reject, and sanitize only where rich input is a real requirement. Normalize Persian and Arabic digits and characters (`ی`/`ي`, `ک`/`ك`) before validating.
>
> **Example: a cart API that trusted the client (bug and fix)**
>
> ```ts
> // ✗ Bug: the form checks qty >= 1, the route handler doesn't
> export async function POST(req: Request) {
>   const { productId, qty, price } = await req.json();
>   return Response.json(await addLine(productId, qty, price)); // trusts client price
> }
> // curl -X POST https://shop.example.ir/api/cart -H 'content-type: application/json' \
> //   -d '{"productId":12,"qty":-5,"price":1}'
> // → 200 {"total":-5}   negative line total, client-chosen price
>
> // ✓ Fix: same schema on the server; price comes from the database
> const AddLine = z.object({ productId: z.number().int().positive(),
>                            qty: z.number().int().min(1).max(20) });
> export async function POST(req: Request) {
>   const r = AddLine.safeParse(await req.json());
>   if (!r.success) return Response.json(r.error.flatten(), { status: 400 });
>   const product = await db.product.findUniqueOrThrow({ where: { id: r.data.productId } });
>   return Response.json(await addLine(product.id, r.data.qty, product.price));
> }
> // → 400 {"formErrors":[],"fieldErrors":{"qty":["Number must be greater than or equal to 1"]}}
> ```
>
> `z.object` drops unknown keys such as `price`, and the server looks up the real price. Never accept prices, totals or roles from the client. (The error text shown is Zod 3's wording.)
>
> **Common wrong answer:** "We validate in the form, so the API is safe."
>
> **Follow-ups:** "Where does parsing untrusted JSON belong?" → At every trust boundary: API responses too, if you don't control them.
>
> **Learn it:** _No vault lesson yet._ (see the Zod topic: [[_Zod|Zod]])

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Security and Auth Basics]] · [[Front-end Interview - Security and Auth Senior]] · [[Front-end Interview - Security and Auth Expert]]

> [!lesson-nav] Front-end Interview · 42 of 63
> [[Front-end Interview - Security and Auth Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Security and Auth Senior|Next → Security and Auth Senior]]
