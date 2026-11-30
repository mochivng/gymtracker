import { useEffect, useMemo, useState } from 'react';
import { findLift, overallRank, type RankContext } from './ranks';
import { buildHistory, latestBodyweight, rankAll } from './stats';
import { useStore } from './store';
import type { Exercise } from './types';

export function useRankContext(): RankContext {
  const standards = useStore((s) => s.standards);
  const settings = useStore((s) => s.settings);
  const bodyweight = useStore((s) => s.bodyweight);
  return useMemo(
    () => ({ std: standards, sex: settings.sex, bw: latestBodyweight(bodyweight), personalTierStarts: settings.personalThresholds }),
    [standards, settings.sex, settings.personalThresholds, bodyweight],
  );
}

export function useHistory() {
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => buildHistory(workouts), [workouts]);
}

export function useRanks() {
  const exercises = useStore((s) => s.exercises);
  const history = useHistory();
  const ctx = useRankContext();
  return useMemo(() => {
    const entries = rankAll(exercises, history, ctx);
    return { entries, overall: overallRank(entries), history, ctx };
  }, [exercises, history, ctx]);
}

export function useNow(intervalMs = 1000, enabled = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!enabled) return;
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs, enabled]);
  return now;
}

/** How the weight for an exercise should be logged, from its standard's "basis". */
export function useBasisHint(ex: Exercise | undefined): string | null {
  const standards = useStore((s) => s.standards);
  if (!ex) return null;
  const lift = findLift(standards, [ex.name, ...ex.aliases]) ?? (ex.parentLift ? findLift(standards, [ex.parentLift]) : undefined);
  return lift ? basisHint(lift.basis) : null;
}

export function basisHint(basis: string): string | null {
  switch (basis) {
    case 'per_dumbbell': return 'Log the weight of ONE dumbbell';
    case 'per_arm_stack':
    case 'per_arm': return 'Log the stack weight for ONE arm';
    case 'per_side_stack':
    case 'per_side': return 'Log the stack weight for ONE side';
    case 'per_leg_stack':
    case 'per_leg': return 'Log the stack weight for ONE leg';
    case 'added_load': return 'Log only the extra weight you hold';
    case 'stack': return 'Log the pin/stack weight';
    case 'smith_total': return 'Log the weight as your Smith machine displays it — be consistent';
    case 'single_dumbbell':
    case 'single_dumbbell_two_hands': return 'Log the weight of the single dumbbell';
    case 'reps': return 'Bodyweight reps. For weighted reps, log only the added weight';
    case 'plates_loaded': return 'Log the plates loaded';
    default: return null;
  }
}
