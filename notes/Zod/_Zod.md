---
type: map
status: draft
sources: ["[[src 2026-11-29 zod docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Zod, Zod map]
tags: [zod, validation, typescript]
---

# Zod

> [!abstract] What this topic is
> Zod is a TypeScript-first validation library: one schema gives you a runtime check **and** a static type (v4.6.7, 2026-11).
> By the end you can write the full schema for a job application, read its errors, and plug it into a form.

## The running example

You're building **the job application form for a small company's careers page**. An applicant sends a name, email, years of experience, a role, an optional portfolio link and a list of past jobs.
Each note adds one piece of the schema, until it's complete with readable errors.

## The journey

```mermaid
flowchart TB
  subgraph why["Why"]
    A["Zod Overview"]
  end
  subgraph core["Core"]
    B["Zod Basics"] --> C["Zod Primitives and Strings"] --> D["Zod Objects and Arrays"]
  end
  subgraph real["Real-world"]
    E["Zod Refinements and Transforms"] --> F["Zod Error Messages"]
  end
  A --> B
  D --> E
  class A,B,C,D,E,F internal-link
```
*Click a box to open that note. Read left to right.*

## Reading order

| # | Note | You'll learn | The job application gets… |
|---|---|---|---|
| 1 | [[Zod Overview]] | why types alone aren't enough | the decision to validate at the edges |
| 2 | [[Zod Basics]] | schema, parse vs safeParse, inferred types | its first schema and a type |
| 3 | [[Zod Primitives and Strings]] | strings, formats, numbers, enums, optional | email, years, role, portfolio URL |
| 4 | [[Zod Objects and Arrays]] | objects, arrays, unions, reshaping schemas | the past-jobs list and per-step schemas |
| 5 | [[Zod Refinements and Transforms]] | custom rules, cross-field checks, input vs output | "end date after start date" |
| 6 | [[Zod Error Messages]] | custom messages, formatting, mapping to fields | errors a human can read |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[Zod Scenario - Validate Job Postings from an ATS Webhook]] | making an untrusted webhook safe: safeParse at the edge, coercion to numbers and Dates (input vs output), stripping unknown keys, a readable 422 |
| Capstone | [[Zod Capstone - Job Board Shared Validators]] | packages/validators: enums, create/update schemas from one object, cross-field rules with when, apply steps composed into one schema, coerced query filters, one field-keyed error shape |

## Used by

- [[_TanStack Form|TanStack Form]]: its validators accept Zod schemas directly (see [[TanStack Form Validation]])

## Not covered yet

Codecs (two-way transforms) · JSON Schema conversion · metadata and registries · `z.compile` · Zod Mini · migrating from Zod 3

Source: [[src 2026-11-29 zod docs]]

> [!lesson-nav] Zod
> [[React Compiler|← Previous]] · [[index|All topics]] · [[Zod Overview|Next → Overview]]
