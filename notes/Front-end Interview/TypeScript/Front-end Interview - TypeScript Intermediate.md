---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[TypeScript Generics]]", "[[TypeScript Utility Types]]", "[[React Components and Props]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, typescript]
---

# Front-end Interview - TypeScript Intermediate

> [!abstract] What this covers
> Everyday TypeScript in a React codebase: generics with constraints, the utility types you reach for daily, and typing components. All five postings list TypeScript ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q5 · medium · Write a typed `getProp(obj, key)`. #level/mid

> [!success]- Answer
> **Short answer:** `function getProp<T, K extends keyof T>(obj: T, key: K): T[K] { return obj[key] }`. `K extends keyof T` stops callers passing keys that don't exist, and `T[K]` (an indexed access type) makes the return type follow the key.
>
> **Why:** Without the second type parameter you'd write `key: keyof T` and the return type would be `T[keyof T]`, the union of *all* property types. Making the key its own generic lets TS infer the literal key at the call site.
>
> ```ts
> function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
>   return obj[key]
> }
>
> const job = { id: 7, title: 'Senior FE', remote: true }
> const t = getProp(job, 'title')   // string
> const r = getProp(job, 'remote')  // boolean
> // getProp(job, 'salary')         // error: not assignable to 'id' | 'title' | 'remote'
>
> // the weaker version
> function getLoose<T>(obj: T, key: keyof T) {
>   return obj[key]                 // string | number | boolean
> }
> ```
>
> The same pattern powers typed `pick`, `sortBy(items, key)` and form field helpers (`setField('email', value)` where `value` must match the field's type).
>
> **Example:**
>
> ```ts
> type SignupForm = { email: string; age: number; terms: boolean };
>
> function setField<K extends keyof SignupForm>(
>   form: SignupForm, key: K, value: SignupForm[K],
> ): SignupForm {
>   return { ...form, [key]: value };
> }
>
> let form: SignupForm = { email: '', age: 0, terms: false };
> form = setField(form, 'email', 'sara@example.com');   // ✓
> form = setField(form, 'terms', true);                 // ✓
> form = setField(form, 'age', '30');                   // ✗ string is not assignable to number
> ```
>
> The value's type follows the key, the same trick as `getProp`. This is how form libraries type `setValue(name, value)`.
>
> **Common wrong answer:** `function getProp(obj: any, key: string)`. It compiles, but you lose all type information.
>
> **Follow-ups:** "Type a `pick(obj, keys)`." → `<T, K extends keyof T>(o: T, keys: K[]): Pick<T, K>`. · "What if `obj` can be `null`?" → constrain or narrow first; `keyof null` is `never`.
>
> **Learn it:** [[TypeScript Generics]]

### Q6 · medium · Which utility types do you use daily? #level/mid

> [!success]- Answer
> **Short answer:** `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record`, `ReturnType`, `Parameters`, `Awaited` and `NonNullable`. In React, `ComponentProps<'button'>` (or `ComponentPropsWithoutRef`) for wrapper components.
>
> **Why:** They derive types from one source of truth, so a change to the base type flows everywhere.
>
> ```ts
> interface Job { id: string; title: string; salary?: number; createdAt: string }
>
> type NewJob    = Omit<Job, 'id' | 'createdAt'>        // what the create form sends
> type JobPatch  = Partial<NewJob>                       // PATCH body
> type JobCard   = Pick<Job, 'id' | 'title'>             // list item
> type ById      = Record<Job['id'], Job>                // lookup table
>
> async function fetchJobs() { return [] as Job[] }
> type Jobs      = Awaited<ReturnType<typeof fetchJobs>> // Job[]
>
> type Handler   = Parameters<typeof window.addEventListener>[1]
> type Defined   = NonNullable<string | null | undefined> // string
> ```
>
> Know their limits. `Omit<T, K>` doesn't check that `K` is a real key of `T` (a typo silently omits nothing; some teams write a `StrictOmit`). `Partial` is shallow. And `Omit` on a union doesn't distribute: it flattens the union into one object type.
>
> **Common wrong answer:** Copy-pasting the same fields into several interfaces "for clarity". They drift out of sync.
>
> **Follow-ups:** "How does `Partial` work?" → It's a mapped type: `{ [K in keyof T]?: T[K] }`. · "Deep partial?" → A recursive mapped type, but watch arrays and functions.
>
> **Learn it:** [[TypeScript Utility Types]]

### Q7 · medium · How do you type React props, children and event handlers? #level/mid

> [!success]- Answer
> **Short answer:** Use a props type with `children?: React.ReactNode`. Type handlers as `(e: React.ChangeEvent<HTMLInputElement>) => void`. To extend native element props, intersect with `ComponentPropsWithoutRef<'button'>` and add your own.
>
> **Why:** Typing props as a plain object type (rather than `React.FC`) keeps generics working and makes `children` explicit.
>
> ```tsx
> import type { ComponentPropsWithoutRef, ReactNode, ChangeEvent } from 'react'
>
> type ButtonProps = ComponentPropsWithoutRef<'button'> & {
>   variant?: 'primary' | 'ghost'
>   icon?: ReactNode
> }
>
> export function Button({ variant = 'primary', icon, children, ...rest }: ButtonProps) {
>   return <button data-variant={variant} {...rest}>{icon}{children}</button>
> }
>
> function Search({ onSearch }: { onSearch: (q: string) => void }) {
>   const onChange = (e: ChangeEvent<HTMLInputElement>) => onSearch(e.target.value)
>   return <input type="search" onChange={onChange} />
> }
> ```
>
> Other useful pieces: discriminated-union props (`{ kind: 'link'; href: string } | { kind: 'button'; onClick(): void }`), generic components (`function List<T>(props: { items: T[]; render(item: T): ReactNode })`), and in React 19 `ref` is a normal prop, so `ComponentProps<'input'>` already includes it.
>
> **Common wrong answer:** Typing every event as `any`, or using `JSX.Element` for children (it rejects strings, numbers and arrays; `ReactNode` accepts them).
>
> **Follow-ups:** "`ReactNode` vs `ReactElement`?" → `ReactNode` is anything renderable; `ReactElement` is only a JSX element. · "How do you type a polymorphic `as` prop?" → A generic `C extends ElementType` with `ComponentPropsWithoutRef<C>`.
>
> **Learn it:** [[React Components and Props]] · [[TypeScript Generics]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - TypeScript Basics]] · [[Front-end Interview - TypeScript Senior]] · [[Front-end Interview - TypeScript Expert]]

> [!lesson-nav] Front-end Interview · 6 of 63
> [[Front-end Interview - TypeScript Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - TypeScript Senior|Next → TypeScript Senior]]
