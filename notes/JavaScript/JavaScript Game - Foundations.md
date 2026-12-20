---
type: game
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
topics: ["[[_JavaScript|JavaScript]]"]
lessons: ["[[JavaScript Values and Types]]", "[[JavaScript Scope and Closures]]", "[[JavaScript Event Loop]]", "[[JavaScript Promises and Async Await]]", "[[JavaScript Prototypes and Classes]]"]
game_id: javascript-foundations
schema_version: 1
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "deepseek-v4.1-flash · unknown · OpenCode (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [game, javascript]
---

# JavaScript Game - Foundations

> [!abstract] What you play
> Four encounters through the JavaScript fundamentals: coercion, closures, the event loop and a prototype boss. Answer correctly to hit the monster; a wrong answer costs a heart and opens the lesson that teaches it.

> [!tip] How to play
> Read the question, pick an answer, land a hit. Miss one and read the linked lesson before trying again. Beat the first three encounters to unlock the boss. Progress, XP, streak and achievements are stored by the companion arcade app.

## Encounters

- **1 · The Coercion Gate** — values, coercion and defaults · [[JavaScript Values and Types]]
- **2 · Closure Cavern** — scope, captured bindings and private state · [[JavaScript Scope and Closures]]
- **3 · Async Abyss** — tasks, microtasks and promise combinators · [[JavaScript Event Loop]] · [[JavaScript Promises and Async Await]]
- **Boss · The Prototype Titan** — typeof quirks and the prototype chain · [[JavaScript Values and Types]] · [[JavaScript Prototypes and Classes]]

```json
{
  "schema_version": 1,
  "game_id": "javascript-foundations",
  "title": "JavaScript Foundations",
  "topic": "JavaScript",
  "encounters": [
    {
      "id": "coercion-gate",
      "title": "The Coercion Gate",
      "subtitle": "Values, coercion and defaults",
      "boss": false,
      "monster": {
        "name": "Loose Equal",
        "emoji": "👻",
        "taunt": "Every value equals every other value… right?"
      },
      "challenges": [
        {
          "id": "jsf-01",
          "difficulty": "easy",
          "xp": 10,
          "prompt": "What does Number(\"\") evaluate to?",
          "options": ["0", "NaN", "undefined", "\"0\""],
          "answer": 0,
          "explanation": "Number trims surrounding whitespace and converts an empty string to 0. Validate the original text before converting.",
          "lesson": "JavaScript Values and Types"
        },
        {
          "id": "jsf-02",
          "difficulty": "easy",
          "xp": 10,
          "prompt": "With `const junior = { salaryMin: 0 }`, what does `junior.salaryMin || \"TBD\"` return?",
          "options": ["\"TBD\"", "0", "null", "undefined"],
          "answer": 0,
          "explanation": "|| falls back on any falsy value, and 0 is falsy. The ?? operator falls back only on null or undefined, so it would keep 0.",
          "lesson": "JavaScript Values and Types"
        },
        {
          "id": "jsf-03",
          "difficulty": "medium",
          "xp": 15,
          "prompt": "Which comparison evaluates to true?",
          "options": ["null == undefined", "null == 0", "NaN === NaN", "\"\" == \"0\""],
          "answer": 0,
          "explanation": "Loose equality treats only null and undefined as equal to each other. null does not convert to 0, NaN is not equal to itself, and two strings compare without conversion.",
          "lesson": "JavaScript Values and Types"
        }
      ]
    },
    {
      "id": "closure-cavern",
      "title": "Closure Cavern",
      "subtitle": "Scope, captured bindings and private state",
      "boss": false,
      "monster": {
        "name": "The Captive Loop",
        "emoji": "🕷️",
        "taunt": "I remembered the variable. Not the value."
      },
      "challenges": [
        {
          "id": "jsf-04",
          "difficulty": "medium",
          "xp": 15,
          "prompt": "What does `a.map((f) => f())` return?",
          "code": "const a = [];\nfor (var i = 0; i < 3; i++) a.push(() => i);\na.map((f) => f());",
          "options": ["[3, 3, 3]", "[0, 1, 2]", "[0, 0, 0]", "[1, 2, 3]"],
          "answer": 0,
          "explanation": "var shares one binding across every iteration, so each callback reads the final value 3. Using let creates a fresh binding per iteration and gives [0, 1, 2].",
          "lesson": "JavaScript Scope and Closures"
        },
        {
          "id": "jsf-05",
          "difficulty": "medium",
          "xp": 15,
          "prompt": "What does `fmt(5)` return?",
          "code": "let currency = \"EUR\";\nconst fmt = (n) => `${n} ${currency}`;\ncurrency = \"USD\";\nfmt(5);",
          "options": ["\"5 USD\"", "\"5 EUR\"", "\"5 undefined\"", "TypeError"],
          "answer": 0,
          "explanation": "A closure captures the variable binding, not its value at creation. fmt reads currency when it runs, after the variable was reassigned.",
          "lesson": "JavaScript Scope and Closures"
        },
        {
          "id": "jsf-06",
          "difficulty": "medium",
          "xp": 15,
          "prompt": "In `makeCounter`, `let views = 0` is declared inside the function and only a `view()` method is returned. What does `view` capture?",
          "options": [
            "The views binding, private to that call's closure",
            "A frozen copy of the value 0",
            "The global views property",
            "The previous returned object's method"
          ],
          "answer": 0,
          "explanation": "The closure keeps the views variable alive and reachable only through the returned method. Each makeCounter call creates a fresh binding.",
          "lesson": "JavaScript Scope and Closures"
        }
      ]
    },
    {
      "id": "async-abyss",
      "title": "Async Abyss",
      "subtitle": "Tasks, microtasks and promise combinators",
      "boss": false,
      "monster": {
        "name": "The Event Loop",
        "emoji": "🐙",
        "taunt": "One task at a time. All microtasks before the next."
      },
      "challenges": [
        {
          "id": "jsf-07",
          "difficulty": "medium",
          "xp": 15,
          "prompt": "What order do the logs print in?",
          "code": "console.log(\"1 render list\");\nsetTimeout(() => console.log(\"5 timer\"), 0);\nPromise.resolve().then(() => console.log(\"3 microtask\"));\nqueueMicrotask(() => console.log(\"4 microtask\"));\nconsole.log(\"2 render footer\");",
          "options": ["1, 2, 3, 4, 5", "1, 2, 3, 5, 4", "1, 3, 2, 4, 5", "3, 4, 1, 2, 5"],
          "answer": 0,
          "explanation": "Sync code runs first (1, 2). Then the microtask queue drains in order (3, 4) before the browser moves to the next task, the timer (5).",
          "lesson": "JavaScript Event Loop"
        },
        {
          "id": "jsf-08",
          "difficulty": "medium",
          "xp": 15,
          "prompt": "What order do the logs print in?",
          "code": "async function loadJobs() {\n  console.log(\"A start\");\n  await Promise.resolve();\n  console.log(\"C after await\");\n}\nloadJobs();\nconsole.log(\"B caller continues\");",
          "options": ["A, B, C", "A, C, B", "B, A, C", "C, A, B"],
          "answer": 0,
          "explanation": "An async function runs synchronously until its first await. Everything after the await is scheduled as a microtask, so it runs after the caller's sync code.",
          "lesson": "JavaScript Event Loop"
        },
        {
          "id": "jsf-09",
          "difficulty": "hard",
          "xp": 25,
          "prompt": "One of three requests rejects. Which combinator rejects as soon as the first input rejects?",
          "options": ["Promise.all", "Promise.allSettled", "Promise.any", "Promise.race, which waits for every input"],
          "answer": 0,
          "explanation": "Promise.all rejects with the first rejection. Promise.allSettled waits for every input to settle, and Promise.any fulfills on the first success and rejects only if all reject.",
          "lesson": "JavaScript Promises and Async Await"
        }
      ]
    },
    {
      "id": "prototype-titan",
      "title": "The Prototype Titan",
      "subtitle": "typeof quirks and lookup along the prototype chain",
      "boss": true,
      "monster": {
        "name": "The Prototype Titan",
        "emoji": "👹",
        "taunt": "Walk my chain. Find what I inherit."
      },
      "challenges": [
        {
          "id": "jsf-10",
          "difficulty": "medium",
          "xp": 25,
          "prompt": "What does `typeof null` return?",
          "options": ["\"object\"", "\"null\"", "\"undefined\"", "\"boolean\""],
          "answer": 0,
          "explanation": "typeof null returning \"object\" is a historic bug kept for compatibility. null is a primitive; test for it with === null.",
          "lesson": "JavaScript Values and Types"
        },
        {
          "id": "jsf-11",
          "difficulty": "hard",
          "xp": 40,
          "prompt": "Which statement about prototypes and classes is correct?",
          "options": [
            "A property lookup walks the prototype chain until it finds the key or reaches null.",
            "A class method is copied onto every instance when it is constructed.",
            "Object.hasOwn returns true for inherited prototype methods.",
            "instanceof checks that the constructor function's name matches the class."
          ],
          "answer": 0,
          "explanation": "Instance methods are shared on the prototype and resolved by walking the chain. Object.hasOwn checks own properties only, and instanceof walks the chain looking for Constructor.prototype on it.",
          "lesson": "JavaScript Prototypes and Classes"
        }
      ]
    }
  ]
}
```

## Related

[[_JavaScript|JavaScript]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Game · 1 of 1
> [[_JavaScript|← JavaScript]] · [[index|All topics]]
