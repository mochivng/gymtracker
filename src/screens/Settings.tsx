import { useRef, useState } from 'react';
import { exportBackup, importBackup } from '../lib/backup';
import { TIERS } from '../lib/ranks';
import { useStore } from '../lib/store';
import { DEFAULT_GROUP_WEIGHTS } from '../lib/types';
import { fmtClock, fmtDate, fmtW, fromDisplay } from '../lib/units';

export function SettingsTab() {
  const { settings, updateSettings, bodyweight, addBodyweight, deleteBodyweight, push, standardsEdited, init } = useStore();
  const [bw, setBw] = useState('');
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [weightsKey, setWeightsKey] = useState(0);
  const gw = settings.groupWeights;
  const unit = settings.unit;
  const sortedBw = [...bodyweight].sort((a, b) => b.date - a.date);
  const backupAge = settings.lastBackupAt ? Math.floor((Date.now() - settings.lastBackupAt) / 86400000) : null;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Settings</h1>
      </div>

      <div className="section-title">Profile</div>
      <div className="card col" style={{ gap: 14 }}>
        <div className="row between">
          <span>Units</span>
          <div className="seg" style={{ width: 150 }}>
            {(['lb', 'kg'] as const).map((u) => (
              <button key={u} className={unit === u ? 'on' : ''} onClick={() => updateSettings({ unit: u })}>{u}</button>
            ))}
          </div>
        </div>
        <div className="row between">
          <span>Sex (for standards)</span>
          <div className="seg" style={{ width: 190 }}>
            {(['male', 'female'] as const).map((s) => (
              <button key={s} className={settings.sex === s ? 'on' : ''} onClick={() => updateSettings({ sex: s })}>{s === 'male' ? 'Male' : 'Female'}</button>
            ))}
          </div>
        </div>
        <div className="row between">
          <span>Default rest</span>
          <select style={{ width: 120 }} value={settings.defaultRestSec} onChange={(e) => updateSettings({ defaultRestSec: Number(e.target.value) })}>
            {[30, 45, 60, 90, 120, 150, 180, 240, 300].map((s) => <option key={s} value={s}>{fmtClock(s)}</option>)}
          </select>
        </div>
        <div className="row between">
          <span>Rest timer sound</span>
          <div className="seg" style={{ width: 150 }}>
            <button className={settings.soundOn ? 'on' : ''} onClick={() => updateSettings({ soundOn: true })}>On</button>
            <button className={!settings.soundOn ? 'on' : ''} onClick={() => updateSettings({ soundOn: false })}>Off</button>
          </div>
        </div>
      </div>

      <div className="section-title">Bodyweight</div>
      <div className="card">
        <div className="row">
          <input inputMode="decimal" placeholder={`Today's bodyweight (${unit})`} value={bw} onChange={(e) => setBw(e.target.value.replace(',', '.'))} />
          <button
            className="btn primary"
            disabled={!(Number(bw) > 0)}
            onClick={() => {
              addBodyweight(fromDisplay(Number(bw), unit));
              setBw('');
            }}
          >
            Add
          </button>
        </div>
        <div className="small muted" style={{ marginTop: 8 }}>Ranks use your most recent entry.</div>
        {sortedBw.slice(0, 20).map((e, i) => (
          <div key={e.id} className="list-item" style={{ minHeight: 44, padding: '8px 0' }}>
            <span className="grow dim small">{fmtDate(e.date)}{i === 0 ? ' · current' : ''}</span>
            <span className="bold">{fmtW(e.kg, unit, true)}</span>
            <button className="btn sm danger" onClick={() => confirm('Delete this entry?') && deleteBodyweight(e.id)}>✕</button>
          </div>
        ))}
      </div>

      <div className="section-title">Rank system</div>
      <div className="card col" style={{ gap: 10 }}>
        <button className="btn block" onClick={() => push({ name: 'standards' })}>
          Edit rank standards{standardsEdited ? ' (customised)' : ''}
        </button>
        <div className="small dim">Personal rank thresholds (% e1RM gain over baseline at the start of each tier):</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {TIERS.map((t, i) => (
            <label key={t} className="col tiny muted" style={{ width: 'calc(25% - 6px)' }}>
              {t}
              <input
                inputMode="decimal"
                value={settings.personalThresholds[i]}
                disabled={i === 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (isNaN(v)) return;
                  const arr = [...settings.personalThresholds];
                  arr[i] = v;
                  updateSettings({ personalThresholds: arr });
                }}
                style={{ padding: '8px 4px', textAlign: 'center' }}
              />
            </label>
          ))}
        </div>
        <button className="btn sm" onClick={() => updateSettings({ personalThresholds: [0, 5, 10, 20, 30, 45, 60, 80] })}>Reset personal thresholds</button>
      </div>

      <div className="section-title">Muscle-group rank weights</div>
      <div className="card col" style={{ gap: 10 }} key={weightsKey}>
        <div className="small dim">
          A muscle group's rank is a weighted average of its ranked lifts. Higher weight = that lift counts more. Mark an exercise as compound or isolation on its page.
        </div>
        {(
          [
            ['compound', 'Compound lifts', 'e.g. bench, squat, rows'],
            ['isolation', 'Isolation lifts', 'e.g. curls, raises, extensions'],
            ['provisional', 'Provisional multiplier', 'applied on top for Low-confidence standards'],
          ] as const
        ).map(([k, label, hint]) => (
          <div key={k} className="row between">
            <div className="grow">
              <div>{label}</div>
              <div className="tiny muted">{hint}</div>
            </div>
            <div className="row" style={{ gap: 4, width: 96 }}>
              <input
                inputMode="decimal"
                defaultValue={String(gw[k])}
                onChange={(e) => {
                  const v = Number(e.target.value.replace(',', '.'));
                  if (e.target.value.trim() === '' || isNaN(v) || v < 0) return;
                  updateSettings({ groupWeights: { ...gw, [k]: v } });
                }}
                style={{ textAlign: 'center', padding: '8px 4px' }}
              />
              <span className="muted">×</span>
            </div>
          </div>
        ))}
        <button
          className="btn sm"
          onClick={() => {
            updateSettings({ groupWeights: DEFAULT_GROUP_WEIGHTS });
            setWeightsKey((n) => n + 1);
          }}
        >
          Reset weights (3× / 1× / 0.5×)
        </button>
      </div>

      <div className="section-title">Backup</div>
      <div className="card col" style={{ gap: 10 }}>
        <div className="small dim">
          All data lives only on this device. {backupAge == null ? 'You have not backed up yet.' : `Last backup: ${backupAge} day${backupAge === 1 ? '' : 's'} ago.`}
        </div>
        <button
          className="btn primary block"
          onClick={async () => {
            try {
              const r = await exportBackup();
              if (r !== 'cancelled') {
                updateSettings({ lastBackupAt: Date.now() });
                setMsg(r === 'shared' ? 'Backup ready. Choose “Save to Files” to keep it.' : 'Backup downloaded.');
              }
            } catch (e) {
              setMsg('Export failed: ' + (e as Error).message);
            }
          }}
        >
          Export backup (JSON)
        </button>
        <button className="btn block" onClick={() => fileRef.current?.click()}>Import backup…</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            if (!confirm('Importing replaces ALL current data on this device with the backup. Continue?')) return;
            try {
              await importBackup(f);
              await init();
              useStore.getState().updateSettings({ lastBackupAt: Date.now() });
              setMsg('Backup restored.');
            } catch (err) {
              setMsg('Import failed: ' + (err as Error).message);
            }
          }}
        />
        {msg && <div className="small" style={{ color: 'var(--accent)' }}>{msg}</div>}
      </div>

      <div className="small muted center" style={{ marginTop: 24 }}>
        Liftrank · offline PWA · standards v{useStore.getState().standards.version}
      </div>
    </div>
  );
}
