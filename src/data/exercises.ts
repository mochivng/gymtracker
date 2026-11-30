import type { Equipment, Exercise, MuscleGroup } from '../lib/types';
import standards from './rank-standards.json';

type Meta = [Equipment, MuscleGroup];

/** Equipment + muscle group for every lift in rank-standards.json. */
const STANDARD_META: Record<string, Meta> = {
  'Bench Press': ['Barbell', 'Chest'],
  Squat: ['Barbell', 'Quads'],
  Deadlift: ['Barbell', 'Back'],
  'Overhead Press': ['Barbell', 'Shoulders'],
  'Dumbbell Lateral Raise': ['Dumbbell', 'Shoulders'],
  'Cable Lateral Raise': ['Cable', 'Shoulders'],
  'Dumbbell Front Raise': ['Dumbbell', 'Shoulders'],
  'Rear Delt Fly (Dumbbell)': ['Dumbbell', 'Shoulders'],
  'Reverse Pec Deck': ['Machine', 'Shoulders'],
  'Face Pull': ['Cable', 'Shoulders'],
  'Upright Row': ['Barbell', 'Shoulders'],
  'Barbell Shrug': ['Barbell', 'Back'],
  'Dumbbell Shrug': ['Dumbbell', 'Back'],
  'Barbell Curl': ['Barbell', 'Biceps'],
  'EZ-Bar Curl': ['EZ Bar', 'Biceps'],
  'Dumbbell Curl': ['Dumbbell', 'Biceps'],
  'Hammer Curl': ['Dumbbell', 'Biceps'],
  'Preacher Curl': ['EZ Bar', 'Biceps'],
  'Incline Dumbbell Curl': ['Dumbbell', 'Biceps'],
  'Concentration Curl': ['Dumbbell', 'Biceps'],
  'Cable Curl': ['Cable', 'Biceps'],
  'Tricep Pushdown (Bar)': ['Cable', 'Triceps'],
  'Tricep Pushdown (Rope)': ['Cable', 'Triceps'],
  'Overhead Cable Tricep Extension': ['Cable', 'Triceps'],
  'Dumbbell Overhead Tricep Extension': ['Dumbbell', 'Triceps'],
  'Skull Crusher': ['EZ Bar', 'Triceps'],
  'Lying Dumbbell Tricep Extension': ['Dumbbell', 'Triceps'],
  'Dumbbell Kickback': ['Dumbbell', 'Triceps'],
  'Close-Grip Bench Press': ['Barbell', 'Triceps'],
  'Dumbbell Fly': ['Dumbbell', 'Chest'],
  'Cable Fly': ['Cable', 'Chest'],
  'Pec Deck': ['Machine', 'Chest'],
  'Dumbbell Pullover': ['Dumbbell', 'Chest'],
  'Leg Extension': ['Machine', 'Quads'],
  'Lying Leg Curl': ['Machine', 'Hamstrings'],
  'Seated Leg Curl': ['Machine', 'Hamstrings'],
  'Standing Calf Raise': ['Machine', 'Calves'],
  'Seated Calf Raise': ['Machine', 'Calves'],
  'Hip Thrust': ['Barbell', 'Glutes'],
  'Glute Bridge': ['Barbell', 'Glutes'],
  'Hip Abduction Machine': ['Machine', 'Glutes'],
  'Hip Adduction Machine': ['Machine', 'Quads'],
  'Cable Glute Kickback': ['Cable', 'Glutes'],
  'Lat Pulldown': ['Cable', 'Back'],
  'Seated Cable Row': ['Cable', 'Back'],
  'Straight-Arm Pulldown': ['Cable', 'Back'],
  'Back Extension (Weighted)': ['Plate', 'Back'],
  'Dumbbell Wrist Curl': ['Dumbbell', 'Forearms'],
  'Barbell Wrist Curl': ['Barbell', 'Forearms'],
  'Reverse Wrist Curl': ['Dumbbell', 'Forearms'],
  'Cable Crunch': ['Cable', 'Core'],
  'Ab Crunch Machine': ['Machine', 'Core'],
  'Smith Machine Bench Press': ['Smith Machine', 'Chest'],
  'Smith Machine Incline Bench Press': ['Smith Machine', 'Chest'],
  'Smith Machine Squat': ['Smith Machine', 'Quads'],
  'Smith Machine RDL': ['Smith Machine', 'Hamstrings'],
  'Smith Machine Standing Calf Raise': ['Smith Machine', 'Calves'],
  'Smith Machine Hip Thrust': ['Smith Machine', 'Glutes'],
  'Smith Machine Shrug': ['Smith Machine', 'Back'],
  'Pull-Ups': ['Bodyweight', 'Back'],
  'Single-Arm Seated Cable Row': ['Cable', 'Back'],
  'Cable Rear Delt Reverse Fly': ['Cable', 'Shoulders'],
  'Bayesian Cable Curl': ['Cable', 'Biceps'],
  'Cable Hammer Curl': ['Cable', 'Biceps'],
  'Single-Arm Tricep Rope Pushdown': ['Cable', 'Triceps'],
};

/** Common lifts that have no published standard (Personal rank, or map to a parent lift). */
const EXTRA: [string, Equipment, MuscleGroup, string[]][] = [
  ['Incline Bench Press', 'Barbell', 'Chest', ['Incline Barbell Bench Press']],
  ['Decline Bench Press', 'Barbell', 'Chest', []],
  ['Dumbbell Bench Press', 'Dumbbell', 'Chest', ['DB Bench Press']],
  ['Incline Dumbbell Press', 'Dumbbell', 'Chest', ['Incline DB Press']],
  ['Machine Chest Press', 'Machine', 'Chest', ['Chest Press']],
  ['Dips', 'Bodyweight', 'Chest', ['Chest Dips', 'Tricep Dips']],
  ['Push-Ups', 'Bodyweight', 'Chest', ['Push Ups', 'Pushups']],
  ['Front Squat', 'Barbell', 'Quads', []],
  ['Leg Press', 'Machine', 'Quads', []],
  ['Hack Squat', 'Machine', 'Quads', []],
  ['Bulgarian Split Squat', 'Dumbbell', 'Quads', []],
  ['Goblet Squat', 'Dumbbell', 'Quads', []],
  ['Walking Lunge', 'Dumbbell', 'Quads', ['Lunges']],
  ['Romanian Deadlift', 'Barbell', 'Hamstrings', ['RDL']],
  ['Sumo Deadlift', 'Barbell', 'Back', []],
  ['Trap Bar Deadlift', 'Barbell', 'Back', ['Hex Bar Deadlift']],
  ['Barbell Row', 'Barbell', 'Back', ['Bent Over Row', 'Bent-Over Barbell Row']],
  ['Dumbbell Row', 'Dumbbell', 'Back', ['One-Arm Dumbbell Row']],
  ['T-Bar Row', 'Barbell', 'Back', []],
  ['Machine Row', 'Machine', 'Back', ['Seated Machine Row']],
  ['Chin-Ups', 'Bodyweight', 'Back', ['Chin Ups', 'Chinups']],
  ['Assisted Pull-Up', 'Machine', 'Back', []],
  ['Machine Shoulder Press', 'Machine', 'Shoulders', ['Shoulder Press Machine']],
  ['Dumbbell Shoulder Press', 'Dumbbell', 'Shoulders', ['Seated Dumbbell Press', 'DB Shoulder Press']],
  ['Smith Machine Overhead Press', 'Smith Machine', 'Shoulders', ['Smith Machine Shoulder Press']],
  ['Arnold Press', 'Dumbbell', 'Shoulders', []],
  ['Machine Lateral Raise', 'Machine', 'Shoulders', []],
  ['Leg Raise', 'Bodyweight', 'Core', ['Hanging Leg Raise']],
  ['Plank', 'Bodyweight', 'Core', []],
  ['Crunch', 'Bodyweight', 'Core', []],
  ['Calf Press (Leg Press)', 'Machine', 'Calves', []],
  ['Good Morning', 'Barbell', 'Hamstrings', []],
  ['Power Clean', 'Barbell', 'Full Body', []],
  ['Farmer\'s Walk', 'Dumbbell', 'Full Body', ['Farmers Carry']],
];

/** Multi-joint lifts. Everything else defaults to isolation; editable per exercise. */
export const DEFAULT_COMPOUNDS = new Set([
  // standards lifts
  'Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Close-Grip Bench Press', 'Upright Row',
  'Smith Machine Bench Press', 'Smith Machine Incline Bench Press', 'Smith Machine Squat', 'Smith Machine RDL',
  'Hip Thrust', 'Glute Bridge', 'Smith Machine Hip Thrust',
  'Pull-Ups', 'Lat Pulldown', 'Seated Cable Row', 'Single-Arm Seated Cable Row',
  // extra library lifts
  'Incline Bench Press', 'Decline Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Machine Chest Press',
  'Dips', 'Push-Ups', 'Front Squat', 'Leg Press', 'Hack Squat', 'Bulgarian Split Squat', 'Goblet Squat', 'Walking Lunge',
  'Romanian Deadlift', 'Sumo Deadlift', 'Trap Bar Deadlift', 'Good Morning', 'Power Clean', "Farmer's Walk",
  'Barbell Row', 'Dumbbell Row', 'T-Bar Row', 'Machine Row', 'Chin-Ups', 'Assisted Pull-Up',
  'Machine Shoulder Press', 'Dumbbell Shoulder Press', 'Smith Machine Overhead Press', 'Arnold Press',
]);

export const isCompound = (ex: Exercise) => ex.compound ?? DEFAULT_COMPOUNDS.has(ex.name);

export const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export function seedExercises(): Exercise[] {
  const out: Exercise[] = [];
  for (const lift of standards.lifts) {
    const meta = STANDARD_META[lift.exercise] ?? (['Other', 'Full Body'] as Meta);
    out.push({
      id: 'std-' + slug(lift.exercise),
      name: lift.exercise,
      aliases: [...lift.aliases],
      equipment: meta[0],
      muscle: meta[1],
    });
  }
  for (const [name, equipment, muscle, aliases] of EXTRA) {
    out.push({ id: 'ex-' + slug(name), name, aliases, equipment, muscle });
  }
  return out;
}
