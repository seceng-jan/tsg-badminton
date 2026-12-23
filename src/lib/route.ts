/** Route links to a match venue. turnier.de gives venues as "PLZ Ort, Halle, Straße". */
import { matchDate } from './results';

/** "Dresdner Str. 11, 45549 Sprockhövel" – the address a maps app understands best; null if unknown. */
export function routeQuery(venue: string | undefined): string | null {
  const parts = (venue ?? '').split(',').map((p) => p.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
  if (!parts.length || !/^\d{5}\s/.test(parts[0])) return null;
  const [place, hall, ...street] = parts;
  return `${street.length ? street.join(', ') : hall ?? ''}, ${place}`.replace(/^, /, '');
}

/** Fallback link (desktop); the page swaps in Apple Maps / the Android maps app on those devices. */
export const routeHref = (q: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;

/** End of the match day (Berlin) – the route link is offered until then. */
export const routeUntil = (date: string) => matchDate(`${date.slice(0, 10)}T23:59`);
