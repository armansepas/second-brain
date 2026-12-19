---
type: concept
status: draft
sources: ["[[src 2026-11-29 react docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [JSX, props, children, React keys, rendering lists, conditional rendering, pure components]
tags: [react, frontend, components]
---

# React Components and Props

> [!abstract] In one breath
> A component is a pure function: **props** (read-only inputs) in, JSX out. You nest components to build pages, pass content through `children`, render lists with a stable `key`, and choose what to show with plain `if`, `&&` and `? :`.

## The story

The jobs page shows dozens of job cards. Every card has the same shape: title, location, salary, tags, plus a slot for actions (Save, Apply).
Copy-pasting that markup per job would be a nightmare to change. You want one `JobCard` you can feed any job, and one `JobList` that stamps out a card per job.

## The picture

```mermaid
flowchart LR
  Data[("jobs: Job[]")] -- "jobs prop" --> L["JobList"]
  L -- "job prop + key" --> C1["JobCard"]
  L -- "job prop + key" --> C2["JobCard"]
  C1 -- "children" --> B["Save button"]
```
*Data flows down as props. A parent owns the data, children only read it.*[^1]

## How it works

### 1. A component is a function returning JSX
Names start with a capital letter (`JobCard`, not `jobCard`), or React treats the tag as an HTML element.[^2] **JSX** is markup inside JavaScript; `{…}` drops back into JavaScript.

**Pattern**
```tsx
function Name({ propA, propB }: Props) {   // props arrive as one object; destructure it
  return <div>{propA}</div>                // { } = any JS expression
}
```

### 2. Props: typed, read-only inputs
**Props** are the attributes you pass to a tag. They're "read-only snapshots in time: every render receives a new version of props".[^1] Never change them; ask the parent to (see [[React State and Rendering]]).

**In the jobs page** (`src/features/jobs/JobCard.tsx`, next to the other jobs-feature components)
```tsx
import type { ReactNode } from 'react'
import type { Job } from './types'

type JobCardProps = {
  job: Job                // the data to show
  isSaved?: boolean       // optional prop, default below
  children?: ReactNode    // slot for actions (Save, Apply)
}

export function JobCard({ job, isSaved = false, children }: JobCardProps) {
  const salary = `${job.salaryMin / 1000}k–${job.salaryMax / 1000}k ${job.currency}` // derived during render
  return (
    <article aria-label={job.title}>
      <h3>{job.title}{isSaved && ' ★'}</h3>
      <p>{job.location}{job.remote ? ' · Remote' : null}</p>
      <p>{salary}</p>
      <ul>{job.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
      {children}
    </article>
  )
}
```
`Job` is the job board's shared type (see [[_Job Board|Job Board]]). Props are typed with plain [[_TypeScript|TypeScript]] object types.

### 3. `children`: pass JSX into a component
Content nested inside a tag arrives as the `children` prop.[^1] The card doesn't need to know *which* buttons it holds.

```tsx
<JobCard job={job} isSaved>
  <button>Apply</button>   {/* becomes JobCard's `children` */}
</JobCard>
```

### 4. Conditional rendering is just JavaScript
| You want | Write | Note |
|---|---|---|
| show A or B | `cond ? <A/> : <B/>` | |
| show A or nothing | `cond && <A/>` | "Don't put numbers on the left side of `&&`": `0 && …` renders `0` |
| leave a whole component out | `if (!x) return null` early | |

[^3]

### 5. Lists need a `key`
`map` an array to JSX, and give each item a `key` that's unique among siblings and **doesn't change**.[^4] React uses it to match items between renders.

```tsx
export function JobList({ jobs }: { jobs: Job[] }) {
  if (jobs.length === 0) return <p>No jobs match.</p>       // early return
  return (
    <section>
      {jobs.map((job) => <JobCard key={job.id} job={job} />)} {/* key = id from the data */}
    </section>
  )
}
```

> [!warning] Don't use the array index as `key`
> Index is what React uses when you give no key, and "Index as a key often leads to subtle and confusing bugs" once items are inserted, removed or re-sorted.[^4] The sort-by-salary dropdown would mix up which card is "saved".

### 6. Components must be pure
Given the same props, state and context, a component returns the same JSX, and it doesn't change anything that existed before it ran.[^5] No fetches, no `Math.random()` ids, no mutating `job.tags` during render. Side effects go in event handlers or [[React Effects]].

## Gotchas

> [!warning] Never define a component inside another component
> "Components can render other components, but **you must never nest their definitions**".[^2] A nested definition is a *new* component type every render, so React throws away its state each time. Define `JobCard` at the top level of its file.

> [!warning] Never call a component as a function
> Write `<JobCard job={j} />`, not `JobCard({ job: j })`. React must call components itself so hooks and state work.[^5]

## Check yourself

> [!question]- The list re-sorts and the wrong card shows "Saved". What's the likely bug?
> The list uses the array index as `key`. Use `job.id`.

> [!question]- How does `JobCard` show a Save button without importing it?
> The parent nests it inside `<JobCard>…</JobCard>`, and `JobCard` renders `{children}`.

> [!question]- Why does `{savedCount && <Badge/>}` sometimes show a stray `0`?
> `0` is a value React renders. Use `savedCount > 0 && <Badge/>`.

> [!ai] Verified (2026-11-29, react 19.3.1, @types/react 19.3.3, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31)
> `JobCard` and `JobList` pass `tsc --strict`. Tests rendered them: the heading text was `Frontend Engineer ★`, the salary `60k–80k EUR`, the child button rendered, and an empty list showed "No jobs match.".
> The `0 &&` gotcha and the "don't call components as functions" rule come straight from the docs; they were not separately tested.

## Related

[[React Overview]] · [[React State and Rendering]] · [[React Memoization]] · [[_TypeScript|TypeScript]] · [[_shadcn ui|shadcn ui]] (ready-made components) · [[_Tailwind CSS|Tailwind CSS]] (styling them)

[^1]: [[src 2026-11-29 react docs]]: learn/passing-props-to-a-component
[^2]: [[src 2026-11-29 react docs]]: learn/your-first-component
[^3]: [[src 2026-11-29 react docs]]: learn/conditional-rendering
[^4]: [[src 2026-11-29 react docs]]: learn/rendering-lists
[^5]: [[src 2026-11-29 react docs]]: reference/rules (components and hooks must be pure; React calls components)

> [!lesson-nav] React · 2 of 12
> [[React Overview|← Previous]] · [[_React|Topic map]] · [[React State and Rendering|Next → State and Rendering]]
