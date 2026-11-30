import { e1rm } from './oneRm';
import { RANK_MAX_REPS, type HistSession, type RankResult } from './ranks';
import type { Unit } from './types';
import { fromDisplay, toDisplay } from './units';

/** A concrete set: weight (kg) × reps. */
export interface SetTarget {
  weight: number;
  reps: number;
}

export interface RankTargets {
  /** e.g. "Platinum I" or "Master cap" */
  next: string;
  /** Rep-based ranks (pull-ups, bodyweight personal): just do this many clean reps */
  reps?: number;
  /** At the weight you used last time: how many reps you need (null if > RANK_MAX_REPS) */
  atLast?: { weight: number; reps: number | null };
  /** Alternatives at common rep counts, weight rounded up to loadable increments */
  options: SetTarget[];
}

/** Loadable step in the display unit: plates/dumbbells/stacks. */
export function stepFor(displayWeight: number, unit: Unit): number {
  if (unit === 'lb') return displayWeight < 30 ? 2.5 : 5;
  return displayWeight < 15 ? 1 : 2.5;
}

/** Lightest loadable weight (kg) that hits targetKg e1RM at `reps`. Rounded UP so doing it is enough. */
export function weightFor(targetKg: number, reps: number, unit: Unit): number {
  const raw = toDisplay(targetKg / e1rm(1, reps), unit);
  const step = stepFor(raw, unit);
  let v = Math.ceil(raw / step - 1e-9) * step;
  // guard against conversion rounding
  while (e1rm(fromDisplay(v, unit), reps) < targetKg - 1e-6) v += step;
  return fromDisplay(v, unit);
}

/** Fewest reps at weightKg that reach targetKg e1RM, or null if more than RANK_MAX_REPS would be needed. */
export function repsFor(weightKg: number, targetKg: number): number | null {
  if (!(weightKg > 0)) return null;
  for (let r = 1; r <= RANK_MAX_REPS; r++) if (e1rm(weightKg, r) >= targetKg - 1e-6) return r;
  return null;
}

/** Heaviest working set (≤ RANK_MAX_REPS reps) from the most recent session. */
export function lastTopSet(sessions: HistSession[]): SetTarget | null {
  for (let i = sessions.length - 1; i >= 0; i--) {
    let best: SetTarget | null = null;
    for (const s of sessions[i].sets) {
      const w = s.weight ?? 0;
      const r = s.reps ?? 0;
      if (s.type === 'warmup' || w <= 0 || r <= 0 || r > RANK_MAX_REPS) continue;
      if (!best || w > best.weight || (w === best.weight && r > best.reps)) best = { weight: w, reps: r };
    }
    if (best) return best;
  }
  return null;
}

const REP_CHOICES = [1, 3, 5, 6, 8, 10, 12, 15];

export function rankTargets(r: RankResult, sessions: HistSession[], unit: Unit, count = 3): RankTargets | null {
  if (!r.nextLabel || r.needsBodyweight || r.needsLowReps) return null;
  if (r.targetReps != null) return { next: r.nextLabel, reps: r.targetReps, options: [] };
  const T = r.targetE1rm;
  if (T == null) return null;

  const last = lastTopSet(sessions);
  const around = last?.reps ?? 5;
  const repsList = [...REP_CHOICES]
    .sort((a, b) => Math.abs(a - around) - Math.abs(b - around) || a - b)
    .slice(0, count)
    .sort((a, b) => a - b);
  const options = repsList.map((reps) => ({ reps, weight: weightFor(T, reps, unit) }));
  return {
    next: r.nextLabel,
    atLast: last ? { weight: last.weight, reps: repsFor(last.weight, T) } : undefined,
    options,
  };
}

/** Full table for the exercise page: weight needed at each common rep count. */
export function rankTargetTable(r: RankResult, unit: Unit): SetTarget[] {
  if (r.targetE1rm == null) return [];
  return REP_CHOICES.map((reps) => ({ reps, weight: weightFor(r.targetE1rm!, reps, unit) }));
}
