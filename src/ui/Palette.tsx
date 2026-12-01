import { type LucideIcon, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'

export type Cmd = { id: string; label: string; group: 'go' | 'run'; icon: LucideIcon; keys?: string; run: () => void }

// Fold accents and case so "bab" finds "BAB" and "pustaka" finds "Daftar Pustaka".
const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function Palette({ open, onClose, cmds }: { open: boolean; onClose: () => void; cmds: Cmd[] }) {
  const t = useT().pal
  const ref = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setQ('')
      setSel(0)
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open])

  const words = norm(q).split(/\s+/).filter(Boolean)
  const hits = cmds.filter((c) => words.every((w) => norm(c.label).includes(w)))
  const pick = (c?: Cmd) => {
    if (!c) return
    onClose()
    // run after the dialog closes, so focus moves to what the command opens
    requestAnimationFrame(c.run)
  }

  return (
    <dialog ref={ref} className="modal palette" aria-label={t.open} onClose={onClose}>
      {open && (
        <div
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              const n = hits.length || 1
              setSel((s) => (s + (e.key === 'ArrowDown' ? 1 : -1) + n) % n)
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              pick(hits[sel])
            }
          }}
        >
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search size={18} className="flex-none text-ink-3" aria-hidden />
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls="pal-list"
              aria-activedescendant={hits[sel] ? `pal-${hits[sel].id}` : undefined}
              className="h-13 min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none"
              placeholder={t.placeholder}
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setSel(0)
              }}
            />
            <kbd>Esc</kbd>
          </div>
          <ul id="pal-list" role="listbox" className="max-h-[min(24rem,60dvh)] overflow-y-auto py-1.5">
            {hits.length === 0 && <li className="px-4 py-6 text-center text-[0.8125rem] text-ink-3">{t.none}</li>}
            {hits.map((c, i) => {
              const head = i === 0 || hits[i - 1].group !== c.group
              const Icon = c.icon
              return (
                <li key={c.id} role="presentation">
                  {head && <p className="px-4 pt-2.5 pb-1 text-[0.72rem] font-bold text-ink-3">{c.group === 'go' ? t.go : t.run}</p>}
                  <div id={`pal-${c.id}`} role="option" aria-selected={i === sel} className="palette-item" onMouseMove={() => setSel(i)} onClick={() => pick(c)}>
                    <Icon size={16} className="flex-none opacity-80" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{c.label}</span>
                    {c.keys && <kbd>{c.keys}</kbd>}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </dialog>
  )
}
