# FitCheck

A zero-backend, science-based workout program maker and double-progression tracker. FitCheck turns weekly muscle-volume targets into an editable training split, then tracks every set locally in the browser.

Built with HTML, CSS and vanilla JavaScript. No build step, no package manager, no server, no account.

## Features

- **Guided setup** — experience level, 2–6 training days, equipment access, goal, optional priority muscle, and a Mifflin-St Jeor protein/calorie helper using bodyweight, height, age, sex and training frequency. Theme selection is saved with the program.
- **Split recommendations** — Full Body, Upper/Lower, PPL and hybrid splits, chosen from your schedule and experience with a short explanation.
- **Editable program** — sets, rep ranges, target RIR, rest timers, exercise swaps, additions and removals, plus day renaming.
- **Weekly volume audit** — primary sets count as 1, secondary stimulus as 0.5. Each muscle is plotted against its Low / Target / High hypertrophy range.
- **Session logging** — weight and reps per set, previous-session comparison, completion toggles, automatic rest timer and a floating timer dock.
- **Double progression** — when every working set reaches the top of its rep range, the next session suggests a load increase (+2.5 kg compound / +1.25 kg isolation by default).
- **Progress** — estimated 1RM personal records, weekly volume trace, full session history and JSON export/import.
- **Four themes** — Obsidian Telemetry, Chalk & Slate, Warm Sand and Cobalt Lab. Theme and kg/lbs preference persist locally.

## Run locally

Open `index.html` directly, or serve the folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy to GitHub Pages

1. Push the repository to GitHub.
2. In **Settings → Pages**, choose **Deploy from a branch**.
3. Select the branch and the repository root (`/`).
4. Save. The site is static and needs no configuration.

## Data and privacy

Everything is stored in `localStorage` under `fitcheck.state.v1`. There is no backend, analytics or network sync. Browser storage can be cleared at any time, so use **Progress → Export** to keep a JSON backup.

Weights are stored internally in kilograms; the interface converts to pounds when selected. Estimated 1RM uses the Epley formula.

## Project structure

```
index.html            App shell, header, icon sprite, modal/timer/toast roots
assets/styles.css     Theme tokens, layout and components
assets/data.js        Exercise library, muscle targets, split blueprints
assets/store.js       State schema, persistence, volume/progression math
assets/generator.js   Program generation and exercise selection
assets/ui-core.js     Shared UI primitives, modals, formatting, chrome
assets/views.js       Landing, dashboard, program and progress views
assets/wizard.js      Onboarding and new-program wizard
assets/modals.js      Settings and routine-editing dialogs
assets/session.js     Workout logging, progression and rest timer
assets/app.js         Bootstrap, routing and event delegation
```

The app authenticates nothing and stores nothing remotely. It is a training log, not medical advice.
