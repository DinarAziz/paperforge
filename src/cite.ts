// Reference builder: a few fields in, one formatted reference out (APA 7 or IEEE). Italics are returned as ranges.

export type SourceKind = 'book' | 'journal' | 'web' | 'thesis'
export type Source = {
  kind: SourceKind
  authors: string // one per line, "Last, First Middle" or "First Last"
  year: string
  title: string
  container: string // journal name, website name, or university for a thesis
  volume: string
  issue: string
  pages: string
  publisher: string
  city: string
  url: string
  accessed: string // yyyy-mm-dd, web only
}
export type Piece = { text: string; italic?: boolean }

export const emptySource = (kind: SourceKind = 'book'): Source => ({
  kind,
  authors: '',
  year: '',
  title: '',
  container: '',
  volume: '',
  issue: '',
  pages: '',
  publisher: '',
  city: '',
  url: '',
  accessed: '',
})

type Name = { last: string; given: string[] }
function parseName(raw: string): Name {
  const s = raw.trim().replace(/\s+/g, ' ')
  if (s.includes(',')) {
    const [last, rest] = s.split(/,(.*)/s)
    return { last: last.trim(), given: rest.trim().split(' ').filter(Boolean) }
  }
  const parts = s.split(' ')
  // one-word names (common in Indonesia) have no given name to abbreviate
  return parts.length === 1 ? { last: parts[0], given: [] } : { last: parts.at(-1)!, given: parts.slice(0, -1) }
}
const initials = (given: string[]) => given.map((g) => `${g[0].toUpperCase()}.`).join(' ')
const names = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean).map(parseName)

function apaAuthors(list: Name[]): string {
  const one = (n: Name) => (n.given.length ? `${n.last}, ${initials(n.given)}` : n.last)
  if (!list.length) return ''
  if (list.length === 1) return one(list[0])
  if (list.length <= 20) return `${list.slice(0, -1).map(one).join(', ')}, & ${one(list.at(-1)!)}`
  return `${list.slice(0, 19).map(one).join(', ')}, . . . ${one(list.at(-1)!)}`
}
function ieeeAuthors(list: Name[]): string {
  const one = (n: Name) => (n.given.length ? `${initials(n.given)} ${n.last}` : n.last)
  if (!list.length) return ''
  if (list.length > 6) return `${one(list[0])} et al.`
  if (list.length === 1) return one(list[0])
  if (list.length === 2) return `${one(list[0])} and ${one(list[1])}`
  return `${list.slice(0, -1).map(one).join(', ')}, and ${one(list.at(-1)!)}`
}

const end = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`)
const clean = (p: Piece[]) => p.filter((x) => x.text)

export function apa(s: Source): Piece[] {
  const who = apaAuthors(names(s.authors))
  const head = `${who ? end(who) + ' ' : ''}(${s.year.trim() || 'n.d.'}). `
  const title = s.title.trim()
  const url = s.url.trim() ? ` ${s.url.trim()}` : ''
  switch (s.kind) {
    case 'journal': {
      const [vol, iss, pg] = [s.volume.trim(), s.issue.trim(), s.pages.trim()]
      return clean([
        { text: `${head}${end(title)} ` },
        { text: s.container.trim() + (vol ? `, ${vol}` : ''), italic: true },
        { text: `${iss ? `(${iss})` : ''}${pg ? `, ${pg}` : ''}.${url}` },
      ])
    }
    case 'web':
      return clean([{ text: head }, { text: end(title), italic: true }, { text: `${s.container.trim() ? ` ${end(s.container.trim())}` : ''}${url}` }])
    case 'thesis':
      return clean([{ text: head }, { text: title, italic: true }, { text: ` [Skripsi/Tesis, ${s.container.trim() || s.publisher.trim()}].${url}` }])
    default:
      return clean([{ text: head }, { text: end(title), italic: true }, { text: `${s.publisher.trim() ? ` ${end(s.publisher.trim())}` : ''}${url}` }])
  }
}

export function ieee(s: Source, n?: number): Piece[] {
  const who = ieeeAuthors(names(s.authors))
  const lead = `${n ? `[${n}] ` : ''}${who ? `${who}, ` : ''}`
  const title = s.title.trim()
  const year = s.year.trim() || 'n.d.'
  switch (s.kind) {
    case 'journal': {
      const bits = [s.volume.trim() && `vol. ${s.volume.trim()}`, s.issue.trim() && `no. ${s.issue.trim()}`, s.pages.trim() && `pp. ${s.pages.trim()}`, year].filter(Boolean)
      return clean([{ text: `${lead}“${title},” ` }, { text: s.container.trim(), italic: true }, { text: `, ${bits.join(', ')}.` }])
    }
    case 'web': {
      const acc = s.accessed.trim() ? ` (accessed ${s.accessed.trim()})` : ''
      return clean([{ text: `${lead}“${title},” ${s.container.trim() ? `${s.container.trim()}, ` : ''}${year}. [Online]. Available: ${s.url.trim()}${acc}` }])
    }
    case 'thesis':
      return clean([{ text: `${lead}“${title},” Skripsi/Tesis, ${s.container.trim() || s.publisher.trim()}, ${s.city.trim() ? `${s.city.trim()}, ` : ''}${year}.` }])
    default:
      return clean([
        { text: lead },
        { text: title, italic: true },
        { text: `. ${[s.city.trim(), s.publisher.trim()].filter(Boolean).join(': ')}${s.city.trim() || s.publisher.trim() ? ', ' : ''}${year}.` },
      ])
  }
}

export const plainText = (p: Piece[]) => p.map((x) => x.text).join('')
