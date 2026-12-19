---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Functional requirements, Non-functional requirements, Back-of-the-envelope estimates, Capacity estimation, SLI SLO SLA]
tags: [system-design, requirements, estimation, slo]
---

# System Design Requirements and Estimates

> [!abstract] In one breath
> Before drawing boxes, write down **what** the system must do (functional) and **how well** (non-functional, best as SLOs), then do quick arithmetic on users, requests and bytes. The numbers decide the design: they tell you whether one machine is enough, and where the pressure is.

## The story

The product owner says: "Make the job board scale." Scale to what? 10 users or 10 million? Reads or writes?
Without numbers you either over-build (shards for 50 GB) or under-build (one VM for a launch on TV).
So you spend the first 10 minutes on requirements and an envelope calculation. Every later note uses these numbers.

## The picture

```mermaid
flowchart LR
  FR["Functional requirements<br/>what it does"] --> API["APIs & data model"]
  NFR["Non-functional requirements<br/>SLOs: latency, availability, freshness"] --> EST
  A["Assumptions<br/>DAU, actions per user, sizes"] --> EST["Envelope math<br/>QPS, storage, bandwidth"]
  EST --> D["Design choices<br/>1 box? cache? shard?"]
  API --> D
```
*Requirements and assumptions go in; numbers come out; the numbers pick the boxes.*[^1]

## How it works

### 1. Functional requirements: the verbs
List the user-visible actions, then cut to the few that matter for this design.

**In the job board** (from [[_Job Board|Job Board]]):
- Candidates **search** jobs by keyword, location, seniority, and **view** a job.
- Candidates **apply** (multi-step form) and **save** jobs.
- Employers **post** and **edit** jobs and **see applications**.
- Out of scope for now: chat assistant, admin analytics.

### 2. Non-functional requirements: SLIs and SLOs
- An **SLI** (service level indicator) is "a carefully defined quantitative measure of some aspect of the level of service".[^2]
- An **SLO** (service level objective) is "a target value or range of values for a service level that is measured by an SLI".[^2]
- An **SLA** (agreement) is a contract with consequences. The SRE book's test: "what happens if the SLOs aren't met?" If nothing, it's an SLO.[^2]

**Pattern:** `SLI ≤ target` over a window.[^2]

**In the job board** (targets are our choice, not from a source):

| SLI | SLO | Why this one |
|---|---|---|
| search latency, p99 | < 300 ms over 28 days | candidates bounce on slow search |
| apply success rate | ≥ 99.9 % of valid submissions stored | losing an application is the worst bug |
| freshness: job edit → visible in search | < 60 s for 99 % of edits | employers re-check right after editing |
| availability of job pages | 99.9 % of requests succeed | the public face of the product |

The SRE book prefers percentiles over means and says users "prefer a slightly slower system to one with high variance".[^3] See [[System Design Observability]].

> [!tip] Error budget
> 99.9 % means 0.1 % may fail. That allowance is the **error budget**, "a rate at which the SLOs can be missed", and it tells you when to slow releases down.[^3]

### 3. Back-of-the-envelope estimates
Write each assumption down, use powers of ten, and round aggressively. Google's NALSD chapter rounds a log entry up to 2 KB "to make sure we don't prematurely hit a limit" and uses scientific notation "to limit errors caused by arithmetic on inconsistent units".[^4]

**Pattern**
```text
requests/day  = users × actions per user
average QPS   = requests/day ÷ 86,400 (≈ 10^5 s/day)
peak QPS      = average QPS × peak factor (2–10×, measure it when you can)
storage/year  = writes/day × bytes per write × 365
```

**In the job board** (`scripts/estimate.ts`, all inputs are assumptions)
```ts
const dau = 1e6                      // assumed daily active candidates
const reads = dau * (10 + 20)        // 10 searches + 20 job views per user per day
const avgReadQps = reads / 8.64e4    // ≈ 347
const peakReadQps = avgReadQps * 3   // ≈ 1,042 with an assumed 3× peak
const writeQps = 5e4 / 8.64e4        // 50k applications/day ≈ 0.58 per second
const jobsBytes = 2e5 * 5e3          // 200k open jobs × 5 KB = 1 GB
const appsPerYear = 5e4 * 365 * 1e4  // 10 KB each ≈ 182.5 GB/year
```

| Result | Value | What it tells you |
|---|---|---|
| peak reads | ~1,000 QPS | a few app servers; reads dominate |
| writes | < 1 QPS | one Postgres primary is plenty for writes |
| read : write | ~600 : 1 | caching and read replicas pay off; sharding writes does not |
| all open jobs | ~1 GB | the whole catalog fits in RAM, in a cache, and in a search index |
| applications | ~180 GB/year | partition by month eventually, not shard (see [[System Design Databases and Sharding]]) |

### 4. Latency numbers to reason with
Peter Norvig's table of approximate timings: main memory fetch 100 ns, read 1 MB sequentially from memory 250 µs, disk seek 8 ms, read 1 MB sequentially from disk 20 ms, US–Europe round trip 150 ms.[^5]

> [!warning] Those numbers are old
> The table dates from spinning disks. SSDs make random reads far cheaper than an 8 ms seek. Use it for **ratios** (memory ≫ network within a datacenter ≫ disk seek ≫ cross-ocean round trip), not exact values, and measure your own hardware.

> [!ai] Added context, not from a source
> The cross-ocean round trip is the number that never improves much, because it is bounded by the speed of light in fibre. That's why CDNs and regional replicas exist.

## Gotchas

> [!warning] Averages hide peaks
> 347 QPS on average can mean 3,000 QPS at 9 a.m. on Monday. Size for the peak, and say which peak factor you assumed.

> [!warning] Don't set an SLO for what users control
> The SRE book notes you can't set an SLO for incoming QPS, because users decide it.[^2] Set SLOs on latency, errors and freshness.

## Check yourself

> [!question]- Functional or non-functional: "an employer's job edit shows in search within 60 s"?
> Non-functional (freshness). The functional part is "employers can edit jobs".

> [!question]- Reads are 600× writes. Which building blocks does that point to?
> Caches, a CDN and read replicas. Write-scaling (sharding the primary) isn't needed yet.

> [!question]- Why round 1 KB up to 2 KB in an estimate?
> To stay on the safe side and keep the math in easy powers of ten. A design that fits with rounded-up numbers fits for real.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2)
> The full estimate script passes `tsc --strict` and `node` printed: reads/day 3.00e+7, avg read QPS 347, peak 1,042, write QPS 0.58, ratio 600, jobs 1 GB, applications 182.5 GB/year. The inputs are invented assumptions for the exercise, not measurements.

## Related

[[System Design Overview]] · [[System Design Observability]] · [[System Design Interview Playbook]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 system-design docs]]: SRE workbook ch. 12 (Initial Requirements, Calculations)
[^2]: [[src 2026-11-29 system-design docs]]: SRE book ch. 4 (Indicators, Objectives, Agreements)
[^3]: [[src 2026-11-29 system-design docs]]: SRE book ch. 4 (Indicators in Practice, Control Measures / error budget)
[^4]: [[src 2026-11-29 system-design docs]]: SRE workbook ch. 12 (AdWords example → Calculations)
[^5]: [[src 2026-11-29 system-design docs]]: Norvig, "Teach Yourself Programming in Ten Years" (Answers: approximate timing table)

> [!lesson-nav] System Design · 2 of 13
> [[System Design Overview|← Previous]] · [[_System Design|Topic map]] · [[System Design Scaling and Load Balancing|Next → Scaling and Load Balancing]]
