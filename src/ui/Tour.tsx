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
  const card = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const step = steps[i]

  useLayoutEffect(() => {
    if (!step) return
    const place = () => setBox(visible(`[data-tour="${step.at}"]`)?.getBoundingClientRect() ?? null)
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [step])
  useEffect(() => next.current?.focus(), [i, open])
  // place the card where it fits whole: below, above, right, left of the control, else over it; always inside the window
  useLayoutEffect(() => {
    const c = card.current
    if (!box || !c) return
    const W = window.innerWidth
    const H = window.innerHeight
    const w = c.offsetWidth
    const h = c.offsetHeight
    const m = 12
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))
    const x = clamp(box.left, m, W - w - m)
    const y = clamp(box.top, m, H - h - m)
    const spots = [
      { ok: box.bottom + 14 + h <= H - m, top: box.bottom + 14, left: x },
      { ok: box.top - 14 - h >= m, top: box.top - 14 - h, left: x },
      { ok: box.right + 14 + w <= W - m, top: y, left: box.right + 14 },
      { ok: box.left - 14 - w >= m, top: y, left: box.left - 14 - w },
    ]
    const s = spots.find((p) => p.ok) ?? { top: clamp(box.top + 24, m, H - h - m), left: clamp(box.left + 24, m, W - w - m) }
    setPos({ top: s.top, left: s.left })
  }, [box, i])

  if (!open || !step || !box) return null
  const finish = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // private mode: the tour shows again next visit
    }
    setI(0)
    setPos(null)
    onClose()
  }
  // spotlight stays inside the window even for tall areas like the sidebar
  const spot = { top: Math.max(4, box.top - 6), left: Math.max(4, box.left - 6), right: Math.min(window.innerWidth - 4, box.right + 6), bottom: Math.min(window.innerHeight - 4, box.bottom + 6) }
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={t.label} onKeyDown={(e) => e.key === 'Escape' && finish()}>
      <div
        className="tour-spot pointer-events-none fixed rounded-xl"
        style={{ top: spot.top, left: spot.left, width: spot.right - spot.left, height: spot.bottom - spot.top }}
      />
      <div
        ref={card}
        className="tour-card fixed max-h-[calc(100dvh-24px)] w-[min(20rem,calc(100vw-24px))] overflow-y-auto rounded-xl bg-paper p-4 shadow-xl"
        style={pos ? { top: pos.top, left: pos.left } : { top: 12, left: 12, visibility: 'hidden' }}
      >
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
