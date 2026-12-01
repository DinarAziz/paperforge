import { expect, test } from 'vitest'
import { DEFAULT_FMT } from './presets'
import { sanitizeDoc, sanitizeFmt } from './sanitize'

test('format dari file asing: nilai ngawur diganti, angka dijepit', () => {
  const f = sanitizeFmt({ paper: 'B5', margin: { top: 99, left: 'x' }, spacing: 0, font: '<script>', use: { cover: false } })
  expect(f.paper).toBe(DEFAULT_FMT.paper)
  expect(f.margin.top).toBe(8)
  expect(f.margin.left).toBe(DEFAULT_FMT.margin.left)
  expect(f.spacing).toBe(1)
  expect(f.font).toBe(DEFAULT_FMT.font)
  expect(f.use.cover).toBe(false)
  expect(f.use.daftarIsi).toBe(true)
})

test('dokumen dari cadangan: logo bukan gambar ditolak, isi bukan tiptap dibuang', () => {
  const d = sanitizeDoc({ meta: { judul: 'Uji', logo: { src: 'javascript:alert(1)', w: 1, h: 1 } }, chapters: [{ title: 'A', body: '<b>x</b>' }], pustaka: { type: 'doc', content: [] } })
  expect(d.meta.judul).toBe('Uji')
  expect(d.meta.logo).toBeNull()
  expect(d.chapters[0].body).toBeNull()
  expect(d.chapters[0].id).toBeTruthy()
  expect(d.pustaka).toEqual({ type: 'doc', content: [] })
})
