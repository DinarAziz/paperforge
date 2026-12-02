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
  heads: 'bab',
  sortPustaka: true,
  cite: 'APA',
}

const m = (top: number, bottom: number, left: number, right: number) => ({ top, bottom, left, right })

export type Group = 'akademik' | 'organisasi' | 'perusahaan'
export type Campus = {
  id: string
  name: string
  /** what the numbers come from; shown to the user so they can check it against their own faculty */
  source: string
  url?: string
  fmt: Fmt
  /** which list it appears in; campus when absent */
  group?: Group
}
export const campusesOf = (g: Group) => CAMPUSES.filter((c) => (c.group ?? 'akademik') === g)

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
    id: 'ojk',
    name: 'Laporan tahunan (OJK)',
    group: 'perusahaan',
    source: 'SEOJK 16/SEOJK.04/2021: A4, dicetak dan PDF',
    url: 'https://www.ojk.go.id/id/regulasi/Documents/Pages/Bentuk-dan-Isi-Laporan-Tahunan--Emiten-Atau-Perusahaan-Publik-/SEOJK%20-%2016%20-%202021.pdf',
    fmt: { ...base, margin: m(2.5, 2.5, 2.5, 2.5), font: 'Arial', size: 11, spacing: 1.15, indent: 0, after: 8, heads: 'plain', use: { ...base.use, kataPengantar: false, pustaka: false, lampiran: true, pernyataan: true } },
  },
  {
    id: 'organisasi',
    name: 'Proposal, LPJ, dan laporan organisasi',
    group: 'organisasi',
    source: 'Pola umum surat dan laporan organisasi mahasiswa',
    fmt: { ...base, margin: m(3, 3, 4, 3), heads: 'plain', use: { ...base.use, pustaka: false, pengesahan: true, lampiran: true } },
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

type T = {
  jenis: string
  pembimbing: string
  bab: string[]
  use?: Partial<Fmt['use']>
  group?: Group
  /** format settings the type needs, e.g. section titles without "BAB I" */
  fmt?: Partial<Omit<Fmt, 'use'>>
  /** sub-headings per chapter, overriding the shared SUBS */
  subs?: Record<string, string[]>
}

// --- laporan tahunan perusahaan: POJK 29/POJK.04/2016 dan SEOJK 16/SEOJK.04/2021 (sepuluh komponen minimum),
// urutan bagian mengikuti laporan tahunan emiten (Charoen Pokphand, Sampoerna, Darya-Varia, Sarana Menara 2024)
const AR_BAB = [
  'IKHTISAR DATA KEUANGAN PENTING',
  'INFORMASI SAHAM',
  'LAPORAN DEWAN KOMISARIS',
  'LAPORAN DIREKSI',
  'PROFIL PERUSAHAAN',
  'ANALISIS DAN PEMBAHASAN MANAJEMEN',
  'TATA KELOLA PERUSAHAAN',
  'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN',
  'LAPORAN KEUANGAN',
]
const AR_SUBS: Record<string, string[]> = {
  'IKHTISAR DATA KEUANGAN PENTING': ['Ikhtisar Keuangan Tiga Tahun Terakhir', 'Rasio Keuangan', 'Peristiwa Penting'],
  'INFORMASI SAHAM': ['Kinerja Saham per Triwulan', 'Kebijakan Dividen', 'Aksi Korporasi'],
  'LAPORAN DEWAN KOMISARIS': ['Penilaian Kinerja Direksi', 'Pengawasan atas Implementasi Strategi', 'Pandangan atas Prospek Usaha'],
  'LAPORAN DIREKSI': ['Strategi dan Kebijakan Strategis', 'Perbandingan Hasil dengan Target', 'Kendala yang Dihadapi', 'Prospek Usaha'],
  'PROFIL PERUSAHAAN': ['Sejarah Singkat', 'Visi, Misi, dan Nilai', 'Bidang Usaha', 'Struktur Organisasi', 'Profil Dewan Komisaris', 'Profil Direksi', 'Sumber Daya Manusia', 'Entitas Anak dan Asosiasi', 'Lembaga dan Profesi Penunjang'],
  'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Tinjauan Operasi per Segmen', 'Kinerja Keuangan', 'Kemampuan Membayar Utang', 'Struktur Modal', 'Investasi Barang Modal', 'Prospek Usaha'],
  'TATA KELOLA PERUSAHAAN': ['Rapat Umum Pemegang Saham', 'Dewan Komisaris', 'Direksi', 'Komite Audit', 'Sekretaris Perusahaan', 'Unit Audit Internal', 'Sistem Pengendalian Internal', 'Manajemen Risiko', 'Perkara Hukum', 'Kode Etik', 'Sistem Pelaporan Pelanggaran'],
  'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN': ['Lingkungan Hidup', 'Ketenagakerjaan, Kesehatan, dan Keselamatan Kerja', 'Pengembangan Sosial dan Kemasyarakatan', 'Tanggung Jawab terhadap Konsumen'],
  'LAPORAN KEUANGAN': ['Laporan Auditor Independen', 'Laporan Posisi Keuangan', 'Laporan Laba Rugi dan Penghasilan Komprehensif Lain', 'Laporan Perubahan Ekuitas', 'Laporan Arus Kas', 'Catatan atas Laporan Keuangan'],
}
/** Sector topics added to the standard parts, after the parts' own sub-headings. */
export const SECTORS: Record<string, Record<string, string[]>> = {
  Umum: {},
  Farmasi: {
    'PROFIL PERUSAHAAN': ['Portofolio Produk dan Merek', 'Fasilitas Produksi dan Sertifikasi CPOB', 'Jaringan Distribusi'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Segmen Obat Resep', 'Segmen Obat Bebas dan Produk Kesehatan', 'Riset dan Pengembangan Produk', 'Izin Edar BPOM dan Sertifikasi Halal'],
    'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN': ['Pengelolaan Limbah Farmasi', 'Farmakovigilans dan Keamanan Produk'],
  },
  Perbankan: {
    'IKHTISAR DATA KEUANGAN PENTING': ['Rasio Keuangan Bank (CAR, NPL, LDR, NIM, BOPO)'],
    'PROFIL PERUSAHAAN': ['Jaringan Kantor dan Layanan Digital'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Penyaluran Kredit', 'Dana Pihak Ketiga', 'Kualitas Aset Produktif', 'Tingkat Kesehatan Bank', 'Teknologi Informasi'],
    'TATA KELOLA PERUSAHAAN': ['Fungsi Kepatuhan', 'Penerapan Program APU, PPT, dan PPPSPM', 'Batas Maksimum Pemberian Kredit', 'Rencana Strategis Bank'],
  },
  Asuransi: {
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Pendapatan Premi', 'Klaim dan Manfaat', 'Hasil Investasi', 'Tingkat Solvabilitas (RBC)'],
    'TATA KELOLA PERUSAHAAN': ['Fungsi Kepatuhan', 'Penanganan Pengaduan Pemegang Polis'],
  },
  Manufaktur: {
    'PROFIL PERUSAHAAN': ['Lokasi Pabrik dan Kapasitas Produksi', 'Produk dan Merek'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Volume Produksi dan Penjualan', 'Rantai Pasok dan Bahan Baku', 'Pengendalian Mutu', 'Ekspor dan Pasar Domestik'],
    'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN': ['Efisiensi Energi dan Emisi', 'Pengelolaan Limbah Industri'],
  },
  'Pertambangan dan Energi': {
    'PROFIL PERUSAHAAN': ['Wilayah Izin Usaha Pertambangan', 'Cadangan dan Sumber Daya'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Kinerja Produksi', 'Penjualan dan Harga Komoditas', 'Biaya Produksi per Unit', 'Eksplorasi'],
    'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN': ['Reklamasi dan Pascatambang', 'Pengelolaan Air dan Emisi', 'Keselamatan Pertambangan', 'Pengembangan dan Pemberdayaan Masyarakat'],
  },
  'Teknologi dan Telekomunikasi': {
    'PROFIL PERUSAHAAN': ['Produk dan Layanan Digital', 'Infrastruktur Jaringan'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Jumlah Pelanggan dan Pengguna Aktif', 'Pendapatan per Layanan', 'Inovasi dan Pengembangan Produk'],
    'TATA KELOLA PERUSAHAAN': ['Keamanan Siber', 'Pelindungan Data Pribadi'],
  },
  'Properti dan Konstruksi': {
    'PROFIL PERUSAHAAN': ['Cadangan Lahan', 'Portofolio Proyek'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Prapenjualan (Marketing Sales)', 'Pendapatan Berulang', 'Kontrak Baru dan Nilai Kontrak'],
    'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN': ['Bangunan Hijau', 'Keselamatan Konstruksi'],
  },
  'Ritel dan Barang Konsumsi': {
    'PROFIL PERUSAHAAN': ['Merek dan Kategori Produk', 'Jaringan Gerai dan Distribusi'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Pertumbuhan Penjualan Gerai Sama', 'Kanal Penjualan Daring', 'Pemasaran dan Promosi'],
    'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN': ['Kemasan dan Daur Ulang', 'Keamanan Pangan dan Produk'],
  },
  BUMN: {
    'LAPORAN DIREKSI': ['Pencapaian Indikator Kinerja Utama'],
    'ANALISIS DAN PEMBAHASAN MANAJEMEN': ['Kontribusi kepada Negara', 'Pelaksanaan Penugasan Pemerintah'],
    'TATA KELOLA PERUSAHAAN': ['Penilaian Penerapan GCG', 'Pengendalian Gratifikasi', 'Laporan Harta Kekayaan Penyelenggara Negara'],
    'TANGGUNG JAWAB SOSIAL DAN LINGKUNGAN': ['Program Tanggung Jawab Sosial dan Lingkungan BUMN'],
  },
}
export const AR_KEY = 'Laporan tahunan perusahaan'
const annual = (sector: Record<string, string[]>): T => ({
  jenis: 'LAPORAN TAHUNAN',
  pembimbing: 'Direksi dan Dewan Komisaris:',
  bab: AR_BAB,
  group: 'perusahaan',
  use: { cover: true, kataPengantar: false, abstrak: false, pustaka: false, lampiran: true, pernyataan: true, daftarTabel: false, daftarGambar: false },
  fmt: { heads: 'plain', spacing: 1.15, indent: 0, after: 8, align: 'justify', font: 'Arial', size: 11, pageNum: 'bottom' },
  subs: Object.fromEntries(AR_BAB.map((b) => [b, [...AR_SUBS[b], ...(sector[b] ?? [])]])),
})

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
  'Laporan tahunan': {
    jenis: 'LAPORAN TAHUNAN',
    pembimbing: 'Disahkan oleh:',
    bab: ['PENDAHULUAN', 'PROFIL ORGANISASI', 'PROGRAM DAN KEGIATAN', 'KINERJA DAN CAPAIAN', 'LAPORAN KEUANGAN', 'KENDALA DAN EVALUASI', 'RENCANA TAHUN BERIKUTNYA', 'PENUTUP'],
    use: { pengesahan: true, abstrak: false, pustaka: false, lampiran: true },
    group: 'organisasi',
    fmt: { heads: 'plain' },
  },
  'Proposal kegiatan': {
    jenis: 'PROPOSAL KEGIATAN',
    pembimbing: 'Mengetahui:',
    bab: ['PENDAHULUAN', 'DESKRIPSI KEGIATAN', 'KEPANITIAAN', 'ANGGARAN DANA', 'PENUTUP'],
    group: 'organisasi',
    use: { kataPengantar: false, pengesahan: true, pustaka: false, lampiran: true, daftarTabel: false, daftarGambar: false },
    subs: {
      PENDAHULUAN: ['Latar Belakang', 'Dasar Kegiatan', 'Tujuan Kegiatan'],
      'DESKRIPSI KEGIATAN': ['Nama dan Tema Kegiatan', 'Sasaran dan Peserta', 'Waktu dan Tempat', 'Susunan Acara', 'Indikator Keberhasilan'],
      KEPANITIAAN: ['Susunan Panitia'],
      'ANGGARAN DANA': ['Rencana Pemasukan', 'Rencana Pengeluaran'],
      PENUTUP: ['Penutup'],
    },
  },
  LPJ: {
    jenis: 'LAPORAN PERTANGGUNGJAWABAN',
    pembimbing: 'Mengetahui:',
    bab: ['PENDAHULUAN', 'PELAKSANAAN KEGIATAN', 'HASIL DAN EVALUASI', 'LAPORAN KEUANGAN', 'PENUTUP'],
    group: 'organisasi',
    use: { kataPengantar: true, pengesahan: true, pustaka: false, lampiran: true, daftarTabel: false, daftarGambar: false },
    subs: {
      PENDAHULUAN: ['Latar Belakang', 'Tujuan Kegiatan'],
      'PELAKSANAAN KEGIATAN': ['Nama dan Tema Kegiatan', 'Waktu dan Tempat', 'Peserta', 'Susunan Acara', 'Susunan Panitia'],
      'HASIL DAN EVALUASI': ['Ketercapaian Tujuan', 'Kendala', 'Evaluasi dan Rekomendasi'],
      'LAPORAN KEUANGAN': ['Pemasukan', 'Pengeluaran', 'Saldo Akhir'],
      PENUTUP: ['Kesimpulan', 'Saran'],
    },
  },
  'Notulen rapat': {
    jenis: 'NOTULEN RAPAT',
    pembimbing: 'Mengetahui:',
    bab: ['INFORMASI RAPAT', 'AGENDA', 'PEMBAHASAN', 'KEPUTUSAN DAN TINDAK LANJUT'],
    group: 'organisasi',
    use: { cover: false, kataPengantar: false, abstrak: false, daftarIsi: false, daftarTabel: false, daftarGambar: false, pustaka: false, lampiran: false, pengesahan: false, pernyataan: false },
    fmt: { heads: 'flow', pageNum: 'bottom', spacing: 1.15, indent: 0, after: 6, chapterSize: 12, align: 'left' },
    subs: { 'INFORMASI RAPAT': ['Hari dan Tanggal', 'Waktu', 'Tempat', 'Pimpinan Rapat', 'Notulis', 'Peserta'] },
  },
  'Proposal bisnis': {
    jenis: 'PROPOSAL BISNIS',
    pembimbing: 'Mengetahui:',
    bab: ['RINGKASAN EKSEKUTIF', 'DESKRIPSI USAHA', 'ANALISIS PASAR', 'STRATEGI PEMASARAN', 'RENCANA OPERASIONAL', 'MANAJEMEN DAN ORGANISASI', 'RENCANA KEUANGAN', 'ANALISIS RISIKO'],
    group: 'perusahaan',
    use: { kataPengantar: false, pustaka: false, lampiran: true, pernyataan: false },
    fmt: { heads: 'plain' },
    subs: {
      'DESKRIPSI USAHA': ['Produk atau Layanan', 'Visi dan Misi', 'Keunggulan'],
      'ANALISIS PASAR': ['Target Pasar', 'Ukuran Pasar', 'Pesaing', 'Analisis SWOT'],
      'STRATEGI PEMASARAN': ['Harga', 'Promosi', 'Saluran Penjualan'],
      'RENCANA KEUANGAN': ['Kebutuhan Modal', 'Proyeksi Pendapatan dan Biaya', 'Titik Impas'],
    },
  },
  [AR_KEY]: annual(SECTORS.Umum),
  ...Object.fromEntries(Object.entries(SECTORS).slice(1).map(([k, v]) => [`${AR_KEY}|${k}`, annual(v)])),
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

// tabel siap isi untuk sub-bab yang hampir selalu berupa angka (laporan tahunan, LPJ, proposal)
const Y = new Date().getFullYear() - 1
const YEARS = [String(Y - 2), String(Y - 1), String(Y)]
const TABLES: Record<string, { cap: string; head: string[]; rows: string[] }> = {
  'Ikhtisar Keuangan Tiga Tahun Terakhir': { cap: 'Ikhtisar keuangan (dalam jutaan rupiah)', head: ['Uraian', ...YEARS], rows: ['Pendapatan', 'Laba kotor', 'Laba usaha', 'Laba bersih', 'Jumlah aset', 'Jumlah liabilitas', 'Jumlah ekuitas'] },
  'Rasio Keuangan': { cap: 'Rasio keuangan (%)', head: ['Rasio', ...YEARS], rows: ['Laba bersih terhadap pendapatan', 'Laba bersih terhadap aset (ROA)', 'Laba bersih terhadap ekuitas (ROE)', 'Liabilitas terhadap ekuitas', 'Rasio lancar'] },
  'Rasio Keuangan Bank (CAR, NPL, LDR, NIM, BOPO)': { cap: 'Rasio keuangan bank (%)', head: ['Rasio', ...YEARS], rows: ['CAR', 'NPL bruto', 'LDR', 'NIM', 'BOPO'] },
  'Kinerja Saham per Triwulan': { cap: `Kinerja saham ${Y}`, head: ['Triwulan', 'Tertinggi (Rp)', 'Terendah (Rp)', 'Penutupan (Rp)', 'Volume (lembar)'], rows: ['I', 'II', 'III', 'IV'] },
  'Rencana Pemasukan': { cap: 'Rencana pemasukan', head: ['No', 'Sumber dana', 'Jumlah (Rp)'], rows: ['1', '2', '3', 'Total'] },
  'Rencana Pengeluaran': { cap: 'Rencana pengeluaran', head: ['No', 'Keperluan', 'Jumlah', 'Harga satuan (Rp)', 'Total (Rp)'], rows: ['1', '2', '3', 'Total'] },
  Pemasukan: { cap: 'Realisasi pemasukan', head: ['No', 'Sumber dana', 'Jumlah (Rp)'], rows: ['1', '2', '3', 'Total'] },
  Pengeluaran: { cap: 'Realisasi pengeluaran', head: ['No', 'Keperluan', 'Jumlah', 'Harga satuan (Rp)', 'Total (Rp)'], rows: ['1', '2', '3', 'Total'] },
  'Susunan Acara': { cap: 'Susunan acara', head: ['Waktu', 'Kegiatan', 'Penanggung jawab'], rows: ['', '', ''] },
  'Susunan Panitia': { cap: 'Susunan panitia', head: ['Jabatan', 'Nama'], rows: ['Ketua', 'Sekretaris', 'Bendahara', 'Koordinator acara'] },
  Peserta: { cap: 'Daftar peserta', head: ['No', 'Nama', 'Jabatan/Unit'], rows: ['1', '2', '3'] },
  'Proyeksi Pendapatan dan Biaya': { cap: 'Proyeksi pendapatan dan biaya (Rp)', head: ['Uraian', 'Tahun 1', 'Tahun 2', 'Tahun 3'], rows: ['Pendapatan', 'Biaya operasional', 'Laba bersih'] },
}
const cell = (type: string, text: string): JSONContent => ({ type, content: [{ type: 'paragraph', content: text ? [{ type: 'text', text }] : undefined }] })
const tableFor = (sub: string): JSONContent[] => {
  const t = TABLES[sub]
  if (!t) return [{ type: 'paragraph' }]
  return [
    { type: 'caption', attrs: { kind: 'Tabel' }, content: [{ type: 'text', text: t.cap }] },
    {
      type: 'table',
      content: [
        { type: 'tableRow', content: t.head.map((h) => cell('tableHeader', h)) },
        ...t.rows.map((r) => ({ type: 'tableRow', content: [cell('tableCell', r), ...t.head.slice(1).map(() => cell('tableCell', ''))] })),
      ],
    },
    { type: 'paragraph' },
  ]
}

const h2 = (text: string): JSONContent => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text }] })

export function newDoc(name: string): Doc {
  const t = TEMPLATES[name] ?? TEMPLATES.Makalah
  const subs = (title: string) => t.subs?.[title] ?? SUBS[title]
  const numbered = (t.fmt?.heads ?? 'bab') === 'bab'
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
      body: subs(title)?.length
        ? { type: 'doc', content: subs(title)!.flatMap((s, j) => [h2(numbered ? `${i + 1}.${j + 1} ${s}` : s), ...tableFor(s)]) }
        : null,
    })),
    pustaka: null,
    lampiran: null,
    singkatan: null,
  }
}

/** Format for a new document: the campus format, with the sections this kind of document needs. */
export function fmtFor(template: string, campus: Fmt = base): Fmt {
  return { ...campus, ...TEMPLATES[template]?.fmt, use: { ...campus.use, ...TEMPLATES[template]?.use } }
}
