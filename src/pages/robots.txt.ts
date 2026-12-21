import type { APIRoute } from 'astro';

/** Test domains are hidden from search engines; the real domain is open. */
export const GET: APIRoute = ({ site }) =>
  new Response(site?.hostname === 'tsg-badminton.de' ? 'User-agent: *\nAllow: /\n' : 'User-agent: *\nDisallow: /\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
