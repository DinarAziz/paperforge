import { expect, test } from 'vitest'
import { apa, emptySource, ieee, plainText } from './cite'

const journal = {
  ...emptySource('journal'),
  authors: 'Putra, Andi\nBudi Santoso',
  year: '2024',
  title: 'Machine learning untuk prediksi kelulusan',
  container: 'Jurnal Sistem Informasi',
  volume: '12',
  issue: '3',
  pages: '45-60',
}

test('APA 7: penulis dibalik dengan inisial, jurnal dan volume miring', () => {
  const p = apa(journal)
  expect(plainText(p)).toBe('Putra, A., & Santoso, B. (2024). Machine learning untuk prediksi kelulusan. Jurnal Sistem Informasi, 12(3), 45-60.')
  expect(p.find((x) => x.italic)?.text).toBe('Jurnal Sistem Informasi, 12')
})

test('IEEE: inisial di depan, nomor rujukan, judul artikel dalam kutip', () => {
  expect(plainText(ieee(journal, 1))).toBe('[1] A. Putra and B. Santoso, “Machine learning untuk prediksi kelulusan,” Jurnal Sistem Informasi, vol. 12, no. 3, pp. 45-60, 2024.')
})

test('nama satu kata dan tahun kosong', () => {
  const b = { ...emptySource('book'), authors: 'Sukarno', title: 'Di Bawah Bendera Revolusi', publisher: 'Panitia Penerbit' }
  expect(plainText(apa(b))).toBe('Sukarno. (n.d.). Di Bawah Bendera Revolusi. Panitia Penerbit.')
})
