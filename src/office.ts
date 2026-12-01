// Konversi .docx dan simpan file. Urutan: server yang diisi di Pengaturan, lalu LibreOffice lokal (app desktop), lalu server web sendiri (/api).
import { invoke, isTauri } from '@tauri-apps/api/core'

export const inApp = isTauri
const SERVER_KEY = 'pf-server'

export function getServer(): string {
  try {
    return localStorage.getItem(SERVER_KEY) ?? ''
  } catch {
    return ''
  }
}
export function setServer(url: string) {
  try {
    localStorage.setItem(SERVER_KEY, url.trim().replace(/\/+$/, ''))
  } catch {
    // private mode: the address lasts for this session only
  }
}

async function bytes(b: Blob) {
  return new Uint8Array(await b.arrayBuffer())
}

async function post(path: string, docx: Blob, signal?: AbortSignal) {
  const r = await fetch(path, { method: 'POST', body: docx, signal })
  if (!r.ok) throw new Error(await r.text())
  return r
}

export const isMobile = () => /Android|iPhone|iPad/i.test(navigator.userAgent)
/** Phones have no LibreOffice: preview and PDF need a server address there. */
export const canConvert = () => !(inApp() && isMobile() && !getServer())

/** Where conversion happens: a server base URL ('' = same origin), or 'local' for LibreOffice through Tauri. */
const target = () => getServer() || (inApp() ? 'local' : '')

export async function toPdf(docx: Blob, signal?: AbortSignal): Promise<Blob> {
  const t = target()
  if (t !== 'local') return (await post(`${t}/api/pdf`, docx, signal)).blob()
  const buf = await invoke<ArrayBuffer>('convert', await bytes(docx))
  signal?.throwIfAborted()
  return new Blob([buf], { type: 'application/pdf' })
}

export async function toPages(docx: Blob, signal?: AbortSignal): Promise<string[]> {
  const t = target()
  if (t !== 'local') return (await (await post(`${t}/api/preview`, docx, signal)).json()).pages
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const task = pdfjs.getDocument({ data: await bytes(await toPdf(docx, signal)) })
  const pdf = await task.promise
  try {
    const pages: string[] = []
    for (let i = 1; i <= pdf.numPages; i++) {
      signal?.throwIfAborted()
      const page = await pdf.getPage(i)
      const view = page.getViewport({ scale: 100 / 72 }) // 100 dpi, sama dengan pdftoppm di server
      const canvas = document.createElement('canvas')
      canvas.width = view.width
      canvas.height = view.height
      await page.render({ canvas, viewport: view }).promise
      pages.push(canvas.toDataURL('image/jpeg', 0.82))
    }
    return pages
  } finally {
    await task.destroy()
  }
}

/** Saves through the native Save dialog in the app, a download in the browser. False when the user cancels. */
export async function saveFile(blob: Blob, name: string): Promise<boolean> {
  if (inApp()) return invoke<boolean>('save_file', await bytes(blob), { headers: { 'x-name': encodeURIComponent(name) } })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return true
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
