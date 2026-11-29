---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Auth Concepts docs, OWASP auth cheat sheets, OAuth RFCs]
tags: [auth, security, oauth, owasp]
---

# Auth Concepts docs

## Origin

- **What:** the standards and best-practice guides behind web authentication and authorization.
  - **OWASP Cheat Sheet Series**, raw markdown from GitHub: Authentication, Authorization, Password Storage, Session Management, JSON Web Token, Cross-Site Request Forgery Prevention, Cross Site Scripting Prevention, HTML5 Security, OAuth2, Cookie Theft Mitigation.
  - **IETF RFCs** (plain text from rfc-editor.org): RFC 6749 (OAuth 2.0, Oct 2012), RFC 7519 (JWT, May 2015), RFC 7636 (PKCE, Sep 2015), RFC 9700 / BCP 240 (OAuth 2.0 Security BCP, Jan 2025), RFC 10017 / BCP 212 (OAuth 2.0 for Browser-Based Applications, Aug 2026).
  - **OpenID Connect Core 1.0** incorporating errata set 2 (2023-12-15), from openid.net.
- **Sites:** https://cheatsheetseries.owasp.org · https://www.rfc-editor.org · https://openid.net/specs/openid-connect-core-1_0.html
- **Repo:** `OWASP/CheatSheetSeries` → `cheatsheets/` (master, HEAD `f9bd7a9256`, 2026-11-29). Last commit per sheet is in `CHANGELOG.md` of the raw folder (e.g. Session Management `12b5375026` 2026-11-26, Password Storage `87a1faf18a` 2026-10-30, CSRF `bebba539c9` 2026-11-10, OAuth2 `7eb130bc64` 2026-11-26).
- **Authors:** OWASP Cheat Sheet Series contributors; RFC authors as listed in each RFC (e.g. RFC 9700: Lodderstedt, Bradley, Labunets, Fett; RFC 10017: Parecki, De Ryck, Waite); OIDC Core: Sakimura, Bradley, Jones, de Medeiros, Mortimore.
- **Versions:** specs have no package version. Libraries used to verify the lessons' code (npm, 2026-11-29): `argon2` 0.45.2, `jose` 6.2.18, `pg` 8.23.1, `jsdom` 31.0.1, TypeScript 7.0.2, Node 24.22.3, PostgreSQL 19.0.
- **Raw copy:** `raw/2026-11-29 auth-concepts-docs/` (safe to delete; the quotes below hold the key claims).

## Summary

Authentication proves who someone is; authorization decides what they may do. Passwords are stored as Argon2id hashes, and a signed-in browser is tracked by a random session ID in a `Secure; HttpOnly; SameSite` cookie, or by short-lived tokens.
JWTs are signed (not encrypted) claim sets that must be verified with an algorithm allowlist plus `iss`, `aud` and `exp` checks. Refresh tokens for public clients must be rotated (with reuse detection) or sender-constrained.
OAuth 2.0 is for delegated API access and OIDC adds login on top. Both use the authorization code flow with PKCE. Implicit and password grants are out, tokens stay out of `localStorage`, CSRF is stopped with tokens or Fetch Metadata, and `SameSite` only adds depth.

## Key quotes

**Authentication vs authorization**
- "**Authentication** (**AuthN**) is the process of verifying that an individual, entity, or website is who or what it claims to be" (OWASP Authentication, Introduction)
- "Authorization may be defined as 'the process of verifying that a requested action or service is approved for a specific entity' … Authorization is distinct from authentication which is the process of verifying an entity's identity." (OWASP Authorization, Introduction)
- "Once an authenticated session has been established, the session ID (or token) is temporarily equivalent to the strongest authentication method used by the application" (OWASP Session Management, Introduction)

**Passwords**
- "**Use Argon2id with a minimum configuration of 19 MiB of memory, an iteration count of 2, and 1 degree of parallelism.**" (OWASP Password Storage, Introduction)
- "m=47104 (46 MiB), t=1, p=1 … m=19456 (19 MiB), t=2, p=1 … m=12288 (12 MiB), t=3, p=1 … m=9216 (9 MiB), t=4, p=1 … m=7168 (7 MiB), t=5, p=1 … These configuration settings provide an equal level of defense" (OWASP Password Storage, Argon2id)
- "Fast hashing algorithms such as SHA‑256 are not suitable for password storage because they allow attackers to perform large numbers of guesses quickly." (OWASP Password Storage, Introduction)
- "most widely used implementations and libraries automatically generate and manage salts internally" (OWASP Password Storage, Salting)
- "As a general rule, calculating a hash should take less than one second." (OWASP Password Storage, Work Factors)
- "The most common approach to upgrading the work factor is to wait until the user next authenticates, then re-hash their password with the new work factor." (OWASP Password Storage, Upgrading the Work Factor)
- "bcrypt has a maximum length input length of 72 bytes" (OWASP Password Storage, bcrypt)
- "an application must respond with a generic error message regardless of whether: The user ID or password was incorrect. The account does not exist. The account is locked or disabled." (OWASP Authentication, Authentication Responses)
- "the processing time can be significantly different according to the case (success vs failure) allowing an attacker to mount a time-based attack" (OWASP Authentication, Authentication Responses)

**Sessions and cookies**
- "Session identifiers must have at least `64 bits` of entropy" (OWASP Session Management, Session ID Entropy)
- "The session ID must simply be an identifier on the client side, and its value must never include sensitive information" (OWASP Session Management, Session ID Content)
- "If read-only disclosure of the store is in your threat model, store a one-way verifier instead." · "A fast hash is sufficient for these random verifiers; password hashing algorithms are unnecessary." (OWASP Session Management, Server-Side Session Token Storage)
- "The `HttpOnly` cookie only protects the confidentiality of the cookie; the attacker cannot use it offline, outside of the context of an XSS attack." (OWASP Session Management, HttpOnly Attribute)
- "Session cookies must explicitly set `SameSite=Strict` (preferred) or `SameSite=Lax`. Never use `SameSite=None` without `Secure`, and do not rely on the browser-default value" (OWASP Session Management, SameSite Attribute)
- "`__Host-` — the cookie must be set with `Secure`, must not have a `Domain` attribute, and must use `Path=/`. … **Recommended for session IDs.**" (OWASP Session Management, Cookie Name Prefixes)
- "The session ID must be renewed or regenerated by the web application after any privilege level change" (OWASP Session Management, Renew the Session ID)
- "Common idle timeouts ranges are 2-5 minutes for high-value applications and 15-30 minutes for low risk applications. … an appropriate absolute timeout range could be between 4 and 8 hours." (OWASP Session Management, Session Expiration)
- "deleting a cookie alone does not invalidate a stolen copy of the session ID" (OWASP Session Management, Expire and Max-Age)

**Token storage and XSS**
- "Do not store authentication tokens, session IDs, JWTs, refresh tokens, or any credential in `localStorage` or `sessionStorage`. These APIs are accessible to any JavaScript executing in the origin, so a single XSS vulnerability discloses every token. Use `HttpOnly; Secure; SameSite=Strict` cookies (preferred) or a Backend-for-Frontend (BFF) pattern." (OWASP Session Management, The localStorage API)
- "it is crucial to realize that the *malicious JavaScript code has the same privileges as the legitimate application code*." (RFC 10017 §5)
- "It is commonly accepted that this scenario cannot be stopped or prevented by application-level security measures." (RFC 10017 §5.1.4, proxying requests via the user's browser)
- "Since tokens are only available to the BFF, there are no tokens available to extract from the browser" (RFC 10017 §6.1)
- "The BFF MUST enable the Secure flag for its cookies. The BFF MUST enable the HttpOnly flag for its cookies. The BFF SHOULD enable the SameSite=Strict flag for its cookies." (RFC 10017 §6.1.3.2)
- "Too often, simple applications are made needlessly complex by using OAuth to replace the concept of session management." · "the application can rely on server-side cookie-based session state" (RFC 10017 §7.1)
- "not even a completely isolated token storage solution can address the dangers of the second threat, where the attacker requests tokens from the provider." (RFC 10017 §8)
- "XSS attacks are serious and can lead to account impersonation, observing user behavior, loading external content, stealing sensitive data, and more." (OWASP XSS Prevention, Introduction)

**CSRF and SameSite**
- "Since browser requests automatically include all cookies including session cookies, this attack works unless proper authorization is used" (OWASP CSRF, Introduction)
- "**IMPORTANT: Remember that Cross-Site Scripting (XSS) can defeat all CSRF mitigation techniques!**" (OWASP CSRF, Introduction)
- "**Do not use GET requests for state changing operations.**" (OWASP CSRF, Introduction)
- "`Sec-Fetch-*` is supported in all major browsers since March 2023." · "a fallback to standard origin verification headers **is a mandatory requirement** for any Fetch Metadata implementation" (OWASP CSRF, Fetch Metadata headers)
- "By default, reject non-safe methods (POST / PUT / PATCH / DELETE) when `Sec-Fetch-Site: cross-site`." (OWASP CSRF, How to treat Fetch Metadata headers)
- "The most secure implementation of the Double Submit Cookie pattern is the _Signed Double-Submit Cookie_, which explicitly ties tokens to the user's authenticated session" (OWASP CSRF, Signed Double-Submit Cookie)
- "`Lax` sends cookies on cross-site top-level navigations that use safe HTTP methods" · "`SameSite` is useful as a defense-in-depth control but it does not replace a proper CSRF defense in most deployments." (OWASP CSRF, SameSite)
- "**`SameSite` is scoped to the registrable domain, not the origin.**" (OWASP CSRF, Limitations of SameSite)
- "Chromium-based browsers treat cookies without a `SameSite` attribute as `Lax`, but Firefox and Safari do not" (OWASP CSRF, Limitations of SameSite)

**JWT**
- "{base64url(json(header))}.{base64url(json(claims))}.{base64url(signature)}" (OWASP JWT, Token Structure)
- "if you use JWTs for user sessions, you will need a solution for managing session invalidation. … user sessions won't be completely stateless anymore" (OWASP JWT, Not using JWTs)
- "A signed JWT … provides integrity and authenticity, but not confidentiality. The payload is only base64url encoded, not encrypted, so anyone who obtains the token can read every claim." (OWASP JWT, Signed JWTs are not confidential)
- "Make sure that `"alg":"none"` is not accepted by your JWT parser." · "if possible, hardcode the accepted algorithms and do not mix public-key digital signatures algorithms and MAC algorithms." (OWASP JWT, Unsecured JWTs / Key type confusion)
- "The secret must have at least the same size as the output (eg. 256, 384 and 512 bits respectively for HS256, HS384 and HS512)." · "Do not use a password as MAC secret." (OWASP JWT, MAC)
- "Validate that the recipient's own identifier is present in `aud`" (OWASP JWT, Issuer and audience confusion)
- "Set the `typ` header parameter to a specific media type distinguishing the token's purpose, such as `"at+jwt"` for OAuth 2.0 access tokens" (OWASP JWT, Cross-JWT confusion)
- "The "exp" (expiration time) claim identifies the expiration time on or after which the JWT MUST NOT be accepted for processing." · "Implementers MAY provide for some small leeway, usually no more than a few minutes, to account for clock skew." (RFC 7519 §4.1.4)
- "If the principal processing the claim does not identify itself with a value in the "aud" claim when this claim is present, then the JWT MUST be rejected." (RFC 7519 §4.1.3)
- "The "jti" claim can be used to prevent the JWT from being replayed." (RFC 7519 §4.1.7)

**Access and refresh tokens**
- "Access tokens are credentials used to access protected resources. … The string is usually opaque to the client." (RFC 6749 §1.4)
- "Refresh tokens are credentials used to obtain access tokens." · "refresh tokens are intended for use only with authorization servers and are never sent to resource servers." (RFC 6749 §1.5)
- "Refresh tokens for public clients MUST be sender-constrained or use refresh token rotation" (RFC 9700 §2.2.2)
- "If a refresh token is compromised and subsequently used by both the attacker and the legitimate client, one of them will present an invalidated refresh token, which will inform the authorization server of the breach. The authorization server cannot determine which party submitted the invalid refresh token, but it will revoke the active refresh token." (RFC 9700 §4.14.2)
- "Refresh tokens SHOULD expire if the client has been inactive for some time" (RFC 9700 §4.14.2)
- "MUST NOT, upon issuing a rotated refresh token, extend the lifetime of the new refresh token beyond the lifetime of the initial refresh token" (RFC 10017 §6.3.2.3)
- "A user authorizes an application, issuing an access token that lasts 10 minutes and a refresh token that lasts 8 hours." (RFC 10017 §6.3.2.3, example)
- "The authorization server MUST include the HTTP "Cache-Control" response header field [RFC2616] with a value of "no-store" in any response containing tokens, credentials, or other sensitive information" (RFC 6749 §5.1, Successful Response)
- "The authorization server responds with an HTTP 400 (Bad Request) status code (unless specified otherwise)" · "invalid_grant: The provided authorization grant (e.g., authorization code, resource owner credentials) or refresh token is invalid, expired, revoked, does not match the redirection URI used in the authorization request, or was issued to another client." (RFC 6749 §5.2, Error Response)

**OAuth 2.0, PKCE, OIDC**
- "OAuth defines four roles: resource owner … resource server … client … authorization server" (RFC 6749 §1.1)
- "confidential: Clients capable of maintaining the confidentiality of their credentials (e.g., client implemented on a secure server …)" · "public: Clients incapable of maintaining the confidentiality of their credentials (e.g., … an installed native application or a web browser-based application)" (RFC 6749 §2.1)
- "OAuth is an **authorization** framework for delegated access to APIs." · "Use **OIDC for authentication/SSO**; use **OAuth for authorization** to APIs." (OWASP Authentication, OAuth / OIDC)
- "A maximum authorization code lifetime of 10 minutes is RECOMMENDED. The client MUST NOT use the authorization code more than once." (RFC 6749 §4.1.2)
- "Public clients MUST use PKCE" · "For confidential clients, the use of PKCE is RECOMMENDED" · "Currently, S256 is the only such method." (RFC 9700 §2.1.1)
- "authorization servers MUST utilize exact string matching" (RFC 9700 §2.1, redirect URIs)
- "clients SHOULD NOT use the implicit grant (response type token)" (RFC 9700 §2.1.2) · "The resource owner password credentials grant MUST NOT be used." (RFC 9700 §2.4)
- "code_verifier = high-entropy cryptographic random STRING … with a minimum length of 43 characters and a maximum length of 128 characters." · "S256 code_challenge = BASE64URL-ENCODE(SHA256(ASCII(code_verifier)))" (RFC 7636 §4.1–4.2)
- "code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk" → "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM" (RFC 7636 Appendix B)
- "OpenID Connect 1.0 is a simple identity layer on top of the OAuth 2.0 protocol." (OIDC Core, Abstract) · "OpenID Connect requests MUST contain the openid scope value." (OIDC Core §3.1.2.1)
- "The ID Token is a security token that contains Claims about the Authentication of an End-User by an Authorization Server" (OIDC Core §2)
- "The Issuer Identifier for the OpenID Provider … MUST exactly match the value of the iss (issuer) Claim." · "The Client MUST validate that the aud (audience) Claim contains its client_id" (OIDC Core §3.1.3.7)
- "If present in the ID Token, Clients MUST verify that the nonce Claim Value is equal to the value of the nonce parameter sent in the Authentication Request." (OIDC Core §2)
- "Identify the federated identity using the combination of `iss` (issuer) and `sub` (subject), not `sub` alone." · "Do not automatically link accounts solely because their `email` … match." (OWASP Authentication, Secure Federated Account Linking)
- "In OpenID Connect flows, the nonce parameter provides CSRF protection. Otherwise, one-time use CSRF tokens carried in the state parameter … MUST be used" (RFC 9700 §2.1)

**RBAC and authorization**
- "RBAC is a model of access control in which access is granted or denied based upon the roles assigned to a user. Permissions are not directly assigned to an entity; rather, permissions are associated with a role" (OWASP Authorization, Prefer ABAC and ReBAC over RBAC)
- "Although RBAC has a long history and remains popular among software developers today, ABAC and ReBAC should typically be preferred for application development." (same section)
- "ReBAC is an access control model that grants access based on the relationships between resources. For instance, allowing only the user who created a post to edit it." (same section)
- "For security purposes an application should be configured to deny access by default." (OWASP Authorization, Deny by Default)
- "Permission should be validated correctly on every request" (OWASP Authorization, Validate the Permissions on Every Request)
- "Just because a user has access to an object of a particular type does not mean they should have access to every object of that particular type." (OWASP Authorization, Lookup IDs)
- "Horizontal privilege escalation (i.e. being able to access another user's resources) is an especially common weakness" (OWASP Authorization, Introduction)
- "Log using consistent, well-defined formats that can be readily parsed for analysis." · "Too much logging not only can strain resources and lead to excessive false positives, but may also result in sensitive data being needlessly logged." (OWASP Authorization, Implement Appropriate Logging)
- "A viable workaround to this problem is to only send the user ID, and then the application retrieves the user's roles, but this will increase the latency of every request." (OWASP Authorization, Prefer ABAC and ReBAC over RBAC → Speed)

**Revocation and "sign out everywhere"** (added 2026-11-29 for the revoke-access scenario)
- "if you use JWTs for user sessions, you will need a solution for managing session invalidation. This can be achieved using a deny list of revoked sessions/tokens." (OWASP JWT, Not using JWTs)
- "A JWT deny list can typically be implemented based on the `jti` and `iss` claims" · "Using the raw JWT or a secure hash of the JWT (`SHA-256(token)`) as the denylist key is *not safe*" (OWASP JWT, Replay protection → JWT denylist)
- "Token reuse can be mitigated by using short expiration time in the JWT." · "If revocation of the JWTs by the issuer is needed, the Token Status Lists (TSL) can be used" (OWASP JWT, JWT denylist; JWT revocation → Token Status List, an IETF draft)
- "All session IDs belonging to the same logical authenticated session must be revoked together." · "This also applies to IDs issued by renewal or session-save operations already in progress during logout." (OWASP Session Management, Logout Button)
- "provide user features to remotely terminate sessions manually" (OWASP Session Management, Simultaneous Session Logons)
- "Common scenarios to consider include; password changes, permission changes, or switching from a regular user role to an administrator role" (OWASP Session Management, Renew the Session ID After Any Privilege Level Change)
- "Authorization servers MAY revoke refresh tokens automatically in case of a security event, such as: password change or logout at the authorization server." (RFC 9700 §4.14.2)
- "NumericDate: A JSON numeric value representing the number of seconds from 1970-01-01T00:00:00Z UTC until the specified UTC date/time, ignoring leap seconds." (RFC 7519 §2)
- "The string is usually opaque to the client." (RFC 6749 §1.4, access tokens)

## Notes created

[[_Auth Concepts|Auth Concepts]] (entry) · [[Auth Concepts Overview]] · [[Auth Concepts Password Hashing]] · [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts CSRF and SameSite]] · [[Auth Concepts JWT]] · [[Auth Concepts Access and Refresh Tokens]] · [[Auth Concepts Token Storage and XSS]] · [[Auth Concepts OAuth and OIDC]] · [[Auth Concepts RBAC]] · [[Auth Concepts Scenario - Revoke Access Immediately]] (practice) · [[Auth Concepts Capstone - Job Board Token API]] (practice)

## Not captured yet

MFA and passkeys (OWASP Multifactor Authentication, FIDO/WebAuthn) · account recovery and password reset · DPoP and mTLS sender-constrained tokens (RFC 9449, RFC 8705) · token revocation and introspection (RFC 7009, RFC 7662) · OAuth 2.1 draft · SAML · ABAC/ReBAC engines · login throttling and lockout details · OWASP IDOR Prevention cheat sheet
