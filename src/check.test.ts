import { describe, expect, it } from 'vitest'
import { checkDoc, fixAll } from './check'
import { DEFAULT_FMT, newDoc } from './presets'
import type { Doc } from './types'

const p = (text: string, bold = false) => ({ type: 'paragraph', content: text ? [{ type: 'text', text, marks: bold ? [{ type: 'bold' }] : undefined }] : undefined })

function sample(): Doc {
  const d = newDoc('Makalah')
  d.meta = { ...d.meta, judul: 'Judul', penulis: 'A', instansi: 'Kampus', tahun: '2026' }
  d.chapters = [
    {
      id: 'a',
      title: 'Pendahuluan',
      body: { type: 'doc', content: [p('BAB I'), p('PENDAHULUAN'), p('Latar Belakang', true), p('Isi  teks , rapi.'), p(''), p(''), { type: 'image', attrs: { src: 'x' } }] },
    },
  ]
  return d
}

describe('checkDoc', () => {
  it('finds Word habits and fixes them', () => {
    const d = sample()
    const codes = checkDoc(d, DEFAULT_FMT).map((i) => i.code)
    expect(codes).toEqual(expect.arrayContaining(['dupHeading', 'fakeHeading', 'blankLines', 'spaces', 'imgNoCap']))
    const fixed = { ...d, ...fixAll(d, checkDoc(d, DEFAULT_FMT)) }
    const body = fixed.chapters[0].body!.content!
    expect(body.map((b) => b.type)).toEqual(['heading', 'paragraph', 'image'])
    expect(body[0].content![0].marks).toBeUndefined()
    expect(body[1].content![0].text).toBe('Isi teks, rapi.')
    // the caption check has no automatic fix, so it stays
    expect(checkDoc(fixed, DEFAULT_FMT).filter((i) => i.where === 'ch:a').map((i) => i.code)).toEqual(['imgNoCap'])
  })

  it('reports an empty cover only when the cover is printed', () => {
    const d = newDoc('Makalah')
    d.meta.judul = ''
    expect(checkDoc(d, DEFAULT_FMT).some((i) => i.code === 'title')).toBe(true)
    expect(checkDoc(d, { ...DEFAULT_FMT, use: { ...DEFAULT_FMT.use, cover: false } }).some((i) => i.code === 'title')).toBe(false)
  })
})
