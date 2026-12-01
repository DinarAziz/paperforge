import type { JSONContent } from '@tiptap/react'

export type Rich = JSONContent | null

export type Img = { src: string; w: number; h: number }

export type Meta = {
  jenis: string
  judul: string
  tujuan: string
  logo: Img | null
  labelPenulis: string
  penulis: string
  labelPembimbing: string
  pembimbing: string
  prodi: string
  instansi: string
  kota: string
  tahun: string
}

export type Chapter = { id: string; title: string; body: Rich }

export type Doc = {
  meta: Meta
  kataPengantar: Rich
  abstrak: Rich
  chapters: Chapter[]
  pustaka: Rich
  lampiran: Rich
  singkatan?: Rich
}

export type Fmt = {
  paper: 'A4' | 'F4' | 'Letter'
  margin: { top: number; bottom: number; left: number; right: number }
  font: string
  size: number
  spacing: number
  align: 'justify' | 'left'
  indent: number
  after: number
  chapterSize: number
  subSize: number
  use: {
    cover: boolean
    kataPengantar: boolean
    abstrak: boolean
    daftarIsi: boolean
    daftarTabel: boolean
    daftarGambar: boolean
    pustaka: boolean
    lampiran: boolean
    pengesahan?: boolean
    pernyataan?: boolean
    singkatan?: boolean
  }
  /** mixed: top right, but bottom centre on each chapter's first page (UI, Widyatama) */
  pageNum: 'bottom' | 'top-right' | 'mixed'
  sortPustaka: boolean
  cite?: 'APA' | 'IEEE'
  /** bab: BAB I + title, page break. plain: title only, page break (annual reports). flow: title only, no page break (minutes). */
  heads?: 'bab' | 'plain' | 'flow'
}
