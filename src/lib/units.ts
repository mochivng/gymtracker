import type { Unit } from './types';

export const LB_PER_KG = 2.20462262;

export const toDisplay = (kg: number, unit: Unit) => (unit === 'lb' ? kg * LB_PER_KG : kg);
export const fromDisplay = (v: number, unit: Unit) => (unit === 'lb' ? v / LB_PER_KG : v);

/** Round for display: 0.1 precision, trailing .0 dropped. */
export function fmtW(kg: number | null | undefined, unit: Unit, withUnit = false): string {
  if (kg == null || isNaN(kg)) return '';
  const v = Math.round(toDisplay(kg, unit) * 10) / 10;
  const s = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return withUnit ? `${s} ${unit}` : s;
}

export function fmtVolume(kg: number, unit: Unit): string {
  return `${Math.round(toDisplay(kg, unit)).toLocaleString()} ${unit}`;
}

export function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}

export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const fmtDate = (t: number) =>
  new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
export const fmtShortDate = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
