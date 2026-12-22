import raw from '../data/results.json';

export type Match = {
  id: string; mid: string; date: string; matchday: string; home: string; away: string;
  homeOwn: boolean; score: string | null; result: 'win' | 'loss' | 'draw' | null;
  venue: string; team: string; url: string;
  status?: 'cancelled'; walkover?: boolean;
};
export type Standing = {
  pos: number; team: string; own: boolean; played: number; points: string;
  won: number; draw: number; lost: number; games: string; sets: string; zone: 'up' | 'down' | null;
};
export type Team = { key: string; name: string; league: string; standings: Standing[]; url: string };
export type Season = { label: string; seasonId: string; clubId: string; teams: Team[]; matches: Match[]; final?: boolean };

const data = raw as unknown as { current: string | null; updated?: string; seasons: Record<string, Season> };

/* results.json is written by the bot from turnier.de data. Text is always rendered
   escaped; links are only accepted if they really point to turnier.de. */
const TURNIER = /^https:\/\/dbv\.turnier\.de\/sport\/[a-z]+\.aspx\?id=[0-9A-Fa-f-]{36}&(match|team)=\d+$/;
const safeUrl = (u: string) => (TURNIER.test(u) ? u : 'https://dbv.turnier.de/');
const ID = /^S\d+$/;
for (const s of Object.values(data.seasons)) {
  if (!/^[0-9A-Fa-f-]{36}$/.test(s.seasonId) || !/^\d+$/.test(s.clubId)) throw new Error(`results.json: invalid ids in season ${s.label}`);
  s.teams.forEach((t) => { t.url = safeUrl(t.url); t.key = t.key.replace(/[^a-z0-9]/g, ''); });
  s.matches = s.matches.filter((m) => ID.test(m.id));
  s.matches.forEach((m) => { m.url = safeUrl(m.url); m.team = m.team.replace(/[^a-z0-9]/g, ''); });
}

export const seasons = Object.values(data.seasons);
export const current: Season | undefined = data.current ? data.seasons[data.current] : seasons[0];
export const updated = data.updated ? new Date(data.updated) : undefined;

export const allMatches = (): (Match & { season: string; teamName: string })[] =>
  seasons.flatMap((s) =>
    s.matches.map((m) => ({ ...m, season: s.label, teamName: s.teams.find((t) => t.key === m.team)?.name ?? m.team })),
  );

export const teamLabel = (name: string) =>
  name.replace(/^TSG Sprockhövel\s*/, 'TSG ').replace(/^SG Sprockh\.?-Hatt\.?\s*/, 'SG '); // joint team 2017-18

/** Berlin local time string 'YYYY-MM-DDTHH:MM' -> Date (DST-aware). */
export function matchDate(s: string): Date {
  const [d, t = '00:00'] = s.split('T');
  const guess = new Date(`${d}T${t}:00Z`);
  const berlin = new Date(guess.toLocaleString('en-US', { timeZone: 'Europe/Berlin' }));
  const utc = new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(guess.getTime() - (berlin.getTime() - utc.getTime()));
}

export const ownScore = (m: Match) => {
  if (!m.score) return null;
  const [h, a] = m.score.split(':').map(Number);
  return m.homeOwn ? { us: h, them: a } : { us: a, them: h };
};
export const opponent = (m: Match) => (m.homeOwn ? m.away : m.home);
export const clubUrl = current
  ? `https://dbv.turnier.de/sport/league/club?id=${current.seasonId}&club=${current.clubId}`
  : undefined;

/** Wins / draws / losses of all club teams in a season. */
export const seasonRecord = (s: Season) => {
  const r = { win: 0, draw: 0, loss: 0 };
  for (const m of s.matches) if (m.result) r[m.result]++;
  return r;
};

/** Wins/draws/losses of one team in a season. */
export const teamRecord = (s: Season, key: string) => {
  const r = { win: 0, draw: 0, loss: 0 };
  for (const m of s.matches) if (m.team === key && m.result) r[m.result]++;
  return r;
};

/** Individual games of a team match (from src/data/games/<season>.json, written by the bot).
 *  Deliberately without player names – those are only on turnier.de. */
export type Game = { d: string; sets: [number, number][]; w: 'h' | 'a' | null; note?: string };
const gameFiles = import.meta.glob('../data/games/*.json', { eager: true, import: 'default' }) as Record<
  string, Record<string, { score: string; games: Game[] }>
>;
const gameIndex = new Map(Object.values(gameFiles).flatMap((f) => Object.entries(f)).map(([id, v]) => [id, v.games]));
export const gamesFor = (id: string): Game[] => gameIndex.get(id) ?? [];

const DISC: Record<string, string> = {
  HD: 'Herrendoppel', DD: 'Damendoppel', HE: 'Herreneinzel', DE: 'Dameneinzel', GD: 'Gemischtes Doppel', MX: 'Gemischtes Doppel',
  JD: 'Jungendoppel', MD: 'Mädchendoppel', JE: 'Jungeneinzel', ME: 'Mädcheneinzel', D: 'Doppel', E: 'Einzel',
};
/** 'HD1' -> '1. Herrendoppel', 'GD' -> 'Gemischtes Doppel' */
export const disciplineName = (d: string) => {
  const m = d.match(/^([A-Za-zÄÖÜäöü]+)\.?\s?(\d*)$/);
  if (!m) return d;
  return (m[2] ? `${m[2]}. ` : '') + (DISC[m[1]] ?? m[1]);
};
