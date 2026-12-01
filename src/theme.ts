import { useSyncExternalStore } from 'react'

export type Theme = 'system' | 'light' | 'dark'
const KEY = 'pf-theme' // also read by the inline script in index.html to avoid a flash on load
const subs = new Set<() => void>()

const read = (): Theme => {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}
let current = read()

export function setTheme(t: Theme) {
  current = t
  const root = document.documentElement
  if (t === 'system') delete root.dataset.theme
  else root.dataset.theme = t
  try {
    localStorage.setItem(KEY, t)
  } catch {
    // private mode: the choice lasts for this tab only
  }
  subs.forEach((f) => f())
}

/** Light ↔ dark, starting from what is on screen now when the theme follows the system. */
export const flipTheme = () => {
  const dark = current === 'dark' || (current === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  setTheme(dark ? 'light' : 'dark')
}

export const useTheme = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => current,
  )
