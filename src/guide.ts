// Petunjuk isi untuk pengguna yang belum tahu harus menulis apa. Teksnya diawali "Petunjuk:" supaya Periksa bisa
// menandai petunjuk yang lupa diganti.
import type { JSONContent } from '@tiptap/react'
import type { Rich } from './types'

export const MARK = 'Petunjuk:'
const G: Record<string, string> = {
  // kampus
  'Latar Belakang': 'jelaskan kondisi nyata yang terjadi, data atau fakta pendukung, lalu masalah yang muncul dan mengapa penting dibahas.',
  'Rumusan Masalah': 'tulis pertanyaan yang akan dijawab, biasanya dua sampai empat, dalam bentuk kalimat tanya.',
  Tujuan: 'tulis tujuan yang menjawab setiap rumusan masalah, diawali kata "untuk mengetahui" atau "untuk menganalisis".',
  'Tujuan Kegiatan': 'tulis hasil yang ingin dicapai dari kegiatan ini, sebaiknya terukur.',
  'Landasan Teori': 'uraikan teori dan konsep utama yang dipakai, lengkap dengan sumbernya. Gunakan tombol Kutip.',
  'Penelitian Terdahulu': 'rangkum tiga sampai lima penelitian sejenis: siapa, tahun, metode, hasil, dan bedanya dengan penelitian ini.',
  'Kerangka Pemikiran': 'jelaskan alur berpikir dari masalah ke teori sampai dugaan hasil. Bisa ditambah gambar bagan.',
  'Jenis Penelitian': 'sebutkan pendekatan (kuantitatif, kualitatif, atau campuran) dan alasan memilihnya.',
  'Waktu dan Tempat': 'tulis tanggal atau rentang waktu, serta lokasi lengkap.',
  'Teknik Pengumpulan Data': 'jelaskan cara data dikumpulkan: kuesioner, wawancara, observasi, atau studi pustaka.',
  'Teknik Analisis Data': 'jelaskan cara data diolah dan alat yang dipakai, misalnya statistik deskriptif atau SPSS.',
  PEMBAHASAN: 'bahas setiap rumusan masalah satu per satu. Dukung dengan data, kutipan, tabel, atau gambar.',
  PENUTUP: 'tulis kesimpulan singkat yang menjawab tujuan, lalu saran yang bisa dilakukan.',
  Kesimpulan: 'jawab setiap rumusan masalah secara singkat, tanpa data baru.',
  Saran: 'tulis saran untuk pihak terkait dan untuk penelitian atau kegiatan berikutnya.',
  // organisasi
  'Dasar Kegiatan': 'sebutkan dasar pelaksanaan, misalnya program kerja, AD/ART, atau surat keputusan.',
  'Nama dan Tema Kegiatan': 'tulis nama resmi kegiatan dan temanya.',
  'Sasaran dan Peserta': 'sebutkan siapa pesertanya dan perkiraan jumlahnya.',
  'Indikator Keberhasilan': 'tulis ukuran keberhasilan, misalnya jumlah peserta atau nilai kepuasan.',
  'Ketercapaian Tujuan': 'bandingkan tujuan di proposal dengan hasil yang tercapai.',
  Kendala: 'tulis hambatan selama kegiatan dan cara mengatasinya.',
  'Evaluasi dan Rekomendasi': 'tulis hal yang perlu diperbaiki untuk kegiatan berikutnya.',
  'Saldo Akhir': 'tulis selisih pemasukan dan pengeluaran beserta keterangannya.',
  'Hari dan Tanggal': 'contoh: Senin, 1 Desember 2026.',
  Waktu: 'contoh: 13.00 sampai 15.00 WIB.',
  Tempat: 'contoh: Ruang Rapat Lantai 2, atau tautan rapat daring.',
  'Pimpinan Rapat': 'nama dan jabatan pemimpin rapat.',
  Notulis: 'nama pencatat rapat.',
  AGENDA: 'tulis daftar topik rapat secara berurutan.',
  'KEPUTUSAN DAN TINDAK LANJUT': 'tulis keputusan rapat, penanggung jawab, dan tenggat waktunya.',
  // perusahaan
  'Peristiwa Penting': 'tulis peristiwa penting selama tahun buku beserta tanggalnya.',
  'Kebijakan Dividen': 'jelaskan kebijakan dan pembagian dividen tiga tahun terakhir.',
  'Penilaian Kinerja Direksi': 'nilai kinerja Direksi selama tahun buku beserta dasar penilaiannya.',
  'Strategi dan Kebijakan Strategis': 'jelaskan strategi utama perusahaan dan kebijakan yang diambil selama tahun buku.',
  'Perbandingan Hasil dengan Target': 'bandingkan realisasi dengan target, terutama pendapatan dan laba.',
  'Kendala yang Dihadapi': 'jelaskan kendala utama dan langkah yang diambil.',
  'Prospek Usaha': 'jelaskan prospek usaha ke depan dengan mempertimbangkan kondisi industri dan ekonomi.',
  'Sejarah Singkat': 'tulis tahun berdiri, perubahan nama, dan tonggak penting perusahaan.',
  'Visi, Misi, dan Nilai': 'tulis visi, misi, dan nilai perusahaan yang ditetapkan Direksi dan Dewan Komisaris.',
  'Bidang Usaha': 'tulis kegiatan usaha sesuai anggaran dasar dan yang benar-benar dijalankan, serta produk atau jasanya.',
  'Tinjauan Operasi per Segmen': 'jelaskan produksi, kapasitas, pendapatan, dan profitabilitas tiap segmen usaha.',
  'Kinerja Keuangan': 'bandingkan aset, liabilitas, ekuitas, pendapatan, beban, laba, dan arus kas dengan tahun sebelumnya.',
  'Ringkasan Eksekutif': 'ringkas seluruh rencana bisnis dalam satu halaman: masalah, solusi, pasar, dan kebutuhan dana.',
  'RINGKASAN EKSEKUTIF': 'ringkas seluruh rencana bisnis dalam satu halaman: masalah, solusi, pasar, dan kebutuhan dana.',
  'Analisis SWOT': 'tulis kekuatan, kelemahan, peluang, dan ancaman usaha. Bisa dalam tabel 2 x 2.',
}
export const KATA_PENGANTAR =
  'Puji syukur penulis panjatkan ke hadirat Tuhan Yang Maha Esa karena atas rahmat-Nya penulis dapat menyelesaikan tulisan ini. Penulis mengucapkan terima kasih kepada dosen pengampu, keluarga, dan teman-teman yang telah membantu. Penulis menyadari tulisan ini masih jauh dari sempurna, sehingga kritik dan saran yang membangun sangat penulis harapkan. Semoga tulisan ini bermanfaat bagi pembaca.'
export const ABSTRAK = `${MARK} tulis satu paragraf berisi latar belakang singkat, tujuan, metode, hasil utama, dan kesimpulan, paling banyak 250 kata. Akhiri dengan baris "Kata kunci:" berisi tiga sampai lima kata.`

const text = (n?: JSONContent): string => (n?.text ?? '') + (n?.content ?? []).map(text).join('')
const strip = (s: string) => s.replace(/^[\d.]+\s+/, '').trim()
const para = (t: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text: t, marks: [{ type: 'italic' }] }] })
const guideFor = (title: string) => G[title] ?? G[title.toUpperCase()] ?? `tulis isi bagian "${title}" di sini.`

/** Puts a hint under each sub-heading that has no text yet; an empty part gets one hint for the whole part. */
export function fillGuides(r: Rich, title: string): Rich {
  const blocks = r?.content ?? []
  if (!blocks.some((b) => b.type === 'heading')) {
    return blocks.some((b) => text(b).trim()) ? r : { type: 'doc', content: [para(`${MARK} ${guideFor(title)}`)] }
  }
  const out: JSONContent[] = []
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    out.push(b)
    if (b.type !== 'heading') continue
    const nx = blocks[i + 1]
    const blankNext = nx?.type === 'paragraph' && !text(nx).trim()
    if (nx && nx.type !== 'heading' && !blankNext) continue
    out.push(para(`${MARK} ${guideFor(strip(text(b)))}`))
    if (blankNext) i++ // the empty paragraph is replaced by the hint
  }
  return { type: 'doc', content: out }
}

/** Number of hints still in a part. */
export const guidesLeft = (r: Rich) => (r?.content ?? []).filter((b) => text(b).startsWith(MARK)).length
