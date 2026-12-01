import { X } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import type { Fmt } from '../types'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="hint block">{hint}</span>}
    </label>
  )
}

// Angka dengan satuan di dalam kolom (cm, pt, ...)
export function NumField({ label, unit, value, onChange, step = 0.25 }: { label: string; unit: string; value: number; onChange: (n: number) => void; step?: number }) {
  return (
    <Field label={label}>
      <div className="unit">
        <input
          type="number"
          min={0}
          step={step}
          inputMode="decimal"
          className="input num"
          value={value}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
        />
        <span>{unit}</span>
      </div>
    </Field>
  )
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h3 className="mb-3 text-[0.9375rem] font-bold tracking-tight">{title}</h3>
      {children}
    </section>
  )
}

export function Seg<T extends string>({ value, options, onChange, fill, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; fill?: boolean; label?: string }) {
  return (
    <div className={`seg ${fill ? 'seg-fill' : ''}`} role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  )
}

// Mark: a sheet with a wide binding margin, its dashed guide, three lines of writing and a folded corner. See brand/PHILOSOPHY.md.
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="flex-none">
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
      <path d="M9 5.5h10.5l5 5V25.5a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-19a1 1 0 0 1 1-1z" fill="#fdfcfa" />
      <path d="M19.5 5.5v4a1 1 0 0 0 1 1h4z" fill="#9fcdc5" />
      <path d="M12 3v26" stroke="#9fcdc5" strokeWidth="0.9" strokeDasharray="1.6 1.4" />
      <path d="M14.5 13h6M14.5 16.5h6M14.5 20h3.5" stroke="#0b5c55" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

// Native <dialog> + showModal(): focus stays inside, Esc closes, focus returns to the opener.
export function Dialog({ open, onClose, title, desc, wide, closeLabel, children }: { open: boolean; onClose: () => void; title: string; desc?: string; wide?: boolean; closeLabel: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className={`modal ${wide ? 'modal-wide' : ''}`} aria-labelledby={`${id}-t`} onClose={onClose}>
      {open && (
        <>
          <div className="mb-5 flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <h2 id={`${id}-t`} className="display text-[1.625rem] leading-tight">
                {title}
              </h2>
              {desc && <p className="mt-1.5 max-w-[60ch] text-[0.8125rem] text-ink-2">{desc}</p>}
            </div>
            <button type="button" className="btn btn-quiet btn-icon -mt-1 -mr-2" aria-label={closeLabel} title={closeLabel} onClick={onClose}>
              <X size={18} aria-hidden />
            </button>
          </div>
          {children}
        </>
      )}
    </dialog>
  )
}

const PAPER_MM = { A4: [210, 297], F4: [215, 330], Letter: [215.9, 279.4] } as const

/**
 * A sheet drawn to scale: margins as dashed guides, body lines at the real line spacing.
 * The signature element of PaperForge: you see the campus rule, not just its numbers.
 */
export function PageDiagram({ fmt, width = 120, className = '' }: { fmt: Pick<Fmt, 'paper' | 'margin' | 'spacing' | 'indent' | 'pageNum' | 'after'>; width?: number; className?: string }) {
  const [w, h] = PAPER_MM[fmt.paper]
  const x0 = fmt.margin.left * 10
  const x1 = w - fmt.margin.right * 10
  const y0 = fmt.margin.top * 10
  const y1 = h - fmt.margin.bottom * 10
  const step = 4.23 * fmt.spacing + (fmt.after ?? 0) * 0.07 // 12 pt ≈ 4.23 mm
  const lines: { y: number; a: number; b: number }[] = []
  let k = 0
  for (let y = y0 + 22; y < y1 - 2; y += step, k++) {
    const end = k % 7 === 6
    const start = k % 7 === 0
    lines.push({ y, a: x0 + (start ? fmt.indent * 10 : 0), b: end ? x0 + (x1 - x0) * 0.55 : x1 })
  }
  const pn = fmt.pageNum === 'top-right' ? { x: x1 - 2, y: y0 / 2 } : { x: w / 2, y: h - fmt.margin.bottom * 5 }
  return (
    <svg viewBox={`-4 -4 ${w + 8} ${h + 8}`} width={width} className={`block h-auto max-w-full ${className}`} aria-hidden="true">
      <rect width={w} height={h} rx="2" className="fill-paper stroke-line-strong" strokeWidth="0.8" />
      <g className="stroke-accent" strokeWidth="0.7" strokeDasharray="2.4 2" opacity="0.55">
        <path d={`M${x0} 0V${h}M${x1} 0V${h}M0 ${y0}H${w}M0 ${y1}H${w}`} />
      </g>
      <rect x={w / 2 - 22} y={y0 + 4} width="44" height="4.4" rx="2.2" className="fill-ink" opacity="0.7" />
      <rect x={w / 2 - 30} y={y0 + 11} width="60" height="3.4" rx="1.7" className="fill-ink" opacity="0.45" />
      <g className="stroke-ink-3" strokeWidth="1.7" strokeLinecap="round" opacity="0.45">
        {lines.map((l) => (
          <path key={l.y} d={`M${l.a} ${l.y}H${l.b}`} />
        ))}
      </g>
      <circle cx={pn.x} cy={pn.y} r="1.8" className="fill-accent" />
    </svg>
  )
}

/** "4/3/4/3" in the reader's decimal style (2,5 in Indonesian). Order: top/bottom/left/right. */
export const marginText = (m: Fmt['margin'], lang: string) => [m.top, m.bottom, m.left, m.right].map((n) => n.toLocaleString(lang)).join(' / ')
