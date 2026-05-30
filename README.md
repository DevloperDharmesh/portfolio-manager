# Trading Finance Manager (Frontend-only)

A lightweight, professional frontend Trading Finance Manager built with HTML, CSS and Vanilla JavaScript. The app stores trades in the browser's LocalStorage and provides ledger management, performance analytics (Chart.js), exports (CSV/XLSX), and advanced trading tools (risk/reward, position sizing, brokerage comparison, trade journal, watchlist) — all without a backend.

---

**Table of Contents**

- Project overview
- Features
- Folder structure
- Technologies used
- Installation
- VS Code setup
- Live Server setup
- Deployment guide
- Future improvements
- Screenshots

---

## Project overview

This project is a single-page, frontend-only dashboard for tracking trading activity and analyzing performance. It is intended for traders, hobbyists, and learners who want a private, local tool to record trades, analyze P&L, and export reports. Data is persisted locally in the browser using `LocalStorage`.

Key design goals:
- No backend or cloud required — all data remains on your machine
- Modular, readable JavaScript (ES Modules)
- Responsive dashboard layout for desktop and mobile
- Lightweight dependencies for charts and exports

> Note: Because the app uses ES modules, the files must be served over HTTP (not opened via `file://`). See "Live Server setup" below.

---

## Features

- Trade ledger: add, edit, delete trades
- Live metrics and preview while creating trades
- Search, sort and advanced filters (date range, symbol, value, type)
- Analytics: time-series P/L (daily/weekly/monthly), pie charts, segment performance
- Export: CSV and XLSX (via `xlsx.full.min.js`), printable report with chart images
- Advanced tools: Risk/Reward, Position Size, Brokerage Comparison, Trade Journal, Watchlist
- Theme toggle (light/dark) with persistence
- Mobile-responsive layout and printable reports

---

## Folder structure

Top-level project layout (root of this workspace):

```
portfolio-manager/
├─ index.html
├─ style.css
├─ script.js
├─ README.md
└─ modules/
   ├─ riskReward.js
   ├─ positionSize.js
   ├─ brokerageCompare.js
   ├─ journal.js
   └─ watchlist.js
```

Files of interest:
- `index.html` — main UI and elements (ES module loader)
- `style.css` — theme and responsive styling
- `script.js` — application logic, charts, exports, LocalStorage I/O
- `modules/*` — small utility modules used by `script.js`

---

## Technologies used

- HTML5 & CSS3
- Vanilla JavaScript (ES Modules)
- Chart.js (charts)
- SheetJS / XLSX (Excel export)
- LocalStorage (client-side persistence)

No Node.js or server-side runtime is required to run this project locally.

---

## Installation

1. Clone the repository (replace with your repo URL):

```bash
git clone https://github.com/your-username/portfolio-manager.git
cd portfolio-manager
```

2. Serve the files over HTTP (see Live Server options below). A minimal option using Python's built-in server:

```bash
# Python 3 (works everywhere)
python -m http.server 8000
```

Open your browser at `http://localhost:8000/` and the app should load. Using `file://` will block ES module imports and some features.

---

## VS Code setup (recommended)

Install these extensions for a better development experience:

- Live Server (ritwickdey.liveserver) — quick static server
- Prettier — code formatting
- ESLint — linting JS (optional for plain JS)
- EditorConfig — consistent editor settings

Recommended settings (add to your workspace settings):

```json
{
  "editor.formatOnSave": true,
  "files.trimTrailingWhitespace": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode"
}
```

---

## Live Server setup

There are multiple ways to run a static server locally.

Option A — Live Server extension (VS Code):
1. Open the project in VS Code.
2. Install the "Live Server" extension.
3. Right-click `index.html` and choose "Open with Live Server".
4. The browser opens a local URL (e.g. `http://127.0.0.1:5500/`).

Option B — Python simple server (cross-platform):

```bash
python -m http.server 8000
# Open http://localhost:8000/
```

Option C — `serve` (npm utility):

```bash
npx serve -s .
# or (install globally)
# npm i -g serve
# serve -s .
```

---

## Deployment guide

Since this is a static frontend app, it can be hosted on any static hosting service (GitHub Pages, Netlify, Vercel, Surge, S3, etc.). Below is a simple GitHub Pages method.

1. Push your repository to GitHub.
2. In the GitHub repository settings, open "Pages".
3. Choose the branch to publish (typically `main` or `master`) and the `/ (root)` folder.
4. Save — GitHub will publish the site at `https://<your-username>.github.io/<repo-name>/`.

If you use Netlify or Vercel, simply connect the repository and deploy (no build step required).

Important: Ensure the hosting serves static files over HTTP(S) — ES Modules require a proper Content-Type and HTTP serving.

---

## Future improvements

Ideas and enhancements to consider:

- Persist data to an encrypted file or export/import backup feature
- Add unit/integration tests for the calculation engine
- Theme-aware chart color palettes and better printing styles
- Improve Excel export with number formats and column widths
- Support CSV/XLSX import to bulk-add trades
- Add authentication and optional cloud sync (end-to-end encrypted)
- Accessibility improvements (ARIA attributes and keyboard navigation)

---

## Screenshots

Add screenshots to the `screenshots/` folder and update the paths below.

- Screenshot: Dashboard overview
  - `screenshots/dashboard-overview.png`
- Screenshot: Ledger and filters
  - `screenshots/ledger.png`
- Screenshot: Analytics and charts
  - `screenshots/charts.png`

You can embed them in this README later using Markdown image tags:

```md
![Dashboard](screenshots/dashboard-overview.png)
```

---

## Notes & troubleshooting

- If charts do not render, ensure `Chart.js` is loaded in `index.html` and you are serving the files over HTTP.
- If exports fail, confirm `xlsx.full.min.js` is included and not blocked by an extension.
- If LocalStorage appears empty after a refresh, verify you are on the same origin and not using private/incognito mode that clears storage.

---

If you want, I can:

- Add a small set of demo trades for quick testing,
- Create a `screenshots/` folder and add placeholder images,
- Or create a small `README-DEV.md` with development notes and debugging tips.

Pick one and I will add it next.
