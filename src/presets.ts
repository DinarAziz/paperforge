import type { JSONContent } from '@tiptap/react'
import type { Doc, Fmt } from './types'

const base: Fmt = {
  paper: 'A4',
  margin: { top: 4, bottom: 3, left: 4, right: 3 },
  font: 'Times New Roman',
  size: 12,
  spacing: 1.5,
  align: 'justify',
  indent: 1.25,
  after: 0,
  chapterSize: 14,
  subSize: 12,
  use: { cover: true, kataPengantar: true, abstrak: false, daftarIsi: true, daftarTabel: true, daftarGambar: true, pustaka: true, lampiran: false, pengesahan: false, pernyataan: false, singkatan: false },
  pageNum: 'bottom',
  sortPustaka: true,
  cite: 'APA',
}

const m = (top: number, bottom: number, left: number, right: number) => ({ top, bottom, left, right })

export type Campus = {
  id: string
  name: string
  /** what the numbers come from; shown to the user so they can check it against their own faculty */
  source: string
  url?: string
  fmt: Fmt
}

// Numbers taken from each guide's own text (checked 2026-12-01). Faculties often differ; the UI says so.
export const CAMPUSES: Campus[] = [
  { id: 'umum', name: 'Umum 4-4-3-3', source: 'Pola paling umum di pedoman skripsi Indonesia', fmt: base },
  {
    id: 'ui',
    name: 'Universitas Indonesia',
    source: 'Pedoman Teknis Penulisan Tugas Akhir Mahasiswa UI (SK Rektor 2008)',
    url: 'https://lib.ui.ac.id/unggah/sites/default/files/panduan/Pedoman%20Teknis%20Penulisan%20Tugas%20Akhir%20Mahasiswa%20Universitas%20Indonesia.pdf',
    fmt: { ...base, margin: m(3, 3, 4, 3), pageNum: 'mixed' },
  },
  {
    id: 'itb',
    name: 'Institut Teknologi Bandung',
    source: 'Format Tugas Akhir Teknik Kelautan ITB (2017)',
    url: 'https://www.ocean.itb.ac.id/wp-content/uploads/sites/407/2021/11/Format-Tugas-Akhir-Teknik-Kelautan-ITB_Desember-2017.docx',
    fmt: { ...base, margin: m(3, 3, 4, 3) },
  },
  {
    id: 'ugm',
    name: 'Universitas Gadjah Mada',
    source: 'Pedoman Penulisan DTSL FT UGM 2023, versi cetak',
    url: 'https://tsipil.ugm.ac.id/wp-content/uploads/sites/4/2023/02/Pedoman-Penulisan-DTSL_2023_v1-Final.pdf',
    fmt: { ...base, margin: m(2.5, 3, 3.5, 2.5), spacing: 1.15, indent: 0, after: 6 },
  },
  {
    id: 'its',
    name: 'Institut Teknologi Sepuluh Nopember',
    source: 'Draf Pedoman Penyusunan Tugas Akhir ITS 2021',
    url: 'https://www.its.ac.id/tindustri/wp-content/uploads/sites/25/2018/03/Pedoman-TA-Sarjana-2021-rev4.pdf',
    fmt: { ...base, margin: m(3, 2.5, 3, 2), spacing: 1 },
  },
  {
    id: 'ipb',
    name: 'IPB University',
    source: 'Pedoman Penulisan Karya Ilmiah IPB Edisi ke-4',
    url: 'https://simak.ipb.ac.id/Foto/Panduan/Panduan_31.pdf',
    fmt: { ...base, margin: m(3, 3, 4, 3), spacing: 1, after: 6, cite: 'APA' },
  },
  {
    id: 'widyatama-si',
    name: 'Universitas Widyatama (Sistem Informasi)',
    source: 'Panduan Skripsi Prodi Sistem Informasi Widyatama 2026',
    url: 'https://si.widyatama.ac.id/wp-content/uploads/2026/03/Panduan-Skripsi-SI-2026.pdf',
    fmt: { ...base, margin: m(3, 2.5, 3.5, 2.5), indent: 1.27, pageNum: 'mixed', cite: 'IEEE', sortPustaka: false },
  },
  {
    id: 'widyatama-if',
    name: 'Universitas Widyatama (Teknik Informatika)',
    source: 'Panduan Penyusunan Tugas Akhir Prodi S1 Teknik Informatika Widyatama 2021',
    url: 'https://if.widyatama.ac.id/wp-content/uploads/2025/01/Panduan-TA-Prodi-Informatika_2021_compressed.pdf',
    fmt: { ...base, margin: m(3, 3, 4, 3), pageNum: 'mixed', cite: 'IEEE', sortPustaka: true, use: { ...base.use, abstrak: true, pengesahan: true, pernyataan: true } },
  },
  {
    id: 'widyatama-mn',
    name: 'Universitas Widyatama (Manajemen)',
    source: 'Pedoman Penyusunan Skripsi Manajemen S1 Widyatama',
    url: 'https://manajemens1.widyatama.ac.id/wp-content/uploads/2017/01/Pedoman-Penyusunan-Skripsi-Manajemen-S1.pdf',
    fmt: { ...base, use: { ...base.use, abstrak: true } },
  },
  {
    id: 'gunadarma',
    name: 'Universitas Gunadarma',
    source: 'Pedoman Penulisan Skripsi FIKTI Gunadarma 2021',
    url: 'https://fikti.gunadarma.ac.id/sisinformasi/wp-content/uploads/dlm_uploads/2021/03/Pedoman-Penulisan-Skripsi-2021-Ver01.pdf',
    fmt: { ...base, use: { ...base.use, abstrak: true } },
  },
  {
    id: 'telkom',
    name: 'Telkom University (Adm. Bisnis)',
    source: 'Panduan Penulisan Tugas Akhir ADBIS Telkom University 2022',
    url: 'https://bba.telkomuniversity.ac.id/wp-content/uploads/2022/03/Panduan-TA-ADBIS-2022.pdf',
    fmt: { ...base, margin: m(3, 2, 4, 2.5) },
  },
  {
    id: 'binus',
    name: 'BINUS University (Akuntansi)',
    source: 'Petunjuk Penulisan Skripsi Jurusan Akuntansi BINUS',
    url: 'https://accounting.binus.ac.id/files/2016/10/PETUNJUK-SKRIPSI-JURUSAN-AKUNTANSI.pdf',
    fmt: { ...base, margin: m(2.5, 2.5, 4, 2.5) },
  },
  {
    id: 'ums',
    name: 'Universitas Muhammadiyah Surakarta (FEB)',
    source: 'Pedoman Sistematika Skripsi FEB UMS v2.1',
    url: 'https://economics.ums.ac.id/wp-content/uploads/sites/65/2021/06/Sistematika-Skripsi.pdf',
    fmt: { ...base, spacing: 2 },
  },
  {
    id: 'uin-suka',
    name: 'UIN Sunan Kalijaga (Syariah dan Hukum)',
    source: 'Pedoman Penulisan Skripsi FSH UIN Sunan Kalijaga 2021',
    url: 'https://syariah.uin-suka.ac.id/media/dokumen_akademik/03_20211222_01%20-%20PEDOMAN%20PENULISAN%20SKRIPSI%202021.pdf',
    fmt: { ...base, spacing: 2 },
  },
  {
    id: 'jurnal',
    name: 'Artikel jurnal (umum)',
    source: 'Format jurnal umum: margin 2,5 cm, spasi tunggal',
    fmt: {
      ...base,
      margin: m(2.5, 2.5, 2.5, 2.5),
      spacing: 1,
      after: 6,
      chapterSize: 12,
      use: { ...base.use, cover: false, kataPengantar: false, abstrak: true, daftarIsi: false, daftarTabel: false, daftarGambar: false },
    },
  },
]
export const FORMATS: Record<string, Fmt> = Object.fromEntries(CAMPUSES.map((c) => [c.id, c.fmt]))
export const DEFAULT_FMT = base

type T = { jenis: string; pembimbing: string; bab: string[]; use?: Partial<Fmt['use']> }

export const TEMPLATES: Record<string, T> = {
  Makalah: { jenis: 'MAKALAH', pembimbing: 'Dosen Pengampu:', bab: ['PENDAHULUAN', 'PEMBAHASAN', 'PENUTUP'] },
  'Laporan PKL': {
    jenis: 'LAPORAN PRAKTIK KERJA LAPANGAN',
    pembimbing: 'Pembimbing:',
    bab: ['PENDAHULUAN', 'PROFIL PERUSAHAAN', 'PELAKSANAAN KEGIATAN', 'PENUTUP'],
    use: { pengesahan: true },
  },
  'Karya ilmiah': {
    jenis: 'KARYA ILMIAH',
    pembimbing: 'Dosen Pembimbing:',
    bab: ['PENDAHULUAN', 'TINJAUAN PUSTAKA', 'METODE PENELITIAN', 'HASIL DAN PEMBAHASAN', 'PENUTUP'],
    use: { abstrak: true },
  },
  Skripsi: {
    jenis: 'SKRIPSI',
    pembimbing: 'Pembimbing:',
    bab: ['PENDAHULUAN', 'TINJAUAN PUSTAKA', 'METODE PENELITIAN', 'HASIL DAN PEMBAHASAN', 'KESIMPULAN DAN SARAN'],
    use: { abstrak: true, lampiran: true, pengesahan: true, pernyataan: true },
  },
  Proposal: {
    jenis: 'PROPOSAL PENELITIAN',
    pembimbing: 'Calon Pembimbing:',
    bab: ['PENDAHULUAN', 'TINJAUAN PUSTAKA', 'METODE PENELITIAN'],
    use: { kataPengantar: false, pengesahan: true },
  },
  Praktikum: {
    jenis: 'LAPORAN PRAKTIKUM',
    pembimbing: 'Asisten Praktikum:',
    bab: ['PENDAHULUAN', 'DASAR TEORI', 'ALAT DAN BAHAN', 'LANGKAH KERJA', 'HASIL DAN PEMBAHASAN', 'PENUTUP'],
    use: { kataPengantar: false, daftarTabel: false, daftarGambar: false },
  },
  Esai: {
    jenis: 'ESAI',
    pembimbing: 'Dosen Pengampu:',
    bab: ['PENDAHULUAN', 'ISI', 'PENUTUP'],
    use: { kataPengantar: false, daftarIsi: false, daftarTabel: false, daftarGambar: false },
  },
  Jurnal: {
    jenis: 'ARTIKEL ILMIAH',
    pembimbing: 'Dosen Pembimbing:',
    bab: ['PENDAHULUAN', 'METODE', 'HASIL DAN PEMBAHASAN', 'KESIMPULAN'],
    use: { cover: false, kataPengantar: false, abstrak: true, daftarIsi: false, daftarTabel: false, daftarGambar: false },
  },
  // POJK 29/POJK.04/2016 dan SEOJK 16/SEOJK.04/2021: sepuluh komponen minimum laporan tahunan emiten
  'Laporan tahunan perusahaan': {
    jenis: 'LAPORAN TAHUNAN',
    pembimbing: 'Direksi dan Dewan Komisaris:',
    bab: [
      'IKHTISAR DATA KEUANGAN PENTING',
      'INFORMASI SAHAM',
      'LAPORAN DEWAN KOMISARIS',
      'LAPORAN DIREKSI',
      'PROFIL PERUSAHAAN',
      'ANALISIS DAN PEMBAHASAN MANAJEMEN',
      'TATA KELOLA PERUSAHAAN',
      'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN',
      'LAPORAN KEUANGAN',
    ],
    use: { kataPengantar: false, abstrak: false, pustaka: false, lampiran: true, pernyataan: true },
  },
  'Laporan tahunan': {
    jenis: 'LAPORAN TAHUNAN',
    pembimbing: 'Disahkan oleh:',
    bab: ['PENDAHULUAN', 'PROFIL ORGANISASI', 'PROGRAM DAN KEGIATAN', 'KINERJA DAN CAPAIAN', 'LAPORAN KEUANGAN', 'KENDALA DAN EVALUASI', 'RENCANA TAHUN BERIKUTNYA', 'PENUTUP'],
    use: { pengesahan: true, abstrak: false, pustaka: false, lampiran: true },
  },
}

const SUBS: Record<string, string[]> = {
  PENDAHULUAN: ['Latar Belakang', 'Rumusan Masalah', 'Tujuan'],
  'TINJAUAN PUSTAKA': ['Landasan Teori', 'Penelitian Terdahulu', 'Kerangka Pemikiran'],
  'METODE PENELITIAN': ['Jenis Penelitian', 'Waktu dan Tempat', 'Teknik Pengumpulan Data', 'Teknik Analisis Data'],
  'HASIL DAN PEMBAHASAN': ['Hasil', 'Pembahasan'],
  'PROFIL PERUSAHAAN': ['Sejarah Perusahaan', 'Visi dan Misi', 'Struktur Organisasi'],
  'PELAKSANAAN KEGIATAN': ['Jadwal Kegiatan', 'Uraian Kegiatan', 'Kendala dan Solusi'],
  'DASAR TEORI': ['Teori Pendukung'],
  'ALAT DAN BAHAN': ['Alat', 'Bahan'],
  PENUTUP: ['Kesimpulan', 'Saran'],
  'KESIMPULAN DAN SARAN': ['Kesimpulan', 'Saran'],
}

const h2 = (text: string): JSONContent => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text }] })

export function newDoc(name: string): Doc {
  const t = TEMPLATES[name] ?? TEMPLATES.Makalah
  return {
    meta: {
      jenis: t.jenis,
      judul: '',
      tujuan: '',
      logo: null,
      labelPenulis: 'Disusun oleh:',
      penulis: '',
      labelPembimbing: t.pembimbing,
      pembimbing: '',
      prodi: '',
      instansi: '',
      kota: '',
      tahun: String(new Date().getFullYear()),
    },
    kataPengantar: null,
    abstrak: null,
    chapters: t.bab.map((title, i) => ({
      id: crypto.randomUUID(),
      title,
      body: SUBS[title]
        ? { type: 'doc', content: SUBS[title].flatMap((s, j) => [h2(`${i + 1}.${j + 1} ${s}`), { type: 'paragraph' }]) }
        : null,
    })),
    pustaka: null,
    lampiran: null,
    singkatan: null,
  }
}

/** Format for a new document: the campus format, with the sections this kind of document needs. */
export function fmtFor(template: string, campus: Fmt = base): Fmt {
  return { ...campus, use: { ...campus.use, ...TEMPLATES[template]?.use } }
}
