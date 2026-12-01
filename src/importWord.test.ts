import { describe, expect, it } from 'vitest'
import { split } from './importWord'

const el = (tag: string, text: string) => ({ tag, text, html: `<${tag}>${text}</${tag}>` })

describe('split', () => {
  it('cuts a Word paper into its parts', () => {
    const p = split([
      el('p', 'MAKALAH'),
      el('p', 'Pengaruh Media Sosial terhadap Belajar'),
      el('p', 'KATA PENGANTAR'),
      el('p', 'Puji syukur.'),
      el('p', 'DAFTAR ISI'),
      el('p', 'BAB I PENDAHULUAN ........ 1'),
      el('h1', 'BAB I'),
      el('p', 'PENDAHULUAN'),
      el('h2', '1.1 Latar Belakang'),
      el('p', 'Isi bab satu.'),
      el('p', 'Tabel 1.1 Data responden'),
      el('h1', 'BAB II PEMBAHASAN'),
      el('p', 'Isi bab dua.'),
      el('h1', 'DAFTAR PUSTAKA'),
      el('p', 'Ali. (2020). Buku.'),
      el('h1', 'LAMPIRAN'),
      el('p', 'Lampiran 1 Kuesioner'),
    ])
    expect(p.title).toBe('Pengaruh Media Sosial terhadap Belajar')
    expect(p.kata).toContain('Puji syukur')
    expect(p.chapters.map((c) => c.title)).toEqual(['PENDAHULUAN', 'PEMBAHASAN'])
    expect(p.chapters[0].html).toContain('<h2>1.1 Latar Belakang</h2>')
    expect(p.chapters[0].html).toContain('<p data-caption data-kind="Tabel">Data responden</p>')
    expect(p.pustaka).toContain('Ali.')
    expect(p.lampiran).toContain('Kuesioner')
  })

  it('reads journal-style numbered chapters', () => {
    const p = split([el('p', 'Judul artikel yang panjang sekali'), el('p', '1. PENDAHULUAN'), el('p', '1.1 Latar Belakang'), el('p', '2. METODE'), el('p', 'DAFTAR PUSTAKA'), el('p', 'A. (2020).')])
    expect(p.chapters.map((c) => c.title)).toEqual(['PENDAHULUAN', 'METODE'])
    expect(p.pustaka).toContain('A. (2020)')
  })

  it('uses Heading 1 as chapters when no BAB lines exist', () => {
    const p = split([el('h1', 'Introduction'), el('p', 'Text.'), el('h1', 'Method'), el('p', 'More.')])
    expect(p.chapters.map((c) => c.title)).toEqual(['Introduction', 'Method'])
  })
})
