import { History as HistoryIcon, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { type Snap, snaps, snapshot } from '../history'
import { useT } from '../i18n'
import { useStore } from '../store'
import { Dialog } from './kit'
import { ago } from './Library'

export function History({ open, onClose, onNote }: { open: boolean; onClose: () => void; onNote: (m: string) => void }) {
  const t = useT()
  const H = t.history
  const { id, doc, lang, replace } = useStore()
  const [list, setList] = useState<Snap[] | null>(null)
  useEffect(() => {
    if (open) snaps(id).then(setList)
  }, [open, id])

  return (
    <Dialog open={open} onClose={onClose} title={H.title} desc={H.desc} closeLabel={t.closeNote}>
      {list && !list.length && <p className="hint">{H.empty}</p>}
      <ul className="grid gap-2">
        {list?.map((s) => (
          <li key={s.t} className="flex items-center gap-3 rounded-xl border border-line bg-paper px-4 py-3">
            <HistoryIcon size={16} className="flex-none text-ink-3" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-[0.8125rem] font-semibold">{new Date(s.t).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })}</p>
              <p className="text-[0.72rem] text-ink-3">
                {ago(s.t, lang)}, {t.stats.words(s.words)}
              </p>
            </div>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await snapshot(id, doc, true) // the current text becomes a version too, so restoring can be undone
                replace(s.doc)
                onNote(H.restored)
                onClose()
              }}
            >
              <RotateCcw size={15} aria-hidden />
              {H.restore}
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
