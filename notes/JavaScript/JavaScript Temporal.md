---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Temporal, Temporal API, Temporal.Instant, Temporal.ZonedDateTime, Temporal.PlainDate, Temporal.Duration, dates and times, Date replacement, time zones]
tags: [enriched, javascript, language, dates]
---

# JavaScript Temporal

> [!abstract] In one breath
> **Temporal** is JavaScript's new date and time API and "a full replacement for the Date object". It has a separate type for each kind of time (an exact moment, a calendar date, a wall-clock time in a time zone), every object is immutable, and time zones are first-class. It's stage 4 (ES2027) and already ships in Chrome 144, Firefox 139, Safari 27.3 and Node 26 (as of 2026-11).

## The story

Each job card shows "posted 2d ago", the detail page shows "posted at 14:30" in the candidate's time zone, and the employer picks "closes in 30 days".
With `Date`, "14:30" is right in Lisbon and wrong in Tokyo, adding a month to January 31 lands in March, and every setter mutates the date that three other components are holding.

## The picture

```mermaid
flowchart TD
  T{"What do you have?"} -->|"an exact moment<br/>(postedAt from the API)"| I["Temporal.Instant"]
  T -->|"a moment + where it's seen"| Z["Temporal.ZonedDateTime"]
  T -->|"a calendar date, no time<br/>(closes on)"| PD["Temporal.PlainDate"]
  T -->|"a wall-clock time, no date"| PT["Temporal.PlainTime"]
  T -->|"a length of time<br/>(30 days, 36 hours)"| D["Temporal.Duration"]
  I -->|"toZonedDateTimeISO(tz)"| Z
  Z -->|"toPlainDate() / toPlainTime()"| PD
```
*Pick the type that says exactly what you know. "Plain" types have no time zone; only `ZonedDateTime` knows about daylight saving time.*[^1]

## How it works

### 1. Why not `Date`
`Date` "wear[s] two hats": a timestamp and a set of local components. It only knows UTC and the device's zone, its setters mutate, and its string parsing isn't consistent. MDN: "The `Date` object is now considered legacy and should be avoided in new code."[^1][^2]
```js
const d = new Date(2026, 0, 31)
d.setMonth(1)        // February 31 doesn't exist…
d.getMonth()         // 2: March. And `d` itself changed.
```

### 2. Store and send `Instant`s
An **Instant** is an exact point in time, with no time zone or calendar. The job board's `postedAt` is one.
```js
const posted = Temporal.Instant.from("2026-11-26T14:30:00Z")   // parse the API's ISO string
posted.toString()                                               // "2026-11-26T14:30:00Z": round-trips
JSON.stringify({ posted })                                      // every Temporal type has toJSON()
```
All Temporal objects serialise to RFC 9557 strings (ISO 8601 plus a `[Time/Zone]` suffix) and parse back with `from()`.[^2]

### 3. "Posted 2d ago": a Duration between instants
**In the job feed** (`src/dates.js`: all date logic in one module, so the UI never touches `Date`)
```js
export function postedAgo(postedAt, now = Temporal.Now.instant()) {
  const posted = Temporal.Instant.from(postedAt)
  const age = posted.until(now, { largestUnit: "hours" })   // a Temporal.Duration
  const days = Math.floor(age.hours / 24)                    // Instants only give hours and smaller
  if (days >= 1) return `${days}d ago`
  if (age.hours >= 1) return `${age.hours}h ago`
  return "just now"
}
// now = 2026-11-29T10:00Z → j1 "9d ago", j2 "2d ago", j3 "1d ago", j4 "58d ago"
```
On an `Instant`, `largestUnit` only accepts hours or smaller, because a "day" isn't a fixed length without a time zone. `largestUnit: "days"` throws a `RangeError`.[^3]

### 4. Showing local time: `ZonedDateTime`
```js
export function localPostedTime(postedAt, timeZone) {
  return Temporal.Instant.from(postedAt)
    .toZonedDateTimeISO(timeZone)          // the same moment, seen from a time zone
    .toPlainTime()
    .toString({ smallestUnit: "minute" })
}
localPostedTime("2026-11-26T14:30:00Z", "Europe/Lisbon")   // "14:30"
localPostedTime("2026-11-26T14:30:00Z", "Asia/Tokyo")      // "23:30"
```
`ZonedDateTime` is "the only `Temporal` class that is time zone-aware": with it "you can no longer assume … that a day has 24 hours."[^4]
```js
const before = Temporal.ZonedDateTime.from("2026-10-24T09:00[Europe/Berlin]")   // day before DST ends
before.add({ days: 1 }).toString()    // "2026-10-25T09:00:00+01:00[Europe/Berlin]": same wall-clock time
before.add({ hours: 24 }).toString()  // "2026-10-25T08:00:00+01:00[Europe/Berlin]": exactly 24 h later
```

### 5. Calendar dates: `PlainDate`
```js
export function closesOn(postedAt, days, timeZone) {
  return Temporal.Instant.from(postedAt)
    .toZonedDateTimeISO(timeZone)
    .toPlainDate()                         // drop the time: just a date on the calendar
    .add({ days })                         // a new object; the original is untouched
}
closesOn("2026-11-20T09:00:00Z", 30, "Europe/Berlin").toString()   // "2026-12-20"
```
Month arithmetic clamps to the end of the month: `Temporal.PlainDate.from("2026-01-31").add({ months: 1 })` is `2026-02-28`.

### 6. Immutable, so compare with methods
"All `Temporal` objects are immutable." To change a field, `with()` returns a new object: `date.with({ day: 1 })`.[^2]
`valueOf()` throws a `TypeError`, so `<` and `>` don't work; use `compare` and `equals`.[^5]
```js
a < b                                   // TypeError: no implicit conversion
Temporal.Instant.compare(a, b)          // -1, 0 or 1: plugs straight into sort
jobs.toSorted((x, y) => Temporal.Instant.compare(Temporal.Instant.from(y.postedAt), Temporal.Instant.from(x.postedAt)))
```

### 7. Living with old `Date` code
`date.toTemporalInstant()` converts a `Date`; `new Date(instant.epochMilliseconds)` goes back.[^6]
For browsers without Temporal, MDN says to "install a polyfill if your environment doesn't support it"; it lists `@js-temporal/polyfill` (by the proposal champions) and `temporal-polyfill` (by FullCalendar).[^2][^1]

## Use it when / skip it when

| Use Temporal when | Keep `Date` when |
|---|---|
| any new date logic in the job board | an old library's API demands a `Date` (convert at the boundary) |
| time zones, durations, calendar math | your target runtime lacks Temporal and you can't add a polyfill |

## Gotchas

> [!warning] Node 24 doesn't have Temporal
> `typeof Temporal` is `"undefined"` on Node 24.22.3. It ships from Node 26.0.0 (as of 2026-11).[^7]

> [!warning] Don't store `ZonedDateTime` when you mean a moment
> Store `Instant` strings in the database (`postedAt`). Convert to a zone only to display, using the viewer's time zone.

## Review exercise

A listing expires tomorrow at noon in New York. A fixed 24-hour delay can miss that promise.[^lab]

**What belongs in a date-only field?** PlainDate represents a calendar date without inventing a time or a time zone.

Use calendar arithmetic for a local deadline and elapsed time for an SLA. Preserve the zone identifier when future wall time matters.[^lab]

### How do you represent a globally comparable posting time? #level/mid

An Instant represents a point on the timeline. Convert it to the viewer’s zone for display.[^lab]

```mermaid
flowchart LR
  A["Local noon"] --> B["Add day"] --> C["Elapsed hours"]
```
*Local noon → Add day → Elapsed hours in the example below.*[^lab]

Use `src/calendar.mjs` for this isolated job-feed exercise. Run `node src/calendar.mjs`.

```js
import assert from "node:assert/strict"
const start = Temporal.ZonedDateTime.from("2025-03-08T12:00[America/New_York]")
const tomorrow = start.add({days:1})
assert.equal(tomorrow.hour,12)
assert.equal(start.until(tomorrow,{largestUnit:"hours"}).hours,23)
assert.equal(start.add({hours:24}).hour,13) // clocks advanced
```

### What can break #level/senior

**Can tomorrow at noon be 23 hours away?** Adding a calendar day preserves local time across this spring transition. Adding 24 hours lands an hour later on the clock.[^lab]

**How should a form treat an ambiguous local time?** The disambiguation option can choose earlier, later, compatible or reject. Reject is useful when the user must explicitly choose an occurrence.[^lab]

### Try it before reading the answer

Repeat across the autumn change starting November 1, 2025.

> [!example]- One way to check your solution
> One calendar day to the next noon spans 25 elapsed hours in New York.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Which type for a job's `postedAt`? For "closes on"?
> `Instant` for `postedAt` (an exact moment). `PlainDate` for "closes on" (a calendar day, no time).

> [!question]- Why does `posted.until(now, { largestUnit: "days" })` throw on an Instant?
> Days vary in length with time zones and DST, and an Instant has no zone. Use hours, or convert both to `ZonedDateTime` first.

> [!question]- Why does `a < b` throw for two Instants?
> `valueOf()` throws on purpose. Use `Temporal.Instant.compare(a, b)` or `a.equals(b)`.

> [!ai] Verified (2026-11-29, Node 26.13.1)
> `src/dates.js` and every result shown were asserted on Node 26.13.1: the four "ago" strings, Lisbon/Tokyo times, `2026-12-20`, month clamping, the DST pair, `compare`-based sorting, the `<` `TypeError`, `toTemporalInstant`, JSON output, and the `Date` setMonth rollover. The `largestUnit: "day"` `RangeError` was hit while writing the first version of `postedAgo`.
> The "store Instants, convert for display" advice is my own guideline, not from the sources.

## Related

[[JavaScript Collections and Immutability]] (sorting) · [[JavaScript Values and Types]] (`valueOf` and coercion) · PostgreSQL *no topic yet* (`timestamptz` columns) · Next.js *no topic yet* (server vs browser time zones)

[^1]: [[src 2026-11-29 javascript docs]]: MDN, Temporal (background, API overview, polyfills)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Representing dates & times (RFC 9557 format, deriving new times, legacy Date)
[^3]: [[src 2026-11-29 javascript docs]]: MDN, Temporal.Instant.prototype.since() / until()
[^4]: [[src 2026-11-29 javascript docs]]: MDN, Temporal.ZonedDateTime
[^5]: [[src 2026-11-29 javascript docs]]: MDN, Temporal.Instant.prototype.valueOf()
[^6]: [[src 2026-11-29 javascript docs]]: MDN, Temporal.Instant (converting from Date)
[^7]: [[src 2026-11-29 javascript docs]]: browser-compat-data 8.1.11 (Temporal)

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Temporal.ZonedDateTime and Duration. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 12 of 62
> [[JavaScript Collections and Immutability|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript What Is New|Next → What Is New]]
