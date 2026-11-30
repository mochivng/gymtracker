import { useEffect, useRef } from 'react';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { IconBack } from '../components/icons';
import { useNow } from '../lib/hooks';
import { restDoneAlert } from '../lib/sound';
import { doneSetCount, workoutVolume } from '../lib/stats';
import { useStore } from '../lib/store';
import type { ActiveWorkout, Workout } from '../lib/types';
import { fmtClock, fmtDuration, fmtVolume } from '../lib/units';
import { finishActive } from '../lib/workouts';

export function ActiveWorkoutScreen() {
  const active = useStore((s) => s.active);
  const updateActive = useStore((s) => s.updateActive);
  const setActive = useStore((s) => s.setActive);
  const unit = useStore((s) => s.settings.unit);
  const { pop, replaceTop } = useStore();
  const now = useNow(500);

  if (!active) {
    return (
      <div className="page full">
        <div className="muted">No workout in progress.</div>
        <button className="btn mt" onClick={pop}>Back</button>
      </div>
    );
  }

  const onChange = (fn: (w: Workout) => Workout) => updateActive((a) => fn(a) as ActiveWorkout);
  const total = active.exercises.reduce((n, e) => n + e.sets.length, 0);
  const done = doneSetCount(active);

  const finish = () => {
    if (done === 0) {
      if (confirm('No sets are completed. Discard this workout?')) {
        setActive(null);
        pop();
      }
      return;
    }
    if (done < total && !confirm(`${total - done} incomplete set(s) will be discarded. Finish workout?`)) return;
    const w = finishActive();
    if (w) replaceTop({ name: 'finish', id: w.id });
  };

  return (
    <div className="page full" style={{ paddingBottom: 'calc(var(--safe-bottom) + 110px)' }}>
      <div className="page-head">
        <button className="icon-btn" onClick={pop} aria-label="Minimize" style={{ marginLeft: -10 }}>
          <IconBack />
        </button>
        <div className="grow" />
        <button className="btn primary sm" onClick={finish}>
          Finish
        </button>
      </div>
      <input
        value={active.name}
        onChange={(e) => onChange((w) => ({ ...w, name: e.target.value }))}
        style={{ fontSize: 22, fontWeight: 800, background: 'transparent', border: 'none', padding: '0 0 6px' }}
      />
      <div className="stat-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', marginBottom: 14 }}>
        <div className="stat"><div className="k">Duration</div><div className="v" style={{ fontSize: 17 }}>{fmtDuration(now - active.startedAt)}</div></div>
        <div className="stat"><div className="k">Volume</div><div className="v" style={{ fontSize: 17 }}>{fmtVolume(workoutVolume(active), unit)}</div></div>
        <div className="stat"><div className="k">Sets</div><div className="v" style={{ fontSize: 17 }}>{done}/{total}</div></div>
      </div>

      <WorkoutEditor workout={active} onChange={onChange} mode="active" />

      <div className="section-title">Workout notes</div>
      <textarea placeholder="How did it go?" value={active.notes} onChange={(e) => onChange((w) => ({ ...w, notes: e.target.value }))} />

      <button
        className="btn danger block mt"
        onClick={() => {
          if (confirm('Discard this workout? Logged sets will be lost.')) {
            setActive(null);
            pop();
          }
        }}
      >
        Discard workout
      </button>

      <RestPill active={active} now={now} />
    </div>
  );
}

function RestPill({ active, now }: { active: ActiveWorkout; now: number }) {
  const updateActive = useStore((s) => s.updateActive);
  const soundOn = useStore((s) => s.settings.soundOn);
  const alerted = useRef<number | null>(null);
  const ends = active.restEndsAt;
  const left = ends ? (ends - now) / 1000 : 0;

  useEffect(() => {
    if (ends && left <= 0 && alerted.current !== ends) {
      alerted.current = ends;
      // Only alert if it finished recently (not when reopening the app much later)
      if (now - ends < 5000) restDoneAlert(soundOn);
    }
  }, [ends, left, now, soundOn]);

  // auto-hide 4s after done
  useEffect(() => {
    if (ends && now - ends > 4000) updateActive((a) => ({ ...a, restEndsAt: undefined }));
  }, [ends, now, updateActive]);

  if (!ends) return null;
  const isDone = left <= 0;
  const adj = (d: number) => updateActive((a) => ({ ...a, restEndsAt: Math.max(Date.now(), (a.restEndsAt ?? Date.now()) + d * 1000) }));
  return (
    <div className={`rest-pill ${isDone ? 'done' : ''}`}>
      <span style={{ minWidth: 56 }}>{isDone ? 'Rest done' : fmtClock(left)}</span>
      {!isDone && (
        <>
          <button className="btn sm" onClick={() => adj(-15)}>−15</button>
          <button className="btn sm" onClick={() => adj(15)}>+15</button>
        </>
      )}
      <button className="btn sm" onClick={() => updateActive((a) => ({ ...a, restEndsAt: undefined }))}>
        {isDone ? 'OK' : 'Skip'}
      </button>
    </div>
  );
}
