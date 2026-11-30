import { useState } from 'react';
import { RANK_MAX_REPS, confidenceLabel, posLabel, tierOf, type HistSession, type RankResult } from '../lib/ranks';
import type { ExerciseStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { rankTargets } from '../lib/targets';
import type { Unit } from '../lib/types';
import { fmtW } from '../lib/units';
import { Sheet } from './Sheet';
import { TierEmblem, tierColor } from './TierEmblem';
import { IconInfo } from './icons';

export function prText(st: ExerciseStats | undefined, unit: Unit, isReps: boolean): string {
  if (!st) return '—';
  if (isReps || st.bestWeight === 0) {
    if (st.bestWeight > 0) return `${st.maxReps} reps · +${fmtW(st.bestWeight, unit)} ${unit}`;
    return `${st.maxReps} reps`;
  }
  return `${fmtW(st.bestSet.weight, unit)} ${unit} × ${st.bestSet.reps}`;
}

export function Badges({ r }: { r: RankResult }) {
  return (
    <>
      {r.kind === 'personal' && <span className="chip personal">Personal</span>}
      {r.kind === 'parent' && <span className="chip">via {r.lift?.exercise}</span>}
      {r.confidence && <span className={`chip ${r.confidence.toLowerCase()}`}>{confidenceLabel(r.confidence)}</span>}
    </>
  );
}

export function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="bar">
      <div style={{ width: `${Math.round(value * 100)}%`, background: color }} />
    </div>
  );
}

export function RankCard({
  r,
  stats,
  sessions,
  title,
  onClick,
  compact,
}: {
  r: RankResult;
  stats?: ExerciseStats;
  sessions: HistSession[];
  title?: string;
  onClick?: () => void;
  compact?: boolean;
}) {
  const unit = useStore((s) => s.settings.unit);
  const [info, setInfo] = useState(false);
  const color = tierColor(tierOf(r.pos));
  const isReps = r.lift?.metric === 'max_reps';

  if (r.needsBodyweight || r.needsLowReps) {
    return (
      <div className={`card ${onClick ? 'tap' : ''}`} onClick={onClick}>
        <div className="row between mb">
          {title ? <h3>{title}</h3> : <h3>Unranked</h3>}
          <span className="chip">Unranked</span>
        </div>
        <div className="dim small">
          {r.needsBodyweight
            ? 'Add your bodyweight in Settings to see this rank.'
            : `Only sets of 1–${RANK_MAX_REPS} reps count toward rank (higher-rep 1RM estimates aren't reliable). Your sets so far are ${r.minRepsLogged}+ reps. Log one set of ${RANK_MAX_REPS} reps or fewer to get ranked.`}
        </div>
        <div className="small mt">PR: {prText(stats, unit, isReps)}</div>
      </div>
    );
  }

  return (
    <div className={`card ${onClick ? 'tap' : ''}`} onClick={onClick}>
      <div className="row">
        <TierEmblem pos={r.pos} size={compact ? 44 : 60} personal={r.kind === 'personal'} />
        <div className="grow col" style={{ gap: 4 }}>
          {title && <div className="bold ellipsis">{title}</div>}
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="bold" style={{ color, fontSize: compact ? 15 : 19 }}>
              {posLabel(r.pos)}
            </span>
            <Badges r={r} />
            {r.note && (
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                aria-label="About this standard"
                onClick={(e) => {
                  e.stopPropagation();
                  setInfo(true);
                }}
              >
                <IconInfo />
              </button>
            )}
          </div>
          <div className="small dim">PR {prText(stats, unit, isReps)}</div>
        </div>
      </div>
      <div className="mt">
        <ProgressBar value={r.progress} color={color} />
      </div>
      <NextUp r={r} sessions={sessions} compact={compact} isPullups={isReps} />
      {info && (
        <Sheet title={r.lift?.exercise ?? 'About'} onClose={() => setInfo(false)}>
          <p className="dim">{r.note}</p>
          {r.confidence === 'Low' && (
            <p className="small muted">“Provisional” means this standard is derived or a proxy, so treat the rank as an estimate.</p>
          )}
        </Sheet>
      )}
    </div>
  );
}

const setText = (w: number, reps: number, unit: Unit) => `${fmtW(w, unit)} ${unit} × ${reps}`;

/** "What do I have to lift?" in plain weight × reps. */
export function NextUp({ r, sessions, compact, isPullups }: { r: RankResult; sessions: HistSession[]; compact?: boolean; isPullups?: boolean }) {
  const unit = useStore((s) => s.settings.unit);
  if (!r.nextLabel) return <div className="small dim" style={{ marginTop: 8 }}>Top of Master. Nothing left to unlock.</div>;
  const t = rankTargets(r, sessions, unit);
  if (!t) return null;
  const toWhat = t.next === 'Master cap' ? 'fill the Master bar' : t.next;

  let main: string;
  let sub: string | null = null;
  if (t.reps != null) {
    main = `${t.reps} clean reps`;
    sub = isPullups ? 'bodyweight, in one set' : 'in one set';
  } else if (t.atLast?.reps != null) {
    main = setText(t.atLast.weight, t.atLast.reps, unit);
    sub = 'same weight as last time';
  } else {
    const o = t.options.find((x) => x.reps === 5) ?? t.options[0];
    main = setText(o.weight, o.reps, unit);
    sub = t.atLast ? `${fmtW(t.atLast.weight, unit)} ${unit} won't get there in ${RANK_MAX_REPS} reps, so go heavier` : null;
  }
  const others = t.options.filter((o) => `${setText(o.weight, o.reps, unit)}` !== main);

  return (
    <div style={{ marginTop: 10, background: 'var(--card2)', borderRadius: 10, padding: compact ? '8px 10px' : '10px 12px' }}>
      <div className="tiny muted bold" style={{ letterSpacing: '.05em' }}>TO REACH {toWhat.toUpperCase()}</div>
      <div className="row wrap" style={{ gap: 8, alignItems: 'baseline', marginTop: 2 }}>
        <span className="bold" style={{ fontSize: compact ? 17 : 20 }}>{main}</span>
        {sub && <span className="small muted">{sub}</span>}
      </div>
      {!compact && others.length > 0 && (
        <div className="small dim" style={{ marginTop: 4 }}>
          or {others.map((o) => setText(o.weight, o.reps, unit)).join(' · ')}
        </div>
      )}
    </div>
  );
}
