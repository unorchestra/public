import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const blog = defineCollection({
  loader: glob({
    base: './src/content/blog',
    pattern: '*.md',
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string().optional(),
      author: z.string().optional(),
      cover: image().optional(),
      date: z.coerce.date(),
    }),
})

const link = z.string().url().regex(/^https?:\/\//i).nullish()
const text = z.string().nullish()
const number = z.coerce.number().int().nullish()
const common = {
  title: z.string().trim().min(1),
  image: text,
  source: link,
}
function collection(name: string, fields: z.ZodRawShape) {
  return defineCollection({
    loader: glob({ base: './src/content/' + name, pattern: '*.md' }),
    schema: z.object({ ...common, ...fields }),
  })
}

export const collections = {
  blog,
  board: collection('board', {
    role: z.string().min(1),
    order: number,
    musician: text,
    conductor: text,
  }),
  conductors: collection('conductors', {
    role: z.string().min(1),
  }),
  musicians: collection('musicians', {
    instrument: z.string().min(1),
    section: text,
    joined: number,
  }),
  concerts: collection('concerts', {
    date: z.coerce.date(),
    time: text,
    venue: z.string().min(1),
    city: text,
    conductors: z.array(z.string()).nullish(),
    musicians: z.array(z.string()).nullish(),
    programme: z.array(z.string()).nullish(),
    tickets: link,
    programmeUrl: link,
  }),
  recordings: collection('recordings', {
    concert: text,
    piece: text,
    format: text,
    duration: text,
    url: link,
    sample: z.boolean().nullish(),
  }),
  pieces: collection('pieces', {
    composers: z.array(z.string()).nullish(),
    catalogue: text,
    year: number,
    instrumentation: text,
  }),
  composers: collection('composers', {
    born: number,
    died: number,
  }),
}
