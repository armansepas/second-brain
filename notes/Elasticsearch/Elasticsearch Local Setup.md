---
type: howto
status: draft
sources: ["[[src 2026-12-01 elasticsearch docs]]"]
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-sonnet-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Elasticsearch install, Elasticsearch Docker, start-local, Elasticsearch security setup, Elasticsearch API keys, Elasticsearch cluster health, Kibana Console]
tags: [elasticsearch, search, setup, docker, security, api-keys]
---

# Elasticsearch Local Setup

> [!abstract] In one breath
> Run a single-node Elasticsearch on your laptop with the `start-local` one-liner, a Docker command, or the archive; **security is on by default** (a generated `elastic` password, HTTPS with a generated CA), so every request needs credentials and, over HTTPS, trust in that CA. Test with curl or Kibana Console, give apps an **API key** instead of the superuser password, and read the cluster **health colour** (a lone node is `yellow`, which is fine). (as of 2026-12, ES 9.5)

## The story

Ada has to get search running on her laptop before she can write a line of `apps/api/src/search/`. Sam needs the same cluster for the search page, and CI needs one for tests.
The first `curl localhost:9200` returns `401` because security is on, then, over HTTPS, a certificate error. This note is the path from nothing to a working `client.ts`, without switching security off.

## The picture

```mermaid
flowchart TD
  Q{"What do you need?"} -->|"try it in 2 minutes"| SL["start-local script<br/>(Docker, ES + Kibana)"]
  Q -->|"one node, no Kibana,<br/>full control"| DK["docker run, single node"]
  Q -->|"no Docker"| AR["tar.gz archive<br/>./bin/elasticsearch"]
  Q -->|"production"| PR["Elastic Cloud, self-managed,<br/>ECE or ECK"]
  SL --> S["first start generates<br/>TLS certs, elastic password,<br/>Kibana enrollment token"]
  DK --> S
  AR --> S
```
*Three ways to run it locally, all ending in the same automatic security set-up. "Do not use these instructions for production deployments" applies to the quickstart.*[^1]

```mermaid
sequenceDiagram
  participant You as You (curl, Console, client.ts)
  participant ES as Elasticsearch (https://localhost:9200)
  Note over ES: first start: generates CA + TLS certs,<br/>sets the elastic password
  You->>ES: request + CA certificate (or fingerprint) + credentials
  ES-->>You: 200 with JSON
  You->>ES: request without credentials
  ES-->>You: 401 security_exception
```
*Two things are checked on every HTTPS call: the client trusts the server's certificate, and the server accepts the client's credentials.*[^2]

## How it works

### 1. Three ways to run it locally

| Way | Command | Good for | Watch out |
|---|---|---|---|
| **start-local** | `curl -fsSL https://elastic.co/start-local \| sh` | trying Elasticsearch **and** Kibana fast | needs Docker Compose; "local development only"; comes with a one-month trial licence with all features[^1] |
| **Docker, single node** | `docker run --name es01 --net elastic -p 9200:9200 -it -m 1GB docker.elastic.co/elasticsearch/elasticsearch:<version>` | one node you control, CI | `-m 1GB` is the docs' default; ML features such as ELSER need `-m 6GB` and `-e "xpack.ml.use_auto_machine_memory_percent=true"`[^3] |
| **Archive** | download the `.tar.gz`, `tar -xzf`, `./bin/elasticsearch` | no Docker, or to learn the directory layout | start as a normal user, not `root`; the download contains "both free and subscription features"[^4] |

After start-local, "Elasticsearch: http://localhost:9200" and "Kibana: http://localhost:5601" are up.[^1]

**In the job board:** Ada runs the Docker command with a pinned version (the topic was written against 9.5.7), so every laptop and CI run the same version as production.

```sh
docker network create elastic                         # a private network so Kibana can reach ES by name later
docker run --name es01 --net elastic -p 9200:9200 -it -m 1GB \
  docker.elastic.co/elasticsearch/elasticsearch:9.5.7   # prints the elastic password and an enrollment token once
```
*(commands from the docs page, with the version pinned; not run on this machine, which had no Docker daemon.)*[^3]

> [!tip] Lost the password or token?
> "These credentials are only shown when you start Elasticsearch for the first time." Regenerate them:
> `docker exec -it es01 /usr/share/elasticsearch/bin/elasticsearch-reset-password -u elastic` and
> `docker exec -it es01 /usr/share/elasticsearch/bin/elasticsearch-create-enrollment-token -s kibana`.[^3]

### 2. Security is on by default

At the first start of a node, Elasticsearch "automatically performs the following security setup":[^2]
- generates TLS certificates for the transport and HTTP layers,
- applies the TLS settings to `elasticsearch.yml`,
- sets a password for the `elastic` superuser,
- creates an enrollment token so Kibana can connect (valid 30 minutes).

The JS client docs say the same: "By default Elasticsearch will start with security features like authentication and TLS enabled."[^5]

**Pattern (HTTPS, the default):**
```sh
export ELASTIC_PASSWORD="<the generated password>"
curl --cacert config/certs/http_ca.crt -u elastic:$ELASTIC_PASSWORD https://localhost:9200
# --cacert: the generated CA, so curl trusts the node's certificate. Use https, or the request fails.
```
For Docker, copy the CA out first: `docker cp es01:/usr/share/elasticsearch/config/certs/http_ca.crt .`.[^3] A client that can't load the file can pin the CA by **fingerprint** instead: `openssl x509 -fingerprint -sha256 -in config/certs/http_ca.crt`, whose `issuer` "should be `Elasticsearch security auto-configuration HTTP CA`".[^2]

> [!warning] This topic's verification cluster uses plain HTTP
> The cluster behind the examples in this topic runs with security **on** (user `elastic`) but **without TLS**, at `http://127.0.0.1:9200`, so the `curl --cacert … https://` and `caFingerprint` steps above come from the docs and were **not run**. Everything else (authentication, API keys, the client, health) was run for real. If your cluster uses the defaults, use `https` and the CA.

**Without credentials** (real output, HTTP cluster):
```text
$ curl localhost:9200
{"error":{"root_cause":[{"type":"security_exception","reason":"missing authentication credentials for REST request [/]", ...}],...},"status":401}
```
A wrong password gives `unable to authenticate user [elastic] for REST request [/]`, also `401`. With the right one, `GET /` answers:
```json
{ "name": "sb-es-1", "cluster_name": "sb-es",
  "version": { "number": "9.5.7", "lucene_version": "10.5.2", ... },
  "tagline": "You Know, for Search" }
```

### 3. Sending requests: curl and Kibana Console

Kibana's **Console** (Dev Tools) "accepts commands in a simplified HTTP request syntax", with context-sensitive autocomplete, and `//` or `#` comments.[^6] This topic writes every request in that style. Kibana itself has *no topic yet*.

**Pattern:** the same request twice.
```http
GET /_cluster/health          // Console: method, path, optional JSON body
```
```sh
curl -u elastic:$ELASTIC_PASSWORD "http://localhost:9200/_cluster/health"   # curl: add auth, host and Content-Type for bodies
```
For a body, curl needs `-H 'Content-Type: application/json'` (and `application/x-ndjson` for `_bulk`, see [[Elasticsearch Documents and Indexing]]).

### 4. Cluster health: green, yellow, red

`GET /_cluster/health` answers with one colour. The docs define it by shards: "a red status indicates that the specific shard is not allocated in the cluster. Yellow means that the primary shard is allocated but replicas are not. Green means that all shards are allocated. The index level status is controlled by the worst shard status."[^7]

| Colour | Meaning | On our single node |
|---|---|---|
| green | every shard copy is placed | an index with `number_of_replicas: 0` |
| **yellow** | all primaries placed, some replica not | `jobs-v1` (1 replica has no second node) |
| red | at least one primary not placed | investigate now, search may be missing data |

Real output:
```http
GET /_cluster/health/jobs-v1?filter_path=status,active_primary_shards,unassigned_shards
```
```json
{ "status": "yellow", "active_primary_shards": 1, "unassigned_shards": 1 }
```
`GET /_cat/indices?v` shows it per index: `jobs-v1` was `yellow` with `pri 1 rep 1`, while a scratch index created with `number_of_replicas: 0` was `green`. `GET /_cluster/health?wait_for_status=green&timeout=2s` answered `"timed_out": true`, while `wait_for_status=yellow` returned `"timed_out": false`: a handy readiness check for CI ("a green status is better than yellow and yellow is better than red").[^7] The why and the fix are in [[Elasticsearch Shards Replicas and Scaling]].

### 5. Credentials for apps: API keys #level/mid

Use the `elastic` superuser only in a terminal. Apps get an **API key**: "security mechanisms used to authenticate and authorize access", for example "tied to your credentials, configure it with minimum access".[^8]

**Pattern:** create a key limited to what the app needs.
```http
POST /_security/api_key
{
  "name": "jobs-search-api",
  "expiration": "1d",                       // a key that dies on its own; omit for no expiry
  "role_descriptors": {
    "jobs-search": { "indices": [ { "names": ["jobs"], "privileges": ["read"] } ] }
  }
}
```
Real response (key material shortened): `{"id":"Bl27…","name":"a-jobs-search-api","expiration":1796217072685,"api_key":"z0RD…","encoded":"QmwyN…"}`.
Use `encoded` as `Authorization: ApiKey <encoded>`, or pass `id` and `api_key` to the JS client.[^5] To revoke it: `DELETE /_security/api_key` with `{"name": "jobs-search-api"}` returned `{"invalidated_api_keys":["Bl27…"],…,"error_count":0}`.

What the key can and cannot do (real output with that key, on the `jobs` alias):

| Request | Result |
|---|---|
| `GET /jobs/_count` | `200`, `{"count":12,...}` |
| `POST /jobs/_doc/x1` | `403`: "action [indices:data/write/index] is unauthorized for API key id [Bl27…] … on indices [jobs]" |
| `GET /_cluster/health` | `403`: "action [cluster:monitor/health] is unauthorized …" |
| `GET /_security/_authenticate` | `200`, `"authentication_type":"api_key"` |

> [!ai] Added context, not from a source
> The `role_descriptors` body above was verified on 9.5.7, but the fetched docs don't explain that field, so the privilege names (`read`, `write`) come from the real behaviour, not a quoted page. In production, give the **search** API a read-only key and the **sync worker** its own key with write on `jobs`, so a leaked search key can't change data.

### 6. Connect the JS client: `apps/api/src/search/client.ts`

One client instance for the whole API process, created at module load. Why in `apps/api/src/search/client.ts`: all search code imports `es` from here, so there is one place to change credentials, TLS or timeouts. The alternative, creating a client per request, throws away connection reuse.

**Pattern:**
```ts
import { Client } from "@elastic/elasticsearch";

export const es = new Client({
  node: "https://localhost:9200",
  auth: { apiKey: "<encoded key>" },        // or { username, password } in local dev
  tls: { ca: readFileSync("./http_ca.crt") }, // trust the generated CA; don't set rejectUnauthorized: false
});
```
> [!example]- `apps/api/src/search/client.ts`: the job board's client (type-checked and run against the cluster)
> ```ts
> import { readFileSync } from "node:fs";
> import { Client } from "@elastic/elasticsearch";
>
> // Secrets come from the environment (see packages/config), never from the repo.
> const apiKey = process.env.ELASTICSEARCH_API_KEY;
> const caPath = process.env.ELASTICSEARCH_CA_CERT; // path to http_ca.crt, only needed for https://
>
> export const es = new Client({
>   node: process.env.ELASTICSEARCH_URL ?? "http://localhost:9200",
>   // Production: an API key limited to the `jobs` alias. Local dev: the elastic user.
>   auth: apiKey
>     ? { apiKey }
>     : {
>         username: process.env.ELASTICSEARCH_USERNAME ?? "elastic",
>         password: process.env.ELASTICSEARCH_PASSWORD ?? "",
>       },
>   // Trust the cluster's auto-generated CA instead of switching verification off.
>   ...(caPath ? { tls: { ca: readFileSync(caPath) } } : {}),
> });
>
> // Health check for start-up and /healthz. It counts the `jobs` alias instead of calling es.ping():
> // a key limited to read on `jobs` is allowed to count there but gets 403 on `GET /`.
> export async function searchIsUp(): Promise<boolean> {
>   try {
>     await es.count({ index: "jobs" });
>     return true;
>   } catch {
>     return false;
>   }
> }
> ```

The docs' options for trusting the cluster: the CA file (`tls.ca`), or `caFingerprint` ("CA certificate pinning", a SHA256 digest) when you don't have the file.[^5] Turning verification off needs `rejectUnauthorized: false`, which the docs list but this note does not recommend.[^5] On Elastic Cloud you pass `cloud: { id }` instead of `node`, and with Serverless you add `serverMode: "serverless"`.[^5]

**Real output** with this client (`searchIsUp()` called three ways against the cluster):
```text
API key limited to read on jobs   → searchIsUp: true
elastic user + right password      → searchIsUp: true
elastic user + wrong password      → searchIsUp: false
```
The library's own `es.ping()` threw `ResponseError 403` with the limited key, which is why `client.ts` counts the alias instead. The full client story (typed `search<Job>()`, retries, errors) is [[Elasticsearch Node.js Client]].

## Gotchas

> [!warning] Don't disable security to "make it work"
> A `401` or a certificate error means a missing credential or CA, not a broken cluster. The docs call running without security "not recommended", and over HTTP the client needs no TLS options at all, so the shortcut hides the real set-up you need in production.[^5]

> [!ai] Added context, not from a source
> In our run the `api_key` secret and `encoded` value came back in the creation response, so treat that response as the only copy: put `encoded` in your secret manager, and if it is lost, create a new key and invalidate the old one.

> [!warning] A custom `agent` silently disables client TLS options
> The JS docs warn: if you set the `agent` option to a function with `UndiciConnection` (the default connection), "all `caFingerprint` and `tls` options will be ignored", and verifying HTTPS becomes your job.[^5]

> [!warning] Docker needs memory
> `-m 1GB` is for plain search. "Machine learning features such as semantic search with ELSER require a larger container with more than 1GB of memory."[^3]

## Check yourself

> [!question]- `curl http://localhost:9200` returns 401. Is Elasticsearch down?
> No, it is up and security is working: "missing authentication credentials". Send `-u elastic:<password>`, and use `https` plus `--cacert` if TLS is on.

> [!question]- Why does the API get an API key instead of the `elastic` password?
> The `elastic` superuser can do everything. A key can be limited (`read` on `jobs`), can expire, and can be invalidated without changing the superuser password.

> [!question]- Your one-node cluster says `yellow`. What must you check before deploying?
> That production has at least a second node for the replica; yellow means primaries are fine, replicas are not placed.

## Related

[[_Elasticsearch|Elasticsearch]] · previous: [[Elasticsearch Overview]] · next: [[Elasticsearch Documents and Indexing]] · [[Elasticsearch Node.js Client]] · [[Elasticsearch Shards Replicas and Scaling]] · [[_Node Backend|Node Backend]] · [[_TypeScript|TypeScript]] · [[_Job Board|Job Board]] · Kibana, Docker (*no topic yet*)

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, @elastic/elasticsearch 9.5.1, Node 24)
> Run: `GET /` without credentials (`401`, "missing authentication credentials"), with a wrong password (`401`, "unable to authenticate user [elastic]") and with the right one (`9.5.7`, Lucene `10.5.2`). `GET /_cluster/health/jobs-v1` gave `yellow`, `active_primary_shards: 1`, `unassigned_shards: 1`; `wait_for_status=yellow` returned `timed_out: false`, `wait_for_status=green&timeout=2s` returned `timed_out: true`; `_cat/indices` showed `jobs-v1` yellow (rep 1) and the scratch `a-jobs-v1` green (rep 0). Created an API key (`expiration: 1d`, read on `jobs`): `GET /jobs/_count` worked (`12`), `POST /jobs/_doc/x1` and `GET /_cluster/health` returned `403`, `_authenticate` reported `api_key`. `client.ts` type-checks (`tsc --noEmit`, strict, NodeNext) and `searchIsUp()` returned `true`, `true`, `false` for key / right password / wrong password. **Not run:** start-local, Docker, the archive (no Docker daemon here), HTTPS with `--cacert`, `caFingerprint`, `tls.ca` over HTTPS, Elastic Cloud and Serverless options, enrollment tokens. Those parts are from the docs. The cluster started on the basic licence; later its `GET /_license` showed a 30-day trial started for paid-feature tests.

[^1]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/deploy/self-managed/local-development-installation-quickstart.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/deploy/self-managed/_snippets/auto-security-config.md`, `ca-fingerprint.md`, `connect-clients.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/deploy/self-managed/install-elasticsearch-docker-basic.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/deploy/self-managed/install-elasticsearch-from-archive-on-linux-macos.md` and `_snippets/trial.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `docs/reference/connecting.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: docs-content `explore-analyze/query-filter/tools/console.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `docs/reference/api-reference.md` (cluster health)
[^8]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/api-keys.md`

> [!lesson-nav] Elasticsearch · 2 of 15
> [[Elasticsearch Overview|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Documents and Indexing|Next → Documents and Indexing]]
