import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const media = (image: any) => ({
  cover: image().optional(),
  galleries: z
    .array(
      z.object({
        id: z.string(),
        images: z.array(z.object({ src: image(), caption: z.string().optional() })),
        layout: z.enum(['diashow']).optional(), // set by a "Diashow" line in the submission mail
      }),
    )
    .default([]),
  format: z.enum(['html', 'markdown']).default('markdown'),
});

/** One folder per article: src/content/news/A<id>-<slug>/index.md (+ images). */
const news = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/news' }),
  schema: ({ image }) =>
    z.object({
      id: z.number().int(),
      title: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      author: z.string(),
      ...media(image),
    }),
});

/** One folder per match contribution: src/content/matches/S<n>/index.md (+ images). */
const matches = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/matches' }),
  schema: ({ image }) =>
    z.object({
      match: z.string().regex(/^S\d+$/),
      title: z.string().optional(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      author: z.string(),
      ...media(image),
    }),
});

export const collections = { news, matches };
