import { describe, expect, it } from 'vitest'
import { citeGaps, refList } from './intext'
import { DEFAULT_FMT, newDoc } from './presets'

const para = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })

describe('in-text citations', () => {
  const d = newDoc('Makalah')
  d.pustaka = { type: 'doc', content: [para('Santoso, B., & Wijaya, C. (2021). Judul. Penerbit.'), para('Badan Pusat Statistik. (2020). Statistik.'), para('Ali, R., Budi, S., & Citra, T. (2019). Judul.')] }
  d.chapters = [{ id: 'a', title: 'X', body: { type: 'doc', content: [para('Menurut Santoso (2021) dan (Badan Pusat Statistik, 2020), juga (Lupa, 2018).')] } }]

  it('labels APA references', () => {
    expect(refList(d, DEFAULT_FMT).map((r) => r.label)).toEqual(['(Ali et al., 2019)', '(Badan Pusat Statistik, 2020)', '(Santoso & Wijaya, 2021)'])
  })
  it('finds gaps both ways', () => {
    expect(citeGaps(d, DEFAULT_FMT)).toEqual({ uncited: 1, missing: ['Lupa (2018)'] })
  })
  it('numbers IEEE', () => {
    const f = { ...DEFAULT_FMT, cite: 'IEEE' as const, sortPustaka: false }
    expect(refList(d, f)[0].label).toBe('[1]')
    d.chapters[0].body = { type: 'doc', content: [para('Seperti [1] dan [5].')] }
    expect(citeGaps(d, f)).toEqual({ uncited: 2, missing: ['[5]'] })
  })
})
