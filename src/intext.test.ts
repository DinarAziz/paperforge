import { describe, expect, it } from 'vitest'
import { citeGaps, refList } from './intext'
import { DEFAULT_FMT, newDoc } from './presets'

const para = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })

describe('in-text citations', () => {
  const d = newDoc('Makalah')
  d.pustaka = { type: 'doc', content: [para('Santoso, B., & Wijaya, C. (2021). Judul. Penerbit.'), para('Badan Pusat Statistik. (2020). Statistik.'), para('Ali, R., Budi, S., & Citra, T. (2019). Peran guru dalam kelas.'), para('Smith, J., & Lee, K. (2018). Learning online.')] }
  d.chapters = [{ id: 'a', title: 'X', body: { type: 'doc', content: [para('Menurut Santoso (2021) dan (Badan Pusat Statistik, 2020), juga (Lupa, 2018). Ali dkk. (2019: 12) dan (Smith & Lee, 2018, hlm. 4).')] } }]

  it('labels APA references', () => {
    expect(refList(d, DEFAULT_FMT).map((r) => r.label)).toEqual(['(Ali dkk., 2019)', '(Badan Pusat Statistik, 2020)', '(Santoso dan Wijaya, 2021)', '(Smith & Lee, 2018)'])
  })
  it('finds gaps both ways', () => {
    expect(citeGaps(d, DEFAULT_FMT)).toEqual({ uncited: 0, missing: ['Lupa (2018)'] })
  })
  it('numbers IEEE', () => {
    const f = { ...DEFAULT_FMT, cite: 'IEEE' as const, sortPustaka: false }
    expect(refList(d, f)[0].label).toBe('[1]')
    d.chapters[0].body = { type: 'doc', content: [para('Seperti [1] dan [5].')] }
    expect(citeGaps(d, f)).toEqual({ uncited: 3, missing: ['[5]'] })
  })
})
