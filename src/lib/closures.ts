/** Training closures ("kein Training") – dates are local dates in Europe/Berlin (YYYY-MM-DD). */
import { getCollection } from 'astro:content';
import training from '../data/training.json';
import { type Plan, daysOn } from './schedules';

export interface Closure { id: string; from: string; to: string; reason?: string }

/** Days before a closure from which the home page shows it. */
export const NOTICE_DAYS = 7;

const utc = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const long = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
const short = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });

export const berlinToday = (now = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(now);
export const addDays = (iso: string, n: number) => new Date(utc(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
export const fmtDay = (iso: string) => long.format(utc(iso));

/** "am Freitag, 25.12.2026" / "vom Donnerstag, 24.12.2026 bis Mittwoch, 06.01.2027" */
export const rangeText = (c: Closure) => (c.from === c.to ? `am ${fmtDay(c.from)}` : `vom ${fmtDay(c.from)} bis ${fmtDay(c.to)}`);

/** Training sessions that fall into the closure, e.g. "Fr., 25.12." – a holiday plan replaces the normal days. */
export function affectedDays(c: Closure, plans: Plan[] = []): string[] {
  const out: string[] = [];
  for (let d = c.from; d <= c.to && out.length < 40; d = addDays(d, 1)) {
    const weekdays = new Set(daysOn(d, plans, training.days).map((x) => x.weekday % 7));
    if (weekdays.has(utc(d).getUTCDay())) out.push(short.format(utc(d)));
  }
  return out;
}

/** Closures not over yet (as of the build; pages re-check in the browser). */
export async function getClosures(): Promise<Closure[]> {
  const today = addDays(berlinToday(), -1);
  return (await getCollection('closures'))
    .map((c) => c.data)
    .filter((c) => c.to >= today)
    .sort((a, b) => a.from.localeCompare(b.from));
}
