Build a personal strength-training tracker as a Progressive Web App (PWA) for my iPhone: Hevy-style workout logging plus a Liftoff-style rank system. Single user only: no accounts, no backend, no social features, no leaderboards. Deploy it to GitHub Pages.

The file rank-standards.json is in this folder. It is the source of truth for all rank thresholds. Read it before you start.

## TECH
- Static PWA (React + Vite + TypeScript). All data stored on-device in IndexedDB.
- manifest.json + service worker so it installs via Safari "Add to Home Screen", launches full-screen with its own icon, and works fully offline.
- Mobile-first, dark theme, large tap targets, iPhone safe-area padding, no zoom on input focus.
- Move rank-standards.json into src/data/ and load it at startup.

## WORKOUT LOGGING (Hevy-style)
- Exercise library: seed every exercise in rank-standards.json (including aliases) plus other common lifts (incline bench, front squat, barbell row, dips, push-ups, chin-ups, leg press, hack squat, machine shoulder press, etc.). Each exercise has name, aliases, equipment, muscle group. User can add custom exercises.
- Start an empty workout or start from a saved routine.
- Per exercise: rows of sets with weight, reps, a completed checkbox, and set type (warm-up, working, drop, failure). Warm-up sets never count for PRs or ranks.
- "Previous" column showing last session's weight x reps for the same set number.
- Rest timer auto-starts when a set is ticked; adjustable per exercise; vibrate/sound when done while app is open.
- Workout notes, duration, total volume. Finish screen with summary, new PRs, and rank-ups.
- Reorder, add, remove exercises and sets mid-workout. Workout in progress survives closing the app.

## ROUTINES
- Create, edit, duplicate, delete, and reorder saved routines (e.g., Push/Pull/Legs).

## HISTORY & PROGRESS
- Workout history list and detail view; edit/delete past workouts (ranks and PRs recompute).
- Per-exercise page: best weight, best estimated 1RM, best set volume, rep PRs, chart of e1RM over time, current rank with progress bar.

## RANK SYSTEM
- Tiers (low to high): Iron, Bronze, Silver, Gold, Platinum, Emerald, Diamond, Master.
- Each tier has divisions I, II, III. III is the highest division in a tier; after III comes I of the next tier.
- rank-standards.json gives the minimum value for every division, per sex, per lift. All values must be editable in settings.
- Score for lifts with metric "e1rm_bodyweight_ratio" = best estimated 1RM / current bodyweight.
  - Estimate 1RM like Strength Level: Brzycki below 8 reps, Epley above 10 reps, linear blend for 8-10 reps.
  - Ignore sets over 10 reps and warm-up sets for ranking.
- Lifts with metric "max_reps" (pull-ups) rank by best clean rep count; a division is reached when reps >= threshold (thresholds can be fractional). Weighted pull-ups convert to equivalent reps.
- Respect each lift's "basis": per_dumbbell / per_arm / per_side / per_leg = one side's weight (never sum two); added_load = only the extra weight held; stack = pin weight; smith_total = weight as displayed/logged consistently.
- Match logged exercise names against "exercise" and "aliases".
- Progress bar to the next division with the weight (or reps) needed, e.g., "6 lb to Emerald II". Inside Master III, use masterCap as the end of the bar.
- Show a confidence badge on every rank from the "confidence" field. "Low" displays as "Provisional". Show the lift's "note" in an info popover.
- Always show the absolute PR next to the rank.
- Exercises not in the JSON: user can pick a parent lift + conversion ratio to inherit its thresholds; otherwise use Personal rank = % e1RM gain over baseline (best of first 3 sessions), mapped to the same 8 tiers: Iron 0%, Bronze 5%, Silver 10%, Gold 20%, Platinum 30%, Emerald 45%, Diamond 60%, Master 80%+ (editable). Show a "Personal" badge.
- Overall rank = average position (tier + division) of the main compound lifts only: bench press, squat, deadlift, overhead press (barbell or Smith versions count, whichever is logged), plus pull-ups.
- "Ranks" screen: every logged exercise with tier, division, progress bar, and badge; filterable by muscle group; overall rank at the top.
- Rank-up animation on the finish screen when a new division or tier is reached. Use original tier artwork/colours (no copied assets from other apps).

## SETTINGS
- lb/kg toggle (default lb), bodyweight with history (ranks use the most recent entry), sex (male/female), default rest time.
- Rank standards editor (view/edit thresholds, reset to defaults).
- Export all data to a JSON file and import it back (backup/restore). Remind me to back up if the last backup is older than 14 days.

## DELIVERABLES
- Working app deployed to GitHub Pages.
- README with: how to run locally, how to redeploy, and iPhone install steps (open link in Safari > Share > Add to Home Screen).
- Walk me through any GitHub setup steps I need to do myself.
