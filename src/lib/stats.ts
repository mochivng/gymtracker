import { e1rm } from './oneRm';
import { isPlaced, rankExercise, type HistSession, type RankContext, type RankResult } from './ranks';
import type { BodyweightEntry, Exercise, Workout } from './types';

/** Completed sets of finished workouts, grouped per exercise, oldest first. */
export function buildHistory(workouts: Workout[], opts: { excludeId?: string; before?: number } = {}) {
  const map = new Map<string, HistSession[]>();
  const ws = workouts
    .filter((w) => w.id !== opts.excludeId && (opts.before == null || w.startedAt < opts.before))
    .sort((a, b) => a.startedAt - b.startedAt);
  for (const w of ws) {
    for (const we of w.exercises) {
      const sets = we.sets.filter((s) => s.done && (s.reps ?? 0) > 0);
      if (!sets.length) continue;
      const arr = map.get(we.exerciseId) ?? [];
      // merge if the same exercise appears twice in one workout
      const last = arr[arr.length - 1];
      if (last && last.workoutId === w.id) last.sets.push(...sets);
      else arr.push({ date: w.startedAt, workoutId: w.id, sets: sets.map((s) => ({ type: s.type, weight: s.weight, reps: s.reps })) });
      map.set(we.exerciseId, arr);
    }
  }
  return map;
}

export interface ExerciseStats {
  /** Heaviest working set (most reps at that weight). */
  bestSet: { weight: number; reps: number };
  /** The set with the highest estimated strength (weight × reps combination) */
  bestE1rmSet: { weight: number; reps: number };
  bestWeight: number;
  bestE1rm: number;
  bestVolume: number;
  maxReps: number;
  repPRs: Record<number, number>; // reps -> best weight (kg)
  series: { date: number; e1rm: number; reps: number }[];
  sessions: number;
}

export function exerciseStats(sessions: HistSession[]): ExerciseStats {
  const st: ExerciseStats = { bestSet: { weight: 0, reps: 0 }, bestE1rmSet: { weight: 0, reps: 0 }, bestWeight: 0, bestE1rm: 0, bestVolume: 0, maxReps: 0, repPRs: {}, series: [], sessions: sessions.length };
  for (const se of sessions) {
    let sessBest = 0;
    let sessReps = 0;
    for (const s of se.sets) {
      if (s.type === 'warmup') continue;
      const w = s.weight ?? 0;
      const r = s.reps ?? 0;
      if (r <= 0) continue;
      st.maxReps = Math.max(st.maxReps, r);
      sessReps = Math.max(sessReps, r);
      if (w > 0) {
        if (w > st.bestSet.weight || (w === st.bestSet.weight && r > st.bestSet.reps)) st.bestSet = { weight: w, reps: r };
        st.bestWeight = Math.max(st.bestWeight, w);
        const e = e1rm(w, r);
        if (e > st.bestE1rm) st.bestE1rmSet = { weight: w, reps: r };
        st.bestE1rm = Math.max(st.bestE1rm, e);
        sessBest = Math.max(sessBest, e);
        st.bestVolume = Math.max(st.bestVolume, w * r);
        st.repPRs[r] = Math.max(st.repPRs[r] ?? 0, w);
      }
    }
    st.series.push({ date: se.date, e1rm: sessBest, reps: sessReps });
  }
  return st;
}

export function workoutVolume(w: Workout): number {
  let v = 0;
  for (const we of w.exercises) for (const s of we.sets) if (s.done) v += (s.weight ?? 0) * (s.reps ?? 0);
  return v;
}
export const doneSetCount = (w: Workout) => w.exercises.reduce((n, we) => n + we.sets.filter((s) => s.done).length, 0);

export function latestBodyweight(entries: BodyweightEntry[]): number | null {
  if (!entries.length) return null;
  return [...entries].sort((a, b) => b.date - a.date)[0].kg;
}

export interface PR {
  exerciseId: string;
  kind: 'weight' | 'e1rm' | 'volume' | 'reps';
  value: number;
  reps?: number;
}

/** PRs set in `w` relative to all workouts before it (warm-ups never count). */
export function workoutPRs(w: Workout, all: Workout[]): PR[] {
  const prior = buildHistory(all, { excludeId: w.id, before: w.startedAt });
  const mine = buildHistory([w]);
  const out: PR[] = [];
  for (const [exId, sessions] of mine) {
    const before = prior.get(exId);
    if (!before?.length) continue; // first time: baseline, not a PR
    const a = exerciseStats(before);
    const b = exerciseStats(sessions);
    if (b.bestWeight > a.bestWeight + 1e-6) out.push({ exerciseId: exId, kind: 'weight', value: b.bestWeight });
    if (b.bestE1rm > a.bestE1rm + 1e-6) out.push({ exerciseId: exId, kind: 'e1rm', value: b.bestE1rmSet.weight, reps: b.bestE1rmSet.reps });
    if (b.bestVolume > a.bestVolume + 1e-6) out.push({ exerciseId: exId, kind: 'volume', value: b.bestVolume });
    if (a.bestWeight === 0 && b.maxReps > a.maxReps) out.push({ exerciseId: exId, kind: 'reps', value: b.maxReps });
  }
  return out;
}

export function rankAll(exercises: Exercise[], history: Map<string, HistSession[]>, ctx: RankContext) {
  const out: { ex: Exercise; rank: RankResult | null }[] = [];
  for (const ex of exercises) {
    const h = history.get(ex.id);
    if (!h?.length) continue;
    out.push({ ex, rank: rankExercise(ex, h, ctx) });
  }
  return out;
}

export interface RankUp {
  exerciseId: string;
  from: number | null;
  to: number;
}

export function workoutRankUps(w: Workout, all: Workout[], exercises: Exercise[], ctx: RankContext): RankUp[] {
  const prior = buildHistory(all, { excludeId: w.id, before: w.startedAt });
  const withW = buildHistory([...all.filter((x) => x.id !== w.id && x.startedAt < w.startedAt), w]);
  const ids = new Set(w.exercises.map((e) => e.exerciseId));
  const ups: RankUp[] = [];
  for (const ex of exercises) {
    if (!ids.has(ex.id)) continue;
    const a = prior.get(ex.id)?.length ? rankExercise(ex, prior.get(ex.id)!, ctx) : null;
    const b = withW.get(ex.id)?.length ? rankExercise(ex, withW.get(ex.id)!, ctx) : null;
    if (!isPlaced(b)) continue;
    if (!isPlaced(a)) {
      if (b.kind !== 'personal') ups.push({ exerciseId: ex.id, from: null, to: b.pos });
    } else if (b.pos > a.pos) ups.push({ exerciseId: ex.id, from: a.pos, to: b.pos });
  }
  return ups;
}
