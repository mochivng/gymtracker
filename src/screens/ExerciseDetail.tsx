import { useMemo, useState } from 'react';
import { CustomExerciseSheet } from '../components/ExercisePicker';
import { LineChart } from '../components/LineChart';
import { PageHead } from '../components/PageHead';
import { RankCard } from '../components/RankCard';
import { useBasisHint, useRanks } from '../lib/hooks';
import { findLift } from '../lib/ranks';
import { exerciseStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { fmtShortDate, fmtW, toDisplay } from '../lib/units';

export function ExerciseDetail({ id }: { id: string }) {
  const { exercises, standards, settings, workouts, deleteExercise, pop, push } = useStore();
  const { entries, history } = useRanks();
  const ex = exercises.find((e) => e.id === id);
  const sessions = history.get(id) ?? [];
  const stats = useMemo(() => exerciseStats(sessions), [sessions]);
  const [editing, setEditing] = useState(false);
  const hint = useBasisHint(ex);
  if (!ex) return <div className="page"><PageHead title="Exercise" /><div className="muted">Exercise not found.</div></div>;

  const unit = settings.unit;
  const rank = entries.find((e) => e.ex.id === id)?.rank ?? null;
  const direct = findLift(standards, [ex.name, ...ex.aliases]);
  const isReps = direct?.metric === 'max_reps' || (stats.bestWeight === 0 && stats.maxReps > 0);
  const series = stats.series.filter((p) => (isReps ? p.reps > 0 : p.e1rm > 0)).map((p) => ({ x: p.date, y: isReps ? p.reps : toDisplay(p.e1rm, unit) }));
  const repKeys = Object.keys(stats.repPRs).map(Number).sort((a, b) => a - b);
  const usedIn = workouts.filter((w) => w.exercises.some((we) => we.exerciseId === id)).length;

  return (
    <div className="page">
      <PageHead title={ex.name} />
      <div className="small muted mb">
        {ex.muscle} · {ex.equipment}
        {ex.aliases.length ? ` · also: ${ex.aliases.join(', ')}` : ''}
      </div>
      {hint && <div className="small dim mb">ℹ️ {hint}</div>}

      {rank ? <RankCard r={rank} stats={stats} /> : <div className="card muted small">Log a working set to get a rank.</div>}

      {sessions.length > 0 && (
        <>
          <div className="stat-grid">
            {isReps ? (
              <>
                <div className="stat"><div className="k">Max reps</div><div className="v">{stats.maxReps}</div></div>
                <div className="stat"><div className="k">Heaviest added</div><div className="v">{stats.bestWeight ? fmtW(stats.bestWeight, unit, true) : '—'}</div></div>
              </>
            ) : (
              <>
                <div className="stat"><div className="k">Best weight</div><div className="v">{fmtW(stats.bestWeight, unit, true)}</div></div>
                <div className="stat"><div className="k">Best est. 1RM</div><div className="v">{fmtW(stats.bestE1rm, unit, true)}</div></div>
                <div className="stat"><div className="k">Best set volume</div><div className="v">{fmtW(stats.bestVolume, unit, true)}</div></div>
                <div className="stat"><div className="k">Max reps</div><div className="v">{stats.maxReps}</div></div>
              </>
            )}
          </div>

          <div className="section-title">{isReps ? 'Best reps over time' : 'Estimated 1RM over time'}</div>
          <div className="card">
            <LineChart points={series} unitLabel={isReps ? 'reps' : unit} />
          </div>

          {repKeys.length > 0 && (
            <>
              <div className="section-title">Rep PRs</div>
              <div className="card" style={{ padding: '4px 14px' }}>
                {repKeys.map((r) => (
                  <div key={r} className="list-item" style={{ minHeight: 40, padding: '8px 0' }}>
                    <span className="grow dim">{r} rep{r > 1 ? 's' : ''}</span>
                    <span className="bold">{fmtW(stats.repPRs[r], unit, true)}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="section-title">History</div>
          <div className="card" style={{ padding: '4px 14px' }}>
            {[...sessions].reverse().slice(0, 30).map((se) => (
              <div key={se.workoutId} className="list-item" style={{ cursor: 'pointer' }} onClick={() => push({ name: 'workout', id: se.workoutId })}>
                <span className="dim small" style={{ width: 60 }}>{fmtShortDate(se.date)}</span>
                <span className="grow small">
                  {se.sets.filter((s) => s.type !== 'warmup').map((s) => `${s.weight ? fmtW(s.weight, unit) : 'BW'}×${s.reps}`).join(', ')}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {!direct && <ParentLiftEditor exId={ex.id} />}

      {ex.custom && (
        <div className="row mt">
          <button className="btn grow" onClick={() => setEditing(true)}>Edit exercise</button>
          <button
            className="btn danger grow"
            onClick={() => {
              if (usedIn > 0) return alert(`This exercise is used in ${usedIn} workout(s). Delete those first or keep it.`);
              if (confirm(`Delete “${ex.name}”?`)) {
                deleteExercise(ex.id);
                pop();
              }
            }}
          >
            Delete
          </button>
        </div>
      )}
      {editing && <CustomExerciseSheet existing={ex} onClose={() => setEditing(false)} onCreated={() => {}} />}
    </div>
  );
}

function ParentLiftEditor({ exId }: { exId: string }) {
  const { exercises, standards, saveExercise } = useStore();
  const ex = exercises.find((e) => e.id === exId)!;
  const [ratio, setRatio] = useState(String(ex.parentRatio ?? 1));
  const lifts = standards.lifts.filter((l) => l.metric === 'e1rm_bodyweight_ratio').map((l) => l.exercise).sort();
  return (
    <>
      <div className="section-title">Rank source</div>
      <div className="card col" style={{ gap: 10 }}>
        <div className="small dim">
          This exercise has no published standard. Pick a parent lift to inherit its thresholds, or leave it on <b>Personal</b> rank (your % e1RM gain
          over your best of the first 3 sessions).
        </div>
        <select value={ex.parentLift ?? ''} onChange={(e) => saveExercise({ ...ex, parentLift: e.target.value || undefined, parentRatio: Number(ratio) || 1 })}>
          <option value="">Personal rank (no parent)</option>
          {lifts.map((l) => <option key={l} value={l}>Parent: {l}</option>)}
        </select>
        {ex.parentLift && (
          <label className="col small dim">
            Conversion ratio: your e1RM × ratio = equivalent {ex.parentLift} e1RM
            <input
              inputMode="decimal"
              value={ratio}
              onChange={(e) => {
                setRatio(e.target.value);
                const n = Number(e.target.value);
                if (n > 0) saveExercise({ ...ex, parentRatio: n });
              }}
            />
            <span className="tiny muted">e.g. Incline Bench → Bench Press ≈ 1.2; Front Squat → Squat ≈ 1.2; Dumbbell Bench (per DB) → Bench ≈ 2.4</span>
          </label>
        )}
      </div>
    </>
  );
}
