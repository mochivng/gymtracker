import { useEffect } from 'react';
import { IconDumbbell, IconGear, IconHistory, IconList, IconTrophy } from './components/icons';
import { useNow } from './lib/hooks';
import { useStore, type Screen, type Tab } from './lib/store';
import { fmtDuration } from './lib/units';
import { ActiveWorkoutScreen } from './screens/ActiveWorkout';
import { EditWorkoutScreen } from './screens/EditWorkout';
import { ExerciseDetail } from './screens/ExerciseDetail';
import { ExercisesTab } from './screens/Exercises';
import { FinishScreen } from './screens/Finish';
import { HistoryTab } from './screens/History';
import { RanksTab } from './screens/Ranks';
import { RoutineEditor } from './screens/RoutineEditor';
import { SettingsTab } from './screens/Settings';
import { StandardsEditor } from './screens/StandardsEditor';
import { WorkoutDetail } from './screens/WorkoutDetail';
import { WorkoutTab } from './screens/WorkoutTab';

const TABS: { key: Tab; label: string; Icon: () => JSX.Element }[] = [
  { key: 'workout', label: 'Workout', Icon: IconDumbbell },
  { key: 'history', label: 'History', Icon: IconHistory },
  { key: 'ranks', label: 'Ranks', Icon: IconTrophy },
  { key: 'exercises', label: 'Exercises', Icon: IconList },
  { key: 'settings', label: 'Settings', Icon: IconGear },
];

function renderScreen(s: Screen) {
  switch (s.name) {
    case 'exercise': return <ExerciseDetail id={s.id} />;
    case 'workout': return <WorkoutDetail id={s.id} />;
    case 'editWorkout': return <EditWorkoutScreen id={s.id} />;
    case 'routine': return <RoutineEditor id={s.id} />;
    case 'finish': return <FinishScreen id={s.id} />;
    case 'standards': return <StandardsEditor />;
    case 'active': return <ActiveWorkoutScreen />;
  }
}

export function App() {
  const { loaded, init, tab, setTab, stack, active, push } = useStore();
  useEffect(() => {
    init();
  }, [init]);

  if (!loaded) return <div className="page center muted" style={{ paddingTop: 120 }}>Loading…</div>;

  const top = stack[stack.length - 1];
  const showingActive = top?.name === 'active';
  const hideChrome = showingActive || top?.name === 'finish';

  return (
    <div className="app">
      {top ? (
        renderScreen(top)
      ) : tab === 'workout' ? (
        <WorkoutTab />
      ) : tab === 'history' ? (
        <HistoryTab />
      ) : tab === 'ranks' ? (
        <RanksTab />
      ) : tab === 'exercises' ? (
        <ExercisesTab />
      ) : (
        <SettingsTab />
      )}

      {active && !hideChrome && <ResumeBar startedAt={active.startedAt} name={active.name} onOpen={() => push({ name: 'active' })} />}

      {!hideChrome && (
        <nav className="tabbar">
          {TABS.map(({ key, label, Icon }) => (
            <button key={key} className={tab === key && !top ? 'on' : ''} onClick={() => setTab(key)}>
              <Icon />
              {label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

function ResumeBar({ startedAt, name, onOpen }: { startedAt: number; name: string; onOpen: () => void }) {
  const now = useNow();
  return (
    <button className="resume-bar" onClick={onOpen}>
      <span className="ellipsis">{name || 'Workout'} in progress</span>
      <span>{fmtDuration(now - startedAt)} ›</span>
    </button>
  );
}
