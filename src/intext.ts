// In-text citations: reads the bibliography paragraphs back into short labels, (Surname, 2020) or [1],
// and compares them with what the chapters cite.
import type { JSONContent } from '@tiptap/react'
import type { Doc, Fmt } from './types'

export type Ref = { text: string; label: string; names: string[]; year: string }

/** A typed "[3] " at the start of a reference: numbers are added when the document is built, in the final order. */
export const LEAD = /^\s*\[\d+\]\s*/
export function unnumber(p: JSONContent): JSONContent {
  const [first, ...rest] = p.content ?? []
  if (first?.type !== 'text' || !LEAD.test(first.text ?? '')) return p
  const text = (first.text ?? '').replace(LEAD, '')
  return { ...p, content: text ? [{ ...first, text }, ...rest] : rest }
}

const txt = (n?: JSONContent | null): string => (n?.text ?? '') + (n?.content ?? []).map(txt).join('')
// "Surname, A. B." in an APA author list
const SURNAME = /([A-ZÀ-ɏ][\p{L}'-]+),\s(?:[A-ZÀ-ɏ]\.\s?)+/gu

export function refList(doc: Doc, fmt: Fmt): Ref[] {
  let items = (doc.pustaka?.content ?? []).map((p) => txt(p).replace(LEAD, '').trim()).filter(Boolean)
  if (fmt.sortPustaka) items = [...items].sort((a, b) => a.localeCompare(b, 'id'))
  return items.map((text, i) => {
    const authors = text.split(/\(\s*(\d{4}|n\.d\.)/)[0]
    let names = [...authors.matchAll(SURNAME)].map((m) => m[1])
    if (!names.length) names = [authors.split(/[.,(]/)[0].trim()] // an organisation as author
    const year = text.match(/\((\d{4}[a-z]?|n\.d\.)/)?.[1] ?? 'n.d.'
    // Indonesian guides: "dkk." and "dan" for Indonesian sources, "et al." and "&" for foreign ones
    const id = /\b(dan|yang|dalam|terhadap|pada|untuk|dengan|penerbit|jurnal|universitas)\b/i.test(text)
    const who = names.length > 2 ? `${names[0]} ${id ? 'dkk.' : 'et al.'}` : names.join(id ? ' dan ' : ' & ')
    return { text, names, year, label: fmt.cite === 'IEEE' ? `[${i + 1}]` : `(${who}, ${year})` }
  })
}

/** References never cited in the chapters, and citations in the chapters with no matching reference. */
export function citeGaps(doc: Doc, fmt: Fmt) {
  const refs = refList(doc, fmt)
  const body = doc.chapters.map((c) => txt(c.body)).join('\n')
  if (fmt.cite === 'IEEE') {
    const used = new Set([...body.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))
    return { uncited: refs.filter((_, i) => !used.has(i + 1)).length, missing: [...used].filter((n) => n > refs.length).map((n) => `[${n}]`) }
  }
  const cited: [string, string][] = []
  for (const m of body.matchAll(/\(([^()]*?\d{4}[a-z]?[^()]*)\)/g))
    for (const part of m[1].split(';')) {
      const name = part.match(/[A-ZÀ-ɏ][\p{L}'-]+/u)?.[0]
      const year = part.match(/\d{4}[a-z]?/)?.[0]
      if (name && year && /,\s*\d{4}/.test(part)) cited.push([name, year])
    }
  for (const m of body.matchAll(/([A-ZÀ-ɏ][\p{L}'-]+)(?: et al\.| dkk\.?| (?:&|dan) [A-ZÀ-ɏ][\p{L}'-]+)? \((\d{4}[a-z]?)(?:[:,][^)]*)?\)/gu)) cited.push([m[1], m[2]])
  const has = (r: Ref, name: string, year: string) => r.year === year && r.names.some((x) => x === name || x.startsWith(`${name} `))
  const missing = [...new Set(cited.filter(([n, y]) => !refs.some((r) => has(r, n, y))).map(([n, y]) => `${n} (${y})`))]
  const uncited = refs.filter((r) => !cited.some(([n, y]) => has(r, n, y))).length
  return { uncited, missing }
}
