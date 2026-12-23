import { getCollection, type CollectionEntry } from 'astro:content';

export type Article = CollectionEntry<'news'>;

export function slugify(s: string, max = 50): string {
  const t = s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return t.slice(0, max).replace(/-+$/, '') || 'artikel';
}

/** URL slug: a37-titel-des-artikels (stable as long as the title stays). */
export const articleSlug = (a: Article) => `a${a.data.id}-${slugify(a.data.title)}`;
export const articleUrl = (a: Article) => `/aktuelles/${articleSlug(a)}/`;

export async function getArticles(): Promise<Article[]> {
  const all = await getCollection('news');
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || b.data.id - a.data.id);
}

/** First picture of an article (cover, else first gallery image). */
export function leadImage(a: { data: Article['data'] }) {
  if (a.data.cover) return { src: a.data.cover, caption: '' };
  const all = a.data.galleries.flatMap((g) => g.images);
  // a wide photo suits the header and the cards; fall back to the first one
  return all.find((i) => i.src.width >= i.src.height) ?? all[0];
}

export const photoCount = (a: Article) =>
  (a.data.cover ? 1 : 0) + a.data.galleries.reduce((n, g) => n + g.images.length, 0);

export function plainText(html: string, max = 220): string {
  const t = html
    .replace(/\{\{[\w-]+\}\}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_#>`\[\]]/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/[\u200b]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > max ? t.slice(0, t.lastIndexOf(' ', max)) + ' …' : t;
}

export const fmtDate = (d: Date, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', ...opts }).format(d);

export const readingMinutes = (html: string) => Math.max(1, Math.round(plainText(html, 1e9).split(' ').length / 200));
