---
type: concept
status: draft
sources: ["[[src 2026-11-29 networking docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-02-10
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [TLS, SSL, TLS 1.3, TLS handshake, certificate chain, Let's Encrypt, ACME, HTTPS certificate, RFC 9846]
tags: [networking, tls, security, certificates]
---

# Networking TLS and Certificates

> [!abstract] In one breath
> **TLS** (Transport Layer Security, the successor to "SSL") wraps a connection so nobody on the path can read or change it, and so the browser knows it's really talking to `jobs.example.com`.
> The server proves that with a **certificate chain** that ends at a root the browser already trusts. **Let's Encrypt** hands out those certificates for free over **ACME**, a protocol built for automatic renewal.

## The story

The job board takes applications: names, emails, CVs. On café Wi-Fi anyone on the network can read plain HTTP, and the café router could even rewrite the page.
So `jobs.example.com` must be HTTPS. On launch day the site works in your browser but the mobile app says *unable to get local issuer certificate*, and next quarter the certificate quietly expires.
This note covers the handshake, the chain, and how to automate renewal so the second problem never happens.

## The picture

```mermaid
sequenceDiagram
  participant C as Browser
  participant S as NGINX (jobs.example.com)
  C->>S: ClientHello: versions, ciphers, key_share, SNI "jobs.example.com", ALPN [h2, http/1.1]
  S->>C: ServerHello: chosen cipher + key_share
  Note over C,S: both sides now derive handshake keys, everything below is encrypted
  S->>C: {EncryptedExtensions: ALPN h2}
  S->>C: {Certificate: leaf + intermediate}
  S->>C: {CertificateVerify: signature with the leaf's private key}
  S->>C: {Finished}
  C->>S: {Finished}
  C->>S: [GET /jobs?tag=react]
```
*A full TLS 1.3 handshake takes one round trip before the first encrypted request. `{}` marks handshake-key encryption and `[]` application keys.*[^1]

## How it works

### 1. What TLS gives you
RFC 9846 lists three properties: **authentication** (the server is who it claims), **confidentiality** ("data sent over the channel after establishment is only visible to the endpoints") and **integrity** (changes are detected).[^2]
One caveat in the same RFC: "TLS does not hide the length of the data it transmits".[^2]

> [!info] TLS 1.3 is now RFC 9846 (dated: as of 2026-11)
> RFC 9846 (July 2026) "obsoletes RFC 8446, which specified TLS 1.3." It is "a minor update to TLS 1.3 that retains the same version number and is backward compatible." Among the changes, it forbids negotiating TLS 1.0 and 1.1.[^3]

### 2. The TLS 1.3 handshake, step by step
1. **ClientHello**: the client offers versions and ciphers, and *already sends its key share* (its half of the key exchange). It also names the site (**SNI**, server name indication) and the HTTP versions it speaks (**ALPN**, application-layer protocol negotiation).
2. **ServerHello**: the server picks the cipher and sends its key share. From here on, "everything after this phase is encrypted".[^1]
3. **Certificate + CertificateVerify**: the server sends its chain and signs the handshake with the certificate's private key. That proves it holds the key, not just a copy of the public certificate.
4. **Finished** on both sides, then HTTP.

**In the job board**, real `openssl s_client` output against NGINX 1.31.10:
```text
Negotiated TLS1.3 group: X25519MLKEM768          ← key exchange (a post-quantum hybrid)
New, TLSv1.3, Cipher is TLS_AES_256_GCM_SHA384
ALPN protocol: h2                                 ← HTTP/2 agreed inside the handshake
Verify return code: 0 (ok)
```

### 3. What changed from TLS 1.2

| TLS 1.2 | TLS 1.3 |
|---|---|
| 2 round trips for a full handshake | 1 round trip (key share in the first message) |
| static RSA key exchange allowed | removed: "all public-key based key exchange mechanisms now provide forward secrecy"[^4] |
| certificate sent in the clear | "All handshake messages after the ServerHello are now encrypted"[^4] |
| many legacy ciphers (CBC, RC4…) | only AEAD ciphers remain[^4] |

**Forward secrecy** means that stealing the server's private key later doesn't decrypt traffic you recorded earlier, because each connection used throwaway keys.

> [!warning] 0-RTT is a trade-off
> TLS 1.3 can send data in the very first flight on a resumed connection (0-RTT). But that data "is not forward secret" and "there are no guarantees of non-replay between connections".[^5] Only allow it for safe, idempotent requests like `GET /jobs`, never `POST /applications`.

### 4. Certificates and the chain of trust
A **certificate** binds a public key to names (in the **SAN**, the subject alternative name field) and is signed by a **CA** (certificate authority). Browsers ship a small set of trusted **root** CAs. Roots sign **intermediates**, which sign your **leaf**.

```mermaid
flowchart RL
  L["Leaf: jobs.example.com<br/>(sent by the server)"] -->|"signed by"| I["Intermediate CA<br/>(sent by the server)"]
  I -->|"signed by"| R["Root CA<br/>(already in the browser's trust store)"]
```
*The server must send the leaf first, then each certificate that signs the one before it. The root is usually left out because the client already has it.*[^6]

Let's Encrypt's current default chain is `EE ← YE1 ← Root YE ← ISRG Root X2 ← ISRG Root X1` (as of 2026-11-11).[^7]

**In the job board lab**, a private root, an intermediate and a leaf (built with OpenSSL, collapsed below):
```bash
cat jobs.pem int.pem > fullchain.pem                     # leaf FIRST, then intermediate
openssl verify -CAfile root.pem -untrusted int.pem jobs.pem
# jobs.pem: OK
openssl verify -CAfile root.pem jobs.pem                 # intermediate missing
# error 20 at 0 depth lookup: unable to get local issuer certificate
```

> [!example]- `pki/make-chain.sh`: a three-level test chain with OpenSSL
> ```bash
> # root CA (self-signed, the trust anchor)
> openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes \
>   -keyout root.key -out root.pem -days 3650 -subj "/CN=Lab Root CA" \
>   -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign"
> # intermediate CA, signed by root; pathlen:0 = it may only sign leaves
> openssl req -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes \
>   -keyout int.key -out int.csr -subj "/CN=Lab Intermediate CA"
> printf "basicConstraints=critical,CA:TRUE,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\n" > int.ext
> openssl x509 -req -in int.csr -CA root.pem -CAkey root.key -CAcreateserial -out int.pem -days 1825 -extfile int.ext
> # leaf for the job board, signed by the intermediate; browsers match names in the SAN
> openssl req -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes \
>   -keyout jobs.key -out jobs.csr -subj "/CN=jobs.example.com"
> printf "subjectAltName=DNS:jobs.example.com,DNS:api.jobs.example.com\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\n" > leaf.ext
> openssl x509 -req -in jobs.csr -CA int.pem -CAkey int.key -CAcreateserial -out jobs.pem -days 64 -extfile leaf.ext
> cat jobs.pem int.pem > fullchain.pem   # what NGINX's ssl_certificate points at
> ```

What a client sees from NGINX with `fullchain.pem` (real `openssl s_client`):
```text
 0 s:CN=jobs.example.com      i:CN=Lab Intermediate CA
 1 s:CN=Lab Intermediate CA   i:CN=Lab Root CA
```

### 5. Let's Encrypt and ACME
**ACME** (RFC 8555) lets a program get certificates using "JSON messages carried over HTTPS": create an account key, submit an **order**, prove control of each name with a **challenge**, send a CSR, download the certificate.[^8]

```mermaid
sequenceDiagram
  participant A as ACME client (certbot / NGINX acme module)
  participant LE as Let's Encrypt
  participant W as jobs.example.com:80
  A->>LE: new account (signed with account key)
  A->>LE: new order for jobs.example.com
  LE-->>A: challenge: HTTP-01 token
  A->>W: publish /.well-known/acme-challenge/TOKEN
  A->>LE: ready
  LE->>W: GET /.well-known/acme-challenge/TOKEN (from several vantage points)
  LE-->>A: authorization valid
  A->>LE: finalize with CSR
  LE-->>A: certificate chain
```
*Prove control of the name, then ask for the certificate. Renewal repeats the whole flow.*[^9]

| Challenge | Proves control by | Wildcards | Needs | Pick it when |
|---|---|---|---|---|
| **HTTP-01** | a file at `http://<domain>/.well-known/acme-challenge/<TOKEN>` | no | port 80 open ("can only be done on port 80") | the default: one public web server |
| **DNS-01** | a TXT record at `_acme-challenge.<domain>` | **yes** | a DNS provider with an API | wildcards, servers not on the Internet |
| **TLS-ALPN-01** | a special TLS handshake on 443 | no | a TLS-terminating proxy that supports it | "not suitable for most people"[^10] |
[^10]

**In the job board:** HTTP-01. NGINX keeps port 80 open, serves `/.well-known/acme-challenge/` and redirects everything else to HTTPS ([[Networking NGINX in Production]]). DNS-01 loses here: it would put DNS API credentials on the web server, which the docs call risky.[^10]

### 6. Lifetimes are shrinking (dated: as of 2026-11)

| From | Default lifetime | Authorization reuse |
|---|---|---|
| now (classic profile) | 90 days | 30 days |
| **2027-02-10** | **64 days** | 10 days |
| 2028-02-16 | 45 days | 7 hours |
| opt-in `shortlived` profile | 6 days | — |
[^11]

Let's Encrypt's advice: renew at "approximately ⅔ of the lifetime", and use **ARI** (ACME Renewal Information), which lets the CA tell your client when to renew. Hard-coded "renew at 60 days" breaks with 45-day certificates.[^11]
Revocation is now published only through CRLs: Let's Encrypt shut down its OCSP service on 2025-08-06.[^12]

### 7. Two ways to automate on NGINX
- **NGINX's own ACME module** (`ngx_http_acme_module`, available as the prebuilt package `nginx-module-acme`).[^13] The official `nginx:1.31.10` Docker image already ships it in `/usr/lib/nginx/modules/`.
- **A separate client** such as certbot (*no topic yet*): it writes files, and NGINX reloads to pick them up.

```nginx
load_module modules/ngx_http_acme_module.so;   # top of nginx.conf
http {
    resolver 1.1.1.1;                           # the module must resolve the ACME server
    acme_issuer letsencrypt {
        uri         https://acme-v02.api.letsencrypt.org/directory;
        contact     ops@example.com;
        state_path  /var/cache/nginx/acme-letsencrypt;   # account key + certs survive restarts
        accept_terms_of_service;
    }
    acme_shared_zone zone=ngx_acme_shared:1M;
    server {
        listen 443 ssl;
        server_name jobs.example.com;
        acme_certificate      letsencrypt;
        ssl_certificate       $acme_certificate;      # filled in by the module
        ssl_certificate_key   $acme_certificate_key;
        ssl_certificate_cache max=2;                  # don't re-parse the cert per request
    }
    server {
        listen 80;                                    # required for HTTP-01
        location / { return 404; }
    }
}
```

## Gotchas

> [!warning] Missing intermediate: works on your laptop, fails on phones and `curl`
> Browsers often cache intermediates they've seen before, so they "may not complain about a certificate sent without a chained bundle".[^6] `curl` and many mobile apps do complain. In the lab, a leaf-only `ssl_certificate` gave `curl: (60) … unable to get local issuer certificate (20)`. Always point `ssl_certificate` at the full chain.

> [!warning] Wrong order in the chain file: NGINX won't start
> With the intermediate first, NGINX pairs the key with the wrong certificate. Real `nginx -t` output: `SSL_CTX_use_PrivateKey(…jobs.key) failed (SSL: error:05800074:x509 certificate routines::key values mismatch)`.[^6]

> [!warning] HTTP-01 behind a redirect-everything server
> The challenge arrives on port 80. Let's Encrypt follows redirects (up to 10, only to ports 80 or 443),[^10] but the simplest setup still serves `/.well-known/acme-challenge/` directly on port 80.

## Check yourself

> [!question]- Why is the TLS 1.3 handshake one round trip faster than TLS 1.2's?
> The client sends its key share in the ClientHello, so the server can finish the key exchange in its first reply.

> [!question]- `curl` says "unable to get local issuer certificate", but Chrome is fine. What's wrong?
> The server isn't sending the intermediate. Chrome had it cached, curl didn't. Use the full chain (leaf, then intermediate) in `ssl_certificate`.

> [!question]- You need `*.jobs.example.com`. Which challenge?
> DNS-01. HTTP-01 can't issue wildcard certificates.

> [!ai] Added context, not from a source
> Calling X25519MLKEM768 "a post-quantum hybrid" and the plain-English definition of forward secrecy are general knowledge. So is the "0-RTT only for idempotent requests" rule, which follows from the RFC's replay warning. certbot is mentioned as a common client without a fetched doc.

> [!ai] Verified (2026-11-29, OpenSSL 4.1.0, curl 8.23.0, `nginx:1.31.10` with OpenSSL 3.5.9)
> The chain was built with the commands above, and both `openssl verify` results are real. `openssl s_client` against NGINX showed TLSv1.3, `TLS_AES_256_GCM_SHA384`, group `X25519MLKEM768`, ALPN `h2` and the two-certificate chain. The leaf-only server gave curl error 60, and the reversed chain file gave the `key values mismatch` error. The ACME config passed `nginx -t` in the official image (with `--network none`, so nothing was issued).

## Related

[[Networking HTTP Versions]] (ALPN, QUIC) · [[Networking NGINX in Production]] (TLS termination, HSTS) · [[Networking DNS Resolution]] (DNS-01, CAA) · [[_Auth Concepts|Auth Concepts]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 networking docs]]: RFC 9846 §2 (Protocol Overview, Figure 1)
[^2]: [[src 2026-11-29 networking docs]]: RFC 9846 §1 (Introduction: authentication, confidentiality, integrity)
[^3]: [[src 2026-11-29 networking docs]]: RFC 9846 abstract and §1.2 (Relationship to RFC 8446)
[^4]: [[src 2026-11-29 networking docs]]: RFC 9846 §1.3 (Major Differences from TLS 1.2)
[^5]: [[src 2026-11-29 networking docs]]: RFC 9846 §2.3 (0-RTT Data)
[^6]: [[src 2026-11-29 networking docs]]: RFC 9846 §4.5.1 (certificate_list order); nginx "Configuring HTTPS servers" (SSL certificate chains)
[^7]: [[src 2026-11-29 networking docs]]: Let's Encrypt "Chains of Trust" (updated 2026-11-11)
[^8]: [[src 2026-11-29 networking docs]]: RFC 8555 §4 (Protocol Overview)
[^9]: [[src 2026-11-29 networking docs]]: Let's Encrypt "How It Works"; "Challenge Types"
[^10]: [[src 2026-11-29 networking docs]]: Let's Encrypt "Challenge Types" (updated 2026-02-12)
[^11]: [[src 2026-11-29 networking docs]]: Let's Encrypt FAQ; blog "Decreasing Certificate Lifetimes to 45 Days" (2025-12-02); blog "64-Day Certificate Lifetimes Coming Feb 2027" (2026-10-07)
[^12]: [[src 2026-11-29 networking docs]]: Let's Encrypt blog "OCSP Service Has Reached End of Life" (2025-08-06)
[^13]: [[src 2026-11-29 networking docs]]: nginx `ngx_http_acme_module` docs; Let's Encrypt blog "Native ACME Support Comes to NGINX" (2025-09-11)

> [!lesson-nav] Networking · 6 of 9
> [[Networking Routing NAT and Proxies|← Previous]] · [[_Networking|Topic map]] · [[Networking HTTP Versions|Next → HTTP Versions]]
