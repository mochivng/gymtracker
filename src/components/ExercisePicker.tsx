import { useMemo, useState } from 'react';
import { uid } from '../lib/id';
import { useStore } from '../lib/store';
import { EQUIPMENT, MUSCLE_GROUPS, type Equipment, type Exercise, type MuscleGroup } from '../lib/types';
import { Sheet } from './Sheet';

export function matchesSearch(e: Exercise, q: string) {
  const n = q.trim().toLowerCase();
  if (!n) return true;
  return [e.name, ...e.aliases, e.equipment, e.muscle].some((s) => s.toLowerCase().includes(n));
}

/** Multi-select exercise picker with search, muscle filter, and "create custom". */
export function ExercisePicker({ onPick, onClose, multi = true }: { onPick: (ids: string[]) => void; onClose: () => void; multi?: boolean }) {
  const exercises = useStore((s) => s.exercises);
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'All'>('All');
  const [sel, setSel] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const list = useMemo(
    () =>
      exercises
        .filter((e) => (muscle === 'All' || e.muscle === muscle) && matchesSearch(e, q))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [exercises, q, muscle],
  );

  const toggle = (id: string) => {
    if (!multi) {
      onPick([id]);
      onClose();
      return;
    }
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  if (creating)
    return (
      <CustomExerciseSheet
        initialName={q}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          toggle(id);
        }}
      />
    );

  return (
    <Sheet
      title="Add exercises"
      onClose={onClose}
      right={
        multi && sel.length > 0 ? (
          <button
            className="btn primary sm"
            onClick={() => {
              onPick(sel);
              onClose();
            }}
          >
            Add {sel.length}
          </button>
        ) : undefined
      }
    >
      <input placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} className="mb" />
      <div className="filters">
        {(['All', ...MUSCLE_GROUPS] as const).map((m) => (
          <button key={m} className={muscle === m ? 'on' : ''} onClick={() => setMuscle(m)}>
            {m}
          </button>
        ))}
      </div>
      <button className="btn ghost block" onClick={() => setCreating(true)}>
        + Create custom exercise{q ? ` “${q}”` : ''}
      </button>
      {list.map((e) => {
        const on = sel.includes(e.id);
        return (
          <div key={e.id} className="list-item" onClick={() => toggle(e.id)} style={{ background: on ? 'rgba(255,181,71,.08)' : undefined }}>
            <div className="grow">
              <div className="bold">{e.name}</div>
              <div className="small muted">
                {e.muscle} · {e.equipment}
                {e.custom ? ' · Custom' : ''}
              </div>
            </div>
            {on && <span className="chip low">✓</span>}
          </div>
        );
      })}
    </Sheet>
  );
}

export function CustomExerciseSheet({ initialName = '', onClose, onCreated, existing }: { initialName?: string; onClose: () => void; onCreated?: (id: string) => void; existing?: Exercise }) {
  const save = useStore((s) => s.saveExercise);
  const [name, setName] = useState(existing?.name ?? initialName);
  const [aliases, setAliases] = useState(existing?.aliases.join(', ') ?? '');
  const [equipment, setEquipment] = useState<Equipment>(existing?.equipment ?? 'Barbell');
  const [muscle, setMuscle] = useState<MuscleGroup>(existing?.muscle ?? 'Chest');
  return (
    <Sheet title={existing ? 'Edit exercise' : 'New exercise'} onClose={onClose}>
      <div className="col" style={{ gap: 12 }}>
        <label className="col small dim">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label className="col small dim">
          Aliases (comma separated)
          <input value={aliases} onChange={(e) => setAliases(e.target.value)} />
        </label>
        <label className="col small dim">
          Equipment
          <select value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>
            {EQUIPMENT.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="col small dim">
          Muscle group
          <select value={muscle} onChange={(e) => setMuscle(e.target.value as MuscleGroup)}>
            {MUSCLE_GROUPS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <button
          className="btn primary block"
          disabled={!name.trim()}
          onClick={() => {
            const ex: Exercise = {
              ...(existing ?? { id: 'cx-' + uid(), custom: true }),
              name: name.trim(),
              aliases: aliases.split(',').map((s) => s.trim()).filter(Boolean),
              equipment,
              muscle,
            } as Exercise;
            save(ex);
            onCreated?.(ex.id);
            onClose();
          }}
        >
          Save
        </button>
      </div>
    </Sheet>
  );
}
