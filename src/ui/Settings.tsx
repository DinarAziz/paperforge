import { Info, Settings2 } from 'lucide-react'
import { useState } from 'react'
import { useT } from '../i18n'
import { getServer, inApp, setServer } from '../office'
import { useStore } from '../store'
import { setTheme, useTheme } from '../theme'
import { Seg } from './kit'

export function Settings({ onAbout }: { onAbout: () => void }) {
  const t = useT()
  const lang = useStore((s) => s.lang)
  const setLang = useStore((s) => s.setLang)
  const theme = useTheme()
  const [server, setSrv] = useState(getServer)

  return (
    <>
      <button type="button" className="btn btn-quiet btn-icon" popoverTarget="settings" title={t.settings} aria-label={t.settings}>
        <Settings2 size={18} aria-hidden />
      </button>
      <div id="settings" popover="auto" className="pop" aria-label={t.settings} role="dialog">
        <div className="grid gap-4">
          <div>
            <span className="label">{t.language}</span>
            <Seg fill label={t.language} value={lang} options={[['en', 'English'], ['id', 'Indonesia']]} onChange={setLang} />
          </div>
          <div>
            <span className="label">{t.theme}</span>
            <Seg fill label={t.theme} value={theme} options={[['system', t.themes.system], ['light', t.themes.light], ['dark', t.themes.dark]]} onChange={setTheme} />
          </div>
          {inApp() && (
            <label className="block">
              <span className="label">{t.server.label}</span>
              <input
                className="input"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={server}
                onChange={(e) => setSrv(e.target.value)}
                onBlur={() => setServer(server)}
              />
              <span className="hint block">{t.server.hint}</span>
            </label>
          )}
          <button
            type="button"
            className="btn btn-quiet -mx-1 justify-start"
            onClick={() => {
              document.getElementById('settings')?.hidePopover()
              onAbout()
            }}
          >
            <Info size={16} aria-hidden />
            {t.about.title}
          </button>
        </div>
      </div>
    </>
  )
}
