import { Check, Download, ExternalLink, Upload } from 'lucide-react'
import { useState } from 'react'
import { useT } from '../i18n'
import { saveFile } from '../office'
import { CAMPUSES, DEFAULT_FMT, type Group as Kind, campusesOf } from '../presets'
import { sanitizeFmt } from '../sanitize'
import { useStore } from '../store'
import type { Fmt } from '../types'
import { useConfirm } from './Confirm'
import { Field, Group, NumField, PageDiagram, Seg, marginText } from './kit'

// a campus counts as "in use" when every printed rule matches; the section switches are the user's own choice
const same = (a: Fmt, b: Fmt) =>
  a.paper === b.paper && a.font === b.font && a.size === b.size && a.spacing === b.spacing && a.pageNum === b.pageNum && JSON.stringify(a.margin) === JSON.stringify(b.margin) && a.indent === b.indent

const USE: (keyof Fmt['use'])[] = ['cover', 'kataPengantar', 'pengesahan', 'pernyataan', 'abstrak', 'daftarIsi', 'daftarTabel', 'daftarGambar', 'singkatan', 'pustaka', 'lampiran']

export function FormatPanel() {
  const fmt = useStore((s) => s.fmt)
  const setFmt = useStore((s) => s.setFmt)
  const lang = useStore((s) => s.lang)
  const all = useT()
  const t = all.fmt
  const up = (p: Partial<Fmt>) => setFmt({ ...fmt, ...p })
  const margin = (k: keyof Fmt['margin'], label: string) => (
    <NumField label={label} unit="cm" value={fmt.margin[k]} onChange={(n) => up({ margin: { ...fmt.margin, [k]: n } })} />
  )

  const [bad, setBad] = useState(false)
  // open on the list that holds the format in use
  const [tab, setTab] = useState<Kind>(() => CAMPUSES.find((c) => same(fmt, c.fmt))?.group ?? 'akademik')
  const [confirmNode, ask] = useConfirm()
  const C = all.camp
  const exportJson = () => saveFile(new Blob([JSON.stringify(fmt, null, 2)], { type: 'application/json' }), t.fileName)
  const importJson = async (f: File) => {
    try {
      setFmt(sanitizeFmt(JSON.parse(await f.text()), fmt))
      setBad(false)
    } catch {
      setBad(true)
    }
  }

  return (
    <div className="grid gap-6">
      <Group title={C.title}>
        <p className="-mt-1 mb-4 text-[0.8125rem] text-ink-2">{C.hint}</p>
        <div className="mb-4">
          <Seg value={tab} options={(['akademik', 'organisasi', 'perusahaan'] as Kind[]).map((g) => [g, all.lib.groups[g]])} onChange={setTab} />
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {campusesOf(tab).map((c) => {
            const on = same(fmt, c.fmt)
            return (
              <li key={c.id} className="card flex gap-3.5 p-3" aria-current={on ? 'true' : undefined}>
                <PageDiagram fmt={c.fmt} width={64} className="mt-0.5 flex-none" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="leading-snug font-bold">{c.name}</p>
                  <p className="num mt-0.5 text-[0.75rem] text-ink-2">
                    {marginText(c.fmt.margin, lang)} cm, {C.spacing(c.fmt.spacing)}
                  </p>
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[0.72rem] text-ink-3 underline-offset-2 hover:text-ink hover:underline" title={c.source}>
                      <ExternalLink size={11} aria-hidden />
                      <span className="truncate">{c.source}</span>
                    </a>
                  ) : (
                    <p className="mt-0.5 truncate text-[0.72rem] text-ink-3">{c.source}</p>
                  )}
                  <div className="mt-auto pt-2.5">
                    {on ? (
                      <span className="inline-flex h-8 items-center gap-1.5 text-[0.78rem] font-bold text-accent">
                        <Check size={15} aria-hidden />
                        {C.inUse}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn !h-8"
                        onClick={async () => {
                          if (await ask({ title: C.applyTitle, body: C.applyBody(c.name), ok: C.applyOk })) setFmt({ ...c.fmt, use: fmt.use, sortPustaka: c.fmt.sortPustaka })
                        }}
                      >
                        {C.apply}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </Group>

      <Group title={t.page}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="label">{t.paper}</span>
            <Seg fill label={t.paper} value={fmt.paper} options={[['A4', 'A4'], ['F4', 'F4'], ['Letter', 'Letter']]} onChange={(v) => up({ paper: v })} />
            {fmt.paper === 'F4' && <p className="hint">215 × 330 mm</p>}
          </div>
          <div>
            <span className="label">{t.pageNum}</span>
            <Seg fill label={t.pageNum} value={fmt.pageNum} options={[['bottom', t.bottom], ['top-right', t.topRight], ['mixed', t.mixed]]} onChange={(v) => up({ pageNum: v })} />
            {fmt.pageNum === 'mixed' && <p className="hint">{t.mixedHint}</p>}
          </div>
          {margin('top', t.mTop)}
          {margin('bottom', t.mBottom)}
          {margin('left', t.mLeft)}
          {margin('right', t.mRight)}
        </div>
      </Group>

      <Group title={t.text}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.font}>
            <select className="input" value={fmt.font} onChange={(e) => up({ font: e.target.value })}>
              {['Times New Roman', 'Arial', 'Calibri', 'Cambria'].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Field>
          <NumField label={t.size} unit="pt" step={1} value={fmt.size} onChange={(n) => up({ size: n })} />
          <NumField label={t.spacing} unit="×" value={fmt.spacing} onChange={(n) => up({ spacing: n || 1 })} />
          <div>
            <span className="label">{t.align}</span>
            <Seg fill label={t.align} value={fmt.align} options={[['justify', t.justify], ['left', t.left]]} onChange={(v) => up({ align: v })} />
          </div>
          <NumField label={t.indent} unit="cm" value={fmt.indent} onChange={(n) => up({ indent: n })} />
          <NumField label={t.after} unit="pt" step={1} value={fmt.after} onChange={(n) => up({ after: n })} />
          <NumField label={t.chapterSize} unit="pt" step={1} value={fmt.chapterSize} onChange={(n) => up({ chapterSize: n })} />
          <NumField label={t.subSize} unit="pt" step={1} value={fmt.subSize} onChange={(n) => up({ subSize: n })} />
        </div>
      </Group>

      <Group title={t.parts}>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {USE.map((k) => (
            <label key={k} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[0.8125rem] font-medium">
              <input type="checkbox" checked={fmt.use[k] ?? DEFAULT_FMT.use[k] ?? true} onChange={(e) => up({ use: { ...fmt.use, [k]: e.target.checked } })} />
              {t.use[k]}
            </label>
          ))}
          <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[0.8125rem] font-medium sm:col-span-2">
            <input type="checkbox" checked={fmt.sortPustaka} onChange={(e) => up({ sortPustaka: e.target.checked })} />
            {t.sort}
          </label>
          <div className="mt-2 sm:col-span-2">
            <span className="label">{t.cite}</span>
            <Seg label={t.cite} value={fmt.cite ?? 'APA'} options={[['APA', 'APA 7'], ['IEEE', 'IEEE']]} onChange={(v) => up({ cite: v })} />
          </div>
        </div>
      </Group>

      <Group title={t.save}>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={exportJson}>
            <Download size={16} aria-hidden />
            {t.export}
          </button>
          <label className="btn cursor-pointer">
            <Upload size={16} aria-hidden />
            {t.import}
            <input
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) importJson(f)
              }}
            />
          </label>
        </div>
        <p className="hint">{t.saveHint}</p>
        {bad && (
          <p role="alert" className="mt-2 text-[0.8125rem] font-semibold text-danger">
            {t.invalid}
          </p>
        )}
      </Group>
      {confirmNode}
    </div>
  )
}
