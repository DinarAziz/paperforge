// Files from outside (format .json, project backups) are untrusted: keep only known keys with sane values.
import { DEFAULT_FMT, newDoc } from './presets'
import type { Doc, Fmt, Rich } from './types'

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const num = (v: unknown, d: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d)
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d)
const pick = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d)
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)

export function sanitizeFmt(raw: unknown, d: Fmt = DEFAULT_FMT): Fmt {
  const r = obj(raw)
  const mg = obj(r.margin)
  const use = obj(r.use)
  return {
    paper: pick(r.paper, ['A4', 'F4', 'Letter'], d.paper),
    margin: {
      top: num(mg.top, d.margin.top, 0, 8),
      bottom: num(mg.bottom, d.margin.bottom, 0, 8),
      left: num(mg.left, d.margin.left, 0, 8),
      right: num(mg.right, d.margin.right, 0, 8),
    },
    font: pick(r.font, ['Times New Roman', 'Arial', 'Calibri', 'Cambria'], d.font),
    size: num(r.size, d.size, 8, 20),
    spacing: num(r.spacing, d.spacing, 1, 3),
    align: pick(r.align, ['justify', 'left'], d.align),
    indent: num(r.indent, d.indent, 0, 4),
    after: num(r.after, d.after, 0, 48),
    chapterSize: num(r.chapterSize, d.chapterSize, 8, 28),
    subSize: num(r.subSize, d.subSize, 8, 24),
    use: Object.fromEntries(Object.entries(d.use).map(([k, v]) => [k, bool(use[k], v)])) as Fmt['use'],
    pageNum: pick(r.pageNum, ['bottom', 'top-right', 'mixed'], d.pageNum),
    sortPustaka: bool(r.sortPustaka, d.sortPustaka),
    heads: pick<'bab' | 'plain' | 'flow'>(r.heads, ['bab', 'plain', 'flow'], d.heads ?? 'bab'),
    cite: pick<'APA' | 'IEEE'>(r.cite, ['APA', 'IEEE'], d.cite ?? 'APA'),
  }
}

// Tiptap JSON is rendered by our own code only (never as HTML), so a shape check is enough.
const rich = (v: unknown): Rich => (v && typeof v === 'object' && (v as { type?: unknown }).type === 'doc' ? (v as Rich) : null)

export function sanitizeDoc(raw: unknown): Doc {
  const r = obj(raw)
  const fresh = newDoc('Makalah')
  const m = obj(r.meta)
  const logo = obj(m.logo)
  const logoOk = typeof logo.src === 'string' && /^data:image\/(png|jpe?g|gif);base64,/.test(logo.src) && typeof logo.w === 'number' && typeof logo.h === 'number'
  const chapters = Array.isArray(r.chapters) ? r.chapters : fresh.chapters
  return {
    meta: {
      ...Object.fromEntries(Object.entries(fresh.meta).map(([k, v]) => [k, str(m[k], v as string)])),
      logo: logoOk ? { src: logo.src as string, w: logo.w as number, h: logo.h as number } : null,
    } as Doc['meta'],
    kataPengantar: rich(r.kataPengantar),
    abstrak: rich(r.abstrak),
    chapters: chapters.map((c) => {
      const o = obj(c)
      return { id: str(o.id) || crypto.randomUUID(), title: str(o.title), body: rich(o.body) }
    }),
    pustaka: rich(r.pustaka),
    lampiran: rich(r.lampiran),
    singkatan: rich(r.singkatan),
  }
}
