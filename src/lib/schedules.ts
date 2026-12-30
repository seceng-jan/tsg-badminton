/** Changed training times for a period (e.g. summer holidays) – one file per plan, written by the mail bot. */
import { getCollection } from 'astro:content';
import { addDays, berlinToday } from './closures';

export interface Slot { time: string; group: string; place: string; tag: 'jugend' | 'hobby' | 'team' }
export interface PlanDay { weekday: number; slots: Slot[] }
export interface Plan { id: string; title: string; from: string; to: string; note?: string; days: PlanDay[] }

/** Days before a plan starts from which the website shows it. */
export const PLAN_NOTICE_DAYS = 28;

export const WEEKDAY_NAMES = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const utc = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const short = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
const tiny = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });

/** "Mo., 19.07.2027 – Di., 31.08.2027" */
export const planRange = (p: Plan) => (p.from === p.to ? short.format(utc(p.from)) : `${short.format(utc(p.from))} – ${short.format(utc(p.to))}`);
/** "19.07. – 31.08." */
export const planRangeShort = (p: Plan) => (p.from === p.to ? tiny.format(utc(p.from)) : `${tiny.format(utc(p.from))} – ${tiny.format(utc(p.to))}`);

/** Plans not over yet (as of the build; pages re-check in the browser). */
export async function getPlans(): Promise<Plan[]> {
  const today = addDays(berlinToday(), -1);
  return (await getCollection('schedules'))
    .map((c) => c.data as Plan)
    .filter((p) => p.to >= today)
    .sort((a, b) => a.from.localeCompare(b.from));
}

/** Synchronous variant for code that already has the plans (closures: which sessions fall out). */
export function daysOn(iso: string, plans: Plan[], normal: PlanDay[]): PlanDay[] {
  return plans.find((p) => p.from <= iso && iso <= p.to)?.days ?? normal;
}
