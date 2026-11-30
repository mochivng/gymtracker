import { describe, expect, it } from 'vitest';
import std from '../data/rank-standards.json';
import { e1rm, weightedRepsEquivalent } from './oneRm';
import {
  bodyPartOf,
  groupRank,
  liftWeight,
  confidenceFor,
  findLift,
  overallRank,
  personalThresholds,
  posLabel,
  rankExercise,
  thresholdsFor,
  type HistSession,
  type RankContext,
} from './ranks';
import type { Exercise, StandardsFile } from './types';

const S = std as unknown as StandardsFile;
const ctx: RankContext = { std: S, sex: 'male', bw: 100, personalTierStarts: [0, 5, 10, 20, 30, 45, 60, 80] };
const ex = (name: string, extra: Partial<Exercise> = {}): Exercise => ({ id: name, name, aliases: [], equipment: 'Barbell', muscle: 'Chest', ...extra });
const sess = (sets: [number, number, ('warmup' | 'working')?][], date = 1): HistSession => ({
  date,
  workoutId: 'w' + date,
  sets: sets.map(([weight, reps, type]) => ({ weight, reps, type: type ?? 'working' })),
});

describe('e1rm', () => {
  it('1 rep = weight', () => expect(e1rm(100, 1)).toBe(100));
  it('Brzycki below 8', () => expect(e1rm(100, 5)).toBeCloseTo(112.5, 5));
  it('Epley above 10', () => expect(e1rm(100, 12)).toBeCloseTo(140, 5));
  it('blend at 9 is the midpoint', () => {
    const b = (100 * 36) / 28;
    const ep = 100 * (1 + 9 / 30);
    expect(e1rm(100, 9)).toBeCloseTo((b + ep) / 2, 5);
  });
  it('8 reps = pure Brzycki, 10 reps = pure Epley', () => {
    expect(e1rm(100, 8)).toBeCloseTo((100 * 36) / 29, 5);
    expect(e1rm(100, 10)).toBeCloseTo(100 * (1 + 10 / 30), 5);
  });
});

describe('ranks', () => {
  it('bench 1.0x bodyweight single = Silver II', () => {
    const r = rankExercise(ex('Bench Press'), [sess([[100, 1]])], ctx)!;
    expect(posLabel(r.pos)).toBe('Silver II');
    expect(r.nextLabel).toBe('Silver III');
    expect(r.needed).toBeCloseTo(5, 5); // 1.05 * 100 - 100
  });
  it('ignores warm-ups and sets over 15 reps', () => {
    const r = rankExercise(ex('Bench Press'), [sess([[200, 1, 'warmup'], [100, 16], [60, 1]])], ctx)!;
    expect(r.score).toBeCloseTo(0.6, 5);
    expect(posLabel(r.pos)).toBe('Iron III');
  });
  it('counts 11–15 rep sets using Epley', () => {
    const r = rankExercise(ex('Barbell Shrug'), [sess([[60, 12]])], ctx)!;
    expect(r.needsLowReps).toBeUndefined();
    expect(r.score).toBeCloseTo((60 * (1 + 12 / 30)) / 100, 5);
  });
  it('only >15-rep sets: unranked with an explanation, not silently null', () => {
    const r = rankExercise(ex('Barbell Shrug'), [sess([[61, 20], [61, 18]])], ctx)!;
    expect(r.needsLowReps).toBe(true);
    expect(r.minRepsLogged).toBe(18);
    const ok = rankExercise(ex('Barbell Shrug'), [sess([[61, 20], [61, 15]])], ctx)!;
    expect(ok.needsLowReps).toBeUndefined();
  });
  it('Master III progress uses masterCap', () => {
    const r = rankExercise(ex('Bench Press'), [sess([[233.35, 1]])], ctx)!;
    expect(posLabel(r.pos)).toBe('Master III');
    expect(r.nextLabel).toBe('Master cap');
    expect(r.progress).toBeCloseTo((2.3335 - 2.267) / (2.4 - 2.267), 3);
  });
  it('matches aliases', () => {
    expect(findLift(S, ['Pullups'])?.exercise).toBe('Pull-Ups');
    expect(findLift(S, ['cable bicep curl'])?.exercise).toBe('Cable Curl');
  });
  it('pull-ups: fractional thresholds, reps >= threshold', () => {
    // male Bronze III = 4.33 -> 4 reps is Bronze II, 5 reps is Bronze III
    expect(posLabel(rankExercise(ex('Pull-Ups'), [sess([[0, 4]])], ctx)!.pos)).toBe('Bronze II');
    expect(posLabel(rankExercise(ex('Pull-Ups'), [sess([[0, 5]])], ctx)!.pos)).toBe('Bronze III');
    expect(rankExercise(ex('Pull-Ups'), [sess([[0, 4]])], ctx)!.needed).toBe(1);
  });
  it('weighted pull-ups convert to more reps', () => {
    expect(weightedRepsEquivalent(100, 20, 5)).toBeGreaterThan(5);
    const r = rankExercise(ex('Pull-Ups'), [sess([[20, 5]])], ctx)!;
    expect(r.score).toBeCloseTo(weightedRepsEquivalent(100, 20, 5), 5);
  });
  it('confidence per sex; Low = Provisional', () => {
    const ohp = findLift(S, ['Overhead Press'])!;
    expect(confidenceFor(ohp, 'male')).toBe('High');
    expect(confidenceFor(ohp, 'female')).toBe('Low');
  });
  it('parent lift inherits thresholds with ratio', () => {
    const r = rankExercise(ex('Incline Bench Press', { parentLift: 'Bench Press', parentRatio: 1.25 }), [sess([[80, 1]])], ctx)!;
    expect(r.kind).toBe('parent');
    expect(r.score).toBeCloseTo(1.0, 5);
  });
  it('personal rank from baseline of first 3 sessions', () => {
    const sessions = [sess([[100, 1]], 1), sess([[90, 1]], 2), sess([[95, 1]], 3), sess([[121, 1]], 4)];
    const r = rankExercise(ex('Front Squat'), sessions, ctx)!;
    expect(r.kind).toBe('personal');
    expect(r.score).toBeCloseTo(21, 5);
    expect(posLabel(r.pos)).toBe('Gold I');
  });
  it('personal thresholds split tiers in thirds', () => {
    const { th, cap } = personalThresholds([0, 5, 10, 20, 30, 45, 60, 80]);
    expect(th.length).toBe(24);
    expect(th[21]).toBe(80);
    expect(cap).toBe(100);
  });
  it('every lift has 24 ascending thresholds per sex', () => {
    for (const l of S.lifts)
      for (const sex of ['male', 'female'] as const) {
        const t = thresholdsFor(l, sex);
        expect(t.length).toBe(24);
        for (let i = 1; i < 24; i++) expect(t[i]).toBeGreaterThanOrEqual(t[i - 1]);
      }
  });
  it('group rank: weighted average of standards-based ranks, skips Personal', () => {
    const b = rankExercise(ex('Bench Press'), [sess([[100, 1]])], ctx)!; // Silver II, pos 7
    const g = groupRank([
      { ex: ex('Bench Press'), rank: { ...b, pos: 7, progress: 0 } },
      { ex: ex('Pec Deck'), rank: { ...b, pos: 9, progress: 0 } },
      { ex: ex('Incline Bench Press'), rank: { ...b, kind: 'personal', pos: 23, progress: 0 } },
    ]);
    // Bench (compound, High) weight 3 at pos 7; Pec Deck (isolation, Medium) weight 1 at pos 9 → 7.5
    expect(g.pos).toBe(7);
    expect(g.progress).toBeCloseTo(0.5, 5);
    expect(g.count).toBe(2);
    expect(g.personal).toBe(1);
    // equal weights → plain average
    expect(groupRank(
      [
        { ex: ex('Bench Press'), rank: { ...b, pos: 7, progress: 0 } },
        { ex: ex('Pec Deck'), rank: { ...b, pos: 9, progress: 0 } },
      ],
      { compound: 1, isolation: 1, provisional: 1 },
    ).pos).toBe(8);
    // Provisional halves the weight; compound flag override wins over the default list
    const lw = liftWeight(ex('Pec Deck', { compound: true }), { ...b, confidence: 'Low' }, { compound: 3, isolation: 1, provisional: 0.5 });
    expect(lw).toBe(1.5);
    expect(bodyPartOf('Triceps')).toBe('Arms');
    expect(bodyPartOf('Glutes')).toBe('Legs');
    expect(bodyPartOf('Core')).toBeNull();
  });
  it('overall rank averages main lifts only', () => {
    const b = rankExercise(ex('Bench Press'), [sess([[100, 1]])], ctx)!; // Silver II
    const o = overallRank([
      { ex: ex('Bench Press'), rank: b },
      { ex: ex('Dumbbell Curl'), rank: { ...b, pos: 23 } },
    ]);
    expect(o.pos).toBe(b.pos);
  });
});
