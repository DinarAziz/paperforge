// Bar or line chart drawn from a table in the editor: first row = series names, first column = categories.
import type { JSONContent } from '@tiptap/react'

const cellText = (n: JSONContent): string => (n.text ?? '') + (n.content ?? []).map(cellText).join(' ')
/** "1.234,5" (Indonesian), "1,234.5", "12%" and "(500)" for negatives. */
export function toNumber(s: string): number | null {
  let t = s.replace(/[^\d.,()-]/g, '')
  if (!/\d/.test(t)) return null
  const neg = /^\(.*\)$/.test(t) || t.startsWith('-')
  t = t.replace(/[()-]/g, '')
  // Indonesian: "." groups thousands and "," marks decimals (1.234,5); otherwise English (1,234.5)
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) || /^\d+,\d+$/.test(t)) t = t.replace(/\./g, '').replace(',', '.')
  else t = t.replace(/,/g, '')
  const v = Number(t)
  return Number.isFinite(v) ? (neg ? -v : v) : null
}

export function readTable(table: JSONContent) {
  const rows = (table.content ?? []).map((r) => (r.content ?? []).map((c) => cellText(c).trim()))
  const [head = [], ...body] = rows
  const series = head.slice(1).map((name, j) => ({ name, values: body.map((r) => toNumber(r[j + 1] ?? '') ?? 0) }))
  return { categories: body.map((r) => r[0] ?? ''), series: series.filter((s) => s.values.some((v) => v !== 0)) }
}

const COLORS = ['#1f6f68', '#c98a2b', '#5b6bb0', '#b5525c', '#6a8f3a']

export function drawChart(data: ReturnType<typeof readTable>, kind: 'bar' | 'line' = 'bar'): string {
  const W = 1200
  const H = 700
  const pad = { l: 130, r: 40, t: 40, b: 150 }
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const g = cv.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, W, H)
  const all = data.series.flatMap((s) => s.values)
  const max = Math.max(0, ...all)
  const min = Math.min(0, ...all)
  const span = max - min || 1
  const y = (v: number) => pad.t + ((max - v) / span) * (H - pad.t - pad.b)
  const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1, notation: 'compact' })
  g.font = '22px Arial'
  g.strokeStyle = '#ddd'
  g.fillStyle = '#444'
  g.textAlign = 'right'
  for (let i = 0; i <= 5; i++) {
    const v = min + (span * i) / 5
    g.beginPath()
    g.moveTo(pad.l, y(v))
    g.lineTo(W - pad.r, y(v))
    g.stroke()
    g.fillText(fmt.format(v), pad.l - 12, y(v) + 7)
  }
  const n = data.categories.length || 1
  const band = (W - pad.l - pad.r) / n
  g.textAlign = 'center'
  const fit = Math.max(4, Math.floor(band / 13)) // characters that fit under one bar group at 22px
  data.categories.forEach((c, i) => g.fillText(c.length > fit ? `${c.slice(0, fit - 1)}…` : c, pad.l + band * (i + 0.5), H - pad.b + 34))
  const k = data.series.length || 1
  data.series.forEach((s, j) => {
    g.fillStyle = g.strokeStyle = COLORS[j % COLORS.length]
    if (kind === 'line') {
      g.lineWidth = 5
      g.beginPath()
      s.values.forEach((v, i) => (i ? g.lineTo : g.moveTo).call(g, pad.l + band * (i + 0.5), y(v)))
      g.stroke()
      g.lineWidth = 1
    } else {
      const w = (band * 0.7) / k
      s.values.forEach((v, i) => {
        const x = pad.l + band * i + band * 0.15 + w * j
        g.fillRect(x, Math.min(y(v), y(0)), w - 4, Math.abs(y(v) - y(0)))
      })
    }
    // legend
    const lx = pad.l + j * 260
    g.fillRect(lx, H - 50, 26, 26)
    g.fillStyle = '#333'
    g.textAlign = 'left'
    g.fillText(s.name.slice(0, 18), lx + 36, H - 29)
    g.textAlign = 'center'
  })
  return cv.toDataURL('image/png')
}
