import { getCollection } from 'astro:content'

export const sections = {
  concerts: 'Concerts',
  conductors: 'Conductors',
  musicians: 'Musicians',
  board: 'Board',
  recordings: 'Recordings',
  pieces: 'Pieces',
  composers: 'Composers',
}
export type Section = keyof typeof sections
export const keys = Object.keys(sections) as Section[]
export const intro = {
  concerts: 'Programmes, venues and performers from our seasons in New York.',
  board: 'Our Executive Council oversees the administration, policy and direction of the orchestra.',
  musicians: 'Meet a selection of the players who make up our orchestra.',
  conductors: 'Our music director and guest conductors.',
  recordings: 'Audio and video selections, grouped by performance.',
  pieces: 'Explore the music in our concert programmes.',
  composers: 'The composers behind our repertoire.',
}
export const home = import.meta.env.BASE_URL.replace(/\/?$/, '/')
export const date = (d: Date) => d.toLocaleDateString('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
})
const refFields = {
  programme: 'pieces', composers: 'composers', musicians: 'musicians',
  conductors: 'conductors', concert: 'concerts', piece: 'pieces',
  musician: 'musicians', conductor: 'conductors',
} as const

export async function archive() {
  const rows = (await Promise.all(keys.map(async section =>
    (await getCollection(section)).map(entry => ({
      entry, section, data: entry.data, path: section + '/' + entry.id,
      href: home + section + '/' + entry.id + '/',
    }))
  ))).flat()
  type Row = typeof rows[number]
  const byPath = new Map(rows.map(row => [row.path, row]))
  function related(row: Row, field: keyof typeof refFields): Row[] {
    const values = row.data[field] ?? []
    return (Array.isArray(values) ? values : [values]).map(value => {
      const id = value.split('/').pop().replace(/\.md$/, '')
      const target = byPath.get(refFields[field] + '/' + id)
      if (!target) throw new Error('Missing ' + field + ' reference in ' + row.path + ': ' + value)
      return target
    })
  }
  function links(row: Row) {
    return (Object.keys(refFields) as (keyof typeof refFields)[]).flatMap(key => related(row, key))
  }
  function describe(row: Row): string {
    const d = row.data
    const details = {
      concerts: [d.date && date(d.date), d.time, d.venue, d.city],
      conductors: [d.role], musicians: [d.instrument, d.section, d.joined && 'Since ' + d.joined],
      board: [d.role], recordings: [d.format, d.duration, d.sample && 'Sample'],
      pieces: [...related(row, 'composers').map(c => c.data.title), d.catalogue],
      composers: [d.born && (d.died ? d.born + '–' + d.died : 'Born ' + d.born)],
    }
    return details[row.section].filter(Boolean).join(' · ')
  }
  function list(key: Section) {
    return rows.filter(r => r.section === key).sort((a,b) => {
      if (key === 'concerts') return +b.data.date - +a.data.date
      if (key === 'board') return (a.data.order ?? 99) - (b.data.order ?? 99)
      if (key === 'conductors' || key === 'musicians') {
        const rank = (r: Row) => r.data.role === 'Music Director' ? '' : r.data.section || r.data.role || ''
        const order = rank(a).localeCompare(rank(b))
        if (order) return order
      }
      return a.data.title.localeCompare(b.data.title)
    })
  }
  return {rows, list, links, describe}
}
