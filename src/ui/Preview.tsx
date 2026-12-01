import { LoaderCircle, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { buildDocx } from '../build/make'
import { useT } from '../i18n'
import { canConvert, inApp, toPages } from '../office'
import { useStore } from '../store'
import { Seg } from './kit'

const BASE_PX = 800 // lebar halaman A4 kira-kira pada zoom 100%
const ZOOMS: [string, string][] = [['0.5', '50%'], ['0.7', '70%'], ['0.85', '85%'], ['1', '100%']]

export function Preview() {
  const doc = useStore((s) => s.doc)
  const fmt = useStore((s) => s.fmt)
  const t = useT().pv
  const [pages, setPages] = useState<string[]>([])
  const [zoom, setZoom] = useState('0.85')
  const [state, setState] = useState<'busy' | 'ok' | 'err' | 'off'>('busy')
  const [tries, setTries] = useState(0)
  const width = BASE_PX * Number(zoom)

  useEffect(() => {
    if (!canConvert()) {
      setState('off')
      return
    }
    const ctl = new AbortController()
    setState('busy')
    const t = setTimeout(async () => {
      try {
        setPages(await toPages(await buildDocx(doc, fmt), ctl.signal))
        setState('ok')
      } catch (e) {
        if (!ctl.signal.aborted) {
          console.error(e)
          setState('err')
        }
      }
    }, 1200)
    return () => {
      clearTimeout(t)
      ctl.abort()
    }
  }, [doc, fmt, tries])

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line-strong bg-desk px-4 py-2.5">
        <h2 className="display text-[1.0625rem] leading-none max-sm:hidden">{t.title}</h2>
        <span className="num flex min-w-0 items-center gap-1.5 text-[0.78rem] whitespace-nowrap text-ink-2" role="status">
          {state === 'busy' ? (
            <>
              <LoaderCircle size={14} className="animate-spin" aria-hidden />
              {t.updating}
            </>
          ) : state === 'ok' ? (
            t.pages(pages.length)
          ) : null}
        </span>
        <div className="ml-auto">
          <Seg label={t.zoom} value={zoom} options={ZOOMS} onChange={setZoom} />
        </div>
      </div>

      <div className="px-4 py-5">
        {(state === 'err' || state === 'off') && (
          <div role="alert" className="mx-auto mb-5 flex max-w-md items-start gap-3 rounded-xl border border-line-strong bg-paper p-4">
            <TriangleAlert size={18} className="mt-0.5 flex-none text-danger" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">{t.errTitle}</p>
              <p className="mt-1 text-[0.8125rem] text-ink-2">{state === 'off' ? t.errBodyMobile : inApp() ? t.errBodyApp : t.errBody}</p>
              {state === 'err' && (
                <button type="button" className="btn mt-3" onClick={() => setTries((n) => n + 1)}>
                  {t.retry}
                </button>
              )}
            </div>
          </div>
        )}

        {pages.length === 0 && state !== 'err' && state !== 'off' && (
          <div className="page-shadow skeleton mx-auto max-w-full bg-paper p-[12%]" style={{ width, aspectRatio: '210 / 297' }} aria-hidden>
            <div className="mx-auto mb-6 h-3 w-1/3 rounded bg-line" />
            {[100, 94, 98, 88, 96, 70].map((w, i) => (
              <div key={i} className="mb-3 h-2 rounded bg-line" style={{ width: `${w}%` }} />
            ))}
          </div>
        )}

        <div className={state === 'busy' && pages.length ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
          {pages.map((src, i) => (
            <img key={i} src={src} alt={t.page(i + 1)} className="page-in page-shadow mx-auto mb-4 block h-auto max-w-full bg-paper" style={{ width }} />
          ))}
        </div>
      </div>
    </div>
  )
}
