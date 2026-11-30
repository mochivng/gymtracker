import { useMemo, useState } from 'react';
import { ProgressBar, RankCard } from '../components/RankCard';
import { TierEmblem, tierColor } from '../components/TierEmblem';
import { useRanks } from '../lib/hooks';
import { isPlaced, posLabel, tierOf } from '../lib/ranks';
import { exerciseStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { MUSCLE_GROUPS, type MuscleGroup } from '../lib/types';

export function RanksTab() {
  const push = useStore((s) => s.push);
  const setTab = useStore((s) => s.setTab);
  const { entries, overall, history, ctx } = useRanks();
  const [muscle, setMuscle] = useState<MuscleGroup | 'All'>('All');
  const ranked = useMemo(
    () =>
      entries
        .filter((e) => e.rank && (muscle === 'All' || e.ex.muscle === muscle))
        .sort((a, b) => {
          const v = (r: typeof a.rank) => (isPlaced(r) ? r.pos + r.progress : -1);
          return v(b.rank) - v(a.rank);
        }),
    [entries, muscle],
  );
  const musclesPresent = new Set(entries.map((e) => e.ex.muscle));

  return (
    <div className="page">
      <div className="page-head">
        <h1>Ranks</h1>
      </div>

      {!ctx.bw && (
        <button className="banner" style={{ width: '100%', textAlign: 'left' }} onClick={() => setTab('settings')}>
          Add your bodyweight in Settings. Ranks are based on strength relative to bodyweight →
        </button>
      )}

      <div className="card" style={{ background: 'linear-gradient(160deg, #1e2330, #141821)' }}>
        <div className="small muted bold">OVERALL RANK</div>
        {overall.pos == null ? (
          <div className="dim mt small">Log bench press, squat, deadlift, overhead press or pull-ups to get an overall rank.</div>
        ) : (
          <>
            <div className="row mt">
              <TierEmblem pos={overall.pos} size={76} />
              <div className="grow">
                <div style={{ fontSize: 26, fontWeight: 900, color: tierColor(tierOf(overall.pos)) }}>{posLabel(overall.pos)}</div>
                <div className="small muted">Average of your main lifts</div>
              </div>
            </div>
            <div className="mt">
              <ProgressBar value={overall.progress} color={tierColor(tierOf(overall.pos))} />
            </div>
          </>
        )}
        <div className="row wrap mt" style={{ gap: 6 }}>
          {overall.parts.map((p) => (
            <span key={p.key} className="chip" style={{ color: p.pos != null ? tierColor(tierOf(Math.floor(p.pos))) : undefined }}>
              {p.label}: {p.pos != null ? posLabel(Math.floor(p.pos)) : '—'}
            </span>
          ))}
        </div>
      </div>

      <div className="filters mt">
        {(['All', ...MUSCLE_GROUPS.filter((m) => musclesPresent.has(m))] as const).map((m) => (
          <button key={m} className={muscle === m ? 'on' : ''} onClick={() => setMuscle(m)}>{m}</button>
        ))}
      </div>

      {ranked.length === 0 && <div className="card muted small">No ranked exercises yet. Finish a workout to see your ranks.</div>}
      {ranked.map(({ ex, rank }) => (
        <RankCard key={ex.id} r={rank!} title={ex.name} compact sessions={history.get(ex.id) ?? []} stats={exerciseStats(history.get(ex.id) ?? [])} onClick={() => push({ name: 'exercise', id: ex.id })} />
      ))}
    </div>
  );
}
