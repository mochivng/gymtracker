import { describe, expect, it } from 'vitest';
import std from '../data/rank-standards.json';
import { posLabel, rankExercise, type HistSession, type RankContext } from './ranks';
import { lastTopSet, rankTargetTable, rankTargets, repsFor, weightFor } from './targets';
import type { Exercise, StandardsFile } from './types';
import { LB_PER_KG, toDisplay } from './units';

const ctx: RankContext = { std: std as unknown as StandardsFile, sex: 'male', bw: 180 / LB_PER_KG, personalTierStarts: [0, 5, 10, 20, 30, 45, 60, 80] };
const ex = (name: string, extra: Partial<Exercise> = {}): Exercise => ({ id: name, name, aliases: [], equipment: 'Barbell', muscle: 'Chest', ...extra });
const lb = (x: number) => x / LB_PER_KG;
const sess = (sets: [number, number][], date = 1): HistSession => ({ date, workoutId: 'w' + date, sets: sets.map(([w, reps]) => ({ type: 'working', weight: lb(w), reps })) });

describe('rank-up targets', () => {
  const sessions = [sess([[185, 5]])]; // Gold II at 180 lb
  const r = rankExercise(ex('Bench Press'), sessions, ctx)!;

  it('every suggested set actually reaches the next division', () => {
    expect(posLabel(r.pos)).toBe('Gold II');
    for (const row of rankTargetTable(r, 'lb')) {
      const after = rankExercise(ex('Bench Press'), [...sessions, sess([[toDisplay(row.weight, 'lb'), row.reps]], 2)], ctx)!;
      expect(posLabel(after.pos)).toBe('Gold III');
    }
  });

  it('suggested weights are loadable (multiples of 5 lb) and rounded up', () => {
    for (const row of rankTargetTable(r, 'lb')) {
      const v = toDisplay(row.weight, 'lb');
      expect(Math.abs(v / 5 - Math.round(v / 5))).toBeLessThan(1e-6);
      // 5 lb less would not be enough
      const lighter = rankExercise(ex('Bench Press'), [...sessions, sess([[v - 5, row.reps]], 2)], ctx)!;
      expect(posLabel(lighter.pos)).toBe('Gold II');
    }
  });

  it('gives reps needed at the weight used last time', () => {
    const t = rankTargets(r, sessions, 'lb')!;
    expect(t.next).toBe('Gold III');
    expect(toDisplay(t.atLast!.weight, 'lb')).toBeCloseTo(185, 5);
    expect(t.atLast!.reps).toBe(repsFor(lb(185), r.targetE1rm!));
    expect(t.atLast!.reps).toBeGreaterThan(5);
  });

  it('pull-ups target is a plain rep count', () => {
    const p = rankExercise(ex('Pull-Ups'), [sess([[0, 8]])], ctx)!;
    expect(rankTargets(p, [], 'lb')!.reps).toBe(9); // Silver III = 8.33 → 9 reps
  });

  it('kg uses 2.5 kg steps', () => {
    const w = weightFor(100, 5, 'kg');
    expect((w / 2.5) % 1).toBeCloseTo(0, 6);
  });

  it('lastTopSet takes the heaviest set from the most recent session', () => {
    expect(toDisplay(lastTopSet([sess([[200, 3]], 1), sess([[185, 5], [175, 8]], 2)])!.weight, 'lb')).toBeCloseTo(185, 5);
  });
});
