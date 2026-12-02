import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useT } from '../i18n'

const KEY = 'pf-tour-done'
export const tourDone = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return true
  }
}
const visible = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)

/** A short first-run tour: a spotlight on one control at a time with a sentence about it. Steps whose control is hidden (small screens) are skipped. */
export function Tour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT().tour
  const steps = t.steps.filter((s) => open && visible(`[data-tour="${s.at}"]`))
  const [i, setI] = useState(0)
  const [box, setBox] = useState<DOMRect | null>(null)
  const next = useRef<HTMLButtonElement>(null)
  const step = steps[i]

  useLayoutEffect(() => {
    if (!step) return
    const place = () => setBox(visible(`[data-tour="${step.at}"]`)?.getBoundingClientRect() ?? null)
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [step])
  useEffect(() => next.current?.focus(), [i, open])

  if (!open || !step || !box) return null
  const finish = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // private mode: the tour shows again next visit
    }
    setI(0)
    onClose()
  }
  const below = box.bottom + 220 < window.innerHeight
  const left = Math.min(Math.max(12, box.left), window.innerWidth - 332)
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={t.label} onKeyDown={(e) => e.key === 'Escape' && finish()}>
      <div
        className="tour-spot pointer-events-none fixed rounded-xl"
        style={{ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: Math.min(box.height + 12, window.innerHeight - box.top) }}
      />
      <div className="tour-card fixed w-[min(20rem,calc(100vw-24px))] rounded-xl bg-paper p-4 shadow-xl" style={below ? { top: box.bottom + 14, left } : { bottom: window.innerHeight - box.top + 14, left }}>
        <p className="num text-[0.72rem] font-semibold text-ink-3">
          {i + 1} / {steps.length}
        </p>
        <h2 className="display mt-1 text-[1.2rem] leading-tight">{step.title}</h2>
        <p className="mt-1.5 text-[0.8125rem] text-ink-2">{step.body}</p>
        <div className="mt-4 flex justify-between gap-2">
          <button type="button" className="btn btn-quiet" onClick={finish}>
            {t.skip}
          </button>
          <button ref={next} type="button" className="btn btn-primary" onClick={() => (i + 1 < steps.length ? setI(i + 1) : finish())}>
            {i + 1 < steps.length ? t.next : t.done}
          </button>
        </div>
      </div>
    </div>
  )
}
