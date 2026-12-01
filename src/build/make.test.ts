import { Packer } from 'docx'
import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { FORMATS, newDoc } from '../presets'
import { make, roman } from './make'

const sample = () => {
  const d = newDoc('Laporan PKL')
  d.meta.judul = 'Sistem Informasi Gudang'
  d.meta.penulis = 'Budi — 12345'
  d.chapters[1].body = {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '2.1 Sejarah' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Isi ', marks: [{ type: 'bold' }] }, { type: 'text', text: 'biasa' }] },
      { type: 'orderedList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'satu' }] }] }] },
      {
        type: 'table',
        content: [
          { type: 'tableRow', content: [{ type: 'tableHeader', attrs: { colspan: 1, rowspan: 1 }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Kolom' }] }] }] },
        ],
      },
    ],
  }
  d.pustaka = {
    type: 'doc',
    content: ['Zed, A. (2020). Z.', 'Alfa, B. (2019). A.'].map((t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] })),
  }
  return d
}

const xml = async (fmt = Object.values(FORMATS)[0]) => {
  const zip = await JSZip.loadAsync(await Packer.toBase64String(make(sample(), fmt)), { base64: true })
  return zip.file('word/document.xml')!.async('string')
}

test('roman', () => {
  expect([1, 4, 9, 14, 38].map(roman)).toEqual(['I', 'IV', 'IX', 'XIV', 'XXXVIII'])
})

test('docx: TOC, tabel, daftar, nomor romawi + desimal, bab romawi', async () => {
  const x = await xml()
  expect(x).toContain('TOC \\h')
  expect(x).toContain('<w:tbl>')
  expect(x).toContain('<w:numPr>')
  expect(x).toContain('lowerRoman')
  expect(x).toContain('decimal')
  expect(x).toContain('BAB')
  expect(x).toContain('PROFIL PERUSAHAAN')
})

test('style judul membawa outline level 0..2', async () => {
  const zip = await JSZip.loadAsync(await Packer.toBase64String(make(sample(), Object.values(FORMATS)[0])), { base64: true })
  const styles = await zip.file('word/styles.xml')!.async('string')
  expect(styles.match(/w:outlineLvl w:val="[012]"/g)?.length).toBeGreaterThanOrEqual(3)
})

test('gambar: paragraf pembawa pakai lineRule auto (kalau tidak, LibreOffice memotongnya jadi satu baris)', async () => {
  const d = sample()
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  d.chapters[1].body!.content!.push({ type: 'image', attrs: { src: `data:image/png;base64,${png}`, width: 900, height: 450 } })
  const zip = await JSZip.loadAsync(await Packer.toBase64String(make(d, Object.values(FORMATS)[0])), { base64: true })
  const x = await zip.file('word/document.xml')!.async('string')
  const p = x.split('<w:p>').find((s) => s.includes('<w:drawing>'))!
  expect(p).toContain('w:lineRule="auto"')
})

const cap = (kind: string, text: string) => ({ type: 'caption', attrs: { kind }, content: [{ type: 'text', text }] })

test('keterangan: nomor per bab, daftar tabel/gambar dengan PAGEREF, kosong = tanpa daftar', async () => {
  const none = await xml()
  expect(none).not.toContain('DAFTAR TABEL')
  expect(none).not.toContain('DAFTAR GAMBAR')

  const d = sample()
  d.chapters[0].body!.content!.push(cap('Gambar', 'Denah gudang'))
  d.chapters[1].body!.content!.unshift(cap('Tabel', 'Data barang'))
  d.chapters[1].body!.content!.push(cap('Tabel', 'Stok'), cap('Gambar', 'Alur'))
  const zip = await JSZip.loadAsync(await Packer.toBase64String(make(d, Object.values(FORMATS)[0])), { base64: true })
  const x = await zip.file('word/document.xml')!.async('string')
  for (const label of ['Gambar 1.1. ', 'Tabel 2.1. ', 'Tabel 2.2. ', 'Gambar 2.1. ']) expect(x).toContain(label)
  expect(x).toContain('DAFTAR TABEL')
  expect(x).toContain('DAFTAR GAMBAR')
  expect(x.match(/PAGEREF cap\d/g)?.length).toBe(4)
  expect(x.indexOf('DAFTAR TABEL')).toBeLessThan(x.indexOf('DAFTAR GAMBAR'))
})

test('daftar tabel/gambar bisa dimatikan', async () => {
  const f = Object.values(FORMATS)[0]
  const d = sample()
  d.chapters[0].body!.content!.push(cap('Gambar', 'Denah'), cap('Tabel', 'Data'))
  const zip = await JSZip.loadAsync(await Packer.toBase64String(make(d, { ...f, use: { ...f.use, daftarTabel: false, daftarGambar: false } })), { base64: true })
  const x = await zip.file('word/document.xml')!.async('string')
  expect(x).not.toContain('DAFTAR TABEL')
  expect(x).not.toContain('DAFTAR GAMBAR')
  expect(x).toContain('Gambar 1.1. ') // keterangan di isi tetap bernomor
})

test('cover: empat pita tabel dengan perataan atas, tengah, bawah', async () => {
  const x = await xml()
  expect(x).toContain('<w:vAlign w:val="top"/>')
  expect(x).toContain('<w:vAlign w:val="center"/>')
  expect(x).toContain('<w:vAlign w:val="bottom"/>')
  expect(x.match(/w:hRule="atLeast"/g)?.length).toBe(4)
})

test('daftar pustaka urut abjad hanya bila diminta', async () => {
  const sorted = await xml()
  expect(sorted.indexOf('Alfa, B.')).toBeLessThan(sorted.indexOf('Zed, A.'))
  const asIs = await xml({ ...Object.values(FORMATS)[0], sortPustaka: false })
  expect(asIs.indexOf('Zed, A.')).toBeLessThan(asIs.indexOf('Alfa, B.'))
})

test('bagian yang dimatikan tidak muncul', async () => {
  const f = Object.values(FORMATS)[0]
  const x = await xml({ ...f, use: { ...f.use, kataPengantar: false, daftarIsi: false } })
  expect(x).not.toContain('KATA PENGANTAR')
  expect(x).not.toContain('TOC \\h')
})

test('nomor halaman campuran: satu seksi per bab, halaman pertama bab di footer tengah', async () => {
  const f = { ...Object.values(FORMATS)[0], pageNum: 'mixed' as const }
  const zip = await JSZip.loadAsync(await Packer.toBase64String(make(sample(), f)), { base64: true })
  const x = await zip.file('word/document.xml')!.async('string')
  const titled = x.match(/<w:titlePg\/>/g) ?? []
  expect(titled.length).toBe(sample().chapters.length + 1) // bab + daftar pustaka
  expect(x.match(/w:pageBreakBefore/g)?.length ?? 0).toBeLessThan(5) // bab tidak lagi memakai page break
  expect(Object.keys(zip.files).some((n) => /footer\d+\.xml/.test(n))).toBe(true)
})

test('kutipan panjang menjorok, superskrip dan subskrip ikut ke docx', async () => {
  const d = sample()
  d.chapters[0].body = {
    type: 'doc',
    content: [
      { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'kutipan' }] }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'm' }, { type: 'text', text: '2', marks: [{ type: 'superscript' }] }, { type: 'text', text: 'H' }, { type: 'text', text: '2', marks: [{ type: 'subscript' }] }] },
    ],
  }
  const zip = await JSZip.loadAsync(await Packer.toBase64String(make(d, Object.values(FORMATS)[0])), { base64: true })
  const x = await zip.file('word/document.xml')!.async('string')
  const q = x.split('<w:p>').find((p) => p.includes('kutipan'))!
  expect(q).toMatch(/w:ind w:left="720" w:right="720"/)
  expect(x).toContain('w:vertAlign w:val="superscript"')
  expect(x).toContain('w:vertAlign w:val="subscript"')
})

test('semua format kampus menghasilkan docx tanpa error', async () => {
  for (const f of Object.values(FORMATS)) expect((await xml(f)).length).toBeGreaterThan(1000)
})
