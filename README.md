# Liftrank: personal strength tracker (PWA)

A single-user workout logger with a tiered rank system, built for iPhone as an installable Progressive Web App.
No accounts, no backend. All data stays on your phone (IndexedDB) and the app works fully offline.

- **Logging:** routines, sets (warm-up / working / drop / failure), a "previous" column, a rest timer, notes, volume and duration, plus PRs and rank-ups when you finish.
- **Ranks:** Iron → Bronze → Silver → Gold → Platinum → Emerald → Diamond → Master, each with divisions I–III, read from `src/data/rank-standards.json`.
- **Backup:** export and import a JSON file from Settings. The app reminds you after 14 days without a backup.

## Run locally

Requires [Node.js](https://nodejs.org) 20 or newer.

```powershell
npm install
npm run dev
```

Open the printed URL (http://localhost:5173). To test on your iPhone over Wi-Fi, run `npm run dev -- --host` and open the "Network" URL in Safari. The service worker and offline mode only run in a production build:

```powershell
npm run build
npm run preview
```

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Runs the rank and 1RM math tests (Vitest) |
| `npm run icons` | Regenerates the PNG app icons in `public/` |

## Deploy / redeploy to GitHub Pages

Deployment is automatic: every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to GitHub Pages.

To redeploy after changes:

```powershell
git add -A
git commit -m "Describe your change"
git push
```

Then watch the **Actions** tab on GitHub. A deploy takes about one minute. Your installed app picks up the new version the next time you open it (sometimes it takes a second open).

### One-time GitHub setup

1. Create a GitHub account if you don't have one.
2. Create a new repository at https://github.com/new (for example `gym-tracker`). It can be public or private, but free accounts need a **public** repository to use Pages. Don't add a README, .gitignore or license.
3. In this folder, connect and push (replace `YOUR-USERNAME`):
   ```powershell
   git remote add origin https://github.com/YOUR-USERNAME/gym-tracker.git
   git push -u origin main
   ```
   A browser window opens the first time so you can sign in to GitHub.
4. On GitHub, open the repository's **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions**.
5. Open the **Actions** tab. If the first run failed because Pages wasn't enabled yet, click it and choose **Re-run all jobs**.
6. Your app is live at `https://YOUR-USERNAME.github.io/gym-tracker/`.

## Install on iPhone

1. Open the GitHub Pages link in **Safari** (other browsers can't install web apps on iOS).
2. Tap the **Share** button (the square with an up arrow).
3. Scroll down and tap **Add to Home Screen**, then **Add**.
4. Launch it from the home screen icon. It runs full-screen and works offline once it has loaded once.

> **Back up regularly.** Your data lives only in this app on this phone. If you delete the home-screen app, or iOS clears website data, your data is gone. Use **Settings → Export backup** and choose **Save to Files**. To restore, use **Import backup**.

## How ranks work

- **Score:** for `e1rm_bodyweight_ratio` lifts, the score is best estimated 1RM ÷ your latest bodyweight. The 1RM estimate follows Strength Level: Brzycki below 8 reps, Epley above 10, and a linear blend for 8–10 reps. Sets of up to 15 reps count toward rank; warm-up sets and sets over 15 reps never do. A lift with only 16+ rep sets shows as **Unranked** with the reason. To change the limit, edit `RANK_MAX_REPS` in `src/lib/ranks.ts`.
- **Pull-ups (`max_reps`):** ranked by best rep count. For weighted reps, log only the added weight; the app converts the set to equivalent bodyweight reps (inverse Epley on bodyweight + added load).
- **Basis:** log weights the way each lift's `basis` says. The app shows a hint under each exercise, for example one dumbbell's weight for `per_dumbbell`, or only the added load for `added_load`. Values are never doubled.
- **Divisions:** a division is reached when your score is at least its threshold. The progress bar shows how far you are to the next division. Inside Master III, the bar ends at `masterCap`.
- **Confidence badge:** comes from the lift's `confidence` field, chosen per sex. "Low" shows as **Provisional**. The ⓘ button shows the lift's `note`.
- **Other exercises:** set a parent lift and conversion ratio on the exercise's page. Otherwise the exercise gets a **Personal** rank: your % e1RM gain over a baseline (your best from the first 3 sessions). The tier thresholds for this are editable in Settings.
- **Overall rank:** the average position of bench press, squat, deadlift, overhead press (Smith versions count; best variant wins) and pull-ups. Smith Machine Overhead Press defaults to parent Overhead Press × 1.0, and you can change that on its page.
- **Editing standards:** Settings → Edit rank standards lets you change any threshold or master cap, or reset everything to the defaults from the JSON file.

## Project layout

```
src/
  data/rank-standards.json   source of truth for thresholds
  data/exercises.ts          seeded exercise library
  lib/ranks.ts, oneRm.ts     rank engine (unit-tested in ranks.test.ts)
  lib/stats.ts               history, PRs, rank-ups
  lib/store.ts, db.ts        app state + IndexedDB persistence
  screens/, components/      UI
```
