import { useT } from '../i18n'
import { Dialog, Logo } from './kit'

export function About({ open, onClose }: { open: boolean; onClose: () => void }) {
  const all = useT()
  const t = all.about
  return (
    <Dialog open={open} onClose={onClose} title={t.title} wide closeLabel={all.closeNote}>
      <div className="grid gap-8 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-3 md:items-start">
          <Logo size={112} />
          <p className="display text-[1.75rem] leading-none">PaperForge</p>
          <p className="text-[0.8125rem] text-ink-2">{all.tagline}</p>
          <p className="num text-[0.75rem] text-ink-3">{t.version(__APP_VERSION__)}</p>
        </div>
        <div>
          <p className="display max-w-[40ch] text-[1.25rem] leading-snug">{t.lead}</p>
          <dl className="mt-5 grid gap-3.5">
            {t.parts.map(([k, v]) => (
              <div key={k} className="grid gap-0.5 border-l-2 border-accent-line pl-3.5">
                <dt className="font-bold">{k}</dt>
                <dd className="text-[0.8125rem] text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-[0.8125rem] text-ink-2">{t.colour}</p>
        </div>
      </div>
    </Dialog>
  )
}
