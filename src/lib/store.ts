import { create } from 'zustand';
import defaultStandards from '../data/rank-standards.json';
import { seedExercises } from '../data/exercises';
import * as DB from './db';
import { uid } from './id';
import {
  DEFAULT_SETTINGS,
  type ActiveWorkout,
  type BodyweightEntry,
  type Exercise,
  type Routine,
  type Settings,
  type StandardsFile,
  type Workout,
} from './types';

export const DEFAULT_STANDARDS = defaultStandards as unknown as StandardsFile;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export type Screen =
  | { name: 'exercise'; id: string }
  | { name: 'workout'; id: string }
  | { name: 'editWorkout'; id: string }
  | { name: 'routine'; id: string | null }
  | { name: 'finish'; id: string }
  | { name: 'standards' }
  | { name: 'active' };

export type Tab = 'workout' | 'history' | 'ranks' | 'exercises' | 'settings';

interface State {
  loaded: boolean;
  tab: Tab;
  stack: Screen[];
  exercises: Exercise[];
  workouts: Workout[];
  routines: Routine[];
  bodyweight: BodyweightEntry[];
  settings: Settings;
  standards: StandardsFile;
  standardsEdited: boolean;
  active: ActiveWorkout | null;

  init(): Promise<void>;
  setTab(t: Tab): void;
  push(s: Screen): void;
  pop(): void;
  replaceTop(s: Screen): void;

  saveExercise(e: Exercise): void;
  deleteExercise(id: string): void;
  saveWorkout(w: Workout): void;
  deleteWorkout(id: string): void;
  saveRoutine(r: Routine): void;
  deleteRoutine(id: string): void;
  reorderRoutines(ids: string[]): void;
  addBodyweight(kg: number, date?: number): void;
  deleteBodyweight(id: string): void;
  updateSettings(p: Partial<Settings>): void;
  setStandards(s: StandardsFile): void;
  resetStandards(): void;

  setActive(a: ActiveWorkout | null): void;
  updateActive(fn: (a: ActiveWorkout) => ActiveWorkout): void;
}

export const useStore = create<State>((set, get) => ({
  loaded: false,
  tab: 'workout',
  stack: [],
  exercises: [],
  workouts: [],
  routines: [],
  bodyweight: [],
  settings: DEFAULT_SETTINGS,
  standards: DEFAULT_STANDARDS,
  standardsEdited: false,
  active: null,

  async init() {
    let exercises = await DB.getAll<Exercise>('exercises');
    // Seed the library, and add any new seed exercises on later versions.
    const have = new Set(exercises.map((e) => e.id));
    const missing = seedExercises().filter((e) => !have.has(e.id));
    for (const e of missing) {
      if (e.name === 'Smith Machine Overhead Press') {
        // Default: treat like barbell OHP (Smith bench/squat track within ~1% of barbell). Editable.
        e.parentLift = 'Overhead Press';
        e.parentRatio = 1;
      }
      await DB.put('exercises', e);
    }
    exercises = [...exercises, ...missing];
    const [workouts, routines, bodyweight] = await Promise.all([
      DB.getAll<Workout>('workouts'),
      DB.getAll<Routine>('routines'),
      DB.getAll<BodyweightEntry>('bodyweight'),
    ]);
    const settings = { ...DEFAULT_SETTINGS, ...((await DB.kvGet<Settings>('settings')) ?? {}) };
    const customStd = await DB.kvGet<StandardsFile>('standards');
    const active = (await DB.kvGet<ActiveWorkout>('active')) ?? null;
    set({
      loaded: true,
      exercises,
      workouts,
      routines: routines.sort((a, b) => a.order - b.order),
      bodyweight,
      settings,
      standards: customStd ?? DEFAULT_STANDARDS,
      standardsEdited: !!customStd,
      active,
    });
  },

  setTab: (tab) => set({ tab, stack: [] }),
  push: (s) => set({ stack: [...get().stack, s] }),
  pop: () => set({ stack: get().stack.slice(0, -1) }),
  replaceTop: (s) => set({ stack: [...get().stack.slice(0, -1), s] }),

  saveExercise(e) {
    const exs = get().exercises;
    const i = exs.findIndex((x) => x.id === e.id);
    set({ exercises: i >= 0 ? exs.map((x) => (x.id === e.id ? e : x)) : [...exs, e] });
    DB.put('exercises', e);
  },
  deleteExercise(id) {
    set({ exercises: get().exercises.filter((x) => x.id !== id) });
    DB.del('exercises', id);
  },
  saveWorkout(w) {
    const ws = get().workouts;
    const i = ws.findIndex((x) => x.id === w.id);
    set({ workouts: i >= 0 ? ws.map((x) => (x.id === w.id ? w : x)) : [...ws, w] });
    DB.put('workouts', w);
  },
  deleteWorkout(id) {
    set({ workouts: get().workouts.filter((x) => x.id !== id) });
    DB.del('workouts', id);
  },
  saveRoutine(r) {
    const rs = get().routines;
    const i = rs.findIndex((x) => x.id === r.id);
    set({ routines: i >= 0 ? rs.map((x) => (x.id === r.id ? r : x)) : [...rs, r] });
    DB.put('routines', r);
  },
  deleteRoutine(id) {
    set({ routines: get().routines.filter((x) => x.id !== id) });
    DB.del('routines', id);
  },
  reorderRoutines(ids) {
    const byId = new Map(get().routines.map((r) => [r.id, r]));
    const routines = ids.map((id, order) => ({ ...byId.get(id)!, order }));
    set({ routines });
    routines.forEach((r) => DB.put('routines', r));
  },
  addBodyweight(kg, date = Date.now()) {
    const e = { id: uid(), kg, date };
    set({ bodyweight: [...get().bodyweight, e] });
    DB.put('bodyweight', e);
  },
  deleteBodyweight(id) {
    set({ bodyweight: get().bodyweight.filter((x) => x.id !== id) });
    DB.del('bodyweight', id);
  },
  updateSettings(p) {
    const settings = { ...get().settings, ...p };
    set({ settings });
    DB.kvSet('settings', settings);
  },
  setStandards(s) {
    set({ standards: s, standardsEdited: true });
    DB.kvSet('standards', s);
  },
  resetStandards() {
    set({ standards: clone(DEFAULT_STANDARDS), standardsEdited: false });
    DB.kvSet('standards', undefined);
  },

  setActive(a) {
    set({ active: a });
    DB.kvSet('active', a ?? undefined);
  },
  updateActive(fn) {
    const a = get().active;
    if (!a) return;
    const next = fn(a);
    set({ active: next });
    DB.kvSet('active', next);
  },
}));

export const exerciseById = (id: string) => useStore.getState().exercises.find((e) => e.id === id);
