# Sixfold

Short, adaptive brain exercises across six skills: attention, brain speed, memory, people skills, intelligence and navigation. Plain HTML, CSS and JavaScript with no build step: open `index.html`, or serve the folder.

- `core.js`: exercise registry, saved progress, adaptive engine, sound, trial helpers
- `app.js`: the lesson path, screens, charts and the player
- `mascot.js`: Wrinkle the mascot and the small icons
- `ex/*.js`: one file per exercise
- `test/shell.js`: checks lessons, streaks, gems, saving and sync
- `test/play.js`: plays every exercise in a real browser (`node test/play.js`, needs Playwright)

Progress is stored in `localStorage` (`sixfold.v1`). When the page runs as a claude.ai artifact with the `db` and `user` capabilities, it is also saved to the viewer's private area.

## Lessons and rewards

A lesson is three exercises, a few rounds each, from the skills trained longest ago (`stats.plan`). Five lessons make a unit, with a chest after the third. Only sessions and events (`lesson`, `chest`, `freeze`) are stored. XP, gems, streaks, quests and badges are worked out from them in `Brain.game`, so two devices can merge without conflicts. Changing a reward value also changes past totals.

The focus setting gives each lesson one memory and one awareness exercise (`FOCUS` in `core.js`). Exercises finished in a lesson are kept, so a lesson left halfway resumes.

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
