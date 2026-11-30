import { useEffect, useMemo, useState } from 'react';
import { useBasisHint } from '../lib/hooks';
import { uid } from '../lib/id';
import { unlockAudio } from '../lib/sound';
import { useStore } from '../lib/store';
import type { SetType, WExercise, WSet, Workout } from '../lib/types';
import { fmtClock, fmtW, fromDisplay, toDisplay } from '../lib/units';
import { ExercisePicker } from './ExercisePicker';
import { Menu, Sheet } from './Sheet';
import { IconCheck, IconMore, IconPlus } from './icons';

export const newSet = (type: SetType = 'working', weight: number | null = null, reps: number | null = null): WSet => ({
  id: uid(),
  type,
  weight,
  reps,
  done: false,
});

/** Last finished workout's sets for an exercise, before `before`. */
export function usePreviousSets(before: number, excludeId?: string) {
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => {
    const map = new Map<string, WSet[]>();
    const sorted = [...workouts].filter((w) => w.id !== excludeId && w.startedAt < before).sort((a, b) => b.startedAt - a.startedAt);
    for (const w of sorted)
      for (const we of w.exercises) {
        if (map.has(we.exerciseId)) continue;
        const done = we.sets.filter((s) => s.done);
        if (done.length) map.set(we.exerciseId, done);
      }
    return map;
  }, [workouts, before, excludeId]);
}

function NumInput({ value, onChange, placeholder, decimals }: { value: number | null; onChange: (v: number | null) => void; placeholder?: string; decimals: boolean }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  useEffect(() => {
    const parsed = text === '' ? null : Number(text.replace(',', '.'));
    if (parsed !== value) setText(value == null ? '' : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      inputMode={decimals ? 'decimal' : 'numeric'}
      enterKeyHint="done"
      value={text}
      placeholder={placeholder}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.');
        if (!/^\d*\.?\d*$/.test(t)) return;
        setText(t);
        onChange(t === '' || t === '.' ? null : Number(t));
      }}
    />
  );
}

const TYPE_LABEL: Record<SetType, string> = { warmup: 'Warm-up', working: 'Working', drop: 'Drop set', failure: 'Failure' };

export function WorkoutEditor({ workout, onChange, mode }: { workout: Workout; onChange: (fn: (w: Workout) => Workout) => void; mode: 'active' | 'edit' }) {
  const [picker, setPicker] = useState<null | { replace?: string }>(null);
  const prev = usePreviousSets(workout.startedAt, workout.id);

  const addExercises = (ids: string[]) =>
    onChange((w) => ({
      ...w,
      exercises: [
        ...w.exercises,
        ...ids.map((exerciseId) => {
          const p = prev.get(exerciseId);
          const sets = p?.length ? p.map((s) => newSet(s.type)) : [newSet()];
          return { id: uid(), exerciseId, sets } as WExercise;
        }),
      ],
    }));

  return (
    <>
      {workout.exercises.map((we, i) => (
        <ExerciseBlock
          key={we.id}
          we={we}
          index={i}
          count={workout.exercises.length}
          prev={prev.get(we.exerciseId)}
          mode={mode}
          onChange={onChange}
          onReplace={() => setPicker({ replace: we.id })}
        />
      ))}
      <button className="btn block primary" onClick={() => setPicker({})}>
        <IconPlus /> Add exercise
      </button>
      {picker && (
        <ExercisePicker
          multi={!picker.replace}
          onClose={() => setPicker(null)}
          onPick={(ids) => {
            if (picker.replace) {
              onChange((w) => ({ ...w, exercises: w.exercises.map((x) => (x.id === picker.replace ? { ...x, exerciseId: ids[0] } : x)) }));
            } else addExercises(ids);
          }}
        />
      )}
    </>
  );
}

function ExerciseBlock({
  we,
  index,
  count,
  prev,
  mode,
  onChange,
  onReplace,
}: {
  we: WExercise;
  index: number;
  count: number;
  prev?: WSet[];
  mode: 'active' | 'edit';
  onChange: (fn: (w: Workout) => Workout) => void;
  onReplace: () => void;
}) {
  const ex = useStore((s) => s.exercises.find((e) => e.id === we.exerciseId));
  const unit = useStore((s) => s.settings.unit);
  const defaultRest = useStore((s) => s.settings.defaultRestSec);
  const saveExercise = useStore((s) => s.saveExercise);
  const push = useStore((s) => s.push);
  const hint = useBasisHint(ex);
  const [menu, setMenu] = useState(false);
  const [setMenuFor, setSetMenuFor] = useState<string | null>(null);
  const [restSheet, setRestSheet] = useState(false);
  const [showNotes, setShowNotes] = useState(!!we.notes);
  const rest = we.restSec ?? ex?.restSec ?? defaultRest;

  const update = (fn: (we: WExercise) => WExercise) =>
    onChange((w) => ({ ...w, exercises: w.exercises.map((x) => (x.id === we.id ? fn(x) : x)) }));
  const updateSet = (sid: string, p: Partial<WSet>) => update((x) => ({ ...x, sets: x.sets.map((s) => (s.id === sid ? { ...s, ...p } : s)) }));
  const move = (dir: -1 | 1) =>
    onChange((w) => {
      const arr = [...w.exercises];
      const j = index + dir;
      if (j < 0 || j >= arr.length) return w;
      [arr[index], arr[j]] = [arr[j], arr[index]];
      return { ...w, exercises: arr };
    });

  let workingN = 0;
  const isPullups = ex?.name === 'Pull-Ups' || ex?.equipment === 'Bodyweight';

  return (
    <div className="ex-block">
      <div className="row" style={{ marginBottom: 4 }}>
        <button className="grow ex-title" style={{ textAlign: 'left' }} onClick={() => ex && push({ name: 'exercise', id: ex.id })}>
          {ex?.name ?? 'Unknown exercise'}
        </button>
        {mode === 'active' && (
          <button className="chip" onClick={() => setRestSheet(true)} style={{ padding: '6px 10px' }}>
            ⏱ {fmtClock(rest)}
          </button>
        )}
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Exercise options">
          <IconMore />
        </button>
      </div>
      {hint && <div className="tiny muted" style={{ marginBottom: 4 }}>{hint}</div>}
      {showNotes && (
        <textarea
          placeholder="Exercise notes"
          value={we.notes ?? ''}
          onChange={(e) => update((x) => ({ ...x, notes: e.target.value }))}
          style={{ minHeight: 44, marginBottom: 6 }}
        />
      )}
      <div className="set-grid head">
        <div>Set</div>
        <div>Previous</div>
        <div>{isPullups ? `+${unit}` : unit}</div>
        <div>Reps</div>
        <div>✓</div>
      </div>
      {we.sets.map((s, si) => {
        const label = s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : s.type === 'failure' ? 'F' : String(++workingN);
        const p = prev?.[si];
        const pw = p && p.weight != null ? Number(fmtW(p.weight, unit)) : null;
        const prevText = p ? `${p.weight ? fmtW(p.weight, unit) : isPullups ? 'BW' : '0'} × ${p.reps ?? '-'}` : '—';
        return (
          <div key={s.id} className={`set-grid set-row ${s.done ? 'done' : ''}`}>
            <button className={`set-type ${s.type}`} onClick={() => setSetMenuFor(s.id)}>
              {label}
            </button>
            <button
              className="prev"
              onClick={() => p && updateSet(s.id, { weight: p.weight, reps: p.reps })}
            >
              {prevText}
            </button>
            <NumInput
              decimals
              value={s.weight == null ? null : Math.round(toDisplay(s.weight, unit) * 100) / 100}
              placeholder={pw != null ? String(pw) : isPullups ? '0' : ''}
              onChange={(v) => updateSet(s.id, { weight: v == null ? null : fromDisplay(v, unit) })}
            />
            <NumInput
              decimals={false}
              value={s.reps}
              placeholder={p?.reps != null ? String(p.reps) : ''}
              onChange={(v) => updateSet(s.id, { reps: v == null ? null : Math.round(v) })}
            />
            <button
              className={`check ${s.done ? 'on' : ''}`}
              aria-label={s.done ? 'Mark set not done' : 'Complete set'}
              onClick={() => {
                const done = !s.done;
                const patch: Partial<WSet> = { done };
                if (done) {
                  if (s.weight == null && p?.weight != null) patch.weight = p.weight;
                  if (s.weight == null && p == null) patch.weight = isPullups ? 0 : null;
                  if (s.reps == null && p?.reps != null) patch.reps = p.reps;
                  if ((patch.reps ?? s.reps) == null) return; // need reps to complete
                }
                updateSet(s.id, patch);
                if (done && mode === 'active' && rest > 0) {
                  unlockAudio();
                  onChange((w) => ({ ...w, restEndsAt: Date.now() + rest * 1000, restTotal: rest }) as Workout);
                }
              }}
            >
              <IconCheck />
            </button>
          </div>
        );
      })}
      <button
        className="btn sm block"
        style={{ marginTop: 6, background: 'transparent', color: 'var(--text2)' }}
        onClick={() =>
          update((x) => {
            const last = x.sets[x.sets.length - 1];
            return { ...x, sets: [...x.sets, newSet(last?.type === 'warmup' ? 'working' : last?.type ?? 'working', last?.weight ?? null, last?.reps ?? null)] };
          })
        }
      >
        + Add set
      </button>

      {menu && (
        <Menu
          title={ex?.name}
          onClose={() => setMenu(false)}
          items={[
            ...(index > 0 ? [{ label: 'Move up', onClick: () => move(-1) }] : []),
            ...(index < count - 1 ? [{ label: 'Move down', onClick: () => move(1) }] : []),
            { label: showNotes ? 'Hide notes' : 'Add notes', onClick: () => setShowNotes(!showNotes) },
            ...(mode === 'active' ? [{ label: 'Rest timer…', onClick: () => setRestSheet(true) }] : []),
            { label: 'Replace exercise', onClick: onReplace },
            { label: 'Remove exercise', danger: true, onClick: () => onChange((w) => ({ ...w, exercises: w.exercises.filter((x) => x.id !== we.id) })) },
          ]}
        />
      )}
      {setMenuFor && (
        <Menu
          title="Set type"
          onClose={() => setSetMenuFor(null)}
          items={[
            ...(['warmup', 'working', 'drop', 'failure'] as SetType[]).map((t) => ({ label: TYPE_LABEL[t], onClick: () => updateSet(setMenuFor, { type: t }) })),
            { label: 'Remove set', danger: true, onClick: () => update((x) => ({ ...x, sets: x.sets.filter((s) => s.id !== setMenuFor) })) },
          ]}
        />
      )}
      {restSheet && (
        <Sheet title={`Rest timer · ${ex?.name ?? ''}`} onClose={() => setRestSheet(false)}>
          <div className="row wrap" style={{ gap: 8 }}>
            {[0, 30, 45, 60, 90, 120, 150, 180, 240, 300].map((sec) => (
              <button
                key={sec}
                className={`btn sm ${sec === rest ? 'primary' : ''}`}
                onClick={() => {
                  update((x) => ({ ...x, restSec: sec }));
                  if (ex) saveExercise({ ...ex, restSec: sec });
                  setRestSheet(false);
                }}
              >
                {sec === 0 ? 'Off' : fmtClock(sec)}
              </button>
            ))}
          </div>
          <p className="small muted">Saved as the default rest for this exercise.</p>
        </Sheet>
      )}
    </div>
  );
}
