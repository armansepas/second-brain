---
name: grill-me
description: Ask sharp clarifying questions before generating anything from a vague or under-specified request, so the result is right in one shot. Use when a capture or task is missing who, what, why, scope or format ("buy a gift for everyone", "learn Rust", "clean up the vault", "make notes on this"), when a request has two plausible readings, or when the user says grill me.
---

# Grill me

Guessing produces confident garbage, and that's worse than asking. Spend one round of questions to get it right the first time.

## When

Grill when **any** of these is unknown and you can't infer it from the vault (`index.md`, existing notes, `log.md`):
- **Who:** which people, which audience.
- **What exactly:** the scope ("everyone"? "this topic"? the whole doc or one part?).
- **Why or goal:** what the result is for (learning from zero, a quick reference, a decision?).
- **Shape:** a lesson or a capture, which topic, and how deep.
- **Two readings:** "remove the X thing" might mean the content or the whole feature.

Don't grill when the request is clear, small, or easy to undo. Then just do it, and state the assumption in one line.

## How

1. **Check the vault first.** Never ask something a note already answers.
2. **Ask everything in one batch:** 2–5 questions, most important first. Never drip-feed them one at a time.
3. **Make each question easy to answer:**
   - Offer 2–4 concrete options, with your recommended default marked first.
   - Always allow a free-form answer.
   - If your agent has a structured question or multiple-choice tool, use it. Otherwise, use a numbered list.
4. **Show what you'll build** in one line per option when the choices differ a lot, e.g. "A → 5 short notes, B → one deep lesson".
5. **After the answers,** restate the plan in 1–2 lines, then build it fully. Don't ask again unless something truly new comes up.

## Good questions vs bad ones

| Bad (vague, or the vault already knows) | Good (concrete, with options) |
|---|---|
| "Can you tell me more?" | "Who's on the list? Family / friends / coworkers / all" |
| "What format do you want?" | "Lesson with diagrams + code, or a 1-page cheatsheet?" |
| "Which topic is this?" (when `index.md` shows it) | "Add to TanStack Form, or start a new React topic?" |

## Example

> **User:** i want to buy a gift for everyone
> **Agent:**
> 1. Who's "everyone"? (family · friends · coworkers · I'll list names)
> 2. What occasion? (New Year · birthdays through the year · no occasion)
> 3. Budget? (≈ per person · total · no limit)
> 4. Do you have ideas for anyone yet, or should I leave the ideas empty for now?
