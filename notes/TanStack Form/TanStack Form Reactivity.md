---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [useSelector, form.Subscribe, useStore]
tags: [react, forms, tanstack, performance]
---

# TanStack Form Reactivity

Interacting with the form **doesn't re-render your component**. If you read `form.state.values.x` in the component body, it goes stale. To get live values, subscribe with `useSelector` or `form.Subscribe`.[^1] Map: [[TanStack Form]]

## Choose

| Need | Use | Re-renders |
|---|---|---|
| A value in component *logic* | `useSelector(form.store, (s) => s.values.x)` | the whole component |
| A value in *UI* (show/hide, button state) | `<form.Subscribe selector={…}>{(v) => …}</form.Subscribe>` | only the Subscribe children |
| The field's own state inside `form.Field` | just `field.state` | already live |
| Field state in a custom field component | `useSelector(field.store, (s) => s.meta.errors)` | that component |

[^1]

- **Always pass a selector.** Without one, the component re-renders on every state change.[^1]
- `useStore` is **deprecated**. Use `useSelector`, which takes the same arguments.[^1]
- **Array fields don't re-render** when a value inside an item changes. Render each item through its own `form.Field`.[^1]
- Context isn't a performance problem here. The form and field objects in context are stable instances with reactive stores (TanStack Store) inside.[^2]

```tsx
<form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting]}>
  {([canSubmit, isSubmitting]) => <button aria-disabled={!canSubmit}>{isSubmitting ? '…' : 'Save'}</button>}
</form.Subscribe>
```

> [!ai] Unconfirmed detail
> In custom field components built on `useFieldContext`, I also read `value` through `useSelector(field.store, s => s.value)`. That's the same rule as for meta. The docs only show reading `field.state.value` directly in that spot, so this is a cautious choice, not a documented requirement.

[^1]: [[src 2026-11-29 tanstack form docs]]: reactivity, basic-concepts
[^2]: [[src 2026-11-29 tanstack form docs]]: form-composition
