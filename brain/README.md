# Sixfold

Short, adaptive brain exercises across six skills: attention, brain speed, memory, people skills, intelligence and navigation. Plain HTML, CSS and JavaScript with no build step: open `index.html`, or serve the folder.

- `core.js`: exercise registry, saved progress, adaptive engine, sound, trial helpers
- `app.js`: the lesson path, screens, charts and the player
- `mascot.js`: Wrinkle the mascot and the small icons
- `ex/*.js`: one file per exercise
- `test/shell.js`: checks lessons, streaks, gems, saving and sync (`node test/shell.js 1/3` runs a third)
- `test/play.js`: plays every exercise in a real browser (`node test/play.js`, needs Playwright)

Progress is stored in `localStorage` (`sixfold.v1`). When the page runs as a claude.ai artifact with the `db` and `user` capabilities, it is also saved to the viewer's private area.

## Lessons and rewards

`program.js` holds 13 weeks of daily lessons: a title and a real-life tip for each of the 91 days. The program moves on by one lesson per day at most, and a missed day moves nothing. More lessons on the same day are bonus lessons. `stats.lessonPlan(day)` picks each day's five exercises. Each runs for a set playing time (`LESSON_MS` in `core.js`), so a lesson takes 5 to 10 minutes at any speed. After day 91 the program starts over; add weeks to the end of the list to extend it. `mind.js` holds two calm breaks (answering a harsh thought, three good things); what a person types there is never stored. The program has three stages (weeks 1, 5 and 10). Each adds stretch rounds: two levels above the player's, which never move the level. `CLIMB` stays fixed, so levels can be compared over time, and `stats.gains()` leaves out the first two sessions of an exercise. A chest opens after the fourth lesson of a week. Only sessions and events (`lesson`, `chest`, `freeze`) are stored. XP, gems, streaks, quests and badges are worked out from them in `Brain.game`, so two devices can merge without conflicts. Changing a reward value also changes past totals.

The focus setting gives each lesson two memory exercises and at least one awareness exercise (`FOCUS` in `core.js`). Exercises finished in a lesson are kept, so a lesson left halfway resumes. Each session stores the levels of its missed rounds (`miss`). When the fifth exercise is done the lesson is saved, and then `again` in `app.js` brings those rounds back until each is right.

## Check-ins

`checkin.js` holds a five-minute measurement at the start and after every 28 lesson days: delayed word memory, symbol matching, numbers backward, and questions about everyday slips. None of it is trained elsewhere, and it does not adapt. Keep it fixed: changing a part makes older results impossible to compare. The results are `check` events, shown under Progress.

## Calm mode, evenings, sound and touch

`Brain.calm()` is on by default: no answer time limits, a gentler difficulty target, softer misses and no streak to lose. An exercise with a time limit must drop it when `Brain.calm()` is true and say so in `measure`. `Brain.night()` covers the wind-down hours: warm, dim, silent, breathing first. `Brain.fx(name)` plays a sound with its vibration; add new effects to `FX` in `core.js`.

## Adding an exercise

Add `ex/<id>.js`, load it in `index.html` before `app.js`, and call `Brain.register`:

| Field | Meaning |
|---|---|
| `id`, `name`, `skill`, `blurb` | Identity. `skill` is an id from `Brain.SKILLS`. |
| `how` | Three or so short instruction lines. |
| `icon` | Inner SVG for a 48 by 48 stroked icon (no fill). |
| `trials` | Rounds in a standard session, aiming for about two minutes. |
| `keys`, `audio` | Optional: keyboard hint text; `true` if sound is needed. |
| `measure(level)` | What a level means in plain words, such as "Flash of 80 ms". |
| `trial(ctx)` | Async. Plays one round and returns `{correct, ms}`. |

`ctx.level` is a whole number from 1 to 20. Every wait must go through `ctx` (`sleep`, `flash`, `animate`, `choose`, `input`, or `wait` for anything else), because pausing works by aborting `ctx.signal`. The stage is emptied before each trial. `ctx.practice` is true for the two warm-up rounds, `ctx.index` counts rounds, and `ctx.memo` lasts for the session. Call `ctx.expect(elementOrKeyOrArray)` when the player may answer, so the test can play too; `ctx.choose` does this itself when given `correct`.
