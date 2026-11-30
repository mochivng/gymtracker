import { useState } from 'react';
import { PageHead } from '../components/PageHead';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { useStore } from '../lib/store';
import type { Workout } from '../lib/types';

const toLocalInput = (t: number) => {
  const d = new Date(t);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(t - off).toISOString().slice(0, 16);
};

export function EditWorkoutScreen({ id }: { id: string }) {
  const { workouts, saveWorkout, pop } = useStore();
  const orig = workouts.find((w) => w.id === id);
  const [w, setW] = useState<Workout | undefined>(() => (orig ? structuredClone(orig) : undefined));
  if (!w || !orig) return <div className="page"><PageHead title="Edit" /></div>;
  const durMin = Math.round(((w.endedAt ?? w.startedAt) - w.startedAt) / 60000);

  const save = () => {
    // In history every listed set counts as completed
    const clean: Workout = {
      ...w,
      exercises: w.exercises
        .map((we) => ({ ...we, sets: we.sets.filter((s) => (s.reps ?? 0) > 0).map((s) => ({ ...s, done: true })) }))
        .filter((we) => we.sets.length),
    };
    saveWorkout(clean);
    pop();
  };

  return (
    <div className="page full">
      <PageHead title="Edit workout" right={<button className="btn primary sm" onClick={save}>Save</button>} />
      <div className="col" style={{ gap: 10, marginBottom: 14 }}>
        <label className="col small dim">
          Name
          <input value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} />
        </label>
        <div className="row">
          <label className="col small dim grow">
            Start
            <input
              type="datetime-local"
              value={toLocalInput(w.startedAt)}
              onChange={(e) => {
                const t = new Date(e.target.value).getTime();
                if (!isNaN(t)) setW({ ...w, startedAt: t, endedAt: t + durMin * 60000 });
              }}
            />
          </label>
          <label className="col small dim" style={{ width: 110 }}>
            Minutes
            <input inputMode="numeric" value={durMin} onChange={(e) => setW({ ...w, endedAt: w.startedAt + (Number(e.target.value) || 0) * 60000 })} />
          </label>
        </div>
        <label className="col small dim">
          Notes
          <textarea value={w.notes} onChange={(e) => setW({ ...w, notes: e.target.value })} />
        </label>
      </div>
      <div className="small muted mb">Sets with reps are saved as completed. Tick state is ignored here.</div>
      <WorkoutEditor workout={w} mode="edit" onChange={(fn) => setW((cur) => (cur ? fn(cur) : cur))} />
    </div>
  );
}
