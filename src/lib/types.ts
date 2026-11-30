export type Sex = 'male' | 'female';
export type Unit = 'lb' | 'kg';
export type SetType = 'warmup' | 'working' | 'drop' | 'failure';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Core'
  | 'Full Body';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms',
  'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Full Body',
];

export type Equipment =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Smith Machine'
  | 'Bodyweight'
  | 'EZ Bar'
  | 'Plate'
  | 'Other';

export const EQUIPMENT: Equipment[] = [
  'Barbell', 'Dumbbell', 'Cable', 'Machine', 'Smith Machine', 'Bodyweight', 'EZ Bar', 'Plate', 'Other',
];

export interface Exercise {
  id: string;
  name: string;
  aliases: string[];
  equipment: Equipment;
  muscle: MuscleGroup;
  custom?: boolean;
  /** For exercises not in the standards: inherit a standards lift's thresholds. */
  parentLift?: string;
  /** e1RM of this exercise × ratio = equivalent e1RM of parent lift. */
  parentRatio?: number;
  /** Per-exercise rest timer default, seconds. */
  restSec?: number;
  /** Compound vs isolation, for muscle-group rank weighting. Unset = library default. */
  compound?: boolean;
}

/** How much each ranked lift counts toward its muscle group's rank. */
export interface GroupWeights {
  compound: number;
  isolation: number;
  /** Multiplier applied on top for Provisional (Low-confidence) standards */
  provisional: number;
}
export const DEFAULT_GROUP_WEIGHTS: GroupWeights = { compound: 3, isolation: 1, provisional: 0.5 };

/** Weights are always stored in kg. */
export interface WSet {
  id: string;
  type: SetType;
  weight: number | null;
  reps: number | null;
  done: boolean;
}

export interface WExercise {
  id: string;
  exerciseId: string;
  sets: WSet[];
  restSec?: number;
  notes?: string;
}

export interface Workout {
  id: string;
  name: string;
  startedAt: number;
  endedAt?: number;
  notes: string;
  exercises: WExercise[];
  routineId?: string;
}

export interface ActiveWorkout extends Workout {
  restEndsAt?: number;
  restTotal?: number;
}

export interface RoutineExercise {
  exerciseId: string;
  sets: { type: SetType; weight: number | null; reps: number | null }[];
  restSec?: number;
}

export interface Routine {
  id: string;
  name: string;
  order: number;
  exercises: RoutineExercise[];
}

export interface BodyweightEntry {
  id: string;
  date: number;
  kg: number;
}

export interface Settings {
  unit: Unit;
  sex: Sex;
  defaultRestSec: number;
  lastBackupAt?: number;
  /** Personal rank thresholds (% e1RM gain) for the start of each tier. */
  personalThresholds: number[];
  soundOn: boolean;
  groupWeights: GroupWeights;
}

export const DEFAULT_SETTINGS: Settings = {
  unit: 'lb',
  sex: 'male',
  defaultRestSec: 120,
  personalThresholds: [0, 5, 10, 20, 30, 45, 60, 80],
  soundOn: true,
  groupWeights: DEFAULT_GROUP_WEIGHTS,
};

/* ---------- rank-standards.json shape ---------- */
export type DivisionMap = Record<string, number>; // I, II, III
export type TierMap = Record<string, DivisionMap>;

export interface LiftStandard {
  exercise: string;
  aliases: string[];
  metric: 'e1rm_bodyweight_ratio' | 'max_reps';
  basis: string;
  confidence: string;
  male: TierMap;
  female: TierMap;
  masterCap: { male: number; female: number };
  note?: string;
}

export interface StandardsFile {
  version: number;
  tiers: string[];
  divisions: string[];
  lifts: LiftStandard[];
  [k: string]: unknown;
}
