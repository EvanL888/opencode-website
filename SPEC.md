# Seedlings: specification

## Purpose

Seedlings is a one-page todo list for students, aged about 13 to 16 and up, who find
plain checklists boring. Every task is a seed. Moving a task forward grows it from a
seed to a sprout to a bloom, and all the plants appear together in a garden scene.
The aim is to make progress visible and a little fun.

## Users and scope

- **Audience:** students juggling homework, clubs and chores.
- **Platform:** any modern desktop or phone browser. No account, no install.
- **Out of scope:** user accounts, syncing between devices, notifications, sharing,
  recurring tasks, and any server-side storage.

## Features

1. **Plant a task.** A form takes a task name (required, up to 80 characters), an
   effort type and an optional harvest (due) date.
2. **Effort types.** Marigold (quick, about 5 minutes), Poppy (steady, about 30
   minutes) and Foxglove (deep, 2 hours or more). Each has its own flower color,
   shape and height.
3. **Three stages.** Each task is a seed (0), a sprout (1) or a bloom (2).
   The Water button moves it forward one stage. Watering a bloom sends it back to a
   seed.
4. **Garden scene.** One SVG plant per task, drawn from its stage and effort type,
   shown above the list.
5. **Field notes list.** Each task shows its plant, name, effort stamp, stage and due
   date. Tasks past their due date and not yet in bloom are marked "Overdue".
   Blooms sort to the bottom, and the rest sort by earliest due date.
6. **Filters.** All, Seeds, Sprouts and Blooms.
7. **Progress.** A summary sentence (for example "3 seeds, 1 sprout and 1 bloom in
   the ground.") and a progress bar. A sprout counts as half a plant and a bloom as a
   whole one. When every plant is in bloom, the summary says so.
8. **Remove and clear.** "Pull it up" removes one task. "Clear all blooms" removes
   every finished task.
9. **Theme.** A day/night switch changes the whole page, including the sun and moon.
10. **Saving.** Tasks, the theme and the streak are saved in the browser's
    `localStorage` only.
11. **Daily streak.** Moving a plant forward to sprout or bloom counts as watering the
    garden for that day. Watering on consecutive days raises the streak, the first
    watering after a missed day starts a new streak at 1, and the best streak is kept.
    Planting a task, or pressing "Back to seed", does not count. Streaks of 3, 7, 14
    and 30 days show a rank (Sprouting streak, Green thumb, Master gardener, Garden
    legend). The streak shows as a badge with a status sentence.
12. **Small animations.** Water drops fall on a plant when it is watered, a petal burst
    plays when it blooms, plants sway gently, the streak badge pops when it grows, and
    a butterfly (day) or firefly (night) appears for every two blooms, up to three.
    All of them are turned off when `prefers-reduced-motion` is set.

## Data model

Each task is stored as an object:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | number | Unique id (creation time in milliseconds) |
| `text` | string | Task name |
| `energy` | `"quick"`, `"steady"` or `"deep"` | Effort type |
| `due` | string | `YYYY-MM-DD`, or an empty string for no date |
| `stage` | 0, 1 or 2 | Seed, sprout or bloom |

Storage keys: `seedlings.tasks.v2` (the task array), `seedlings.theme` (`day` or
`night`) and `seedlings.streak` (`{last, count, best}`, where `last` is the local date,
`YYYY-MM-DD`, of the most recent watering).

## Technical requirements

- Files: `index.html`, `style.css` and `script.js` only.
- No dependencies, no CDN, no build step, no network requests.
- Plants are inline SVG. No emoji icons or stock images.
- Served locally over HTTP, for example `py -m http.server 8000 --bind 127.0.0.1`,
  and opened at <http://localhost:8000>.
- Use only `localStorage` for data. Handle storage being unavailable without errors.

## Accessibility and usability requirements

- Semantic HTML: header, main, sections, a form, and labelled controls.
- Every control works with the keyboard (`Tab`, `Shift+Tab`, `Space`, `Enter` and
  the arrow keys for the effort options) and shows a visible focus outline.
- Includes a "Skip to your tasks" link.
- Status messages (form feedback and the garden summary) are announced with
  `role="status"`.
- Layout works at about 375px wide and on wide desktop screens, with no sideways
  scrolling and readable text.
- Respects `prefers-reduced-motion` by turning off the growing animation.
- Text contrast is readable in both the day and night themes.

## Acceptance criteria

1. The site loads at `http://localhost:8000` from the README commands.
2. Adding a task with a name puts a seed in the garden and a row in the list.
   Adding with an empty name shows a message and adds nothing.
3. Pressing Water moves a task seed to sprout to bloom, and the garden, row, summary
   and progress bar all update. A third press returns it to a seed.
4. Each filter shows only tasks at that stage, and "All" shows every task.
5. A task with a past due date that is not in bloom shows "Overdue".
6. Reloading the page keeps the tasks and the theme.
7. "Pull it up" removes one task and "Clear all blooms" removes only blooms.
8. The whole flow works with the keyboard alone, with a visible focus outline.
9. At 375px wide the page has no horizontal scrolling.
10. There are no errors in the browser console.
11. Watering a plant on a new day raises the streak by one if yesterday was also a
    watering day, and otherwise sets it to 1. A second watering the same day changes
    nothing. A streak whose last watering was two or more days ago shows 0 and the
    best streak.
12. Planting a task and pressing "Back to seed" do not change the streak.
13. With reduced motion on, no drops, bursts, sway or butterflies appear.

## Repository contents

- `README.md`: purpose, prerequisites, run and stop commands.
- `SPEC.md`: this document.
- `AGENTS.md`: constraints given to the coding agent.
- `REFLECTION.md`: notes on working with the agent.
- `.gitignore`: excludes `.env`, `node_modules/` and `.DS_Store`.
- `evidence/site-localhost.png`: screenshot of the site served on localhost.
