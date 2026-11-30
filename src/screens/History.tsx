import { useMemo } from 'react';
import { doneSetCount, workoutPRs, workoutVolume } from '../lib/stats';
import { useStore } from '../lib/store';
import { fmtDate, fmtDuration, fmtVolume } from '../lib/units';
import { BackupReminder } from './WorkoutTab';

export function HistoryTab() {
  const { workouts, exercises, settings, push } = useStore();
  const sorted = useMemo(() => [...workouts].sort((a, b) => b.startedAt - a.startedAt), [workouts]);
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? '?';
  const prCounts = useMemo(() => new Map(workouts.map((w) => [w.id, workoutPRs(w, workouts).length])), [workouts]);

  return (
    <div className="page">
      <div className="page-head">
        <h1>History</h1>
      </div>
      <BackupReminder />
      {sorted.length === 0 && <div className="card muted">No workouts yet. Finish a workout and it shows up here.</div>}
      {sorted.map((w) => (
        <div key={w.id} className="card tap" onClick={() => push({ name: 'workout', id: w.id })}>
          <div className="row between">
            <h3 className="ellipsis">{w.name}</h3>
            {(prCounts.get(w.id) ?? 0) > 0 && <span className="chip low">🏆 {prCounts.get(w.id)} PR</span>}
          </div>
          <div className="small muted" style={{ margin: '2px 0 8px' }}>{fmtDate(w.startedAt)}</div>
          <div className="row small dim" style={{ gap: 16 }}>
            <span>⏱ {fmtDuration((w.endedAt ?? w.startedAt) - w.startedAt)}</span>
            <span>⚖ {fmtVolume(workoutVolume(w), settings.unit)}</span>
            <span>{doneSetCount(w)} sets</span>
          </div>
          <div className="small muted mt ellipsis">{w.exercises.map((e) => `${e.sets.length}× ${exName(e.exerciseId)}`).join(' · ')}</div>
        </div>
      ))}
    </div>
  );
}
