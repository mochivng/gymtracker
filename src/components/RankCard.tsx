import { useState } from 'react';
import { confidenceLabel, posLabel, tierOf, type RankResult } from '../lib/ranks';
import type { ExerciseStats } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Unit } from '../lib/types';
import { fmtW, toDisplay } from '../lib/units';
import { Sheet } from './Sheet';
import { TierEmblem, tierColor } from './TierEmblem';
import { IconInfo } from './icons';

export function neededText(r: RankResult, unit: Unit): string {
  if (!r.nextLabel) return 'Maxed out';
  if (r.neededKind === 'reps') return `${r.needed} rep${r.needed === 1 ? '' : 's'} to ${r.nextLabel}`;
  if (r.neededKind === 'pct') return `+${r.needed.toFixed(1)}% to ${r.nextLabel}`;
  const step = unit === 'lb' ? 1 : 0.5;
  const v = Math.max(step, Math.ceil(toDisplay(r.needed, unit) / step) * step);
  return `${v} ${unit} e1RM to ${r.nextLabel}`;
}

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

export function RankCard({ r, stats, title, onClick, compact }: { r: RankResult; stats?: ExerciseStats; title?: string; onClick?: () => void; compact?: boolean }) {
  const unit = useStore((s) => s.settings.unit);
  const [info, setInfo] = useState(false);
  const color = tierColor(tierOf(r.pos));
  const isReps = r.lift?.metric === 'max_reps';

  if (r.needsBodyweight) {
    return (
      <div className={`card ${onClick ? 'tap' : ''}`} onClick={onClick}>
        {title && <h3 className="mb">{title}</h3>}
        <div className="dim small">Add your bodyweight in Settings to see this rank.</div>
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
        <div className="row between small" style={{ marginTop: 6 }}>
          <span className="muted">{scoreText(r)}</span>
          <span className="dim">{neededText(r, unit)}</span>
        </div>
      </div>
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

function scoreText(r: RankResult) {
  if (r.kind === 'personal') return `+${r.score.toFixed(1)}% vs baseline`;
  if (r.neededKind === 'reps') return `${Math.round(r.score * 10) / 10} reps`;
  return `${r.score.toFixed(2)}× bodyweight`;
}
