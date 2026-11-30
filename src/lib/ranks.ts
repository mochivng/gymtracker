import { e1rm, weightedRepsEquivalent } from './oneRm';
import { isCompound } from '../data/exercises';
import { DEFAULT_GROUP_WEIGHTS, type Exercise, type GroupWeights, type LiftStandard, type MuscleGroup, type Sex, type SetType, type StandardsFile } from './types';

export const TIERS = ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Emerald', 'Diamond', 'Master'] as const;
export const DIVS = ['I', 'II', 'III'] as const;
export const MAX_POS = TIERS.length * DIVS.length - 1; // 23 = Master III

export const tierOf = (pos: number) => TIERS[Math.floor(pos / 3)];
export const divOf = (pos: number) => DIVS[pos % 3];
export const posLabel = (pos: number) => `${tierOf(pos)} ${divOf(pos)}`;

export type Confidence = 'High' | 'Medium' | 'Low';

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Parses "High", or "High(M)/Low(F)". */
export function confidenceFor(lift: LiftStandard, sex: Sex): Confidence {
  const c = lift.confidence.trim();
  const m = c.match(/^(\w+)\s*\(M\)\s*\/\s*(\w+)\s*\(F\)$/i);
  const raw = m ? (sex === 'male' ? m[1] : m[2]) : c;
  const v = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  return v === 'High' || v === 'Medium' ? v : 'Low';
}
export const confidenceLabel = (c: Confidence) => (c === 'Low' ? 'Provisional' : c);

export function thresholdsFor(lift: LiftStandard, sex: Sex): number[] {
  const t = lift[sex];
  const out: number[] = [];
  for (const tier of TIERS) for (const d of DIVS) out.push(Number(t[tier]?.[d] ?? 0));
  return out;
}

export function findLift(std: StandardsFile, names: string[]): LiftStandard | undefined {
  const keys = new Set(names.map(norm));
  return std.lifts.find((l) => keys.has(norm(l.exercise)) || l.aliases.some((a) => keys.has(norm(a))));
}

export interface HistSet {
  type: SetType;
  weight: number | null; // kg
  reps: number | null;
}
export interface HistSession {
  date: number;
  workoutId: string;
  sets: HistSet[];
}

export type RankKind = 'standard' | 'parent' | 'personal';
export interface RankResult {
  kind: RankKind;
  pos: number;
  /** 0..1 progress toward next division (or masterCap inside Master III) */
  progress: number;
  score: number;
  /** What the next step is called, e.g. "Emerald II" or "Master cap" */
  nextLabel: string | null;
  /** Amount needed to reach next step */
  needed: number;
  neededKind: 'kg' | 'reps' | 'pct';
  lift?: LiftStandard;
  confidence?: Confidence;
  note?: string;
  /** True when ranking is blocked because bodyweight is missing */
  needsBodyweight?: boolean;
  /** True when every logged working set is over RANK_MAX_REPS reps, so nothing counts toward rank yet */
  needsLowReps?: boolean;
  /** Highest rep count logged (for the needsLowReps message) */
  minRepsLogged?: number;
  /** Weight-based ranks: the e1RM (kg, in this exercise's logged weight) needed for the next step */
  targetE1rm?: number;
  /** Rep-based ranks: the clean rep count needed for the next step */
  targetReps?: number;
}

/** Ranked results that actually place the user (not blocked by missing bodyweight / rep range). */
export const isPlaced = (r: RankResult | null | undefined): r is RankResult => !!r && !r.needsBodyweight && !r.needsLowReps;

/** Generic placement: highest threshold reached, progress toward next (cap after Master III). */
export function place(score: number, th: number[], cap: number) {
  let pos = 0;
  for (let i = 0; i < th.length; i++) if (score >= th[i] - 1e-9) pos = i;
  const lo = th[pos];
  const hi = pos < MAX_POS ? th[pos + 1] : cap;
  const progress = hi > lo ? Math.min(1, Math.max(0, (score - lo) / (hi - lo))) : 1;
  return { pos, lo, hi, progress, nextLabel: pos < MAX_POS ? posLabel(pos + 1) : score >= cap ? null : 'Master cap' };
}

const countsForRank = (s: HistSet) => s.type !== 'warmup' && (s.reps ?? 0) > 0;

/** Highest rep count a set may have and still count toward rank (Epley is used above 10 reps). */
export const RANK_MAX_REPS = 15;

/** Best e1RM over working sets of 1–RANK_MAX_REPS reps (higher-rep sets and warm-ups ignored). */
export function bestRankE1rm(sessions: HistSession[]): number {
  let best = 0;
  for (const se of sessions)
    for (const s of se.sets)
      if (countsForRank(s) && (s.reps ?? 0) <= RANK_MAX_REPS && (s.weight ?? 0) > 0) best = Math.max(best, e1rm(s.weight!, s.reps!));
  return best;
}

export function bestPullupReps(sessions: HistSession[], bw: number | null): number {
  let best = 0;
  for (const se of sessions)
    for (const s of se.sets) {
      if (!countsForRank(s)) continue;
      const added = s.weight ?? 0;
      const v = added > 0 && bw ? weightedRepsEquivalent(bw, added, s.reps!) : s.reps!;
      best = Math.max(best, v);
    }
  return best;
}

/** Personal thresholds: tier starts [0,5,10,...,80]; divisions split each tier into thirds. */
export function personalThresholds(tierStarts: number[]): { th: number[]; cap: number } {
  const th: number[] = [];
  const masterSpan = tierStarts[7] - tierStarts[6] || 20;
  const cap = tierStarts[7] + masterSpan;
  for (let t = 0; t < 8; t++) {
    const lo = tierStarts[t];
    const hi = t < 7 ? tierStarts[t + 1] : cap;
    for (let d = 0; d < 3; d++) th.push(lo + ((hi - lo) * d) / 3);
  }
  return { th, cap };
}

/** Per-session best value for personal rank: e1RM if weight was used, else reps. */
function sessionValue(se: HistSession, useReps: boolean): number {
  let best = 0;
  for (const s of se.sets) {
    if (!countsForRank(s)) continue;
    const v = useReps ? s.reps! : e1rm(s.weight ?? 0, s.reps!);
    best = Math.max(best, v);
  }
  return best;
}

export function personalInfo(sessions: HistSession[]): { score: number; baseline: number; useReps: boolean } | null {
  const sorted = [...sessions].sort((a, b) => a.date - b.date);
  const useReps = !sorted.some((se) => se.sets.some((s) => countsForRank(s) && (s.weight ?? 0) > 0));
  const vals = sorted.map((se) => sessionValue(se, useReps)).filter((v) => v > 0);
  if (!vals.length) return null;
  const baseline = Math.max(...vals.slice(0, 3));
  const best = Math.max(...vals);
  return { score: baseline > 0 ? (best / baseline - 1) * 100 : 0, baseline, useReps };
}

export const personalScore = (sessions: HistSession[]) => personalInfo(sessions)?.score ?? null;

export interface RankContext {
  std: StandardsFile;
  sex: Sex;
  bw: number | null; // kg
  personalTierStarts: number[];
}

export function rankExercise(ex: Exercise, sessions: HistSession[], ctx: RankContext): RankResult | null {
  const hasData = sessions.some((se) => se.sets.some(countsForRank));
  if (!hasData) return null;

  const direct = findLift(ctx.std, [ex.name, ...ex.aliases]);
  const parent = !direct && ex.parentLift ? findLift(ctx.std, [ex.parentLift]) : undefined;
  const lift = direct ?? parent;

  if (lift) {
    const th = thresholdsFor(lift, ctx.sex);
    const cap = lift.masterCap[ctx.sex];
    const base = {
      kind: (direct ? 'standard' : 'parent') as RankKind,
      lift,
      confidence: confidenceFor(lift, ctx.sex),
      note: lift.note,
    };
    if (lift.metric === 'max_reps') {
      const score = bestPullupReps(sessions, ctx.bw);
      const p = place(score, th, cap);
      return {
        ...base,
        pos: p.pos,
        progress: p.progress,
        score,
        nextLabel: p.nextLabel,
        needed: Math.max(1, Math.ceil(p.hi - score - 1e-9)),
        neededKind: 'reps',
        targetReps: Math.max(Math.floor(score) + 1, Math.ceil(p.hi - 1e-9)),
      };
    }
    const ratio = parent ? ex.parentRatio || 1 : 1;
    const best = bestRankE1rm(sessions) * ratio;
    if (!ctx.bw) {
      return { ...base, pos: 0, progress: 0, score: 0, nextLabel: null, needed: 0, neededKind: 'kg', needsBodyweight: true };
    }
    if (best <= 0) {
      // Only sets over RANK_MAX_REPS reps so far: they don't count toward rank.
      let minReps = Infinity;
      for (const se of sessions) for (const s of se.sets) if (countsForRank(s) && (s.weight ?? 0) > 0) minReps = Math.min(minReps, s.reps!);
      if (minReps === Infinity) return null;
      return { ...base, pos: 0, progress: 0, score: 0, nextLabel: null, needed: 0, neededKind: 'kg', needsLowReps: true, minRepsLogged: minReps };
    }
    const score = best / ctx.bw;
    const p = place(score, th, cap);
    const needed = Math.max(0, (p.hi * ctx.bw - best) / ratio);
    // e1RM this exercise needs (in its own logged weight) for the next division
    const targetE1rm = (p.hi * ctx.bw) / ratio;
    return { ...base, pos: p.pos, progress: p.progress, score, nextLabel: p.nextLabel, needed, neededKind: 'kg', targetE1rm };
  }

  const info = personalInfo(sessions);
  if (info == null) return null;
  const { score, baseline, useReps } = info;
  const { th, cap } = personalThresholds(ctx.personalTierStarts);
  const p = place(score, th, cap);
  const target = baseline * (1 + p.hi / 100);
  return {
    kind: 'personal',
    pos: p.pos,
    progress: p.progress,
    score,
    nextLabel: p.nextLabel,
    needed: Math.max(0, p.hi - score),
    neededKind: 'pct',
    ...(useReps ? { targetReps: Math.ceil(target - 1e-9) } : { targetE1rm: target }),
  };
}

/** Coarse body-part groups for the Ranks screen. Core / Full Body only show under "All". */
export const BODY_PARTS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs'] as const;
export type BodyPart = (typeof BODY_PARTS)[number];
const BODY_PART_OF: Partial<Record<MuscleGroup, BodyPart>> = {
  Chest: 'Chest',
  Back: 'Back',
  Shoulders: 'Shoulders',
  Biceps: 'Arms',
  Triceps: 'Arms',
  Forearms: 'Arms',
  Quads: 'Legs',
  Hamstrings: 'Legs',
  Glutes: 'Legs',
  Calves: 'Legs',
};
export const bodyPartOf = (m: MuscleGroup): BodyPart | null => BODY_PART_OF[m] ?? null;

/** How much one ranked lift counts toward its group. */
export function liftWeight(ex: Exercise, rank: RankResult, w: GroupWeights): number {
  const base = isCompound(ex) ? w.compound : w.isolation;
  return rank.confidence === 'Low' ? base * w.provisional : base;
}

/**
 * Rank for a set of exercises: weighted average position (incl. progress) of every placed,
 * standards-based rank. Compounds count more than isolation lifts and Provisional standards
 * count less (weights are editable in Settings). Personal ranks (% gain) aren't comparable,
 * so they're excluded.
 */
export function groupRank(entries: { ex: Exercise; rank: RankResult | null }[], weights: GroupWeights = DEFAULT_GROUP_WEIGHTS) {
  let sum = 0;
  let total = 0;
  let count = 0;
  let personal = 0;
  for (const { ex, rank } of entries) {
    if (!isPlaced(rank)) continue;
    if (rank.kind === 'personal') {
      personal++;
      continue;
    }
    const w = Math.max(0, liftWeight(ex, rank, weights));
    sum += (rank.pos + rank.progress) * w;
    total += w;
    count++;
  }
  if (!count || total <= 0) return { pos: null as number | null, progress: 0, count, personal };
  const avg = sum / total;
  const pos = Math.min(MAX_POS, Math.floor(avg + 1e-9));
  return { pos, progress: Math.min(1, avg - pos), count, personal };
}

/** Main compound groups used for the overall rank. Any listed variant counts; best variant wins. */
export const OVERALL_GROUPS: { key: string; label: string; names: string[] }[] = [
  { key: 'bench', label: 'Bench', names: ['Bench Press', 'Smith Machine Bench Press'] },
  { key: 'squat', label: 'Squat', names: ['Squat', 'Smith Machine Squat'] },
  { key: 'deadlift', label: 'Deadlift', names: ['Deadlift'] },
  { key: 'ohp', label: 'OHP', names: ['Overhead Press', 'Smith Machine Overhead Press'] },
  { key: 'pullups', label: 'Pull-Ups', names: ['Pull-Ups'] },
];

export function overallRank(entries: { ex: Exercise; rank: RankResult | null }[]) {
  const parts: { key: string; label: string; pos: number | null }[] = [];
  for (const g of OVERALL_GROUPS) {
    const keys = new Set(g.names.map(norm));
    let best: number | null = null;
    for (const { ex, rank } of entries) {
      if (!isPlaced(rank) || rank.kind === 'personal') continue;
      if (!keys.has(norm(ex.name))) continue;
      best = best == null ? rank.pos + rank.progress : Math.max(best, rank.pos + rank.progress);
    }
    parts.push({ key: g.key, label: g.label, pos: best });
  }
  const got = parts.filter((p) => p.pos != null).map((p) => p.pos!);
  if (!got.length) return { pos: null as number | null, progress: 0, parts };
  const avg = got.reduce((a, b) => a + b, 0) / got.length;
  const pos = Math.min(MAX_POS, Math.floor(avg + 1e-9));
  return { pos, progress: Math.min(1, avg - pos), parts };
}
