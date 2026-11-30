import { useMemo, useState } from 'react';
import { CustomExerciseSheet, matchesSearch } from '../components/ExercisePicker';
import { TierEmblem } from '../components/TierEmblem';
import { useRanks } from '../lib/hooks';
import { posLabel } from '../lib/ranks';
import { useStore } from '../lib/store';
import { MUSCLE_GROUPS, type MuscleGroup } from '../lib/types';

export function ExercisesTab() {
  const { exercises, push } = useStore();
  const { entries, history } = useRanks();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'All'>('All');
  const [creating, setCreating] = useState(false);
  const rankMap = useMemo(() => new Map(entries.map((e) => [e.ex.id, e.rank])), [entries]);

  const list = exercises
    .filter((e) => (muscle === 'All' || e.muscle === muscle) && matchesSearch(e, q))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="page">
      <div className="page-head">
        <h1>Exercises</h1>
        <button className="btn ghost sm" onClick={() => setCreating(true)}>+ Custom</button>
      </div>
      <input placeholder={`Search ${exercises.length} exercises`} value={q} onChange={(e) => setQ(e.target.value)} className="mb" />
      <div className="filters">
        {(['All', ...MUSCLE_GROUPS] as const).map((m) => (
          <button key={m} className={muscle === m ? 'on' : ''} onClick={() => setMuscle(m)}>{m}</button>
        ))}
      </div>
      <div className="card" style={{ padding: '2px 12px' }}>
        {list.map((e) => {
          const r = rankMap.get(e.id);
          return (
            <div key={e.id} className="list-item" onClick={() => push({ name: 'exercise', id: e.id })} style={{ cursor: 'pointer' }}>
              <div className="grow">
                <div className="bold">{e.name}</div>
                <div className="small muted">
                  {e.muscle} · {e.equipment}
                  {e.custom ? ' · Custom' : ''}
                  {history.get(e.id) ? ` · ${history.get(e.id)!.length} sessions` : ''}
                </div>
              </div>
              {r && !r.needsBodyweight && (
                <div className="row" style={{ gap: 6 }}>
                  <span className="small dim">{posLabel(r.pos)}</span>
                  <TierEmblem pos={r.pos} size={30} personal={r.kind === 'personal'} />
                </div>
              )}
            </div>
          );
        })}
        {list.length === 0 && <div className="muted small" style={{ padding: 16 }}>No matches.</div>}
      </div>
      {creating && <CustomExerciseSheet initialName={q} onClose={() => setCreating(false)} onCreated={(id) => push({ name: 'exercise', id })} />}
    </div>
  );
}
