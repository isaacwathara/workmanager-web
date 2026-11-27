import type { ProjectTask } from '../projects/project.model';
import type { ActivityScale, MilestoneBucket, MilestoneRange } from './dashboard.models';

/** Outils de dates (tout en UTC, comme la chronologie des projets : pas de décalage de fuseau). */
export const DAY = 86_400_000;
export const toUtc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);
export const isoOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
export const todayIso = (): string => new Date().toISOString().slice(0, 10);
export const addDays = (iso: string, days: number): string => isoOf(toUtc(iso) + days * DAY);

const monthStart = (year: number, month: number): number => Date.UTC(year, month, 1);
const mondayOf = (ms: number): number => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY;
const fmt = (ms: number, opts: Intl.DateTimeFormatOptions): string => new Date(ms).toLocaleDateString('fr-FR', { ...opts, timeZone: 'UTC' });

/** Fenêtre de temps affichée par la « Carte d'activité » (début inclus, fin exclue). */
export interface TimeWindow {
  start: number;
  end: number;
  /** Graduations : position en % depuis la gauche. */
  ticks: { label: string; pos: number }[];
}

export function windowOf(scale: ActivityScale, today: string): TimeWindow {
  const t = toUtc(today);
  const d = new Date(t);
  let start: number;
  let end: number;
  let marks: number[] = [];
  let label: Intl.DateTimeFormatOptions;

  switch (scale) {
    case 'week':
      start = mondayOf(t);
      end = start + 7 * DAY;
      marks = Array.from({ length: 7 }, (_, i) => start + i * DAY);
      label = { weekday: 'short', day: 'numeric' };
      break;
    case 'month':
      start = monthStart(d.getUTCFullYear(), d.getUTCMonth());
      end = monthStart(d.getUTCFullYear(), d.getUTCMonth() + 1);
      marks = [0, 7, 14, 21, 28].map((n) => start + n * DAY).filter((ms) => ms < end);
      label = { day: 'numeric', month: 'short' };
      break;
    case 'quarter':
      start = monthStart(d.getUTCFullYear(), d.getUTCMonth());
      end = monthStart(d.getUTCFullYear(), d.getUTCMonth() + 3);
      marks = [0, 1, 2].map((n) => monthStart(d.getUTCFullYear(), d.getUTCMonth() + n));
      label = { month: 'long' };
      break;
    default:
      start = monthStart(d.getUTCFullYear(), 0);
      end = monthStart(d.getUTCFullYear() + 1, 0);
      marks = Array.from({ length: 12 }, (_, i) => monthStart(d.getUTCFullYear(), i));
      label = { month: 'short' };
  }
  const len = end - start;
  return { start, end, ticks: marks.map((ms) => ({ label: fmt(ms, label), pos: ((ms - start) / len) * 100 })) };
}

/** Position (en %) d'une date dans la fenêtre, bornée à 0–100. */
export const clampPct = (ms: number, w: TimeWindow): number => Math.max(0, Math.min(100, ((ms - w.start) / (w.end - w.start)) * 100));

/**
 * Colonnes du « Suivi des jalons » : tâches prévues (échéance dans la période) et terminées.
 * 1 mois = 4 semaines ; sinon N mois se terminant le mois prochain (pour voir ce qui arrive).
 */
export function milestoneBuckets(range: MilestoneRange, today: string, tasks: readonly ProjectTask[]): MilestoneBucket[] {
  const t = toUtc(today);
  const d = new Date(t);
  const spans: { label: string; start: number; end: number }[] = [];

  if (range === '1m') {
    const first = mondayOf(t) - 2 * 7 * DAY;
    for (let i = 0; i < 4; i++) {
      const start = first + i * 7 * DAY;
      spans.push({ label: fmt(start, { day: 'numeric', month: 'short' }), start, end: start + 7 * DAY });
    }
  } else {
    const n = Number(range.replace('m', ''));
    for (let i = 0; i < n; i++) {
      const start = monthStart(d.getUTCFullYear(), d.getUTCMonth() + 2 - n + i);
      spans.push({ label: fmt(start, { month: 'short' }), start, end: monthStart(new Date(start).getUTCFullYear(), new Date(start).getUTCMonth() + 1) });
    }
  }

  return spans.map(({ label, start, end }) => {
    const inside = tasks.filter((task) => {
      const due = toUtc(task.dueDate);
      return due >= start && due < end;
    });
    return { label, planned: inside.length, done: inside.filter((x) => x.status === 'done').length };
  });
}
