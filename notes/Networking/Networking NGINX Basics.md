---
type: howto
status: draft
sources: ["[[src 2026-11-29 networking docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [NGINX, nginx config, server block, location matching, proxy_pass, server_name, default_server]
tags: [networking, nginx, reverse-proxy]
---

# Networking NGINX Basics

> [!abstract] In one breath
> NGINX reads one config tree: `http` → `server` (which site) → `location` (which path). For each request it picks a `server` by port and `Host`, then a `location` by the longest matching prefix, or by the first matching regex.
> `proxy_pass` forwards the request to an app, and one trailing slash in it decides whether the path is rewritten.

## The story

The job board runs `apps/web` (the Next.js site) on `127.0.0.1:3000` and `apps/api` (the API) on `127.0.0.1:4001`. Browsers must see one site, `jobs.example.com`: `/` from web, `/api/…` from the API.
NGINX is the front door ([[Networking Routing NAT and Proxies]]). The first version "works", but `/api/jobs` hits the web app, a stray `Host` header shows the job board on someone else's domain, and one path arrives at the API with its prefix cut off.
Each of those is one rule in this note.

## The picture

```mermaid
flowchart TD
  R["Request: Host jobs.example.com, GET /api/jobs?tag=react"] --> L{"listen: which address:port?"}
  L --> S{"server_name matches Host?"}
  S -->|"yes"| SV["server jobs.example.com"]
  S -->|"no match / no Host"| DF["default_server for that port"]
  SV --> E{"location = exact match?"}
  E -->|"yes"| USE["use it, stop"]
  E -->|"no"| P["remember the longest matching prefix"]
  P --> C{"that prefix has ^~ ?"}
  C -->|"yes"| USEP["use the prefix, skip regexes"]
  C -->|"no"| RX{"first regex ~ / ~* that matches, in file order?"}
  RX -->|"found"| USER["use the regex location"]
  RX -->|"none"| USEP2["use the remembered prefix"]
```
*Server first (by port, then `Host`), then location (exact, longest prefix, regex in order, then fall back to the prefix).*[^1][^2]

## How it works

### 1. The config tree
**Pattern:** blocks (contexts) nest, and directives end with `;`. A directive set at an outer level is inherited inward, unless the inner level sets the same directive (the inheritance trap in [[Networking NGINX in Production]]).
```nginx
events { }                      # connection handling (workers)
http {                          # everything HTTP
    server {                    # one virtual site
        listen 80;
        server_name jobs.example.com;
        location /api/ { … }    # one path rule
    }
}
```
The official Docker image includes `/etc/nginx/conf.d/*.conf` inside `http`, so each site gets its own file: `conf.d/jobboard.conf`.
Always test before you reload:
```bash
nginx -t            # "syntax is ok" / "test is successful", or the exact line that's wrong
nginx -s reload     # graceful: old workers finish their requests, new ones use the new config
```

### 2. Choosing the `server`: port, then `Host`
"nginx tests only the request's header field 'Host' to determine which server the request should be routed to. If its value does not match any server name, or the request does not contain this header field at all, then nginx will route the request to the default server for this port."[^1]
The default is the first `server` for that port, unless one says `default_server`. And "the default server is a property of the listen port and not of the server name."[^1]

**In the job board** (`conf.d/jobboard.conf`): name the real site, and make the default a dead end. Otherwise any domain pointed at your IP shows the job board.
```nginx
server {
    listen 80;
    server_name jobs.example.com;
    return 200 "jobs server\n";
}
server {
    listen 80 default_server;   # catches unknown or missing Host
    server_name _;              # a name that never matches anything real
    return 444;                 # NGINX-specific: close the connection, send nothing
}
```
Real results:
```text
curl -H 'Host: jobs.example.com' …  →  jobs server
curl -H 'Host: evil.example' …      →  curl exit 52 (empty reply: connection closed)
```
For HTTPS, the same idea is `ssl_reject_handshake on;` in the default `server`. It refuses the TLS handshake for unknown names, so you never send your certificate to strangers. The lab got curl exit 35 (TLS connect error).

### 3. Choosing the `location`
The rule, from the docs: NGINX "first checks locations defined using the prefix strings … the location with the longest matching prefix is selected and remembered. Then regular expressions are checked, in the order of their appearance in the configuration file. The search of regular expressions terminates on the first match".[^2]

| Modifier | Meaning | Wins when |
|---|---|---|
| `= /path` | exact match | always, and the search stops |
| `^~ /path/` | prefix, and skip regexes if this is the longest | it's the longest prefix |
| `~ regex` / `~* regex` | regex (case-sensitive / insensitive) | first match in file order beats any plain prefix |
| `/path/` | plain prefix | longest, and no regex matched |
[^2]

**Pattern:** the docs' own example, run as real config, with each block returning its letter:
```nginx
location = /                  { return 200 "A\n"; }
location /                    { return 200 "B\n"; }
location /documents/          { return 200 "C\n"; }
location ^~ /images/          { return 200 "D\n"; }
location ~* \.(gif|jpg|jpeg)$ { return 200 "E\n"; }
```
```text
/                         -> A   exact match
/index.html               -> B   only "/" matches as a prefix
/documents/document.html  -> C   longest prefix, no regex matched
/images/1.gif             -> D   ^~ stops the regex from winning
/documents/1.jpg          -> E   the regex beats the prefix /documents/
```

**In the job board:**
```nginx
location = /healthz { return 200 "ok\n"; }  # exact: cheap, for the uptime checker
location /api/      { proxy_pass http://127.0.0.1:4001; }   # longest prefix for API calls
location /          { proxy_pass http://127.0.0.1:3000; }   # everything else: the web app
```

> [!info] New in mainline: predicate locations (dated: NGINX 1.31.5+, mainline only as of 2026-11)
> `location $variable { … }` matches when the variable "is not empty and is not equal to '0'". Predicates are checked after regexes.[^2] Stable 1.30.x doesn't have them.

### 4. `proxy_pass`: the trailing slash matters
"If the proxy_pass directive is specified with a URI, then … the part of a normalized request URI matching the location is replaced by a URI specified in the directive". Without a URI, the request URI is passed as it came.[^3]

**Pattern:** with and without a URI. Real results from a backend that prints the path it received:
```nginx
location /no-uri/   { proxy_pass http://127.0.0.1:3000;  }  # no URI: path passed as is
location /with-uri/ { proxy_pass http://127.0.0.1:3000/; }  # URI "/": replaces "/with-uri/"
```
```text
GET /no-uri/jobs/42    → backend sees /no-uri/jobs/42
GET /with-uri/jobs/42  → backend sees /jobs/42
GET /with-uri          → 301 to /with-uri/   (location ends in "/" and uses proxy_pass)
```
**In the job board:** `apps/api` defines its routes *with* the `/api` prefix (`GET /api/jobs`), so `proxy_pass` has **no** URI. If the API's routes had no prefix, `proxy_pass http://api/;` would strip it.

### 5. What NGINX forwards, and what it changes
"By default, the header fields 'Host' and 'Connection' from the original request are not passed to the proxied server."[^4] For HTTP/1.x, NGINX sends `Host: $proxy_host`, the name in the `proxy_pass` URL, such as `127.0.0.1:4001`.[^4]
Apps that build absolute URLs or check the host need the real one:
```nginx
proxy_set_header Host              $host;     # the client's Host (or the server_name if missing)
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;   # so the app knows the browser used https
```
Real view from `apps/api` behind that config: `"host":"jobs.example.com"`, `"xForwardedProto":"https"`, `"proto":"HTTP/1.1"`. Why to treat `X-Forwarded-For` carefully is in [[Networking Routing NAT and Proxies]].

> [!example]- `conf.d/jobboard.conf`: the basic version (production version in the next note)
> ```nginx
> server {
>     listen 80 default_server;
>     server_name _;
>     return 444;                                   # unknown Host: drop
> }
>
> server {
>     listen 80;
>     server_name jobs.example.com;
>
>     location = /healthz { default_type text/plain; return 200 "ok\n"; }
>
>     location /api/ {
>         proxy_pass http://127.0.0.1:4001;         # no URI: /api/jobs stays /api/jobs
>         proxy_set_header Host              $host;
>         proxy_set_header X-Real-IP         $remote_addr;
>         proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
>         proxy_set_header X-Forwarded-Proto $scheme;
>     }
>
>     location / {
>         proxy_pass http://127.0.0.1:3000;         # apps/web
>         proxy_set_header Host            $host;
>         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
>     }
> }
> ```

## Gotchas

> [!warning] `proxy_set_header` is all or nothing per level
> These directives "are inherited from the previous configuration level if and only if there are no proxy_set_header directives defined on the current level."[^4] One `proxy_set_header` in a `location` drops every one set in `server`. Repeat them, or keep them in an `include`d snippet.

> [!warning] A regex location can steal your prefix
> `location /api/` loses to `location ~* \.json$` for `/api/jobs.json`, because regexes beat plain prefixes. Use `location ^~ /api/` when the API must always win.

> [!warning] No default server = surprise site
> Without your own `default_server`, the *first* `server` on the port answers every unknown `Host`, so anyone can point their domain at your IP and show your app.

## Check yourself

> [!question]- Which location handles `/documents/1.jpg` given `location /documents/` and `location ~* \.jpg$`?
> The regex. NGINX remembers the longest prefix (`/documents/`), then checks regexes in order, and the first matching regex wins.

> [!question]- `location /api/ { proxy_pass http://api/; }`: what path does the backend see for `/api/jobs`?
> `/jobs`. The URI `/` in `proxy_pass` replaces the matched `/api/` part.

> [!question]- A request arrives with `Host: random.example` on port 80. Which server handles it?
> The `default_server` for port 80, or the first `server` listening on 80 if none is marked.

> [!ai] Added context, not from a source
> The `nginx -s reload` behaviour (graceful worker handover), `server_name _` as a never-matching name, and the "regex steals your prefix" example are standard NGINX practice. The `.json` example is constructed, not from the docs, but it was run: `/api/jobs.json` returned the regex block with `location /api/` and the prefix block with `location ^~ /api/`.

> [!ai] Verified (2026-11-29, `nginx:1.31.10` Docker image, curl 8.23.0)
> Every block here ran in a real NGINX 1.31.10 with `nginx -t` passing. The A–E results, the `Host` routing (`jobs server` / exit 52), the `proxy_pass` paths and the 301, and the backend's view of `Host` and `X-Forwarded-Proto` are real responses. The lab used ports 2808x and backends on 5300x/5400x instead of 80/3000/4001.

## Related

[[Networking NGINX in Production]] · [[Networking Routing NAT and Proxies]] · [[Networking HTTP Versions]] · [[_Next.js|Next.js]] · [[_Hono|Hono]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 networking docs]]: nginx "How nginx processes a request" (name-based virtual servers, default server, `return 444`)
[^2]: [[src 2026-11-29 networking docs]]: nginx core module, `location`
[^3]: [[src 2026-11-29 networking docs]]: nginx proxy module, `proxy_pass`
[^4]: [[src 2026-11-29 networking docs]]: nginx proxy module, `proxy_set_header`

> [!lesson-nav] Networking · 8 of 9
> [[Networking HTTP Versions|← Previous]] · [[_Networking|Topic map]] · [[Networking NGINX in Production|Next → NGINX in Production]]
