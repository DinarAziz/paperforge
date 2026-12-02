import { Placeholder } from '@tiptap/extensions'
import { EditorContent, useEditor } from '@tiptap/react'
import { EXT } from './extensions'
import { refList } from '../intext'
import {
  Bold,
  BookMarked,
  ChartColumn,
  ChartLine,
  Footprints,
  Captions,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  type LucideIcon,
  Minus,
  Plus,
  Quote,
  Redo2,
  Subscript as SubIcon,
  Superscript as SupIcon,
  Undo2,
  Table,
  Trash2,
  Underline,
} from 'lucide-react'
import { useId, useMemo, useRef } from 'react'
import type { Doc } from '../types'
import { useT } from '../i18n'
import { readImage } from '../image'
import { useStore } from '../store'
import type { Rich } from '../types'

type Props = { value: Rich; onChange: (v: Rich) => void; simple?: boolean; placeholder?: string }

// Editor memakai font dokumen supaya baris dan panjang paragraf mendekati hasil akhir.
const STACK: Record<string, string> = {
  'Times New Roman': "'Times New Roman', Tinos, 'Liberation Serif', Times, serif",
  Arial: "Arial, 'Liberation Sans', Helvetica, sans-serif",
  Calibri: "Calibri, Carlito, 'Segoe UI', sans-serif",
  Cambria: "Cambria, Caladea, Georgia, serif",
}

export function RichEditor({ value, onChange, simple, placeholder }: Props) {
  const file = useRef<HTMLInputElement>(null)
  const font = useStore((s) => s.fmt.font)
  const t = useT().ed
  const citeId = useId()
  const noteId = useId()
  // chart from the table under the cursor, placed right after the table with a figure caption
  const chart = async (kind: 'bar' | 'line') => {
    if (!ed) return
    const { $from } = ed.state.selection
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d)
      if (node.type.name !== 'table') continue
      const { readTable, drawChart } = await import('../chart')
      const data = readTable(node.toJSON())
      if (!data.series.length) return
      const src = drawChart(data, kind)
      ed.chain().focus().insertContentAt($from.after(d), [
        { type: 'image', attrs: { src, width: 1200, height: 700 } },
        { type: 'caption', attrs: { kind: 'Gambar' }, content: [{ type: 'text', text: t.chartCaption }] },
      ]).run()
      return
    }
  }
  const pustaka = useStore((s) => s.doc.pustaka)
  const fmt = useStore((s) => s.fmt)
  const refs = useMemo(() => (simple ? [] : refList({ pustaka } as Doc, fmt)), [simple, pustaka, fmt])
  const ed = useEditor({
    extensions: [
      ...EXT,
      Placeholder.configure({ placeholder: placeholder ?? t.hold }),
    ],
    content: value ?? '',
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
    shouldRerenderOnTransaction: true,
  })
  if (!ed) return null

  const c = () => ed.chain().focus()
  const caption = (kind: 'Tabel' | 'Gambar') =>
    (ed.isActive('caption', { kind }) ? c().setNode('paragraph') : c().setNode('caption', { kind })).run()

  const T = (Icon: LucideIcon, label: string, run: () => void, on?: boolean, text?: string) => (
    <button
      type="button"
      className="tb-btn"
      title={label}
      aria-label={label}
      aria-pressed={on}
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      <Icon size={16} strokeWidth={2} aria-hidden />
      {text}
    </button>
  )
  const sep = <span className="tb-sep" aria-hidden />

  return (
    <div className="rounded-xl border border-line-strong bg-paper shadow-[0_1px_2px_oklch(0.3_0.02_85/0.06)]">
      <div className="tb" role="toolbar" aria-label={t.toolbar}>
        {T(Undo2, t.undo, () => c().undo().run())}
        {T(Redo2, t.redo, () => c().redo().run())}
        {sep}
        {T(Bold, t.bold, () => c().toggleBold().run(), ed.isActive('bold'))}
        {T(Italic, t.italic, () => c().toggleItalic().run(), ed.isActive('italic'))}
        {T(Underline, t.underline, () => c().toggleUnderline().run(), ed.isActive('underline'))}
        {T(SupIcon, t.sup, () => c().toggleSuperscript().run(), ed.isActive('superscript'))}
        {T(SubIcon, t.sub, () => c().toggleSubscript().run(), ed.isActive('subscript'))}
        {!simple && (
          <>
            {sep}
            {T(Heading2, t.h2, () => c().toggleHeading({ level: 2 }).run(), ed.isActive('heading', { level: 2 }), t.h2Short)}
            {T(Heading3, t.h3, () => c().toggleHeading({ level: 3 }).run(), ed.isActive('heading', { level: 3 }), t.h3Short)}
            {sep}
            {T(List, t.bullets, () => c().toggleBulletList().run(), ed.isActive('bulletList'))}
            {T(ListOrdered, t.numbers, () => c().toggleOrderedList().run(), ed.isActive('orderedList'))}
            {T(Quote, t.quote, () => c().toggleBlockquote().run(), ed.isActive('blockquote'), t.quoteShort)}
            <button type="button" className="tb-btn" title={t.cite} aria-label={t.cite} popoverTarget={citeId} onMouseDown={(e) => e.preventDefault()}>
              <BookMarked size={16} strokeWidth={2} aria-hidden />
              {t.citeShort}
            </button>
            <div id={citeId} popover="auto" className="pop !fixed !inset-x-0 !top-24 !mx-auto !w-[min(30rem,92vw)]" role="dialog" aria-label={t.cite}>
              <p className="label">{t.cite}</p>
              {refs.length ? (
                <ul className="grid max-h-72 gap-1 overflow-y-auto">
                  {refs.map((r) => (
                    <li key={r.text}>
                      <button
                        type="button"
                        className="palette-item !block w-full text-left"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          c().insertContent(r.label).run()
                          ;(e.currentTarget.closest('[popover]') as HTMLElement | null)?.hidePopover()
                        }}
                      >
                        <span className="block font-semibold">{r.label}</span>
                        <span className="block truncate text-[0.75rem] text-ink-3">{r.text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint">{t.citeEmpty}</p>
              )}
            </div>
            <button type="button" className="tb-btn" title={t.note} aria-label={t.note} popoverTarget={noteId} onMouseDown={(e) => e.preventDefault()}>
              <Footprints size={16} strokeWidth={2} aria-hidden />
              {t.noteShort}
            </button>
            <form
              id={noteId}
              popover="auto"
              className="pop !fixed !inset-x-0 !top-24 !mx-auto !w-[min(28rem,92vw)]"
              aria-label={t.note}
              onSubmit={(e) => {
                e.preventDefault()
                const f = e.currentTarget
                const text = (f.elements.namedItem('fn') as HTMLInputElement).value.trim()
                if (text) c().insertContent({ type: 'footnote', attrs: { text } }).run()
                f.reset()
                f.hidePopover()
              }}
            >
              <label className="label" htmlFor={`${noteId}-in`}>
                {t.note}
              </label>
              <textarea id={`${noteId}-in`} name="fn" className="input" rows={3} placeholder={t.noteHold} />
              <p className="hint">{t.noteHint}</p>
              <button type="submit" className="btn btn-primary mt-2">
                {t.noteAdd}
              </button>
            </form>
            {sep}
            {T(Table, t.table, () => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
            {T(ImagePlus, t.image, () => file.current?.click())}
            {sep}
            {T(Captions, t.capTable, () => caption('Tabel'), ed.isActive('caption', { kind: 'Tabel' }), t.capTableShort)}
            {T(Captions, t.capImage, () => caption('Gambar'), ed.isActive('caption', { kind: 'Gambar' }), t.capImageShort)}
            {ed.isActive('table') && (
              <>
                {sep}
                {T(Plus, t.addRow, () => c().addRowAfter().run(), undefined, t.row)}
                {T(Plus, t.addCol, () => c().addColumnAfter().run(), undefined, t.col)}
                {T(Minus, t.delRow, () => c().deleteRow().run(), undefined, t.row)}
                {T(Minus, t.delCol, () => c().deleteColumn().run(), undefined, t.col)}
                {T(Trash2, t.delTable, () => c().deleteTable().run(), undefined, t.tableWord)}
                {sep}
                {T(ChartColumn, t.chartBar, () => chart('bar'), undefined, t.chartShort)}
                {T(ChartLine, t.chartLine, () => chart('line'))}
              </>
            )}
            <input
              ref={file}
              type="file"
              hidden
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                const im = await readImage(f)
                // paragraf kosong sesudah gambar: kursor pindah ke sana, ketikan berikutnya tidak menimpa gambar
                c().insertContent([{ type: 'image', attrs: { src: im.src, width: im.w, height: im.h } }, { type: 'paragraph' }]).run()
              }}
            />
          </>
        )}
      </div>
      <div className="px-5 py-5 sm:px-9 sm:py-8" style={{ fontFamily: STACK[font] ?? STACK['Times New Roman'] }}>
        <EditorContent editor={ed} />
      </div>
    </div>
  )
}
