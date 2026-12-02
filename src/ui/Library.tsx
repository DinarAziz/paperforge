import { Copy, FileText, History as HistoryIcon, FileUp, LoaderCircle, Plus, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useT } from '../i18n'
import { saveFile, slug } from '../office'
import { AR_KEY, type Group, SECTORS, TEMPLATES, campusesOf, fmtFor, newDoc } from '../presets'
import { useStore } from '../store'
import { useConfirm } from './Confirm'
import { Dialog, PageDiagram, marginText } from './kit'

export const ago = (t: number, lang: string) => {
  const s = (t - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' })
  for (const [unit, n] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]] as const) {
    if (Math.abs(s) >= n) return rtf.format(Math.round(s / n), unit)
  }
  return rtf.format(0, 'minute')
}

/** A .paperforge file is plain JSON: one document and its format. */
export const BACKUP_EXT = 'paperforge'

export function Library({ open, onClose, onNote, onHistory }: { open: boolean; onClose: () => void; onNote: (m: string) => void; onHistory: () => void }) {
  const t = useT()
  const L = t.lib
  const { id, library, lang, doc, fmt, create, open: openDoc, duplicate, remove, importDoc } = useStore()
  const [kind, setKind] = useState('Makalah')
  const [campus, setCampus] = useState('umum')
  const group = TEMPLATES[kind]?.group ?? 'akademik'
  const formats = campusesOf(group)
  const [confirmNode, ask] = useConfirm()
  // switching to a company or organisation type shows that list; the first entry is picked until the user chooses
  const chosen = formats.find((c) => c.id === campus) ?? formats[0]
  const rows = [...library].sort((a, b) => b.updated - a.updated)

  const backup = async () => {
    const blob = new Blob([JSON.stringify({ app: 'PaperForge', version: 1, doc, fmt }, null, 1)], { type: 'application/json' })
    await saveFile(blob, `${slug(doc.meta.judul) || t.fileFallback}.${BACKUP_EXT}`)
  }
  const [busy, setBusy] = useState(false)
  const fromWord = async (f: File) => {
    setBusy(true)
    try {
      const w = await (await import('../importWord')).readWord(f)
      const d = newDoc(kind)
      const base = fmtFor(kind, chosen.fmt)
      await importDoc({
        doc: { ...d, meta: { ...d.meta, judul: w.title || f.name.replace(/\.docx$/i, '') }, kataPengantar: w.kata, abstrak: w.abstrak, chapters: w.chapters, pustaka: w.pustaka, lampiran: w.lampiran },
        fmt: { ...base, use: { ...base.use, kataPengantar: !!w.kata, abstrak: !!w.abstrak, pustaka: !!w.pustaka, lampiran: !!w.lampiran } },
      })
      onNote(L.wordDone(w.chapters.length))
      onClose()
    } catch {
      onNote(L.wordBad)
    } finally {
      setBusy(false)
    }
  }
  const restore = async (f: File) => {
    try {
      const raw = JSON.parse(await f.text())
      if (raw?.app !== 'PaperForge' || !raw.doc) throw new Error('not a backup')
      await importDoc(raw)
      onNote(L.restored)
      onClose()
    } catch {
      onNote(L.restoreBad)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={L.title} desc={L.desc} wide closeLabel={t.closeNote}>
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section aria-labelledby="new-doc">
          <h3 id="new-doc" className="mb-3 text-[0.9375rem] font-bold tracking-tight">
            {L.newDoc}
          </h3>
          <span className="label">{L.kind}</span>
          {(['akademik', 'organisasi', 'perusahaan'] as Group[]).map((g) => (
            <div key={g} className="mb-2.5">
              <p className="mb-1 text-[0.72rem] font-semibold text-ink-3">{L.groups[g]}</p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${L.kind}: ${L.groups[g]}`}>
                {Object.entries(TEMPLATES)
                  .filter(([k, v]) => (v.group ?? 'akademik') === g && !k.includes('|'))
                  .map(([k]) => (
                    <button key={k} type="button" className="chip" aria-pressed={kind.split('|')[0] === k} onClick={() => setKind(k)}>
                      {t.templates[k] ?? k}
                    </button>
                  ))}
              </div>
            </div>
          ))}
          {kind.startsWith(AR_KEY) && (
            <label className="mt-1 block">
              <span className="label">{L.sector}</span>
              <select className="input" value={kind.split('|')[1] ?? 'Umum'} onChange={(e) => setKind(e.target.value === 'Umum' ? AR_KEY : `${AR_KEY}|${e.target.value}`)}>
                {Object.keys(SECTORS).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <span className="hint">{L.sectorHint}</span>
            </label>
          )}
          <label className="mt-4 block">
            <span className="label">{L.formatOf[group]}</span>
            <select className="input" value={chosen.id} onChange={(e) => setCampus(e.target.value)}>
              {formats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <span className="hint block">{L.campusHint}</span>
          </label>
          <div className="mt-4 flex items-end gap-4">
            <PageDiagram fmt={fmtFor(kind, chosen.fmt)} width={92} className="flex-none" />
            <div className="min-w-0 pb-1 text-[0.78rem] text-ink-2">
              <p className="num">
                {marginText(chosen.fmt.margin, lang)} cm
              </p>
              <p>
                {chosen.fmt.font} {chosen.fmt.size} pt, {t.camp.spacing(chosen.fmt.spacing)}
              </p>
              <button
                type="button"
                className="btn btn-primary mt-3"
                onClick={async () => {
                  await create(kind, chosen.fmt)
                  onClose()
                }}
              >
                <Plus size={16} aria-hidden />
                {L.create}
              </button>
              <label className={`btn mt-3 ml-2 cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}>
                {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <FileText size={16} aria-hidden />}
                {busy ? L.wordBusy : L.word}
                <input
                  type="file"
                  hidden
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (f) fromWord(f)
                  }}
                />
              </label>
              <p className="hint">{L.wordHint}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="doc-list" className="min-w-0">
          <h3 id="doc-list" className="mb-3 flex items-baseline justify-between gap-3 text-[0.9375rem] font-bold tracking-tight">
            {t.docs}
            <span className="text-[0.75rem] font-medium text-ink-3">{L.sort}</span>
          </h3>
          <ul className="grid max-h-[22rem] gap-2 overflow-y-auto pr-1">
            {rows.map((e) => {
              const here = e.id === id
              return (
                <li key={e.id} className="card flex items-center gap-3 p-2.5 pl-3.5" aria-current={here ? 'true' : undefined}>
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={async () => {
                      await openDoc(e.id)
                      onClose()
                    }}
                  >
                    <span className="block truncate font-semibold">{e.title.trim() || t.untitled}</span>
                    <span className="block truncate text-[0.75rem] text-ink-3">
                      {here ? L.current : L.edited(ago(e.updated, lang))}, {e.kind.toLowerCase()}
                    </span>
                  </button>
                  <button type="button" className="btn btn-quiet btn-icon" title={L.duplicate} aria-label={`${L.duplicate}: ${e.title || t.untitled}`} onClick={() => duplicate(e.id)}>
                    <Copy size={16} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-icon"
                    title={L.del}
                    aria-label={`${L.del}: ${e.title || t.untitled}`}
                    onClick={async () => {
                      if (await ask({ title: L.delTitle, body: L.delBody(e.title.trim() || t.untitled), ok: L.delOk, danger: true })) await remove(e.id)
                    }}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <button type="button" className="btn" onClick={onHistory}>
              <HistoryIcon size={16} aria-hidden />
              {t.history.open}
            </button>
            <button type="button" className="btn" onClick={backup}>
              <Save size={16} aria-hidden />
              {L.backup}
            </button>
            <label className="btn cursor-pointer">
              <FileUp size={16} aria-hidden />
              {L.restore}
              <input
                type="file"
                hidden
                accept={`.${BACKUP_EXT},application/json`}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) restore(f)
                }}
              />
            </label>
          </div>
        </section>
      </div>
      {confirmNode}
    </Dialog>
  )
}
