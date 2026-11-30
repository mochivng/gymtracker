import { useState } from 'react';
import { PageHead } from '../components/PageHead';
import { TierEmblem } from '../components/TierEmblem';
import { DIVS, TIERS, confidenceFor, confidenceLabel } from '../lib/ranks';
import { useStore } from '../lib/store';
import type { Sex, StandardsFile } from '../lib/types';

export function StandardsEditor() {
  const { standards, setStandards, resetStandards, settings } = useStore();
  const [liftIdx, setLiftIdx] = useState(0);
  const [sex, setSex] = useState<Sex>(settings.sex);
  const [draft, setDraft] = useState<StandardsFile>(() => structuredClone(standards));
  const [dirty, setDirty] = useState(false);
  const lift = draft.lifts[liftIdx];
  const unitText = lift.metric === 'max_reps' ? 'reps' : '× bodyweight (e1RM)';

  const setVal = (tier: string, div: string, v: string) => {
    const n = Number(v);
    if (v !== '' && isNaN(n)) return;
    const next = structuredClone(draft);
    next.lifts[liftIdx][sex][tier][div] = v === '' ? 0 : n;
    setDraft(next);
    setDirty(true);
  };

  return (
    <div className="page full">
      <PageHead
        title="Rank standards"
        right={
          <button
            className="btn primary sm"
            disabled={!dirty}
            onClick={() => {
              setStandards(draft);
              setDirty(false);
            }}
          >
            Save
          </button>
        }
      />
      <select value={liftIdx} onChange={(e) => setLiftIdx(Number(e.target.value))} className="mb">
        {draft.lifts.map((l, i) => <option key={l.exercise} value={i}>{l.exercise}</option>)}
      </select>
      <div className="seg mb">
        {(['male', 'female'] as const).map((s) => (
          <button key={s} className={sex === s ? 'on' : ''} onClick={() => setSex(s)}>{s === 'male' ? 'Male' : 'Female'}</button>
        ))}
      </div>
      <div className="card small dim">
        <div>Metric: <b>{unitText}</b> · basis: <b>{lift.basis}</b> · confidence: <b>{confidenceLabel(confidenceFor(lift, sex))}</b></div>
        {lift.aliases.length > 0 && <div>Aliases: {lift.aliases.join(', ')}</div>}
        {lift.note && <div className="mt">{lift.note}</div>}
        <div className="mt">Each value is the minimum to reach that division.</div>
      </div>
      <div className="card">
        <table className="std-table">
          <thead>
            <tr>
              <th>Tier</th>
              {DIVS.map((d) => <th key={d} style={{ textAlign: 'center' }}>{d}</th>)}
            </tr>
          </thead>
          <tbody>
            {TIERS.map((t, ti) => (
              <tr key={t}>
                <td>
                  <div className="row" style={{ gap: 6 }}>
                    <TierEmblem pos={ti * 3} size={22} />
                    <span className="small">{t}</span>
                  </div>
                </td>
                {DIVS.map((d) => (
                  <td key={d}>
                    <input inputMode="decimal" defaultValue={lift[sex][t][d]} key={`${liftIdx}-${sex}-${t}-${d}-${lift[sex][t][d]}`} onBlur={(e) => setVal(t, d, e.target.value)} />
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="small">Master cap</td>
              <td colSpan={3}>
                <input
                  inputMode="decimal"
                  key={`${liftIdx}-${sex}-cap-${lift.masterCap[sex]}`}
                  defaultValue={lift.masterCap[sex]}
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    if (!(n > 0)) return;
                    const next = structuredClone(draft);
                    next.lifts[liftIdx].masterCap[sex] = n;
                    setDraft(next);
                    setDirty(true);
                  }}
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button
        className="btn danger block"
        onClick={() => {
          if (confirm('Reset ALL rank standards to the defaults from rank-standards.json?')) {
            resetStandards();
            setDraft(structuredClone(useStore.getState().standards));
            setDirty(false);
          }
        }}
      >
        Reset all to defaults
      </button>
    </div>
  );
}
