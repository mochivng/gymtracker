import { useMemo, useState } from 'react';
import { ProgressBar, RankCard } from '../components/RankCard';
import { TierEmblem, tierColor } from '../components/TierEmblem';
import { useRanks } from '../lib/hooks';
import { BODY_PARTS, bodyPartOf, groupRank, isPlaced, posLabel, tierOf, type BodyPart } from '../lib/ranks';
import { exerciseStats } from '../lib/stats';
import { useStore } from '../lib/store';

type Filter = 'All' | BodyPart;

export function RanksTab() {
  const push = useStore((s) => s.push);
  const setTab = useStore((s) => s.setTab);
  const { entries, overall, history, ctx } = useRanks();
  const [filter, setFilter] = useState<Filter>('All');

  const inFilter = useMemo(
    () => entries.filter((e) => e.rank && (filter === 'All' || bodyPartOf(e.ex.muscle) === filter)),
    [entries, filter],
  );
  const ranked = useMemo(
    () =>
      [...inFilter].sort((a, b) => {
        const v = (r: typeof a.rank) => (isPlaced(r) ? r.pos + r.progress : -1);
        return v(b.rank) - v(a.rank);
      }),
    [inFilter],
  );

  const gw = useStore((s) => s.settings.groupWeights);
  const byPart = useMemo(
    () => BODY_PARTS.map((part) => ({ part, ...groupRank(entries.filter((e) => bodyPartOf(e.ex.muscle) === part), gw) })),
    [entries, gw],
  );
  const weightNote = `Weighted: compounds ${gw.compound}×, isolation ${gw.isolation}×, Provisional ×${gw.provisional}`;
  const scored = byPart.filter((g) => g.pos != null);
  const weakest = scored.length > 1 ? scored.reduce((a, b) => (b.pos! + b.progress < a.pos! + a.progress ? b : a)).part : null;
  const current = filter === 'All' ? null : byPart.find((g) => g.part === filter)!;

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

      <div className="filters">
        {(['All', ...BODY_PARTS] as const).map((m) => (
          <button key={m} className={filter === m ? 'on' : ''} onClick={() => setFilter(m)}>{m}</button>
        ))}
      </div>

      <div className="card" style={{ background: 'linear-gradient(160deg, #1e2330, #141821)' }}>
        {current ? (
          <>
            <div className="small muted bold">{current.part.toUpperCase()} RANK</div>
            {current.pos == null ? (
              <div className="dim mt small">
                No ranked {current.part.toLowerCase()} exercises yet.
                {current.personal > 0 && ' Exercises with a Personal rank don’t count here. Give them a parent lift on their page to include them.'}
              </div>
            ) : (
              <BigRank pos={current.pos} progress={current.progress} sub={`From ${current.count} ranked ${current.part.toLowerCase()} exercise${current.count === 1 ? '' : 's'}`} />
            )}
            {current.pos != null && (
              <button className="tiny muted mt" style={{ textAlign: 'left', display: 'block' }} onClick={() => setTab('settings')}>
                {weightNote} · edit in Settings
              </button>
            )}
            {current.pos != null && current.personal > 0 && (
              <div className="tiny muted mt">{current.personal} Personal-rank exercise{current.personal === 1 ? '' : 's'} not included (they measure your own progress, not strength vs. bodyweight).</div>
            )}
            {current.part === weakest && <div className="small mt" style={{ color: 'var(--accent)' }}>Your weakest muscle group right now.</div>}
          </>
        ) : (
          <>
            <div className="small muted bold">OVERALL RANK</div>
            {overall.pos == null ? (
              <div className="dim mt small">Log bench press, squat, deadlift, overhead press or pull-ups to get an overall rank.</div>
            ) : (
              <BigRank pos={overall.pos} progress={overall.progress} sub="Average of your main lifts" />
            )}
            <div className="row wrap mt" style={{ gap: 6 }}>
              {overall.parts.map((p) => (
                <span key={p.key} className="chip" style={{ color: p.pos != null ? tierColor(tierOf(Math.floor(p.pos))) : undefined }}>
                  {p.label}: {p.pos != null ? posLabel(Math.floor(p.pos)) : '—'}
                </span>
              ))}
            </div>

            <div className="small muted bold" style={{ marginTop: 16 }}>BY MUSCLE GROUP</div>
            <div className="col" style={{ gap: 2, marginTop: 6 }}>
              {byPart.map((g) => (
                <button key={g.part} className="row" style={{ padding: '7px 0', textAlign: 'left' }} onClick={() => setFilter(g.part)}>
                  <span style={{ width: 84 }} className="small bold">{g.part}</span>
                  {g.pos != null ? (
                    <>
                      <TierEmblem pos={g.pos} size={22} />
                      <span className="small grow row" style={{ gap: 6, color: tierColor(tierOf(g.pos)), whiteSpace: 'nowrap' }}>
                        {posLabel(g.pos)}
                        {g.part === weakest && <span className="chip low">weakest</span>}
                      </span>
                      <span style={{ width: 70 }}>
                        <ProgressBar value={(g.pos + g.progress + 1) / 24} color={tierColor(tierOf(g.pos))} />
                      </span>
                    </>
                  ) : (
                    <span className="small muted grow">not ranked yet</span>
                  )}
                </button>
              ))}
            </div>
            <div className="tiny muted" style={{ marginTop: 6 }}>{weightNote}</div>
          </>
        )}
      </div>

      {ranked.length === 0 && (
        <div className="card muted small">{filter === 'All' ? 'No ranked exercises yet. Finish a workout to see your ranks.' : `No ${filter.toLowerCase()} exercises logged yet.`}</div>
      )}
      {ranked.map(({ ex, rank }) => (
        <RankCard
          key={ex.id}
          r={rank!}
          title={ex.name}
          compact
          sessions={history.get(ex.id) ?? []}
          stats={exerciseStats(history.get(ex.id) ?? [])}
          onClick={() => push({ name: 'exercise', id: ex.id })}
        />
      ))}
    </div>
  );
}

function BigRank({ pos, progress, sub }: { pos: number; progress: number; sub: string }) {
  const color = tierColor(tierOf(pos));
  return (
    <>
      <div className="row mt">
        <TierEmblem pos={pos} size={76} />
        <div className="grow">
          <div style={{ fontSize: 26, fontWeight: 900, color }}>{posLabel(pos)}</div>
          <div className="small muted">{sub}</div>
        </div>
      </div>
      <div className="mt">
        <ProgressBar value={progress} color={color} />
      </div>
    </>
  );
}
