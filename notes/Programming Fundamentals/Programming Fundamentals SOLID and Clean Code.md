---
type: concept
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2028-11-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [SOLID, single responsibility principle, SRP, open-closed principle, OCP, Liskov substitution, LSP, interface segregation, ISP, DIP, clean code, simple design, DRY]
tags: [programming-fundamentals, design, principles]
---

# Programming Fundamentals SOLID and Clean Code

> [!abstract] In one breath
> **SOLID** is Robert C. Martin's five principles for code that's easy to change: group things that change together (SRP), extend without editing (OCP), keep implementations faithful to their interface (LSP), keep interfaces small (ISP), and make high-level rules depend on abstractions, not details (DIP).
> These are **opinions** from experienced practitioners, not laws, and they're debated. Kent Beck's four rules of simple design (passes the tests, reveals intention, no duplication, fewest elements) are a shorter, test-first lens on the same goal.

## The story

The job board's alert email started as one 15-line function: find matching jobs, format the text, send by SMTP.
Then product asked for Slack delivery. Then marketing changed the wording. Then a test was needed that didn't send real email.
Each change meant editing the same function, and each edit risked breaking the other two concerns. The principles below are names for the ways this function was hard to change.

## The picture

```mermaid
flowchart TD
  subgraph before["Before: one function, three reasons to change"]
    B1["sendJobAlertsBefore()<br/>matching + wording + SMTP/Slack"]
  end
  subgraph after["After: dependencies point at an abstraction"]
    A1["sendJobAlerts()<br/>(policy)"] --> A2["matchesFor()"]
    A1 --> A3["formatAlert()"]
    A1 --> I["«interface» Notifier<br/>canReach · send"]
    E["EmailNotifier"] -.implements.-> I
    S["SlackNotifier"] -.implements.-> I
    F["FakeNotifier (tests)"] -.implements.-> I
  end
```
*The policy depends on the `Notifier` interface, and the concrete channels depend on it too. Adding a channel adds a class and edits nothing in the policy.*[^1]

## How it works

The five statements below are Martin's own one-line versions, from his 2020 *Solid Relevance* post.[^1]

### S: Single Responsibility
> "Gather together the things that change for the same reasons. Separate things that change for different reasons."[^1]

Martin's 2014 post sharpens it: "This principle is about people". A module should answer to one group that requests changes.[^2] In the alert, *product* owns the matching rule, *marketing* owns the wording, and *ops* owns delivery.

**In the alert** (`src/alerts.ts`):
```ts
export const matchesFor = (user: User, jobs: Job[]): Job[] =>        // changes when product changes the rule
  jobs.filter((j) => j.status === "open" && j.tags.some((t) => user.tags.includes(t)))

export const formatAlert = (matches: Job[]): string =>               // changes when marketing changes the copy
  `${matches.length} new jobs: ${matches.map((j) => j.title).join(", ")}`
```

### O: Open-Closed
> "A Module should be open for extension but closed for modification."[^1]

**In the alert:** the policy loops over channels it receives, so a new channel is a new class.
```ts
export async function sendJobAlerts(jobs: Job[], users: User[], channels: Notifier[]): Promise<string[]> {
  const sent: string[] = []
  for (const user of users) {
    const matches = matchesFor(user, jobs)
    if (!matches.length) continue
    const channel = channels.find((c) => c.canReach(user))   // first channel that can reach them
    if (channel) sent.push(await channel.send(user, formatAlert(matches)))
  }
  return sent
}
```

### L: Liskov Substitution
> "A program that uses an interface must not be confused by an implementation of that interface."[^1]

Martin stresses it's "about sub-typing", not inheritance: every implementation of an interface, including duck-typed ones, must honour what callers expect.[^1]

**A violation that still type-checks** (`src/lsp-bad.ts`):
```ts
class SmsNotifier implements Notifier {
  canReach(): boolean { return true }                          // promises it can reach everyone…
  async send(user: User, body: string): Promise<string> {
    const phone = (user as User & { phone?: string }).phone
    if (!phone) throw new Error(`no phone for ${user.email}`)  // …then throws for most users
    return `sms:${phone}:${body}`
  }
}
// sendJobAlerts(...) → Error: no phone for ada@example.com
```
TypeScript checks the method **signatures**, not the **contract** "if `canReach` is true, `send` works". Callers end up writing `if (channel instanceof SmsNotifier)`, the if/switch growth Martin warns about.[^1] The fix is `canReach(user) { return user.phone !== undefined }`.

### I: Interface Segregation
> "Keep interfaces small so that users don't end up depending on things they don't need."[^1]

`Notifier` has two methods. It doesn't also carry `listTemplates()`, `getDeliveryStats()` and `retryFailed()`, which only the admin screen needs. A fake for tests then takes three lines.

### D: Dependency Inversion
> "Depend in the direction of abstraction. High level modules should not depend upon low level details."[^1]

`sendJobAlerts` (the business rule) imports no SMTP or Slack client. Both the policy and the channels depend on `Notifier`. That's also what makes the test double possible:
```ts
class FakeNotifier implements Notifier {
  sent: string[] = []
  canReach(): boolean { return true }
  async send(user: User, body: string): Promise<string> { this.sent.push(user.email); return body }
}
```
At architecture scale this is the dependency rule of hexagonal and clean architecture. See [[Project Architectures Dependency Direction and Boundaries]].

### Kent Beck's four rules of simple design
Martin Fowler phrases them like this, "in priority order":[^3]
1. **Passes the tests**: it works, and tests prove it.
2. **Reveals intention**: a reader can see what you meant.
3. **No duplication**: say everything "once and only once" (DRY).
4. **Fewest elements**: remove anything that doesn't serve the first three.

Fowler notes that rule 4 pushes back against adding layers "to increase flexibility for future requirements", which "usually made the system harder to modify".[^3]

## The debate

> [!quote] Two experienced views
> Dan North's position, as quoted by Martin: SOLID can be replaced with "Just write simple code".[^1]
> Martin's reply: "The best way to make a complicated mess is to tell everyone to “just be simple” and give them no further guidance."[^1]

> [!ai] Added context, not from a source
> A practical reading: treat SOLID as **questions to ask when code is hard to change**, not rules to apply up front.
> - Three reasons to edit one function? → split it (SRP).
> - An `if (type === …)` that grows with every new kind? → an interface (OCP/LSP).
> - Tests that need a real database? → depend on an abstraction (DIP).
>
> An interface with exactly one implementation and no test double is usually rule-4 waste.

## Gotchas

> [!warning] SRP is not "one function does one tiny thing"
> Martin defines it by *reasons to change*, meaning people and teams, not by line count.[^2] Splitting a cohesive 40-line function into ten 4-line ones can make it harder to read.

> [!warning] Interfaces don't enforce contracts
> The SmsNotifier compiles. Contracts live in names, docs and **tests**: one shared test suite run against every `Notifier` implementation catches LSP breaks.

## Check yourself

> [!question]- Which principle does "add Slack without editing `sendJobAlerts`" demonstrate?
> Open-Closed, made possible by Dependency Inversion (the policy depends on `Notifier`, not on concrete senders).

> [!question]- Why does `SmsNotifier` violate LSP even though TypeScript accepts it?
> It breaks the behaviour callers rely on (`canReach` true means `send` succeeds). LSP is about behaviour, which types only partly express.

> [!question]- What's the priority order of Beck's rules, and why is "passes the tests" first?
> Passes the tests, reveals intention, no duplication, fewest elements. Working, verified software matters before any style concern.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2)
> `src/alerts-before.ts`, `src/alerts.ts`, `src/demo-alerts.ts` and `src/lsp-bad.ts` pass `tsc --strict`. The demo asserts the refactored version produces **exactly** the same messages as the original (`deepStrictEqual`), then runs it with `FakeNotifier`. `src/lsp-bad.ts` really throws `no phone for ada@example.com`. A `node:test` test drives `sendJobAlerts` with an inline fake.

## Related

[[Programming Fundamentals Paradigms]] · [[Programming Fundamentals Testing Basics]] · [[Project Architectures Dependency Direction and Boundaries]] · [[Project Architectures Hexagonal Ports and Adapters]] · [[_Code Quality|Code Quality]] · [[Go Methods and Interfaces]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: Robert C. Martin, *Solid Relevance* (2020-10-18)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: Robert C. Martin, *The Single Responsibility Principle* (2014-05-08)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Martin Fowler, *BeckDesignRules* (2015-03-02)

> [!lesson-nav] Programming Fundamentals · 11 of 14
> [[Programming Fundamentals Paradigms|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Error Handling|Next → Error Handling]]
