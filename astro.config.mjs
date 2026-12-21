// @ts-check
import { defineConfig } from 'astro/config';

// The public address. Set SITE_URL (GitHub: repository variable) to publish under another
// domain, e.g. a test domain; every domain except the final one is marked "noindex".
const site = process.env.SITE_URL || 'https://tsg-badminton.de';

export default defineConfig({
  site,
  trailingSlash: 'ignore',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  image: { responsiveStyles: true },
  build: { format: 'directory' },
});
