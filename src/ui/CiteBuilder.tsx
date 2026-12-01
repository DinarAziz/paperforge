import type { JSONContent } from '@tiptap/react'
import { BookPlus } from 'lucide-react'
import { useState } from 'react'
import { type Source, type SourceKind, apa, emptySource, ieee } from '../cite'
import { useT } from '../i18n'
import { useStore } from '../store'
import { Dialog, Field, Seg } from './kit'

const KINDS: SourceKind[] = ['book', 'journal', 'web', 'thesis']

export function CiteBuilder({ open, onClose, onNote }: { open: boolean; onClose: () => void; onNote: (m: string) => void }) {
  const all = useT()
  const t = all.cite
  const fmt = useStore((s) => s.fmt)
  const setFmt = useStore((s) => s.setFmt)
  const pustaka = useStore((s) => s.doc.pustaka)
  const replace = useStore((s) => s.replace)
  const [src, setSrc] = useState<Source>(emptySource())
  const style = fmt.cite ?? 'APA'
  const count = (pustaka?.content ?? []).filter((p) => p.content?.length).length
  // numbered list sorted by name (Widyatama Informatika): surname-first entries, numbers added at build time
  const pieces = style === 'IEEE' && !fmt.sortPustaka ? ieee(src, count + 1) : apa(src)
  const ok = src.title.trim().length > 0

  const set = (k: keyof Source) => (e: { target: { value: string } }) => setSrc({ ...src, [k]: e.target.value })
  const input = (k: keyof Source, label: string, o: { wide?: boolean; type?: string; mode?: 'numeric' } = {}) => (
    <div className={o.wide ? 'sm:col-span-2' : ''}>
      <Field label={label}>
        <input className="input" type={o.type ?? 'text'} inputMode={o.mode} value={src[k]} onChange={set(k)} />
      </Field>
    </div>
  )

  const add = () => {
    if (!ok) return
    const para: JSONContent = {
      type: 'paragraph',
      content: pieces.map((p) => ({ type: 'text', text: p.text, ...(p.italic ? { marks: [{ type: 'italic' }] } : {}) })),
    }
    // drop the editor's lone empty paragraph so the first reference is not preceded by a blank line
    const keep = (pustaka?.content ?? []).filter((p) => p.content?.length)
    replace({ pustaka: { type: 'doc', content: [...keep, para] } })
    onNote(t.added)
    setSrc(emptySource(src.kind))
    onClose()
  }

  const c = src.kind
  return (
    <Dialog open={open} onClose={onClose} title={t.title} desc={t.desc} wide closeLabel={all.closeNote}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.title}>
          {KINDS.map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={c === k} onClick={() => setSrc({ ...src, kind: k })}>
              {t.kinds[k]}
            </button>
          ))}
        </div>
        <div>
          <span className="label">{t.style}</span>
          <Seg label={t.style} value={style} options={[['APA', 'APA 7'], ['IEEE', 'IEEE']]} onChange={(v) => setFmt({ ...fmt, cite: v })} />
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:row-span-2">
          <Field label={t.authors} hint={t.authorsHint}>
            <textarea className="input" rows={4} value={src.authors} onChange={set('authors')} placeholder={'Putra, Andi\nBudi Santoso'} />
          </Field>
        </div>
        {input('year', t.year, { mode: 'numeric' })}
        {input('title', t.titleF)}
        {c !== 'book' && input('container', t.container[c], { wide: c === 'journal' })}
        {c === 'journal' && (
          <>
            {input('volume', t.volume)}
            {input('issue', t.issue)}
            {input('pages', t.pages)}
          </>
        )}
        {(c === 'book' || c === 'thesis') && input('publisher', c === 'thesis' ? t.container.thesis : t.publisher)}
        {c !== 'web' && c !== 'journal' && input('city', t.city)}
        {input('url', t.url, { wide: true })}
        {c === 'web' && input('accessed', t.accessed, { type: 'date' })}
      </div>

      <div className="mt-6 rounded-xl border border-line bg-panel p-4">
        <span className="label">{t.result}</span>
        <p className="font-serif text-[1rem] leading-relaxed" style={{ paddingLeft: '1.25rem', textIndent: '-1.25rem' }}>
          {ok ? pieces.map((p, i) => (p.italic ? <em key={i}>{p.text}</em> : <span key={i}>{p.text}</span>)) : <span className="text-ink-3">{t.empty}</span>}
        </p>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn" onClick={onClose}>
          {all.cancel}
        </button>
        <button type="button" className="btn btn-primary" disabled={!ok} onClick={add}>
          <BookPlus size={16} aria-hidden />
          {t.add}
        </button>
      </div>
    </Dialog>
  )
}
