import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { inApp } from './office'

// In the app the webview cannot open new tabs: send external links to the system browser.
if (inApp()) {
  document.addEventListener('click', async (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="http"]') as HTMLAnchorElement | null
    if (!a) return
    e.preventDefault()
    const { openUrl } = await import('@tauri-apps/plugin-opener')
    openUrl(a.href)
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
