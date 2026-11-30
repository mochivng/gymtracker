import { useMemo, useState } from 'react';
import { TierEmblem, tierColor } from '../components/TierEmblem';
import { useRankContext } from '../lib/hooks';
import { posLabel, tierOf } from '../lib/ranks';
import { doneSetCount, workoutPRs, workoutRankUps, workoutVolume } from '../lib/stats';
import { useStore } from '../lib/store';
import { fmtDuration, fmtVolume, fmtW } from '../lib/units';
import { routineFromWorkout } from '../lib/workouts';

const PR_LABEL = { weight: 'Heaviest weight', e1rm: 'Strongest set', volume: 'Best set volume', reps: 'Most reps' };

export function FinishScreen({ id }: { id: string }) {
  const { workouts, exercises, settings, setTab, saveRoutine } = useStore();
  const ctx = useRankContext();
  const w = workouts.find((x) => x.id === id);
  const [savedRoutine, setSavedRoutine] = useState(false);
  const prs = useMemo(() => (w ? workoutPRs(w, workouts) : []), [w, workouts]);
  const ups = useMemo(() => (w ? workoutRankUps(w, workouts, exercises, ctx) : []), [w, workouts, exercises, ctx]);
  const [upIdx, setUpIdx] = useState(0);
  if (!w) return null;
  const exName = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? '?';
  const unit = settings.unit;
  const up = ups[upIdx];

  return (
    <div className="page full">
      <h1 className="center" style={{ marginTop: 10 }}>Workout complete 💪</h1>
      <div className="center dim" style={{ marginBottom: 16 }}>{w.name}</div>

      {up && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="rankup" key={upIdx}>
            <div style={{ position: 'relative', ['--glow' as string]: tierColor(tierOf(up.to)) }}>
              <div className="ray" />
              <div className="emblem" style={{ position: 'relative' }}>
                <TierEmblem pos={up.to} size={130} />
              </div>
            </div>
            <div className="rise" style={{ marginTop: 14 }}>
              <div className="small muted bold">{up.from == null ? 'NEW RANK' : tierOf(up.from) !== tierOf(up.to) ? 'TIER UP!' : 'RANK UP!'}</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: tierColor(tierOf(up.to)) }}>{posLabel(up.to)}</div>
              <div className="dim">{exName(up.exerciseId)}</div>
              {up.from != null && <div className="small muted">from {posLabel(up.from)}</div>}
            </div>
          </div>
          {ups.length > 1 && (
            <div className="row between">
              <span className="small muted">{upIdx + 1} of {ups.length}</span>
              <button className="btn sm" onClick={() => setUpIdx((upIdx + 1) % ups.length)}>Next rank-up ›</button>
            </div>
          )}
        </div>
      )}

      <div className="stat-grid mb">
        <div className="stat"><div className="k">Duration</div><div className="v">{fmtDuration((w.endedAt ?? Date.now()) - w.startedAt)}</div></div>
        <div className="stat"><div className="k">Volume</div><div className="v">{fmtVolume(workoutVolume(w), unit)}</div></div>
        <div className="stat"><div className="k">Sets</div><div className="v">{doneSetCount(w)}</div></div>
        <div className="stat"><div className="k">PRs</div><div className="v">{prs.length}</div></div>
      </div>

      {prs.length > 0 && (
        <>
          <div className="section-title">New PRs 🏆</div>
          <div className="card">
            {prs.map((p, i) => (
              <div key={i} className="list-item">
                <div className="grow">
                  <div className="bold">{exName(p.exerciseId)}</div>
                  <div className="small muted">{PR_LABEL[p.kind]}</div>
                </div>
                <div className="bold" style={{ color: 'var(--accent)' }}>
                  {p.kind === 'reps' ? `${p.value} reps` : p.kind === 'e1rm' ? `${fmtW(p.value, unit)} ${unit} × ${p.reps}` : `${fmtW(p.value, unit)} ${unit}`}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="section-title">Exercises</div>
      <div className="card">
        {w.exercises.map((we) => (
          <div key={we.id} className="list-item">
            <div className="grow bold">{exName(we.exerciseId)}</div>
            <div className="small dim">{we.sets.length} sets</div>
          </div>
        ))}
      </div>

      {!w.routineId && (
        <button
          className="btn block mb"
          disabled={savedRoutine}
          onClick={() => {
            saveRoutine(routineFromWorkout(w));
            setSavedRoutine(true);
          }}
        >
          {savedRoutine ? 'Saved as routine ✓' : 'Save as routine'}
        </button>
      )}
      <button className="btn primary block" onClick={() => setTab('history')}>
        Done
      </button>
    </div>
  );
}
