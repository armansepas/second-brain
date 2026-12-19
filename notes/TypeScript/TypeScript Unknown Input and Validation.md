---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, concept]
---

# TypeScript Unknown Input and Validation

> [!abstract] Job Board
> The search endpoint returns a malformed title despite a successful request. Treat incoming data as unknown so every use needs evidence.[^dec16]

## Decode a job before rendering

Rule out null and primitives, establish that title exists, then check its value. Return a freshly constructed object to expose only the accepted field.[^dec16]

```mermaid
flowchart LR
  A["Unknown job"] --> B{"Object with title?"}
  B -->|No| E["Reject"]
  B -->|Yes| C{"String title?"}
  C -->|No| E
  C -->|Yes| D["Return title only"]
```
*Each check eliminates one invalid case before projection.*[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Project only the accepted data.
function decode(x: unknown): { title: string } | undefined {
  if (typeof x !== "object" || x === null || !("title" in x)) return;
  const title = x.title;
  if (typeof title === "string") return { title };
}
for (const raw of [null, {title: 3}, {title: "QA", secret: 1}])
  console.log(decode(raw)?.title ?? "invalid");
```

**Result** · Two values are rejected. The accepted job exposes QA and omits secret. An empty title is still a string, so add an explicit domain check if required.[^dec16]

#level/senior A property can be inherited or supplied by an accessor. Read it once before checking and returning it. If the contract requires an own field, check ownership separately. Validate each element of a list and decide whether one bad job rejects the page.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `invalid · invalid · QA`.

## Check yourself

> [!question]- Why exclude null after testing typeof object?
> JavaScript classifies null as an object for typeof. A property check still requires a usable object.

> [!question]- Does the in operator enforce an own property?
> It also sees inherited properties. Add a separate ownership check if the contract requires one.

## Related

[[TypeScript Unions and Narrowing]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 5 of 30
> [[TypeScript Unions and Narrowing|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Assertion Functions|Next → Assertion Functions]]
