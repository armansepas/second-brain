---
name: habit
description: Track habits and personal goals with a plan and regular check-ins. Use when the user wants to start, track, pause or reflect on a habit or routine ("track my workouts", "read 20 pages a day", "I stopped running").
---

# Habit

Follow the shared capture rules in `AGENTS.md`.

- **Folder:** `notes/Habits/` (no entry note; the **Habits** view on `Home` lists them). Create the folder on first use.
- **Template:** `templates/Habit.md`. **Name:** the habit itself (`Workout.md`, `Reading.md`).
- **Properties:**
  - `state`: active, paused or dropped.
  - `goal`: concrete, e.g. "3× per week". If I didn't give one, ask once.
  - `started`: a date.
  - `review_after`: **+1 month, used as the check-in date.**
- **Body:** why I'm doing it (my words), the plan (goal, when and where, trigger), and `Check-ins` as dated bullets.
- **Updates** ("did 2 workouts this week", "pausing running"): add a dated check-in bullet, and change `state` if needed.
- **Check-in** (from `maintain`, when `review_after` has passed): ask "still doing it? how's it going?" Record the answer as a bullet, then bump `review_after` +1 month.
- Don't lecture or add fitness advice unasked. If asked, put it in an `[!ai]` callout.
