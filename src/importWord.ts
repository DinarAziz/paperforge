// Opens an existing Word file and splits it into PaperForge parts: preface, abstract, chapters, bibliography, appendix.
import type { JSONContent } from '@tiptap/react'
import { readImage } from './image'
import type { Rich } from './types'

export type El = { tag: string; text: string; html: string }
export type Parts = { title: string; kata: string; abstrak: string; chapters: { title: string; html: string }[]; pustaka: string; lampiran: string }

const BAB = /^BAB\s+([IVXL]+|\d+)\b[\s.:-]*(.*)$/i
// journal style: "1. PENDAHULUAN", "II. METODE" (capitals only, so "1.1 Latar belakang" stays a subheading)
const NUMBERED = /^(?:\d+|[IVX]+)\.\s+([A-Z][A-Z\s,&/-]{3,})$/
/** Chapter title of a chapter-opening line ('' when the title is on the next line), or null. */
function chapterOf(t: string): string | null {
  const b = t.match(BAB)
  if (b) return b[2].trim()
  return t.match(NUMBERED)?.[1].trim() ?? null
}
const LEADER = /\.{4,}|…|\t/ // table-of-contents line: "BAB I PENDAHULUAN ........ 1"
const KIND: [RegExp, Exclude<keyof Parts, 'title' | 'chapters'> | 'skip'][] = [
  [/^(KATA PENGANTAR|PRAKATA)$/i, 'kata'],
  [/^(ABSTRAK|INTISARI|RINGKASAN)$/i, 'abstrak'],
  [/^(ABSTRACT|DAFTAR (ISI|TABEL|GAMBAR|LAMPIRAN|SINGKATAN|LAMBANG|ISTILAH)|LEMBAR (PENGESAHAN|PERSETUJUAN)|HALAMAN (PENGESAHAN|PERSETUJUAN|PERNYATAAN)|PERNYATAAN.*)$/i, 'skip'],
  [/^(DAFTAR PUSTAKA|DAFTAR REFERENSI|REFERENSI|REFERENCES|BIBLIOGRAFI)$/i, 'pustaka'],
  [/^LAMPIRAN\b/i, 'lampiran'],
]
const CAP = /^(Tabel|Gambar)\s+\d+(\.\d+)*\.?\s*/i
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export function split(els: El[]): Parts {
  const p: Parts = { title: '', kata: '', abstrak: '', chapters: [], pustaka: '', lampiran: '' }
  const heading = (e: El) => /^h[1-6]$/.test(e.tag) || e.text.length <= 80
  const hasBab = els.some((e) => heading(e) && chapterOf(e.text.trim()) !== null && !LEADER.test(e.text))
  let mode = 'cover' as 'cover' | 'skip' | 'chapter' | Exclude<keyof Parts, 'title' | 'chapters'>
  let needTitle = false
  let loose = '' // text before any recognised part, kept as a chapter when the file has no chapters

  for (const e of els) {
    const t = e.text.trim()
    if (!t && !/<(img|table)/.test(e.html)) continue
    if (needTitle && t && t.length <= 100) {
      p.chapters[p.chapters.length - 1].title = t
      needTitle = false
      continue
    }
    needTitle = false
    const bab = hasBab ? (heading(e) && !LEADER.test(t) ? chapterOf(t) : null) : e.tag === 'h1' && mode !== 'lampiran' && !KIND.some(([r]) => r.test(t)) ? t : null
    if (bab !== null) {
      p.chapters.push({ title: bab, html: '' })
      needTitle = !bab
      mode = 'chapter'
      continue
    }
    const kind: (typeof KIND)[number][1] | undefined = heading(e) && mode !== 'lampiran' ? KIND.find(([r]) => r.test(t))?.[1] : undefined
    if (kind) {
      mode = kind
      continue
    }
    if (mode === 'cover') {
      loose += e.html
      if (!p.title && t.length >= 15 && !/^(MAKALAH|SKRIPSI|LAPORAN|PROPOSAL|TUGAS)\b/i.test(t)) p.title = t
      continue
    }
    if (mode === 'skip') continue
    let html = e.tag === 'h1' ? `<h2>${esc(t)}</h2>` : /^h[4-6]$/.test(e.tag) ? `<h3>${esc(t)}</h3>` : e.html
    const cap = e.tag === 'p' && t.length <= 200 && t.match(CAP)
    if (cap) html = `<p data-caption data-kind="${/^tabel/i.test(cap[1]) ? 'Tabel' : 'Gambar'}">${esc(t.slice(cap[0].length))}</p>`
    if (mode === 'chapter') p.chapters[p.chapters.length - 1].html += html
    else p[mode] += html
  }
  // no chapter found: keep everything in one chapter rather than lose it
  if (!p.chapters.length) p.chapters.push({ title: 'ISI', html: loose })
  return p
}

/** Images get their real size, re-encoded to PNG or JPEG. Formats the browser cannot draw (EMF, WMF) are dropped. */
async function sizeImages(n: JSONContent): Promise<JSONContent | null> {
  if (n.type === 'image') {
    try {
      const im = await readImage(await (await fetch(String(n.attrs?.src))).blob())
      return { ...n, attrs: { ...n.attrs, src: im.src, width: im.w, height: im.h } }
    } catch {
      return null
    }
  }
  if (!n.content) return n
  const kids = await Promise.all(n.content.map(sizeImages))
  return { ...n, content: kids.filter((k): k is JSONContent => !!k) }
}

export async function readWord(file: Blob) {
  const [{ default: mammoth }, { generateJSON }, { EXT }] = await Promise.all([import('mammoth/mammoth.browser'), import('@tiptap/react'), import('./ui/extensions')])
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
  const body = new DOMParser().parseFromString(value, 'text/html').body
  const parts = split([...body.children].map((c) => ({ tag: c.tagName.toLowerCase(), text: c.textContent ?? '', html: c.outerHTML })))
  const rich = async (html: string): Promise<Rich> => {
    if (!html) return null
    const json = await sizeImages(generateJSON(html, EXT))
    return json?.content?.length ? json : null
  }
  return {
    title: parts.title,
    kata: await rich(parts.kata),
    abstrak: await rich(parts.abstrak),
    chapters: await Promise.all(parts.chapters.map(async (c) => ({ id: crypto.randomUUID(), title: c.title.toUpperCase(), body: await rich(c.html) }))),
    pustaka: await rich(parts.pustaka),
    lampiran: await rich(parts.lampiran),
  }
}
