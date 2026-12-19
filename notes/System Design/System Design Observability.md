---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Four golden signals, Monitoring, Percentiles, Tail latency, Logs metrics traces, Error budget]
tags: [system-design, observability, monitoring, slo]
---

# System Design Observability

> [!abstract] In one breath
> Observability is being able to answer "what's broken, and why?" from the outside. Watch the **four golden signals** (latency, traffic, errors, saturation) against your SLOs, measure latency as **percentiles** not averages, and use **traces** to follow one request through every service.

## The story

A candidate tweets "applying on the job board is broken". The dashboard says average latency is 108 ms and CPU is at 40 %. Everything looks green.
The truth: 3 % of `POST /applications` hit a slow database lock and take 2 s, and most of them time out in the app.
The average hid it; the p99 would have shown it, and a trace would have pointed at the lock.

## The picture

```mermaid
flowchart LR
  APP["API servers, workers"] -->|"metrics"| M["Metrics store<br/>golden signals, SLIs"]
  APP -->|"traces (spans)"| T["Tracing backend"]
  APP -->|"logs"| L["Log store"]
  M --> AL["Alerts on symptoms<br/>(SLO burn)"]
  AL --> H["Human"]
  H -->|"why?"| T
  H -->|"details"| L
```
*Metrics tell you **that** something is wrong; traces and logs tell you **where** and **why**.*[^1]

## How it works

### 1. The four golden signals
"The four golden signals of monitoring are latency, traffic, errors, and saturation. If you can only measure four metrics of your user-facing system, focus on these four."[^2]

| Signal | Meaning | Job board metric |
|---|---|---|
| **Latency** | time to serve a request; track successes and errors separately | p50/p99 of `GET /jobs/search`, `POST /applications` |
| **Traffic** | demand on the system | requests/s per route; applications/min |
| **Errors** | failed requests: explicit (500), implicit (200 with wrong content), or by policy (too slow) | 5xx rate; applications that failed validation server-side |
| **Saturation** | how "full" the system is, for the scarcest resource | DB connection pool in use, queue depth, CPU |

"A slow error is even worse than a fast error!"[^2] So don't drop errors from latency graphs; graph them separately.

### 2. Percentiles, not averages
The SRE book: "If you run a web service with an average latency of 100 ms at 1,000 requests per second, 1% of requests might easily take 5 seconds."[^2] Collect latency as histogram buckets, with bounds growing roughly ×3 (0–10 ms, 10–30, 30–100…), so you can read off any percentile.[^2]

**Pattern** (`scripts/percentiles.ts`)
```ts
const latenciesMs = [...Array(97).fill(50), 2_000, 2_000, 2_000]   // 97 fast, 3 slow
const mean = latenciesMs.reduce((a, b) => a + b, 0) / latenciesMs.length
const pct = (p: number) => {
  const sorted = [...latenciesMs].sort((a, b) => a - b)
  return sorted[Math.ceil((p / 100) * sorted.length) - 1]        // nearest-rank percentile
}
// → { mean: 108.5, p50: 50, p95: 50, p99: 2000 }
```
The mean (108.5 ms) looks fine, and even p95 says 50 ms. Only p99 shows the 2-second tail the candidate hit.

> [!tip] Tails compound
> "If your users depend on several such web services to render their page, the 99th percentile of one backend can easily become the median response of your frontend."[^2]

### 3. SLOs, error budgets and alerting
Alert on **symptoms** users feel, not on every cause. The SRE book's framing: monitoring answers "what's broken, and why?", and the "what" is the symptom.[^2]

**In the job board:** page someone when the apply-success SLO (99.9 %, see [[System Design Requirements and Estimates]]) is burning its error budget fast, not when one server's CPU hits 80 %.
Rules that page humans "should be simple to understand and represent a clear failure".[^2]

> [!ai] Added context, not from a source
> "Burn rate" alerting (how fast you're spending the error budget over a short and a long window) is the common way to page on SLOs. The SRE workbook's "Alerting on SLOs" chapter covers it; it wasn't part of the fetched pages.

### 4. Logs, metrics, traces
OpenTelemetry's definitions:[^1]
- **Metrics** are "aggregations over a period of time of numeric data": error rate, CPU, request rate.
- A **log** is "a timestamped message emitted by services", not necessarily tied to one request.
- **Distributed tracing** "lets you observe requests as they propagate through complex, distributed systems". A trace is made of **spans**, one per unit of work (an HTTP call, a DB query).

**In the job board:** the load balancer sets `X-Request-Id` ([[System Design Scaling and Load Balancing]]). Every log line carries it, and the trace for `POST /applications` shows `api → postgres (1.9 s, waiting on lock)`. That's the "why".

### 5. White-box and black-box
**White-box** monitoring reads the system's internals (metrics, logs). **Black-box** monitoring tests behaviour from outside, like a user, and catches "the system isn't working correctly, right now".[^2]

**In the job board:** a synthetic check that searches "engineer" and loads the first job every minute, from outside the cloud.

## Gotchas

> [!warning] Averages of percentiles are meaningless
> You can't average p99s across servers. Merge the histograms (bucket counts), then compute the percentile.

> [!warning] Alert fatigue
> "When pages occur too frequently, employees second-guess, skim, or even ignore incoming alerts."[^2] Every page must need a human, now.

## Check yourself

> [!question]- Name the four golden signals and one job board metric for each.
> Latency (p99 search time), traffic (requests/s), errors (5xx rate), saturation (DB pool usage or queue depth).

> [!question]- Why did the average hide the broken apply flow?
> 97 % of fast requests dominate the mean. The slow 3 % only show up in a high percentile like p99.

> [!question]- Metrics say errors are up. What tells you which service and query caused it?
> A distributed trace for a failing request (spans per hop), plus logs joined by the request ID.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2)
> `percentiles.ts` passes `tsc --strict` and printed `{ mean: 108.5, p50: 50, p95: 50, p99: 2000 }`. The story's numbers come from that script, not from a real incident.

## Related

[[_OpenTelemetry|OpenTelemetry]] · [[_Sentry|Sentry]] · [[System Design Reliability Patterns]] · [[System Design Requirements and Estimates]] · Prometheus, Grafana (*no topic yet*)

[^1]: [[src 2026-11-29 system-design docs]]: OpenTelemetry, "Observability primer" (metrics, SLI/SLO, distributed tracing, logs)
[^2]: [[src 2026-11-29 system-design docs]]: SRE book ch. 6 (Four Golden Signals, Worrying About Your Tail, Symptoms Versus Causes, Black-Box Versus White-Box)

> [!lesson-nav] System Design · 10 of 13
> [[System Design Reliability Patterns|← Previous]] · [[_System Design|Topic map]] · [[System Design Search|Next → Search]]
