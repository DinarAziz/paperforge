import {
  AlignmentType,
  BorderStyle,
  Bookmark,
  HeadingLevel,
  ImageRun,
  LineRuleType,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  convertMillimetersToTwip,
  FootnoteReferenceRun,
} from 'docx'
import type { JSONContent as N } from '@tiptap/react'
import type { Fmt } from '../types'

export type Kind = 'Tabel' | 'Gambar'
// Penomoran keterangan: label bab + urutan per jenis. Daftar tabel/gambar dibuat dari `list`.
export type Cap = { label: string; n: Record<Kind, number>; list: { kind: Kind; label: string; text: string; bm: string }[] }
export type Ctx = { fmt: Fmt; contentTw: number; inst: { n: number }; cap: Cap | null }
export type Block = Paragraph | Table
type Opt = { cell?: boolean; bold?: boolean; quote?: boolean }

export const tw = (cm: number) => convertMillimetersToTwip(cm * 10)
const align = (f: Fmt) => (f.align === 'justify' ? AlignmentType.JUSTIFIED : AlignmentType.LEFT)
const spacing = (f: Fmt) => ({ line: Math.round(240 * f.spacing), lineRule: LineRuleType.AUTO, after: f.after * 20 })
const single = { line: 240, lineRule: LineRuleType.AUTO, after: 0 }

export const plain = (n?: N): string => n?.text ?? (n?.content ?? []).map(plain).join('')

export function imgRun(src: string, w: number, h: number, maxPx: number) {
  const m = /^data:image\/(png|jpe?g|gif);base64,(.+)$/.exec(src)
  if (!m) return null
  const k = Math.min(1, maxPx / w)
  return new ImageRun({
    type: m[1] === 'png' ? 'png' : m[1] === 'gif' ? 'gif' : 'jpg',
    data: Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0)),
    transformation: { width: Math.round(w * k), height: Math.round(h * k) },
  })
}

/** Footnotes collected while one document is built; make() resets it and hands it to the Document. */
export const notes: { list: { children: Paragraph[] }[] } = { list: [] }

export function runs(nodes: N[] = [], bold?: boolean): (TextRun | FootnoteReferenceRun)[] {
  return nodes.flatMap((n) => {
    if (n.type === 'hardBreak') return [new TextRun({ break: 1 })]
    if (n.type === 'footnote') {
      notes.list.push({ children: [new Paragraph({ children: [new TextRun({ text: String(n.attrs?.text ?? ''), size: 20 })] })] })
      return [new FootnoteReferenceRun(notes.list.length)]
    }
    if (n.type !== 'text') return []
    const m = new Set((n.marks ?? []).map((x) => x.type))
    return [
      new TextRun({
        text: n.text ?? '',
        // undefined, bukan false: false menimpa bold dari style heading
        bold: bold || m.has('bold') || undefined,
        italics: m.has('italic') || undefined,
        strike: m.has('strike') || undefined,
        underline: m.has('underline') ? { type: UnderlineType.SINGLE } : undefined,
        superScript: m.has('superscript') || undefined,
        subScript: m.has('subscript') || undefined,
      }),
    ]
  })
}

function list(n: N, c: Ctx, level: number, inst?: number): Block[] {
  const ordered = n.type === 'orderedList'
  // sublist urut memakai instance induknya supaya penomoran restart otomatis per level
  const i = ordered ? (inst ?? ++c.inst.n) : undefined
  return (n.content ?? []).flatMap((li) =>
    (li.content ?? []).flatMap((ch, k): Block[] => {
      if (ch.type === 'bulletList' || ch.type === 'orderedList') {
        return list(ch, c, level + 1, ordered && ch.type === 'orderedList' ? i : undefined)
      }
      const lv = Math.min(level, 2)
      return [
        new Paragraph({
          children: runs(ch.content),
          alignment: align(c.fmt),
          spacing: spacing(c.fmt),
          numbering: k === 0 ? { reference: ordered ? 'num' : 'bullet', level: lv, instance: i } : undefined,
          indent: k === 0 ? undefined : { left: 720 + 360 * lv },
        }),
      ]
    }),
  )
}

function table(n: N, c: Ctx): Table {
  const rows = n.content ?? []
  const ncols = (rows[0]?.content ?? []).reduce((s, x) => s + (x.attrs?.colspan ?? 1), 0) || 1
  const w = Math.floor(c.contentTw / ncols)
  const line = { style: BorderStyle.SINGLE, size: 4, color: '000000' }
  return new Table({
    width: { size: c.contentTw, type: WidthType.DXA },
    columnWidths: Array(ncols).fill(w),
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: rows.map(
      (r) =>
        new TableRow({
          tableHeader: r.content?.[0]?.type === 'tableHeader',
          children: (r.content ?? []).map((cell) => {
            const kids = blocks(cell.content, c, { cell: true, bold: cell.type === 'tableHeader' })
            return new TableCell({
              width: { size: w * (cell.attrs?.colspan ?? 1), type: WidthType.DXA },
              columnSpan: cell.attrs?.colspan,
              rowSpan: cell.attrs?.rowspan,
              margins: { top: 40, bottom: 40, left: 80, right: 80 },
              children: kids.length ? kids : [new Paragraph('')],
            })
          }),
        }),
    ),
  })
}

export function blocks(nodes: N[] = [], c: Ctx, o: Opt = {}): Block[] {
  return nodes.flatMap((n): Block[] => {
    switch (n.type) {
      case 'paragraph':
        return [
          new Paragraph({
            children: runs(n.content, o.bold),
            alignment: o.cell ? AlignmentType.LEFT : align(c.fmt),
            // kutipan langsung panjang: spasi tunggal, menjorok dari kiri dan kanan, tanpa indentasi baris pertama
            spacing: o.cell ? single : o.quote ? { ...single, after: 160 } : spacing(c.fmt),
            indent: o.cell ? undefined : o.quote ? { left: tw(1.27), right: tw(1.27) } : { firstLine: tw(c.fmt.indent) },
          }),
        ]
      case 'heading':
        return [
          new Paragraph({
            heading: n.attrs?.level === 3 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_2,
            children: runs(n.content),
          }),
        ]
      case 'bulletList':
      case 'orderedList':
        return list(n, c, 0)
      case 'table':
        return [table(n, c)]
      case 'blockquote':
        return blocks(n.content, c, { ...o, quote: true })
      case 'caption': {
        const kind: Kind = n.attrs?.kind === 'Tabel' ? 'Tabel' : 'Gambar'
        const base = { alignment: AlignmentType.CENTER, spacing: { ...single, after: 120 }, keepNext: kind === 'Tabel' }
        const cap = c.cap
        if (!cap) return [new Paragraph({ ...base, children: runs(n.content) })] // di luar isi bab: tanpa nomor
        const label = `${kind} ${cap.label}.${++cap.n[kind]}`
        const bm = `cap${cap.list.length}`
        const text = plain(n).trim()
        if (text) cap.list.push({ kind, label, text, bm })
        return [
          new Paragraph({
            ...base,
            children: [new Bookmark({ id: bm, children: [new TextRun({ text: `${label}. `, bold: true }), ...runs(n.content)] })],
          }),
        ]
      }
      case 'image': {
        const { src, width = 400, height = 300 } = n.attrs ?? {}
        const run = imgRun(src ?? '', width, height, Math.round(c.contentTw / 15)) // twip -> px @96dpi
        return run
          ? [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { ...single, before: 120, after: 120 }, children: [run] })]
          : []
      }
      default:
        return blocks(n.content, c, o)
    }
  })
}
