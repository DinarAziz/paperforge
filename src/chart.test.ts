import { expect, it } from 'vitest'
import { readTable, toNumber } from './chart'

it('reads Indonesian numbers and a table', () => {
  expect(toNumber('1.234,5')).toBe(1234.5)
  expect(toNumber('Rp 2.000.000')).toBe(2000000)
  expect(toNumber('(500)')).toBe(-500)
  expect(toNumber('12%')).toBe(12)
  expect(toNumber('-')).toBeNull()
  const cell = (t: string) => ({ type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] })
  const row = (...c: string[]) => ({ type: 'tableRow', content: c.map(cell) })
  const d = readTable({ type: 'table', content: [row('Uraian', '2024', '2025'), row('Pendapatan', '1.000', '1.200'), row('Laba', '100', '150')] })
  expect(d.categories).toEqual(['Pendapatan', 'Laba'])
  expect(d.series).toEqual([{ name: '2024', values: [1000, 100] }, { name: '2025', values: [1200, 150] }])
})
