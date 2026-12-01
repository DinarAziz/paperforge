import { CircleAlert, CircleCheck, Undo2, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { type Issue, type Where, fixAll } from '../check'
import { useT } from '../i18n'
import { useStore } from '../store'
import type { Doc } from '../types'
import { Dialog } from './kit'

export function Checkup({ open, onClose, issues, onGo }: { open: boolean; onClose: () => void; issues: Issue[]; onGo: (w: Where) => void }) {
  const t = useT()
  const { doc, replace } = useStore()
  const [prev, setPrev] = useState<Doc | null>(null)
  const fixable = issues.filter((i) => i.fix)

  const where = (w: Where) => {
    if (!w.startsWith('ch:')) return t.sections[w as 'cover'].title
    const i = doc.chapters.findIndex((c) => `ch:${c.id}` === w)
    return `${t.chapter(i + 1)}: ${doc.chapters[i]?.title ?? ''}`
  }
  const apply = (p: Partial<Doc>) => {
    setPrev(doc)
    replace(p)
  }
  const close = () => {
    setPrev(null)
    onClose()
  }

  return (
    <Dialog open={open} onClose={close} title={t.check.title} desc={t.check.desc} closeLabel={t.closeNote} wide>
      {issues.length === 0 ? (
        <p className="flex items-center gap-2.5 rounded-xl border border-accent-line bg-paper px-4 py-4 text-[0.875rem] font-medium">
          <CircleCheck size={18} className="flex-none text-accent" aria-hidden />
          {t.check.ok}
        </p>
      ) : (
        <ul className="grid gap-2">
          {issues.map((i) => (
            <li key={`${i.where}-${i.code}`} className="flex items-start gap-3 rounded-xl border border-line bg-paper px-4 py-3">
              <CircleAlert size={17} className="mt-0.5 flex-none text-ink-3" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[0.72rem] font-semibold text-ink-3">{where(i.where)}</p>
                <p className="mt-0.5 text-[0.8125rem]">{t.check.msg[i.code](i.n, i.arg ?? '')}</p>
              </div>
              <div className="flex flex-none gap-1.5">
                {i.fix && (
                  <button type="button" className="btn" onClick={() => apply(i.fix!(doc))}>
                    {t.check.fix}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => {
                    onGo(i.where)
                    close()
                  }}
                >
                  {t.check.go}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {(fixable.length > 0 || prev) && (
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {prev && (
            <button
              type="button"
              className="btn btn-quiet mr-auto"
              onClick={() => {
                replace(prev)
                setPrev(null)
              }}
            >
              <Undo2 size={16} aria-hidden />
              {t.check.undo}
            </button>
          )}
          {fixable.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => apply(fixAll(doc, fixable))}>
              <Wand2 size={16} aria-hidden />
              {t.check.fixAll(fixable.length)}
            </button>
          )}
        </div>
      )}
      {prev && (
        <p role="status" className="hint mt-2 text-right">
          {t.check.fixed}
        </p>
      )}
    </Dialog>
  )
}
