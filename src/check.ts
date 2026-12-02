// Pre-submit check: slips that people used to Word make, found in the document data. Some come with a one-click fix.
import type { JSONContent } from '@tiptap/react'
import { guidesLeft } from './guide'
import { citeGaps } from './intext'
import { words } from './stats'
import type { Doc, Fmt, Rich } from './types'

type N = JSONContent
type Field = 'kata' | 'abstrak' | 'pustaka' | 'lampiran'
export type Where = 'cover' | Field | `ch:${string}`
export type Code =
  | 'title'
  | 'author'
  | 'campus'
  | 'year'
  | 'empty'
  | 'emptyChapter'
  | 'longAbstract'
  | 'dupHeading'
  | 'fakeHeading'
  | 'blankLines'
  | 'spaces'
  | 'imgNoCap'
  | 'tableNoCap'
  | 'uncited'
  | 'missingRef'
  | 'guide'
export type Issue = { code: Code; where: Where; n: number; arg?: string; fix?: (d: Doc) => Partial<Doc> }

const KEY = { kata: 'kataPengantar', abstrak: 'abstrak', pustaka: 'pustaka', lampiran: 'lampiran' } as const
export const ABSTRACT_MAX = 250

const txt = (n?: N): string => (n?.text ?? '') + (n?.content ?? []).map(txt).join('')
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()
const top = (r: Rich) => r?.content ?? []
const withTop = (r: Rich, content: N[]): Rich => (content.length ? { ...(r ?? { type: 'doc' }), content } : null)

const get = (d: Doc, w: Where): Rich => (w === 'cover' ? null : w.startsWith('ch:') ? (d.chapters.find((c) => `ch:${c.id}` === w)?.body ?? null) : d[KEY[w as Field]])
const put = (d: Doc, w: Where, r: Rich): Partial<Doc> =>
  w.startsWith('ch:') ? { chapters: d.chapters.map((c) => (`ch:${c.id}` === w ? { ...c, body: r } : c)) } : { [KEY[w as Field]]: r }
const fixer = (w: Where, f: (r: Rich) => Rich) => (d: Doc) => put(d, w, f(get(d, w)))

const blank = (n: N) => n.type === 'paragraph' && !txt(n).trim() && !(n.content ?? []).some((c) => c.type !== 'text' && c.type !== 'hardBreak')

/** A short paragraph that is bold all the way through: in Word that passes for a heading, here it would miss the table of contents. */
const fakeHeading = (n: N) => {
  const runs = (n.content ?? []).filter((c) => c.type === 'text' && c.text?.trim())
  if (n.type !== 'paragraph' || !runs.length || !runs.every((c) => c.marks?.some((m) => m.type === 'bold'))) return false
  const s = txt(n).trim()
  return s.length <= 90 && words(s) <= 12 && !/[.:;,]$/.test(s)
}
const toHeading = (n: N): N => ({
  type: 'heading',
  attrs: { level: /^\d+\.\d+\.\d+/.test(txt(n).trim()) ? 3 : 2 },
  content: (n.content ?? []).map((c) => {
    const marks = c.marks?.filter((m) => m.type !== 'bold')
    return { ...c, marks: marks?.length ? marks : undefined }
  }),
})

const SPACES = / {2,}| +(?=[,.;:!?])/
const tidy = (n: N): N =>
  n.type === 'text' && n.text ? { ...n, text: n.text.replace(/ {2,}/g, ' ').replace(/ +(?=[,.;:!?])/g, '') } : n.content ? { ...n, content: n.content.map(tidy) } : n
const countSpaces = (n: N): number => (n.type === 'text' && SPACES.test(n.text ?? '') ? 1 : 0) + (n.content ?? []).reduce((a, c) => a + countSpaces(c), 0)

/** Leading blocks that repeat "BAB I" or the chapter title, which the document already prints. */
const dupCount = (r: Rich, title: string) => {
  let k = 0
  for (const b of top(r).slice(0, 2)) {
    const s = txt(b).trim()
    if ((b.type !== 'paragraph' && b.type !== 'heading') || !s || s.length > 100) break
    if (!/^bab\s+([ivxl]+|\d+)\b/i.test(s) && norm(s) !== norm(title)) break
    k++
  }
  return k
}

export function checkDoc(doc: Doc, fmt: Fmt): Issue[] {
  const out: Issue[] = []
  const m = doc.meta
  if (fmt.use.cover) {
    if (!m.judul.trim()) out.push({ code: 'title', where: 'cover', n: 1 })
    if (!m.penulis.trim()) out.push({ code: 'author', where: 'cover', n: 1 })
    if (!m.instansi.trim()) out.push({ code: 'campus', where: 'cover', n: 1 })
    if (!m.tahun.trim()) out.push({ code: 'year', where: 'cover', n: 1 })
  }
  const use = { kata: fmt.use.kataPengantar, abstrak: fmt.use.abstrak, pustaka: fmt.use.pustaka, lampiran: fmt.use.lampiran }
  const texts: [Where, Rich][] = [
    ...(['kata', 'abstrak'] as const).filter((f) => use[f]).map((f): [Where, Rich] => [f, doc[KEY[f]]]),
    ...doc.chapters.map((c): [Where, Rich] => [`ch:${c.id}`, c.body]),
    ...(['pustaka', 'lampiran'] as const).filter((f) => use[f]).map((f): [Where, Rich] => [f, doc[KEY[f]]]),
  ]

  for (const [w, r] of texts) {
    const ch = w.startsWith('ch:') ? doc.chapters.find((c) => `ch:${c.id}` === w) : undefined
    const n = words(r)
    if (!n) {
      out.push({ code: ch ? 'emptyChapter' : 'empty', where: w, n: 1 })
      continue
    }
    if (w === 'abstrak' && n > ABSTRACT_MAX) out.push({ code: 'longAbstract', where: w, n })
    const blocks = top(r)
    const g = guidesLeft(r)
    if (g) out.push({ code: 'guide', where: w, n: g })

    if (ch) {
      const dup = dupCount(r, ch.title)
      if (dup) out.push({ code: 'dupHeading', where: w, n: dup, fix: fixer(w, (x) => withTop(x, top(x).slice(dupCount(x, ch.title)))) })
      const fake = blocks.filter(fakeHeading).length
      if (fake) out.push({ code: 'fakeHeading', where: w, n: fake, fix: fixer(w, (x) => withTop(x, top(x).map((b) => (fakeHeading(b) ? toHeading(b) : b)))) })
      // captions only get numbers inside chapters, so only chapters are checked
      const cap = (i: number, kind: string) => blocks[i]?.type === 'caption' && blocks[i].attrs?.kind === kind
      const img = blocks.filter((b, i) => b.type === 'image' && !cap(i + 1, 'Gambar') && !cap(i - 1, 'Gambar')).length
      if (img) out.push({ code: 'imgNoCap', where: w, n: img })
      const tbl = blocks.filter((b, i) => b.type === 'table' && !cap(i - 1, 'Tabel') && !cap(i + 1, 'Tabel')).length
      if (tbl) out.push({ code: 'tableNoCap', where: w, n: tbl })
    }

    // two or more empty lines in a row: Word habit for spacing or pushing text to the next page
    if (blocks.some((b, i) => blank(b) && blocks[i + 1] && blank(blocks[i + 1])))
      out.push({ code: 'blankLines', where: w, n: blocks.filter(blank).length, fix: fixer(w, (x) => withTop(x, top(x).filter((b) => !blank(b)))) })

    const sp = blocks.reduce((a, b) => a + countSpaces(b), 0)
    if (sp) out.push({ code: 'spaces', where: w, n: sp, fix: fixer(w, (x) => withTop(x, top(x).map(tidy))) })
  }
  if (use.pustaka && words(doc.pustaka)) {
    const g = citeGaps(doc, fmt)
    if (g.missing.length) out.push({ code: 'missingRef', where: 'pustaka', n: g.missing.length, arg: g.missing.slice(0, 5).join(', ') })
    if (g.uncited) out.push({ code: 'uncited', where: 'pustaka', n: g.uncited })
  }
  return out
}

/** Applies every available fix in turn, each on the result of the previous one. */
export function fixAll(doc: Doc, issues: Issue[]): Partial<Doc> {
  let d = doc
  for (const i of issues) if (i.fix) d = { ...d, ...i.fix(d) }
  return { kataPengantar: d.kataPengantar, abstrak: d.abstrak, chapters: d.chapters, pustaka: d.pustaka, lampiran: d.lampiran }
}
