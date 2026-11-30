import { dumpAll, replaceAll, type StoreName } from './db';

export async function exportBackup(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const data = await dumpAll();
  // never ship the in-progress workout's rest timer state as anything special; it's just kv
  const payload = { app: 'gym-tracker', format: 1, exportedAt: new Date().toISOString(), data };
  const json = JSON.stringify(payload, null, 1);
  const name = `gym-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([json], name, { type: 'application/json' });

  // iOS home-screen apps handle the share sheet better than downloads ("Save to Files").
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}

export async function importBackup(file: File) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (parsed?.app !== 'gym-tracker' || !parsed.data) throw new Error('This is not a Gym Tracker backup file.');
  const data = parsed.data as Record<StoreName, unknown>;
  for (const k of ['exercises', 'workouts', 'routines', 'bodyweight'] as const) {
    if (!Array.isArray(data[k])) throw new Error(`Backup is missing "${k}".`);
  }
  await replaceAll(data);
}
