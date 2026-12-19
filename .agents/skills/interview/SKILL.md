---
name: interview
description: Build an interview question bank for a topic or one of its subtopics, from easy to expert, with model answers that link back to the lessons that teach them. Lives in an Interview/ subfolder of the topic. Any question the lessons don't cover yet gets covered in the lessons first. Use when the human asks for interview questions, an interview bank or interview prep on a topic or subtopic, or to add, extend or harden one.
---

# Interview

An interview bank is many real interview questions on one topic, from easy to expert, each with the answer you'd give and why it's right.
**The lessons are the knowledge. The bank only asks and answers.** Every answer links to the lesson sections that teach it, so a wrong or weak answer leads straight to the notes to reread.

Follow `AGENTS.md` (trust, freshness, git, subagents). Load the `lesson` skill too: gaps get filled with it.

## Where

```text
notes/<Topic>/
├─ _<Topic>.md                          # the entry note links the bank under "Practice"
└─ Interview/
   ├─ _<Topic> Interview.md             # the bank's index: subtopics × difficulty counts
   ├─ <Topic> Interview - <Subtopic>.md # one file per subtopic, questions easy → expert
   └─ …
```

- **One file per subtopic** (`TypeScript Interview - Generics.md`), usually one per lesson or a small group of related lessons. Start from `templates/Interview.md`.
- **The index** `_<Topic> Interview.md` (from `templates/Interview Map.md`) has a table: subtopic file · easy · medium · hard · expert · total.
- `Interview/` is the **only subfolder allowed** inside a topic (see `AGENTS.md`). File names stay unique across the vault, so they always carry the topic name.

## Scope

The human names a topic (`TypeScript`) or a subtopic ("generics in TypeScript").
- **Topic:** a file for every subtopic the lessons cover.
- **Subtopic:** only that file. Create the folder and the index if they don't exist yet.
- **Existing file:** add questions. Never renumber or reword existing ones, except to fix a wrong answer.

If the scope is unclear, use `grill-me` (which subtopics? which role: frontend, backend, full stack? which seniority?).

## Difficulty

| Tier | Level | What it tests |
|---|---|---|
| **easy** | junior | definitions, basic use, "what does this print" with no tricks |
| **medium** | mid | real usage, choosing between options, common bugs, reading code |
| **hard** | senior | trade-offs, how it works inside, debugging, performance, design under constraints |
| **expert** | senior | edge cases that surprise seniors, interactions between features, version differences, "why was it designed this way" |

**Spread per file:** roughly 25 % easy, 30 % medium, 30 % hard, 15 % expert, in that order. **Size:** 10–25 questions per subtopic file, more when the subtopic is big. Quantity never beats quality.

**Mix the kinds:** explain a concept · predict the output · find the bug · compare X vs Y and when to pick each · design or refactor this · "what happens when…" step by step · follow-up chains ("now it's 10× bigger").

**Good questions** are ones a real interviewer at a serious company would ask, test understanding rather than memorised trivia, and have an answer you can check. No duplicates across files.

## The coverage rule: notes first

Before you write a question, find the lesson section that teaches its answer.

1. **Covered:** write the question, and link the answer to that section: `[[TypeScript Generics#Constraints]]`.
2. **Not covered, or only partly covered:** **fix the notes first.** Fetch the current official docs (golden rule 6), add the missing content to the right lesson (or write a new lesson) with the `lesson` skill, commit it, and *then* write the question.
   One small gap → extend the lesson. Many gaps, or a whole rung missing (nothing on how it works inside, say) → tell the human the topic is thin and suggest `enrich` for it.
3. **Never** write an answer whose facts appear nowhere in the vault. The answer's authority is the lesson and its citations.

Keep a list of the lessons you changed, for the log and the final message.

## Writing a question

Each question is an `###` heading, numbered across the file, then the answer in a **collapsed** callout, so the human can test themselves before they open it:

```markdown
### Q7 · hard · Why does `keyof T` on a union give only the shared keys?

> [!success]- Answer
> **Short answer:** the 2–4 lines you'd actually say in the interview.
>
> **Why:** the reasoning, with code when it helps (commented, type-checked).
>
> **Common wrong answer:** what most people say and why it's wrong. *(when there is a classic trap)*
>
> **Follow-ups:** "And for an intersection?" → one-line answer each. *(optional)*
>
> **Learn it:** [[TypeScript Mapped and Conditional Types#keyof]]
```

- Code questions put the code in the question, and say exactly what is asked.
- Answers explain *why*, not only *what*. A senior answer names the trade-off.
- `Learn it` always links one or more lesson sections.
- Tag the heading with its level when it's above the file's lowest level (`#level/mid`, `#level/senior`), as in the `lesson` skill.

## Verify

- **Code:** every snippet that's meant to compile, run or print something gets run in a scratch project with the real packages. Record the versions in an `[!ai]` "Verified" callout at the top of the file.
- **Links:** every `[[Note#Heading]]` resolves to a real heading.
- **Answers:** re-read each answer against the lesson it links. If they disagree, one of them is wrong; fix it or add a `[!conflict]`.

## Wire it up

Follow the lesson skill’s **Reading journey** steps when the bank changes. Place its map after the topic’s material and follow the bank table in order. Check the transitions into and out of the bank.

1. Update the index's counts, and link the index from the entry note's **Practice** table (`| Interview | [[_<Topic> Interview\|<Topic> interview bank]] | N questions, easy → expert |`).
2. Append to `log.md`: `- [date] interview | <Topic> <subtopic> → +N questions (e/m/h/x), lessons updated: [[…]]`.
3. Commit (`feat(<topic>): add interview questions <subtopic>`; lesson fixes get their own commits first), and push.
4. In the final message, list the lessons that got filled in, since that new content is `draft` and worth reading.
