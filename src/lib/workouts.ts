import { newSet } from '../components/WorkoutEditor';
import { uid } from './id';
import { useStore } from './store';
import type { ActiveWorkout, Routine, Workout } from './types';

function defaultName() {
  const h = new Date().getHours();
  return h < 11 ? 'Morning Workout' : h < 17 ? 'Afternoon Workout' : 'Evening Workout';
}

export function startEmptyWorkout() {
  const st = useStore.getState();
  const w: ActiveWorkout = { id: uid(), name: defaultName(), startedAt: Date.now(), notes: '', exercises: [] };
  st.setActive(w);
  st.push({ name: 'active' });
}

export function startRoutine(r: Routine) {
  const st = useStore.getState();
  const w: ActiveWorkout = {
    id: uid(),
    name: r.name,
    routineId: r.id,
    startedAt: Date.now(),
    notes: '',
    exercises: r.exercises.map((re) => ({
      id: uid(),
      exerciseId: re.exerciseId,
      restSec: re.restSec,
      sets: re.sets.length ? re.sets.map((s) => newSet(s.type, s.weight, s.reps)) : [newSet()],
    })),
  };
  st.setActive(w);
  st.push({ name: 'active' });
}

/** Keep only completed sets; drop exercises with none. */
export function finishActive(): Workout | null {
  const st = useStore.getState();
  const a = st.active;
  if (!a) return null;
  const { restEndsAt: _r, restTotal: _t, ...rest } = a;
  void _r;
  void _t;
  const w: Workout = {
    ...rest,
    endedAt: Date.now(),
    exercises: a.exercises
      .map((we) => ({ ...we, sets: we.sets.filter((s) => s.done && (s.reps ?? 0) > 0) }))
      .filter((we) => we.sets.length > 0),
  };
  st.saveWorkout(w);
  st.setActive(null);
  return w;
}

export function routineFromWorkout(w: Workout, name = w.name): Routine {
  const routines = useStore.getState().routines;
  return {
    id: uid(),
    name,
    order: routines.length,
    exercises: w.exercises.map((we) => ({
      exerciseId: we.exerciseId,
      restSec: we.restSec,
      sets: we.sets.map((s) => ({ type: s.type, weight: null, reps: null })),
    })),
  };
}
