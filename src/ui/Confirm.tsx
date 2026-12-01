import { type ReactNode, useRef, useState } from 'react'
import { useT } from '../i18n'

type Ask = { title: string; body: string; ok: string; danger?: boolean }

// Native <dialog> + showModal(): the page behind goes inert (focus stays inside), Esc cancels, focus returns to the opener.
export function useConfirm(): [ReactNode, (a: Ask) => Promise<boolean>] {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const done = useRef<(ok: boolean) => void>(null)
  const [ask, setAsk] = useState<Ask | null>(null)

  const open = (a: Ask) =>
    new Promise<boolean>((resolve) => {
      done.current = resolve
      setAsk(a)
      requestAnimationFrame(() => {
        const d = ref.current
        if (!d) return resolve(false)
        d.returnValue = ''
        d.showModal()
      })
    })

  const node = (
    <dialog ref={ref} className="modal" aria-labelledby="confirm-title" aria-describedby="confirm-body" onClose={() => done.current?.(ref.current?.returnValue === 'ok')}>
      {ask && (
        <form method="dialog">
          <h2 id="confirm-title" className="display text-[1.375rem] leading-tight">
            {ask.title}
          </h2>
          <p id="confirm-body" className="mt-2 text-[0.875rem] text-ink-2">
            {ask.body}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="submit" value="" className="btn" autoFocus>
              {t.cancel}
            </button>
            <button type="submit" value="ok" className={`btn ${ask.danger ? 'btn-danger-solid' : 'btn-primary'}`}>
              {ask.ok}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
  return [node, open]
}
