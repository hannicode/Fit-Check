# FitCheck

A local-first progressive overload gym tracker and hypertrophy logbook — build a weekly program, log every set, and track volume, PRs, and e1RM without an account.

[![Live Demo](https://img.shields.io/badge/Live_Demo-FitCheck-234f70?style=flat-square&logo=githubpages&logoColor=white)](https://hannicode.github.io/Fit-Check/)

## Preview

![FitCheck Dashboard](./screenshots/dashboard.png)

<!-- Add more screenshots to /screenshots and reference them here. -->

## Key Features

- **Smart Program Builder & Macro Calculator** — Guided 4-step setup (level, schedule, focus, theme) generates an editable training split. Includes an optional Mifflin-St Jeor daily calorie and protein target helper.
- **Progressive Overload Logbook** — Pre-fills each set from your previous session's loads and target RIR, shows last session's weight × reps @ RIR in a PREVIOUS column, detects Epley e1RM personal records, and auto-saves in-progress workout drafts.
- **Anatomical Sub-Muscle Volume Telemetry** — Tracks weekly working sets across parent muscle groups and specific anatomical heads (Upper Chest, Lats, Upper Back, Side/Rear Delts, and more), with custom exercise creation and superset linking.
- **Deload Mode & Progress Analytics** — One-click Deload Week (≈30% fewer sets / ≈10% lighter loads), e1RM progress charts, 8-week volume tracking, and weekly bodyweight check-ins.
- **Local-First & Offline PWA** — 100% browser-based localStorage with JSON backup/restore, Obsidian dark and Chalk light themes (plus Warm Sand and Cobalt Lab), kg/lbs switching, and offline Service Worker support.

## Tech Stack & Local Setup

- **Frontend:** Vanilla HTML5, CSS3, JavaScript — no framework, build step, or package manager
- **Charts:** Inline SVG
- **PWA:** Web app manifest + Service Worker offline cache
- **Storage:** `localStorage` with JSON export/import

1. Clone the repository:

   ```bash
   git clone https://github.com/hannicode/Fit-Check.git
   cd Fit-Check
   ```

2. Open `index.html` in your browser. For full PWA and offline support, serve the folder instead:

   ```bash
   python -m http.server 8000
   ```

   Then visit `http://localhost:8000`.

## Data & Privacy

Everything is stored in `localStorage` under `fitcheck.state.v1`; no data is sent to a server. Use **Progress → Backup & restore** to export a JSON backup before clearing browser storage.
