import { useState } from 'react';
import { Menu } from '../components/Sheet';
import { IconMore } from '../components/icons';
import { uid } from '../lib/id';
import { useStore } from '../lib/store';
import type { Routine } from '../lib/types';
import { startEmptyWorkout, startRoutine } from '../lib/workouts';

export function BackupReminder() {
  const last = useStore((s) => s.settings.lastBackupAt);
  const hasData = useStore((s) => s.workouts.length > 0);
  const setTab = useStore((s) => s.setTab);
  const days = last ? (Date.now() - last) / 86400000 : Infinity;
  if (!hasData || days < 14) return null;
  return (
    <button className="banner" style={{ width: '100%', textAlign: 'left' }} onClick={() => setTab('settings')}>
      {last ? `Your last backup was ${Math.floor(days)} days ago.` : "You haven't backed up yet."} Tap to export a backup →
    </button>
  );
}

export function WorkoutTab() {
  const { routines, exercises, active, push, saveRoutine, deleteRoutine, reorderRoutines } = useStore();
  const [menuFor, setMenuFor] = useState<Routine | null>(null);
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? '?';

  const startGuard = (fn: () => void) => {
    if (active) {
      if (!confirm('A workout is already in progress. Discard it and start a new one?')) return;
    }
    fn();
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Workout</h1>
      </div>
      <BackupReminder />
      <button className="btn primary block" onClick={() => (active ? push({ name: 'active' }) : startEmptyWorkout())}>
        {active ? 'Resume workout' : '+ Start empty workout'}
      </button>

      <div className="row between" style={{ marginTop: 22 }}>
        <div className="section-title" style={{ margin: 0 }}>Routines</div>
        <button className="btn ghost sm" onClick={() => push({ name: 'routine', id: null })}>
          + New routine
        </button>
      </div>
      {routines.length === 0 && <div className="card muted small">No routines yet. Create one (e.g. Push / Pull / Legs) to start workouts faster.</div>}
      {routines.map((r) => (
        <div key={r.id} className="card">
          <div className="row">
            <div className="grow">
              <h3>{r.name}</h3>
              <div className="small muted" style={{ marginTop: 4 }}>
                {r.exercises.map((e) => exName(e.exerciseId)).join(', ') || 'No exercises'}
              </div>
            </div>
            <button className="icon-btn" onClick={() => setMenuFor(r)} aria-label="Routine options">
              <IconMore />
            </button>
          </div>
          <button className="btn block mt" onClick={() => startGuard(() => startRoutine(r))}>
            Start routine
          </button>
        </div>
      ))}

      {menuFor && (
        <Menu
          title={menuFor.name}
          onClose={() => setMenuFor(null)}
          items={[
            { label: 'Edit', onClick: () => push({ name: 'routine', id: menuFor.id }) },
            { label: 'Duplicate', onClick: () => saveRoutine({ ...structuredClone(menuFor), id: uid(), name: menuFor.name + ' (copy)', order: routines.length }) },
            ...(routines.indexOf(menuFor) > 0
              ? [{ label: 'Move up', onClick: () => { const ids = routines.map((r) => r.id); const i = ids.indexOf(menuFor.id); [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; reorderRoutines(ids); } }]
              : []),
            ...(routines.indexOf(menuFor) < routines.length - 1
              ? [{ label: 'Move down', onClick: () => { const ids = routines.map((r) => r.id); const i = ids.indexOf(menuFor.id); [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; reorderRoutines(ids); } }]
              : []),
            { label: 'Delete', danger: true, onClick: () => confirm(`Delete routine “${menuFor.name}”?`) && deleteRoutine(menuFor.id) },
          ]}
        />
      )}
    </div>
  );
}
