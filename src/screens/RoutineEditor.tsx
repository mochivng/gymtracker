import { useState } from 'react';
import { ExercisePicker } from '../components/ExercisePicker';
import { PageHead } from '../components/PageHead';
import { IconDown, IconUp, IconX } from '../components/icons';
import { uid } from '../lib/id';
import { useStore } from '../lib/store';
import type { Routine, RoutineExercise, SetType } from '../lib/types';

export function RoutineEditor({ id }: { id: string | null }) {
  const { routines, exercises, saveRoutine, pop } = useStore();
  const existing = id ? routines.find((r) => r.id === id) : undefined;
  const [r, setR] = useState<Routine>(() => (existing ? structuredClone(existing) : { id: uid(), name: '', order: routines.length, exercises: [] }));
  const [picker, setPicker] = useState(false);
  const exName = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? '?';

  const setEx = (i: number, fn: (e: RoutineExercise) => RoutineExercise) => setR({ ...r, exercises: r.exercises.map((e, j) => (j === i ? fn(e) : e)) });
  const count = (e: RoutineExercise, t: 'warmup' | 'work') => e.sets.filter((s) => (t === 'warmup' ? s.type === 'warmup' : s.type !== 'warmup')).length;
  const setCount = (i: number, t: 'warmup' | 'work', n: number) =>
    setEx(i, (e) => {
      const warm = t === 'warmup' ? n : count(e, 'warmup');
      const work = t === 'work' ? n : count(e, 'work');
      const mk = (type: SetType) => ({ type, weight: null, reps: null });
      return { ...e, sets: [...Array(Math.max(0, warm)).fill(0).map(() => mk('warmup')), ...Array(Math.max(0, work)).fill(0).map(() => mk('working'))] };
    });
  const move = (i: number, d: number) => {
    const arr = [...r.exercises];
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setR({ ...r, exercises: arr });
  };

  return (
    <div className="page full">
      <PageHead
        title={existing ? 'Edit routine' : 'New routine'}
        right={
          <button
            className="btn primary sm"
            disabled={!r.name.trim()}
            onClick={() => {
              saveRoutine({ ...r, name: r.name.trim() });
              pop();
            }}
          >
            Save
          </button>
        }
      />
      <input placeholder="Routine name (e.g. Push)" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} className="mb" />
      {r.exercises.map((e, i) => (
        <div key={i} className="card">
          <div className="row">
            <div className="grow bold ex-title">{exName(e.exerciseId)}</div>
            <button className="icon-btn" onClick={() => move(i, -1)} aria-label="Move up"><IconUp /></button>
            <button className="icon-btn" onClick={() => move(i, 1)} aria-label="Move down"><IconDown /></button>
            <button className="icon-btn" onClick={() => setR({ ...r, exercises: r.exercises.filter((_, j) => j !== i) })} aria-label="Remove"><IconX /></button>
          </div>
          <Stepper label="Warm-up sets" value={count(e, 'warmup')} onChange={(n) => setCount(i, 'warmup', n)} />
          <Stepper label="Working sets" value={count(e, 'work')} onChange={(n) => setCount(i, 'work', n)} min={1} />
        </div>
      ))}
      <button className="btn block" onClick={() => setPicker(true)}>+ Add exercises</button>
      {picker && (
        <ExercisePicker
          onClose={() => setPicker(false)}
          onPick={(ids) =>
            setR((cur) => ({
              ...cur,
              exercises: [...cur.exercises, ...ids.map((exerciseId) => ({ exerciseId, sets: [1, 2, 3].map(() => ({ type: 'working' as SetType, weight: null, reps: null })) }))],
            }))
          }
        />
      )}
    </div>
  );
}

function Stepper({ label, value, onChange, min = 0 }: { label: string; value: number; onChange: (n: number) => void; min?: number }) {
  return (
    <div className="row between" style={{ marginTop: 8 }}>
      <span className="dim small">{label}</span>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn sm" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <span className="bold" style={{ width: 24, textAlign: 'center' }}>{value}</span>
        <button className="btn sm" onClick={() => onChange(Math.min(20, value + 1))}>+</button>
      </div>
    </div>
  );
}
