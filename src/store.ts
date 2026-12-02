import { del as idbDel, get as idbGet, set as idbSet } from 'idb-keyval'
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Lang } from './i18n'
import { DEFAULT_FMT, fmtFor, newDoc } from './presets'
import { sanitizeDoc, sanitizeFmt } from './sanitize'
import type { Doc, Fmt, Meta } from './types'

/** One row in the document library. The open document lives in `doc`/`fmt`; the others sit in IndexedDB under `pf-doc:<id>`. */
export type Entry = { id: string; title: string; kind: string; created: number; updated: number; goal: number }
type Stored = { doc: Doc; fmt: Fmt }

type S = {
  id: string
  doc: Doc
  fmt: Fmt
  lang: Lang
  library: Entry[]
  rev: number // naik saat isi diganti dari luar editor, supaya editor dimuat ulang
  focus: boolean
  patch: (p: Partial<Doc>) => void
  /** like patch, but for edits made outside the editor: the editor reloads to show them */
  replace: (p: Partial<Doc>) => void
  meta: (p: Partial<Meta>) => void
  setFmt: (f: Fmt) => void
  setLang: (l: Lang) => void
  setGoal: (n: number) => void
  setFocus: (on: boolean) => void
  create: (template: string, campus?: Fmt) => Promise<void>
  open: (id: string) => Promise<void>
  duplicate: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
  importDoc: (raw: { doc: unknown; fmt?: unknown }) => Promise<void>
}

const key = (id: string) => `pf-doc:${id}`
const browserLang = (): Lang => (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en')
const entry = (id: string, doc: Doc, goal = 0): Entry => ({ id, title: doc.meta.judul, kind: doc.meta.jenis, created: Date.now(), updated: Date.now(), goal })

const first = newDoc('Makalah')
const firstId = crypto.randomUUID()

export const useStore = create<S>()(
  persist(
    (set, get) => {
      // the open document's row follows every edit, so the library shows the live title and time
      const touch = (s: S, doc: Doc) => s.library.map((e) => (e.id === s.id ? { ...e, title: doc.meta.judul, kind: doc.meta.jenis, updated: Date.now() } : e))
      const stash = () => {
        const { id, doc, fmt } = get()
        return idbSet(key(id), { doc, fmt } satisfies Stored)
      }
      const load = (id: string, doc: Doc, fmt: Fmt, library: Entry[]) => set((s) => ({ id, doc, fmt, library, rev: s.rev + 1 }))

      return {
        id: firstId,
        doc: first,
        fmt: DEFAULT_FMT,
        lang: browserLang(),
        library: [entry(firstId, first)],
        rev: 0,
        focus: false,
        patch: (p) => set((s) => ({ doc: { ...s.doc, ...p }, library: touch(s, { ...s.doc, ...p }) })),
        replace: (p) => set((s) => ({ doc: { ...s.doc, ...p }, library: touch(s, { ...s.doc, ...p }), rev: s.rev + 1 })),
        meta: (p) =>
          set((s) => {
            const doc = { ...s.doc, meta: { ...s.doc.meta, ...p } }
            return { doc, library: touch(s, doc) }
          }),
        setFmt: (fmt) => set((s) => ({ fmt, library: touch(s, s.doc) })),
        setLang: (lang) => set({ lang }),
        setGoal: (goal) => set((s) => ({ library: s.library.map((e) => (e.id === s.id ? { ...e, goal } : e)) })),
        setFocus: (focus) => set({ focus }),
        create: async (template, campus) => {
          await stash()
          const id = crypto.randomUUID()
          const doc = newDoc(template)
          load(id, doc, fmtFor(template, campus), [entry(id, doc), ...get().library])
        },
        open: async (id) => {
          if (id === get().id) return
          const got = await idbGet<Stored>(key(id))
          if (!got) return
          await stash()
          load(id, got.doc, got.fmt, get().library)
        },
        duplicate: async (id) => {
          await stash()
          const src = id === get().id ? { doc: get().doc, fmt: get().fmt } : await idbGet<Stored>(key(id))
          if (!src) return
          const nid = crypto.randomUUID()
          const doc: Doc = structuredClone(src.doc)
          doc.meta.judul = doc.meta.judul ? `${doc.meta.judul} (2)` : ''
          const old = get().library.find((e) => e.id === id)
          load(nid, doc, structuredClone(src.fmt), [entry(nid, doc, old?.goal), ...get().library])
        },
        remove: async (id) => {
          const rest = get().library.filter((e) => e.id !== id)
          await idbDel(key(id))
          await idbDel(`pf-snap:${id}`)
          if (id !== get().id) {
            set({ library: rest })
            return
          }
          const next = [...rest].sort((a, b) => b.updated - a.updated)[0]
          const got = next && (await idbGet<Stored>(key(next.id)))
          if (next && got) {
            load(next.id, got.doc, got.fmt, rest)
            return
          }
          const nid = crypto.randomUUID()
          const doc = newDoc('Makalah')
          load(nid, doc, DEFAULT_FMT, [entry(nid, doc)])
        },
        importDoc: async (raw) => {
          await stash()
          const id = crypto.randomUUID()
          const doc = sanitizeDoc(raw.doc)
          load(id, doc, sanitizeFmt(raw.fmt), [entry(id, doc), ...get().library])
        },
      }
    },
    {
      // key stays 'karya-ilmiah' so drafts saved before the PaperForge rename still load
      name: 'karya-ilmiah',
      version: 1,
      storage: createJSONStorage(() => ({
        getItem: async (k) => (await idbGet<string>(k)) ?? null,
        setItem: (k, v) => idbSet(k, v),
        removeItem: (k) => idbDel(k),
      })),
      partialize: (s) => ({ id: s.id, doc: s.doc, fmt: s.fmt, lang: s.lang, library: s.library }),
      // v0 held one document and no library: give it an id and a row
      migrate: (old, version) => {
        const o = (old ?? {}) as Partial<S>
        if (version >= 1 || !o.doc) return o as S
        const id = crypto.randomUUID()
        return { ...o, id, fmt: sanitizeFmt(o.fmt), library: [entry(id, o.doc)] } as S
      },
      // stored formats may predate newer options (cite, mixed numbering): fill the gaps
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<S>
        return { ...current, ...p, fmt: sanitizeFmt(p.fmt ?? current.fmt) }
      },
    },
  ),
)

export function useHydrated() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    setOk(useStore.persist.hasHydrated())
    return useStore.persist.onFinishHydration(() => setOk(true))
  }, [])
  return ok
}
