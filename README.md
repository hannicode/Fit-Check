# FitCheck

A zero-backend, science-based workout program maker and double-progression tracker. FitCheck turns weekly muscle-volume targets into an editable training split, then tracks every set locally in the browser.

Built with HTML, CSS and vanilla JavaScript. No build step, no package manager, no server, no account.

## Features

- **Guided setup** — experience level, 2–6 training days, equipment access, goal, optional priority muscle, and a Mifflin-St Jeor protein/calorie helper using bodyweight, height, age, sex and training frequency. Theme selection is saved with the program.
- **Split recommendations** — Full Body, Upper/Lower, PPL and hybrid splits, chosen from your schedule and experience with a short explanation.
- **Editable program** — sets, rep ranges, target RIR, rest prescriptions, exercise swaps, additions and removals, plus day renaming.
- **Anatomical targeting** — every movement is tagged with a parent muscle and a primary sub-muscle target (Upper Chest, Lats, Side Delt, Triceps Long Head, and so on). The Add/Swap picker shows the target on each row, reveals sub-muscle filter chips for the active muscle group, and ranks exact-target matches first when swapping.
- **Custom exercises** — build your own movement from the Add/Swap modal with a name, parent group, primary target, optional secondary targets, equipment and mechanics. Custom movements join the pickers, generator, program and weekly stimulus math, and can be edited or deleted in place.
- **Weekly volume audit** — primary sets count as 1, secondary stimulus as 0.5. Each muscle is plotted against its Low / Target / High hypertrophy range. Expand any muscle row to see its sub-muscle set breakdown; sub-muscles with zero weekly sets are flagged in red.
- **Session logging** — weight, reps and RIR per set, a PREVIOUS column that shows your last logged performance, pre-filled weights, completion toggles and live PR badges. Tap any set number to mark it as a warm-up; warm-ups never count toward working volume, PRs or progression.
- **Auto-saved workout draft** — every in-progress weight, rep, RIR, warm-up toggle and exercise cue is mirrored into the `activeWorkoutDraft` localStorage key as you type. Refreshing, closing the browser or reopening that workout day restores the exact sets automatically; the draft is cleared when you complete and save or discard the session.
- **Copy set above & Enter flow** — Set 2, Set 3 and later rows have a subtle ↓ button that duplicates weight, reps and RIR from the set directly above. Pressing Enter in Weight, Reps or RIR advances focus to the next field and into the next set.
- **Supersets** — link any two adjacent exercises from the program editor or the live workout. Linked movements sit inside a vertical accent bracket labeled SUPERSET; the session view adds an optional **Next set** control that jumps to the next unfinished set across the pair so you can alternate back-to-back.
- **Deload week** — a subtle dashboard toggle that trims recommended working sets by about 30% (never below two) and suggests about 10% lighter loads in the active workout. After five or more consecutive logged training weeks the dashboard surfaces a quiet deload cue. Your program baseline is never overwritten, and turning deload off restores it.
- **Installable offline app** — a web app manifest, standalone display mode and a lightweight service worker cache the shell, styles, scripts and icon. Add FitCheck to your home screen or desktop and keep logging with no network connection.
- **Persistent exercise cues** — a per-exercise note at the top of every session card (seat setup, pin height, tempo) saves automatically and follows the lift into future sessions.
- **Plate calculator** — a small per-set popover on barbell movements shows the exact plates needed per side in your current units.
- **Double progression** — when every working set reaches the top of its rep range at or above the target RIR, the next session shows an increase-weight cue (+2.5 kg compound / +1.25 kg isolation by default).
- **Complete & save** — timestamped session snapshots with total working sets, total volume and new PRs, stored in the local workout history. The completion summary includes a one-click **Copy Summary** button that copies a plain-text recap for sharing. Escape closes any open dialog, and numeric fields ignore negative or invalid input.
- **Logbook** — a focused training diary. Search or filter the chronological archive by workout day or exercise, expand any entry to inspect every set, see per-exercise PRs, or delete an accidental log. Weekly bodyweight check-ins with a trend line sit alongside it in the sidebar.
- **Bodyweight check-ins** — log a weekly bodyweight entry and watch the trend line update; entries can be deleted individually.
- **Weekly completed volume** — a collapsible dashboard strip tallies this week's finished working sets per muscle group, using the same primary-1 / secondary-0.5 weighting as the program audit.
- **Progress** — all performance analytics in one place: estimated 1RM and top working weight per lift, the 8-week volume trace, and filterable personal records showing both heaviest set and best e1RM. JSON backup and restore live at the bottom.
- **Sample history** — a subtle **Load Sample History** button in Progress → Backup & Restore (and in the empty Logbook) fills in four weeks of realistic progressive-overload sessions plus weekly bodyweight check-ins so you can explore e1RM charts, PR badges and weekly volume bars right away.
- **Four themes** — Obsidian Telemetry, Chalk & Slate, Warm Sand and Cobalt Lab. Theme and kg/lbs preference persist locally.
- **Mobile workout mode** — under 768px the header collapses to a 56px bar, navigation moves to a fixed bottom dock with safe-area padding, summary cards stack 2×2, every grid becomes one column, set inputs use 16px decimal keypads, and the finish bar sticks above the dock for one-handed logging.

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

Everything is stored in `localStorage` under `fitcheck.state.v1`: program, custom exercises, session history, exercise cues, bodyweight check-ins and settings. The active workout also mirrors its in-progress sets and cues to the companion `activeWorkoutDraft` key for automatic recovery until the session is saved or discarded. There is no backend, analytics or network sync. Browser storage can be cleared at any time, so use **Progress → Backup & restore** to keep a JSON backup.

Weights are stored internally in kilograms; the interface converts to pounds when selected. Estimated 1RM uses the Epley formula.

## Project structure

```
index.html            App shell, header, icon sprite, manifest and service-worker registration
manifest.json         Installable PWA metadata
sw.js                 Offline asset cache and navigation fallback
assets/icon.svg       Scalable source icon
assets/icon-*.png     Raster 180/192/512 icons for iOS and install prompts
assets/styles.css     Theme tokens, layout and components
assets/data.js        Exercise library, muscle targets, split blueprints
assets/store.js       State schema, persistence, volume/progression math
assets/generator.js   Program generation and exercise selection
assets/ui-core.js     Shared UI primitives, modals, formatting, chrome
assets/views.js       Landing, dashboard, program, logbook and progress views
assets/wizard.js      Onboarding and new-program wizard
assets/modals.js      Settings and routine-editing dialogs
assets/session.js     Workout logging, carryover, PR detection and save flow
assets/app.js         Bootstrap, routing and event delegation
```

The app authenticates nothing and stores nothing remotely. It is a training log, not medical advice.
