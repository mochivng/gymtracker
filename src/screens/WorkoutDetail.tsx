import { useState } from 'react';
import { PageHead } from '../components/PageHead';
import { Menu } from '../components/Sheet';
import { IconMore } from '../components/icons';
import { e1rm } from '../lib/oneRm';
import { doneSetCount, workoutPRs, workoutVolume } from '../lib/stats';
import { useStore } from '../lib/store';
import { fmtDate, fmtDuration, fmtVolume, fmtW } from '../lib/units';
import { routineFromWorkout } from '../lib/workouts';

export function WorkoutDetail({ id }: { id: string }) {
  const { workouts, exercises, settings, push, pop, deleteWorkout, saveRoutine } = useStore();
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState('');
  const w = workouts.find((x) => x.id === id);
  if (!w) return <div className="page"><PageHead title="Workout" /><div className="muted">Workout deleted.</div></div>;
  const unit = settings.unit;
  const prs = workoutPRs(w, workouts);
  const exName = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? '?';

  return (
    <div className="page">
      <PageHead
        title={w.name}
        right={
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Workout options">
            <IconMore />
          </button>
        }
      />
      <div className="muted small mb">{fmtDate(w.startedAt)}</div>
      <div className="stat-grid mb" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        <div className="stat"><div className="k">Duration</div><div className="v" style={{ fontSize: 17 }}>{fmtDuration((w.endedAt ?? w.startedAt) - w.startedAt)}</div></div>
        <div className="stat"><div className="k">Volume</div><div className="v" style={{ fontSize: 17 }}>{fmtVolume(workoutVolume(w), unit)}</div></div>
        <div className="stat"><div className="k">Sets</div><div className="v" style={{ fontSize: 17 }}>{doneSetCount(w)}</div></div>
      </div>
      {w.notes && <div className="card dim" style={{ whiteSpace: 'pre-wrap' }}>{w.notes}</div>}
      {toast && <div className="banner">{toast}</div>}

      {w.exercises.map((we) => {
        let n = 0;
        const exPrs = prs.filter((p) => p.exerciseId === we.exerciseId);
        return (
          <div key={we.id} className="card">
            <div className="row between">
              <button className="ex-title" onClick={() => push({ name: 'exercise', id: we.exerciseId })}>{exName(we.exerciseId)}</button>
              {exPrs.length > 0 && <span className="chip low">🏆 PR</span>}
            </div>
            {we.notes && <div className="small muted">{we.notes}</div>}
            {we.sets.map((s) => {
              const label = s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : s.type === 'failure' ? 'F' : String(++n);
              return (
                <div key={s.id} className="row small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                  <span className={`set-type ${s.type}`} style={{ width: 30, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{label}</span>
                  <span className="grow bold">
                    {s.weight ? `${fmtW(s.weight, unit)} ${unit}` : 'BW'} × {s.reps}
                  </span>
                  {s.weight && s.reps && s.type !== 'warmup' ? <span className="muted">e1RM {fmtW(e1rm(s.weight, s.reps), unit)}</span> : null}
                </div>
              );
            })}
          </div>
        );
      })}

      {menu && (
        <Menu
          onClose={() => setMenu(false)}
          items={[
            { label: 'Edit workout', onClick: () => push({ name: 'editWorkout', id: w.id }) },
            {
              label: 'Save as routine',
              onClick: () => {
                saveRoutine(routineFromWorkout(w));
                setToast('Saved as a routine on the Workout tab.');
              },
            },
            {
              label: 'Delete workout',
              danger: true,
              onClick: () => {
                if (confirm('Delete this workout? PRs and ranks will be recalculated.')) {
                  deleteWorkout(w.id);
                  pop();
                }
              },
            },
          ]}
        />
      )}
    </div>
  );
}
