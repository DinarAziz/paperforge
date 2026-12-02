import {
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  BookPlus,
  CaseUpper,
  Check,
  Download,
  Eye,
  FileDown,
  FilePlus2,
  Files,
  Info,
  History as HistoryIcon,
  Languages,
  Lightbulb,
  ListChecks,
  Library as LibraryIcon,
  LoaderCircle,
  type LucideIcon,
  Maximize2,
  Minimize2,
  Paperclip,
  PenLine,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Stamp,
  SunMoon,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import { lazy, type ReactNode, Suspense, useEffect, useMemo, useState } from 'react'
import { checkDoc } from './check'
import { type Dict, useT } from './i18n'
import { canConvert, inApp, saveFile, slug, toPdf } from './office'
import { ABSTRAK, KATA_PENGANTAR, fillGuides, guidesLeft } from './guide'
import { docStats, words } from './stats'
import { useHydrated, useStore } from './store'
import { flipTheme } from './theme'
import type { Doc, Fmt, Rich } from './types'
import { About } from './ui/About'
import { Checkup } from './ui/Checkup'
import { History } from './ui/History'
import { Tour, tourDone } from './ui/Tour'
import { snapshot } from './history'
import { CiteBuilder } from './ui/CiteBuilder'
import { FormatPanel } from './ui/FormatPanel'
import { Logo, NumField, Seg } from './ui/kit'
import { Library } from './ui/Library'
import { MetaForm } from './ui/MetaForm'
import { type Cmd, Palette } from './ui/Palette'
import { Settings } from './ui/Settings'

const START_KEY = 'pf-start-done'
const startDone = () => {
  try {
    return localStorage.getItem(START_KEY) === '1'
  } catch {
    return false
  }
}

// Heavy parts load on demand: Tiptap when a text section opens, the docx library when the preview or a download needs it.
const RichEditor = lazy(() => import('./ui/RichEditor').then((m) => ({ default: m.RichEditor })))
const Preview = lazy(() => import('./ui/Preview').then((m) => ({ default: m.Preview })))
const buildDocx = async (doc: Doc, fmt: Fmt) => (await import('./build/make')).buildDocx(doc, fmt)

// UI-only copy of build/make's roman(), so the label does not pull the docx library into the first load.
const roman = (n: number) =>
  [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, r]) => {
    for (; n >= (v as number); n -= v as number) s += r
    return s
  }, '')
const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const mod = mac ? '⌘' : 'Ctrl+'

type SectionKey = keyof Dict['sections']
const SECTIONS: Record<SectionKey, { icon: LucideIcon; use?: keyof Fmt['use'] }> = {
  cover: { icon: BookOpen, use: 'cover' },
  kata: { icon: PenLine, use: 'kataPengantar' },
  abstrak: { icon: AlignLeft, use: 'abstrak' },
  pustaka: { icon: LibraryIcon, use: 'pustaka' },
  lampiran: { icon: Paperclip, use: 'lampiran' },
  format: { icon: SlidersHorizontal },
  sah: { icon: Stamp, use: 'pengesahan' },
  nyata: { icon: ShieldCheck, use: 'pernyataan' },
  singkatan: { icon: CaseUpper, use: 'singkatan' },
}

export function App() {
  const ready = useHydrated()
  if (!ready) return null
  return <Shell />
}

function Shell() {
  const { id, doc, fmt, rev, lang, library, focus, patch, replace, setFmt, setLang, setGoal, setFocus } = useStore()
  const t = useT()
  const [active, setActive] = useState('cover')
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  const [note, setNote] = useState('')
  const [noteAct, setNoteAct] = useState<{ label: string; run: () => void } | null>(null)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [dlg, setDlg] = useState<'' | 'library' | 'cite' | 'palette' | 'about' | 'check' | 'history' | 'tour'>('')
  const [started, setStarted] = useState(startDone)
  const stats = useMemo(() => docStats(doc), [doc])
  const issues = useMemo(() => checkDoc(doc, fmt), [doc, fmt])
  const issueAt = useMemo(() => {
    const m: Record<string, number> = {}
    for (const i of issues) m[i.where] = (m[i.where] ?? 0) + 1
    return m
  }, [issues])
  // writing order, as the sidebar shows it: drives Previous/Next and the readiness meter
  const order = [
    'cover',
    ...(fmt.use.pengesahan ? ['sah'] : []),
    ...(fmt.use.pernyataan ? ['nyata'] : []),
    ...(fmt.use.kataPengantar ? ['kata'] : []),
    ...(fmt.use.abstrak ? ['abstrak'] : []),
    ...(fmt.use.singkatan ? ['singkatan'] : []),
    ...doc.chapters.map((c) => `ch:${c.id}`),
    ...(fmt.use.pustaka ? ['pustaka'] : []),
    ...(fmt.use.lampiran ? ['lampiran'] : []),
  ]
  const ready = Math.round((order.filter((s) => !issueAt[s]).length / order.length) * 100)
  const goal = library.find((e) => e.id === id)?.goal ?? 0
  const close = () => setDlg('')
  // first visit: the tour opens once the layout is on screen
  useEffect(() => {
    if (!tourDone()) setTimeout(() => setDlg((d) => d || 'tour'), 600)
  }, [])

  const finishStart = () => {
    setStarted(true)
    try {
      localStorage.setItem(START_KEY, '1')
    } catch {
      // private mode: the guide comes back next visit, harmless
    }
  }

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  // version history: a copy once writing pauses, at most every ten minutes (history.ts decides)
  useEffect(() => {
    const h = setTimeout(() => snapshot(id, doc), 5000)
    return () => clearTimeout(h)
  }, [id, doc])
  useEffect(() => {
    const title = doc.meta.judul.trim()
    document.title = title ? `${title} · PaperForge` : `PaperForge · ${t.tagline}`
  }, [doc.meta.judul, t])
  // another document opened: start at its cover (reset during render, as React recommends over an effect)
  const [shownId, setShownId] = useState(id)
  if (shownId !== id) {
    setShownId(id)
    setActive('cover')
  }

  const chapterIdx = doc.chapters.findIndex((c) => `ch:${c.id}` === active)
  const chapter = doc.chapters[chapterIdx]
  const setChapter = (cid: string, p: Partial<(typeof doc.chapters)[number]>) => patch({ chapters: doc.chapters.map((c) => (c.id === cid ? { ...c, ...p } : c)) })
  const move = (cid: string, d: -1 | 1) => {
    const a = [...doc.chapters]
    const i = a.findIndex((x) => x.id === cid)
    if (i + d < 0 || i + d >= a.length) return
    ;[a[i], a[i + d]] = [a[i + d], a[i]]
    patch({ chapters: a })
  }
  const addChapter = () => {
    const cid = crypto.randomUUID()
    patch({ chapters: [...doc.chapters, { id: cid, title: t.newChapter, body: null }] })
    go(`ch:${cid}`)
  }

  const fileName = (ext: string) => `${slug(doc.meta.judul) || t.fileFallback}.${ext}`
  const later = () => (issues.length ? ` ${t.check.after(issues.length)}` : '')
  const flash = (m: string, act: { label: string; run: () => void } | null = null) => {
    setNote(m)
    setNoteAct(act)
    setTimeout(() => setNote((n) => (n === m ? '' : n)), act ? 12000 : 8000)
  }
  const downloadDocx = async () => {
    if (await saveFile(await buildDocx(doc, fmt), fileName('docx'))) flash((inApp() ? `${t.docxSaved} ${t.docxNote}` : t.docxNote) + later())
  }
  const downloadPdf = async () => {
    setPdfBusy(true)
    try {
      if (await saveFile(await toPdf(await buildDocx(doc, fmt)), fileName('pdf'))) flash(t.pdfSaved + later())
    } catch {
      flash(!canConvert() ? t.pv.errBodyMobile : inApp() ? t.pdfFailedApp : t.pdfFailed)
    } finally {
      setPdfBusy(false)
    }
  }

  const go = (sid: string) => {
    setActive(sid)
    setView('edit')
    document.querySelector('main')?.scrollTo({ top: 0 })
  }
  const labelOf = (sid: string) => {
    const i = doc.chapters.findIndex((c) => `ch:${c.id}` === sid)
    return i >= 0 ? `${i + 1}. ${doc.chapters[i].title}` : t.sections[sid as SectionKey].title
  }
  const pos = order.indexOf(active)
  const prev = pos > 0 ? order[pos - 1] : undefined
  const next = pos >= 0 ? order[pos + 1] : undefined

  const cmds: Cmd[] = [
    ...(['cover', 'kata', 'abstrak'] as const).map((k) => ({ id: k, label: t.sections[k].title, group: 'go' as const, icon: SECTIONS[k].icon, run: () => go(k) })),
    ...doc.chapters.map((c, i) => ({ id: `ch-${c.id}`, label: `${t.chapter(i + 1)}: ${c.title}`, group: 'go' as const, icon: PenLine, run: () => go(`ch:${c.id}`) })),
    ...(['pustaka', 'lampiran', 'format'] as const).map((k) => ({ id: k, label: t.sections[k].title, group: 'go' as const, icon: SECTIONS[k].icon, run: () => go(k) })),
    { id: 'lib', label: t.pal.library, group: 'run', icon: Files, keys: `${mod}O`, run: () => setDlg('library') },
    { id: 'new', label: t.pal.newDoc, group: 'run', icon: FilePlus2, run: () => setDlg('library') },
    { id: 'add-ch', label: t.addChapter, group: 'run', icon: Plus, run: addChapter },
    { id: 'check', label: t.check.title, group: 'run', icon: ListChecks, run: () => setDlg('check') },
    { id: 'tour', label: t.tour.open, group: 'run', icon: Info, run: () => setDlg('tour') },
    { id: 'history', label: t.history.open, group: 'run', icon: HistoryIcon, run: () => setDlg('history') },
    { id: 'cite', label: t.pal.cite, group: 'run', icon: BookPlus, run: () => setDlg('cite') },
    { id: 'docx', label: t.pal.docx, group: 'run', icon: Download, keys: `${mod}S`, run: downloadDocx },
    { id: 'pdf', label: t.pal.pdf, group: 'run', icon: FileDown, run: downloadPdf },
    { id: 'preview', label: t.pal.preview, group: 'run', icon: Eye, run: () => setView((v) => (v === 'edit' ? 'preview' : 'edit')) },
    { id: 'focus', label: t.pal.focus, group: 'run', icon: Maximize2, keys: `${mod}.`, run: () => setFocus(!useStore.getState().focus) },
    { id: 'theme', label: t.pal.theme, group: 'run', icon: SunMoon, run: flipTheme },
    { id: 'lang', label: t.pal.lang, group: 'run', icon: Languages, run: () => setLang(lang === 'en' ? 'id' : 'en') },
    { id: 'about', label: t.pal.about, group: 'run', icon: Info, run: () => setDlg('about') },
  ]

  // keyboard: ⌘K palette, ⌘S save .docx, ⌘O documents, ⌘. focus, Esc leaves focus mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const m = e.metaKey || e.ctrlKey
      if (m && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setDlg((d) => (d === 'palette' ? '' : 'palette'))
      } else if (m && e.key.toLowerCase() === 's') {
        e.preventDefault()
        downloadDocx()
      } else if (m && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        setDlg('library')
      } else if (m && e.key === '.') {
        e.preventDefault()
        setFocus(!useStore.getState().focus)
      } else if (e.key === 'Escape' && useStore.getState().focus && !document.querySelector('dialog[open]')) {
        setFocus(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const item = (sid: string, label: string, icon?: LucideIcon, num?: string, words?: number, off?: boolean) => {
    const Icon = icon
    return (
      <button key={sid} type="button" className={`nav-item w-auto lg:w-full ${off ? 'opacity-50' : ''}`} title={off ? t.notPrinted : undefined} aria-current={active === sid ? 'true' : undefined} onClick={() => go(sid)}>
        {num ? <span className="num-chip">{num}</span> : Icon && <Icon size={16} aria-hidden />}
        <span className={`label-text ${num ? 'lowercase first-letter:uppercase' : ''}`}>{label}</span>
        {issueAt[sid] ? <span className="dot-warn ml-auto" title={t.check.at(issueAt[sid])} aria-label={t.check.at(issueAt[sid])} /> : null}
        {words !== undefined && words > 0 && <span className={`num pl-2 text-[0.7rem] font-medium text-ink-3 max-lg:hidden ${issueAt[sid] ? '' : 'ml-auto'}`}>{words.toLocaleString(lang)}</span>}
      </button>
    )
  }
  // parts switched off still open (to switch them back on) but look faded
  const section = (k: SectionKey) => item(k, t.sections[k].title, SECTIONS[k].icon, undefined, undefined, !!SECTIONS[k].use && fmt.use[SECTIONS[k].use!] === false)
  const divider = <div className="my-2 h-px bg-line max-lg:mx-1 max-lg:my-0 max-lg:h-5 max-lg:w-px max-lg:flex-none max-lg:self-center" aria-hidden />

  const editor = (key: string, value: Rich, onChange: (v: Rich) => void, o: { simple?: boolean; placeholder?: string } = {}) => (
    <Suspense fallback={<div className="skeleton h-[60vh] rounded-xl border border-line-strong bg-paper" aria-hidden />}>
      <RichEditor key={`${id}-${key}-${rev}-${lang}`} value={value} onChange={onChange} simple={o.simple} placeholder={o.placeholder} />
    </Suspense>
  )

  const head = (title: string, desc: string, right?: ReactNode) => (
    <div className="mb-7 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="display text-[2rem] leading-[1.1]">{title}</h2>
        <p className="mt-2 max-w-[56ch] text-[0.8125rem] text-ink-2">{desc}</p>
      </div>
      {right}
    </div>
  )
  // help for a blank page: hints under sub-headings, or a sample text
  const helpBar = (show: boolean, ask: string, label: string, fill: () => void) =>
    show ? (
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-dashed border-line-strong px-4 py-3 text-[0.8125rem] text-ink-2">
        <Lightbulb size={16} className="flex-none text-accent" aria-hidden />
        <span className="min-w-0 flex-1">{ask}</span>
        <button type="button" className="btn" onClick={fill}>
          {label}
        </button>
      </div>
    ) : null
  const italicDoc = (text: string, italic = true): Rich => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text, marks: italic ? [{ type: 'italic' }] : undefined }] }] })
  const printSwitch = (key: keyof Fmt['use']) => (
    <label className="flex flex-none cursor-pointer items-center gap-2 pt-2 text-[0.8125rem] font-semibold text-ink-2">
      {t.print}
      <input type="checkbox" role="switch" className="switch" checked={fmt.use[key] ?? true} onChange={(e) => setFmt({ ...fmt, use: { ...fmt.use, [key]: e.target.checked } })} />
    </label>
  )
  const plain = (k: 'kata' | 'abstrak' | 'pustaka' | 'lampiran' | 'singkatan', field: 'kataPengantar' | 'abstrak' | 'pustaka' | 'lampiran' | 'singkatan', o: { simple?: boolean; extra?: ReactNode } = {}) => (
    <>
      {head(
        t.sections[k].title,
        t.sections[k].desc,
        <div className="flex flex-none flex-col items-end gap-2">
          {printSwitch(SECTIONS[k].use!)}
          {o.extra}
        </div>,
      )}
      {k === 'kata' && helpBar(words(doc.kataPengantar) < 30, t.guide.askPlain, t.guide.sample, () => replace({ kataPengantar: italicDoc(KATA_PENGANTAR, false) }))}
      {k === 'abstrak' && helpBar(words(doc.abstrak) < 30 && !guidesLeft(doc.abstrak), t.guide.askPlain, t.guide.abstract, () => replace({ abstrak: italicDoc(ABSTRAK) }))}
      {editor(k, doc[field] ?? null, (v) => patch({ [field]: v }), { simple: o.simple, placeholder: t.sections[k].hold })}
    </>
  )

  const pct = goal > 0 ? Math.min(100, Math.round((stats.total / goal) * 100)) : 0

  return (
    <div className="flex h-full flex-col bg-panel">
      <header className="flex h-[calc(3.5rem+env(safe-area-inset-top,0px))] flex-none items-center gap-2 border-b border-line-strong bg-panel px-3 pt-[env(safe-area-inset-top,0px)] sm:gap-3 sm:px-4">
        <button type="button" className="flex min-w-0 items-center gap-2.5 rounded-lg" onClick={() => setDlg('about')} aria-label={t.about.title}>
          <Logo />
          <span className="display text-[1.3125rem] leading-none max-sm:hidden">PaperForge</span>
        </button>
        <span className="mx-1 hidden h-4 w-px bg-line-strong md:block" aria-hidden />
        <button type="button" data-tour="docs" className="btn btn-quiet hidden min-w-0 max-w-[24rem] flex-1 justify-start md:inline-flex" onClick={() => setDlg('library')} title={t.lib.title}>
          <Files size={16} className="flex-none" aria-hidden />
          <span className="truncate font-medium">{doc.meta.judul.trim() || t.untitled}</span>
        </button>
        <span className="hidden items-center gap-1 text-[0.75rem] text-ink-3 xl:inline-flex" title={t.saved}>
          <Check size={13} aria-hidden />
          {t.saved}
        </span>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <button type="button" data-tour="docs" className="btn btn-quiet btn-icon md:hidden" onClick={() => setDlg('library')} aria-label={t.lib.title} title={t.lib.title}>
            <Files size={18} aria-hidden />
          </button>
          <button type="button" className="btn btn-quiet max-sm:hidden" onClick={() => setDlg('palette')} aria-label={t.pal.open} title={t.pal.open}>
            <Search size={16} aria-hidden />
            <kbd>{mod}K</kbd>
          </button>
          <div className={focus ? 'hidden' : 'xl:hidden'}>
            <Seg value={view} options={[['edit', t.edit], ['preview', t.preview]]} onChange={setView} />
          </div>
          <button type="button" className="btn btn-quiet btn-icon max-lg:hidden" onClick={() => setFocus(!focus)} aria-pressed={focus} aria-label={focus ? t.exitFocus : t.focus} title={`${focus ? t.exitFocus : t.focus} (${mod}.)`}>
            {focus ? <Minimize2 size={17} aria-hidden /> : <Maximize2 size={17} aria-hidden />}
          </button>
          <button type="button" data-tour="check" className="btn btn-quiet max-sm:btn-icon relative" onClick={() => setDlg('check')} aria-label={`${t.check.title} (${issues.length})`} title={t.check.title}>
            <ListChecks size={16} aria-hidden />
            <span className="max-md:sr-only">{t.check.open}</span>
            {issues.length > 0 && <span className="badge num">{issues.length}</span>}
          </button>
          <Settings onAbout={() => setDlg('about')} />
          <button type="button" className="btn max-md:btn-icon max-sm:hidden" onClick={downloadPdf} disabled={pdfBusy} aria-label={pdfBusy ? t.makingPdf : t.downloadPdf}>
            {pdfBusy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <FileDown size={16} aria-hidden />}
            <span className="max-md:sr-only">{pdfBusy ? t.makingPdf : t.downloadPdf}</span>
          </button>
          <button type="button" data-tour="download" className="btn btn-primary max-md:btn-icon" onClick={downloadDocx} aria-label={t.downloadDocx} title={`${t.downloadDocx} (${mod}S)`}>
            <Download size={16} aria-hidden />
            <span className="max-md:sr-only">{t.downloadDocx}</span>
          </button>
        </div>
      </header>

      <div
        className={`grid min-h-0 flex-1 ${
          focus ? 'grid-cols-1' : 'grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-1 xl:grid-cols-[15rem_minmax(0,1fr)_minmax(0,1fr)]'
        }`}
      >
        <nav
          data-tour="nav"
          aria-label={t.sectionsNav}
          className={`flex gap-1 overflow-x-auto border-b border-line bg-panel p-2 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-3 ${view === 'preview' ? 'max-lg:hidden' : ''} ${focus ? 'hidden' : ''}`}
        >
          {section('cover')}
          {fmt.use.pengesahan && section('sah')}
          {fmt.use.pernyataan && section('nyata')}
          {section('kata')}
          {section('abstrak')}
          {fmt.use.singkatan && section('singkatan')}
          {divider}
          {doc.chapters.map((c, i) => item(`ch:${c.id}`, c.title || t.untitledChapter, undefined, String(i + 1), stats.chapters[i]))}
          <button type="button" className="nav-item w-auto text-ink-3 lg:w-full" onClick={addChapter}>
            <Plus size={16} aria-hidden />
            <span className="label-text">{t.addChapter}</span>
          </button>
          {divider}
          {section('pustaka')}
          {section('lampiran')}
          {divider}
          {section('format')}

          <div className="ml-auto flex-none max-lg:hidden lg:mt-auto lg:ml-0 lg:pt-4">
            <div className="rounded-xl border border-line bg-paper p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="num text-[0.875rem] font-bold">{t.stats.words(stats.total)}</p>
                <button type="button" className="btn btn-quiet btn-icon -my-1 -mr-1.5 !size-7" popoverTarget="goal" title={t.stats.goal} aria-label={t.stats.goal}>
                  <Target size={15} aria-hidden />
                </button>
              </div>
              <p className="text-[0.72rem] text-ink-3">{t.stats.read(stats.minutes)}</p>
              <button type="button" className="mt-2.5 block w-full text-left" onClick={() => setDlg('check')} title={t.check.title}>
                <span className="flex items-baseline justify-between text-[0.72rem] font-semibold text-ink-2">
                  {t.check.ready}
                  <span className="num">{ready}%</span>
                </span>
                <span className="meter mt-1 block" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ready} aria-label={t.check.ready}>
                  <span style={{ width: `${ready}%` }} />
                </span>
              </button>
              {goal > 0 && (
                <div className="mt-2.5">
                  <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t.stats.goal}>
                    <span style={{ width: `${pct}%` }} />
                  </div>
                  <p className="num mt-1.5 text-[0.72rem] text-ink-2">{t.stats.progress(stats.total, goal)}</p>
                </div>
              )}
            </div>
            <div id="goal" popover="auto" className="pop !top-auto !right-auto !bottom-20 !left-3 !w-56" role="dialog" aria-label={t.stats.goal}>
              <NumField label={t.stats.goal} unit="" step={250} value={goal} onChange={(n) => setGoal(Math.max(0, Math.round(n)))} />
              <p className="hint">{t.stats.goalHint}</p>
            </div>
            <p className="hint">{t.autosave}</p>
          </div>
        </nav>

        <main className={`min-h-0 overflow-y-auto bg-panel px-4 py-6 sm:px-8 sm:py-10 ${view === 'preview' && !focus ? 'max-xl:hidden' : ''}`}>
          <div key={`${id}-${active}`} className={`settle mx-auto ${focus ? 'max-w-[48rem]' : 'max-w-[44rem]'}`}>
            {active === 'cover' && (
              <>
                {!started && !doc.meta.judul.trim() && (
                  <section aria-labelledby="start-title" className="start mb-10 rounded-xl border border-accent-line bg-paper px-5 py-5 sm:px-6">
                    <h2 id="start-title" className="display text-[1.25rem] leading-tight">
                      {t.start.title}
                    </h2>
                    <ol className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-5">
                      {t.start.steps.map((s, i) => (
                        <li key={s} className="flex gap-3 text-[0.8125rem] text-ink-2 sm:flex-col sm:gap-1.5">
                          <span className="display flex-none text-[1.375rem] leading-none text-accent tabular-nums">{i + 1}</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button type="button" className="btn btn-primary" onClick={() => setDlg('library')}>
                        <FilePlus2 size={16} aria-hidden />
                        {t.lib.newDoc}
                      </button>
                      {doc.chapters[0] && (
                        <button type="button" className="btn" onClick={() => go(`ch:${doc.chapters[0].id}`)}>
                          {t.start.open}
                        </button>
                      )}
                      <button type="button" className="btn btn-quiet" onClick={finishStart}>
                        {t.start.dismiss}
                      </button>
                    </div>
                  </section>
                )}
                {head(t.sections.cover.title, t.sections.cover.desc, printSwitch('cover'))}
                <MetaForm />
              </>
            )}
            {active === 'kata' && plain('kata', 'kataPengantar')}
            {active === 'abstrak' && plain('abstrak', 'abstrak')}
            {active === 'singkatan' && plain('singkatan', 'singkatan', { simple: true })}
            {(active === 'sah' || active === 'nyata') && (
              <>
                {head(t.sections[active].title, t.sections[active].desc, printSwitch(SECTIONS[active].use!))}
                <button type="button" className="btn" onClick={() => go('cover')}>
                  <BookOpen size={16} aria-hidden />
                  {t.sections.cover.title}
                </button>
              </>
            )}
            {chapter && (
              <>
                {head(
                  t.chapter(chapterIdx + 1),
                  (fmt.heads ?? 'bab') === 'bab' ? t.chapterDesc(roman(chapterIdx + 1)) : t.sectionDesc,
                  <div className="flex flex-none items-center gap-1">
                    <button type="button" className="btn btn-quiet btn-icon" title={t.moveUp} aria-label={t.moveUp} disabled={chapterIdx === 0} onClick={() => move(chapter.id, -1)}>
                      <ArrowUp size={16} aria-hidden />
                    </button>
                    <button type="button" className="btn btn-quiet btn-icon" title={t.moveDown} aria-label={t.moveDown} disabled={chapterIdx === doc.chapters.length - 1} onClick={() => move(chapter.id, 1)}>
                      <ArrowDown size={16} aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-icon"
                      title={t.deleteChapter}
                      aria-label={t.deleteChapter}
                      onClick={() => {
                        // no confirm: the toast offers Undo, which is faster and just as safe
                        const before = doc.chapters
                        patch({ chapters: before.filter((c) => c.id !== chapter.id) })
                        setActive('cover')
                        flash(t.chapterDeleted(chapter.title), { label: t.undo, run: () => patch({ chapters: before }) })
                      }}
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </div>,
                )}
                <label className="mb-4 block">
                  <span className="label flex justify-between gap-3">
                    {t.chapterTitle}
                    <span className="num font-medium text-ink-3">{t.stats.words(stats.chapters[chapterIdx] ?? 0)}</span>
                  </span>
                  <input className="input !text-base !font-semibold" value={chapter.title} onChange={(e) => setChapter(chapter.id, { title: e.target.value })} />
                </label>
                {helpBar(!guidesLeft(chapter.body) && guidesLeft(fillGuides(chapter.body, chapter.title)) > 0, t.guide.ask, t.guide.show, () =>
                  replace({ chapters: doc.chapters.map((c) => (c.id === chapter.id ? { ...c, body: fillGuides(c.body, c.title) } : c)) }),
                )}
                {editor(chapter.id, chapter.body, (v) => setChapter(chapter.id, { body: v }), { placeholder: t.chapterHold })}
              </>
            )}
            {active === 'pustaka' &&
              plain('pustaka', 'pustaka', {
                simple: true,
                extra: (
                  <button type="button" className="btn" onClick={() => setDlg('cite')}>
                    <BookPlus size={16} aria-hidden />
                    {t.cite.open}
                  </button>
                ),
              })}
            {active === 'lampiran' && plain('lampiran', 'lampiran')}
            {active === 'format' && (
              <>
                {head(t.sections.format.title, t.sections.format.desc)}
                <FormatPanel />
              </>
            )}
            {pos >= 0 && !focus && (
              <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                {prev ? (
                  <button type="button" className="btn btn-quiet min-w-0" onClick={() => go(prev)}>
                    <ArrowLeft size={16} className="flex-none" aria-hidden />
                    <span className="truncate">{labelOf(prev)}</span>
                  </button>
                ) : (
                  <span />
                )}
                {next ? (
                  <button type="button" className="btn min-w-0" onClick={() => go(next)}>
                    <span className="truncate">
                      {t.next}: {labelOf(next)}
                    </span>
                    <ArrowRight size={16} className="flex-none" aria-hidden />
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => setDlg('check')}>
                    <ListChecks size={16} aria-hidden />
                    {t.check.title}
                  </button>
                )}
              </div>
            )}
          </div>
        </main>

        <aside data-tour="preview" id="preview" aria-label={t.pv.title} className={`min-h-0 overflow-y-auto bg-desk xl:border-l xl:border-line-strong ${view === 'edit' ? 'max-xl:hidden' : ''} ${focus ? 'hidden' : ''}`}>
          <Suspense fallback={null}>
            <Preview />
          </Suspense>
        </aside>
      </div>

      <Library open={dlg === 'library'} onClose={close} onNote={flash} onHistory={() => setDlg('history')} />
      <CiteBuilder open={dlg === 'cite'} onClose={close} onNote={flash} />
      <Palette open={dlg === 'palette'} onClose={close} cmds={cmds} />
      <Tour open={dlg === 'tour'} onClose={close} />
      <History open={dlg === 'history'} onClose={close} onNote={flash} />
      <Checkup open={dlg === 'check'} onClose={close} issues={issues} onGo={go} />
      <About open={dlg === 'about'} onClose={close} />
      {note && (
        <div
          role="status"
          className="toast fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-50 flex items-start gap-3 rounded-xl bg-ink px-4 py-3 text-[0.8125rem] text-paper shadow-[0_8px_24px_-6px_oklch(0.2_0.02_85/0.5)] sm:inset-x-auto sm:right-4 sm:max-w-sm"
        >
          <Info size={16} className="mt-0.5 flex-none" aria-hidden />
          <span className="min-w-0 flex-1">{note}</span>
          {noteAct && (
            <button
              type="button"
              className="-my-1 flex-none rounded-md px-2 py-1 font-semibold underline underline-offset-2 hover:bg-paper/15"
              onClick={() => {
                noteAct.run()
                setNote('')
              }}
            >
              {noteAct.label}
            </button>
          )}
          <button type="button" aria-label={t.closeNote} className="-m-1 grid size-6 flex-none place-items-center rounded hover:bg-paper/15" onClick={() => setNote('')}>
            <X size={14} aria-hidden />
          </button>
        </div>
      )}
    </div>
  )
}
