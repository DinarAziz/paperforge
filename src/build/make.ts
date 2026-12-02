import {
  AlignmentType,
  Document,
  Footer,
  Header,
  HeadingLevel,
  HeightRule,
  LeaderType,
  LevelFormat,
  LineRuleType,
  NumberFormat,
  Packer,
  PageNumber,
  PageReference,
  Paragraph,
  Tab,
  TabStopType,
  Table,
  TableBorders,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  VerticalAlignTable,
  WidthType,
  convertMillimetersToTwip,
} from 'docx'
import type { Doc, Fmt } from '../types'
import { unnumber } from '../intext'
import { type Block, type Cap, type Ctx, type Kind, blocks, imgRun, notes, plain, runs, tw } from './blocks'

const PAPER = { A4: [210, 297], F4: [215, 330], Letter: [215.9, 279.4] } as const

const ROMAN: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
export function roman(n: number): string {
  let s = ''
  for (const [v, r] of ROMAN) while (n >= v) { s += r; n -= v }
  return s
}

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)

export function make(doc: Doc, fmt: Fmt): Document {
  const [pw, ph] = PAPER[fmt.paper]
  const m = fmt.margin
  const contentTw = convertMillimetersToTwip(pw) - tw(m.left) - tw(m.right)
  const c: Ctx = { fmt, contentTw, inst: { n: 0 }, cap: null }
  notes.list = []
  const font = fmt.font

  const page = (format?: (typeof NumberFormat)[keyof typeof NumberFormat]) => ({
    size: { width: convertMillimetersToTwip(pw), height: convertMillimetersToTwip(ph) },
    margin: { top: tw(m.top), bottom: tw(m.bottom), left: tw(m.left), right: tw(m.right) },
    ...(format ? { pageNumbers: { start: 1, formatType: format } } : {}),
  })
  const mixed = fmt.pageNum === 'mixed'
  const number = (at: 'center' | 'right') =>
    new Paragraph({
      alignment: at === 'center' ? AlignmentType.CENTER : AlignmentType.RIGHT,
      children: [new TextRun({ children: [PageNumber.CURRENT] })],
    })
  const bottom = () => ({ footers: { default: new Footer({ children: [number('center')] }) } })
  const hf = () => (fmt.pageNum === 'top-right' ? { headers: { default: new Header({ children: [number('right')] }) } } : bottom())
  // campuran: kanan atas, tetapi halaman pertama tiap bab di tengah bawah (UI, Widyatama)
  const chapterHf = () => ({
    headers: { default: new Header({ children: [number('right')] }), first: new Header({ children: [] }) },
    footers: { default: new Footer({ children: [] }), first: new Footer({ children: [number('center')] }) },
  })

  // dalam mode campuran tiap bab adalah seksi baru (sudah mulai di halaman baru), jadi tanpa page break tambahan
  const h1 = (t: string, brk = true) =>
    new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: brk, children: [new TextRun(t)] })
  const heads = fmt.heads ?? 'bab'
  const annual = /LAPORAN TAHUNAN/i.test(doc.meta.jenis)
  const chapter = (i: number, title: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      pageBreakBefore: !mixed && heads !== 'flow',
      // laporan tahunan, proposal bisnis, notulen: judul bagian tanpa "BAB I"
      children: heads !== 'bab' ? [new TextRun(title.toUpperCase())] : [new TextRun(`BAB ${roman(i + 1)}`), new TextRun({ text: title.toUpperCase(), break: 1 })],
    })
  const plainTitle = (t: string) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      pageBreakBefore: true,
      spacing: { after: 240 },
      children: [new TextRun({ text: t, bold: true, size: fmt.chapterSize * 2 })],
    })

  // --- isi dulu: penomoran keterangan tabel/gambar dikumpulkan di sini untuk daftar tabel/gambar
  const cap: Cap = { label: '', n: { Tabel: 0, Gambar: 0 }, list: [] }
  c.cap = cap
  const groups: Block[][] = doc.chapters.map((ch, i) => {
    cap.label = String(i + 1)
    cap.n = { Tabel: 0, Gambar: 0 }
    return [chapter(i, ch.title), ...blocks(ch.body?.content, c)]
  })
  const body: Block[] = []
  groups.push(body)
  if (fmt.use.pustaka) {
    const ieee = fmt.cite === 'IEEE'
    let items = (doc.pustaka?.content ?? []).filter((p) => plain(p).trim()).map(unnumber)
    if (fmt.sortPustaka) items = [...items].sort((a, b) => plain(a).localeCompare(plain(b), 'id'))
    body.push(
      h1('DAFTAR PUSTAKA', !mixed),
      ...items.map(
        (p, i) =>
          new Paragraph({
            // gaya bernomor: [1], [2], ... mengikuti urutan akhir (abjad bila diurutkan, seperti Widyatama)
            children: [...(ieee ? [new TextRun(`[${i + 1}] `)] : []), ...runs(p.content)],
            alignment: AlignmentType.LEFT,
            spacing: { line: 240, lineRule: LineRuleType.AUTO, after: 200 },
            indent: { left: tw(1.25), hanging: tw(1.25) },
          }),
      ),
    )
  }
  if (fmt.use.lampiran) {
    cap.label = 'L'
    cap.n = { Tabel: 0, Gambar: 0 }
    groups.push([h1('LAMPIRAN', !mixed), ...blocks(doc.lampiran?.content, c)])
  }
  c.cap = null

  // --- cover: empat blok bertinggi tetap supaya tersebar di halaman (atas, logo, penulis, instansi)
  const M = doc.meta
  const cp = (text: string, o: { bold?: boolean; size?: number; before?: number; caps?: boolean } = {}) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { line: 240, lineRule: LineRuleType.AUTO, before: o.before ?? 0, after: 0 },
      children: [new TextRun({ text, bold: o.bold, allCaps: o.caps, size: o.size ? o.size * 2 : undefined })],
    })
  const k = M.logo ? Math.min(1, 140 / M.logo.h) : 1
  const logo = M.logo && imgRun(M.logo.src, M.logo.w * k, M.logo.h * k, 150)
  const people = (label: string, s: string, before: number): Paragraph[] =>
    lines(s).length ? [cp(label, { before }), ...lines(s).map((l) => cp(l, { bold: true }))] : []
  const coverH = convertMillimetersToTwip(ph) - tw(m.top) - tw(m.bottom) - 900 // sisa untuk paragraf penutup seksi
  const band = (frac: number, v: (typeof VerticalAlignTable)[keyof typeof VerticalAlignTable], kids: Paragraph[]) =>
    new TableRow({
      height: { value: Math.round(coverH * frac), rule: HeightRule.ATLEAST },
      children: [
        new TableCell({
          width: { size: contentTw, type: WidthType.DXA },
          verticalAlign: v,
          children: kids.length ? kids : [new Paragraph('')],
        }),
      ],
    })
  const cover: Block[] = [
    new Table({
      width: { size: contentTw, type: WidthType.DXA },
      columnWidths: [contentTw],
      borders: TableBorders.NONE,
      rows: [
        band(0.3, VerticalAlignTable.TOP, [
          cp(M.jenis, { bold: true, size: fmt.chapterSize, caps: true }),
          cp(M.judul, { bold: true, size: fmt.chapterSize, caps: true, before: 240 }),
          ...(M.tujuan ? [cp(M.tujuan, { before: 360 })] : []),
        ]),
        band(0.22, VerticalAlignTable.CENTER, logo ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [logo] })] : []),
        band(0.28, VerticalAlignTable.CENTER, [
          ...people(M.labelPenulis, M.penulis, 0),
          ...people(M.labelPembimbing, M.pembimbing, 360),
        ]),
        band(
          0.2,
          VerticalAlignTable.BOTTOM,
          [M.prodi, M.instansi, `${M.kota} ${M.tahun}`.trim()]
            .filter(Boolean)
            .map((t) => cp(t, { bold: true, caps: true, size: fmt.chapterSize })),
        ),
      ],
    }),
  ]

  // --- bagian awal
  const front: (Block | TableOfContents)[] = []
  // lembar pengesahan dan pernyataan keaslian dirakit dari data sampul, jadi pengguna tidak perlu mengetik ulang
  const sign = (label: string, name: string, before = 240) => [
    cp(label, { before }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1200, after: 0 }, children: [new TextRun({ text: name, bold: true, underline: {} })] }),
  ]
  const authors = lines(M.penulis)
  const place = `${M.kota}${M.kota ? ', ' : ''}${'.'.repeat(20)} ${M.tahun}`.trim()
  if (fmt.use.pengesahan) {
    front.push(
      h1('LEMBAR PENGESAHAN'),
      cp(M.judul, { bold: true, caps: true }),
      ...people(M.labelPenulis, M.penulis, 360),
      cp(place, { before: 480 }),
      cp('Disetujui oleh:', { before: 120 }),
      ...lines(M.pembimbing).flatMap((p, i) => sign(i ? '' : M.labelPembimbing.replace(/:$/, ''), p, i ? 360 : 240)),
    )
  }
  if (fmt.use.pernyataan && annual) {
    // rumusan surat pernyataan tanggung jawab yang lazim dipakai emiten (komponen ke-10 SEOJK 16/2021)
    front.push(
      h1('SURAT PERNYATAAN TANGGUNG JAWAB'),
      ...blocks(
        [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: `Kami yang bertanda tangan di bawah ini menyatakan bahwa semua informasi dalam ${M.judul || `Laporan Tahunan ${M.instansi}`} tahun ${M.tahun} telah dimuat secara lengkap dan kami bertanggung jawab penuh atas kebenaran isi laporan tahunan tersebut.`,
              },
            ],
          },
        ],
        c,
      ),
      cp('Demikian pernyataan ini dibuat dengan sebenarnya.', { before: 120 }),
      cp(place, { before: 360 }),
      ...lines(M.pembimbing).flatMap((p) => sign('', p, 240)),
    )
  } else if (fmt.use.pernyataan) {
    const body = (text: string) => blocks([{ type: 'paragraph', content: [{ type: 'text', text }] }], c)
    const right = (text: string, o: { bold?: boolean; before?: number } = {}) =>
      new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: o.before ?? 0, after: 0 }, children: [new TextRun({ text, bold: o.bold })] })
    front.push(
      h1('PERNYATAAN KEASLIAN'),
      ...body('Saya yang bertanda tangan di bawah ini:'),
      cp(`Nama: ${authors[0] ?? ''}`, { before: 120 }),
      ...(M.prodi ? [cp(`Program Studi: ${M.prodi}`)] : []),
      ...body(
        `Dengan ini menyatakan bahwa ${M.jenis.toLowerCase() || 'karya tulis'} yang berjudul “${M.judul}” adalah hasil karya saya sendiri dan bukan plagiat. Semua sumber yang dikutip maupun dirujuk telah saya nyatakan dengan benar. Apabila di kemudian hari pernyataan ini terbukti tidak benar, saya bersedia menerima sanksi sesuai ketentuan yang berlaku.`,
      ),
      right(place, { before: 360 }),
      right('Yang menyatakan,'),
      right(authors[0] ?? '', { bold: true, before: 1200 }),
    )
  }
  if (fmt.use.kataPengantar) front.push(h1('KATA PENGANTAR'), ...blocks(doc.kataPengantar?.content, c))
  // abstrak berspasi tunggal di hampir semua pedoman kampus
  if (fmt.use.abstrak) front.push(h1('ABSTRAK'), ...blocks(doc.abstrak?.content, { ...c, fmt: { ...fmt, spacing: 1 } }))
  if (fmt.use.daftarIsi) {
    front.push(plainTitle('DAFTAR ISI'))
    // field asli Word: terisi saat di-update di Word, dan oleh server untuk preview/PDF
    front.push(new TableOfContents('', { hyperlink: true, headingStyleRange: '1-3' }))
  }
  const listOf = (kind: Kind, title: string): Block[] => {
    const items = cap.list.filter((x) => x.kind === kind)
    if (!items.length) return []
    return [
      plainTitle(title),
      ...items.map(
        (x) =>
          new Paragraph({
            tabStops: [{ type: TabStopType.RIGHT, position: contentTw, leader: LeaderType.DOT }],
            indent: { left: tw(2.4), hanging: tw(2.4) },
            spacing: { line: 240, lineRule: LineRuleType.AUTO, after: 120 },
            children: [
              new TextRun({ children: [x.label, new Tab(), x.text, new Tab()] }),
              new PageReference(x.bm, { hyperlink: true }),
            ],
          }),
      ),
    ]
  }
  // `?? true`: format tersimpan dari versi lama belum punya dua opsi ini
  if (fmt.use.daftarTabel ?? true) front.push(...listOf('Tabel', 'DAFTAR TABEL'))
  if (fmt.use.daftarGambar ?? true) front.push(...listOf('Gambar', 'DAFTAR GAMBAR'))
  if (fmt.use.singkatan) front.push(plainTitle('DAFTAR SINGKATAN'), ...blocks(doc.singkatan?.content, { ...c, fmt: { ...fmt, spacing: 1, indent: 0 } }))

  const lvl = (format: (typeof LevelFormat)[keyof typeof LevelFormat], text: string, i: number) => ({
    level: i,
    format,
    text,
    alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 720 + 360 * i, hanging: 360 } } },
  })
  const black = '000000'
  const sections = [
    ...(fmt.use.cover ? [{ properties: { page: page() }, children: cover }] : []),
    ...(front.length ? [{ properties: { page: page(NumberFormat.LOWER_ROMAN) }, ...(mixed ? bottom() : hf()), children: front }] : []),
    ...(mixed
      ? groups
          .filter((g) => g.length)
          .map((g, i) => ({
            properties: { titlePage: true, page: i === 0 ? page(NumberFormat.DECIMAL) : { ...page(), pageNumbers: { formatType: NumberFormat.DECIMAL } } },
            ...chapterHf(),
            children: g,
          }))
      : [{ properties: { page: page(NumberFormat.DECIMAL) }, ...hf(), children: groups.flat() }]),
  ]

  return new Document({
    footnotes: Object.fromEntries(notes.list.map((n, i) => [i + 1, n])),
    creator: lines(M.penulis)[0] ?? '',
    title: M.judul,
    features: { updateFields: true },
    styles: {
      default: {
        document: { run: { font, size: fmt.size * 2 } },
        heading1: {
          run: { font, size: fmt.chapterSize * 2, bold: true, color: black, allCaps: true },
          paragraph: {
            alignment: AlignmentType.CENTER,
            outlineLevel: 0, // tanpa ini LibreOffice tidak menganggapnya judul saat memperbarui daftar isi
            keepNext: true,
            spacing: { before: 0, after: 240, line: 240, lineRule: LineRuleType.AUTO },
          },
        },
        heading2: {
          run: { font, size: fmt.subSize * 2, bold: true, color: black },
          paragraph: { outlineLevel: 1, keepNext: true, spacing: { before: 240, after: 120, line: 240, lineRule: LineRuleType.AUTO } },
        },
        heading3: {
          run: { font, size: fmt.subSize * 2, bold: true, italics: true, color: black },
          paragraph: { outlineLevel: 2, keepNext: true, spacing: { before: 200, after: 120, line: 240, lineRule: LineRuleType.AUTO } },
        },
      },
    },
    numbering: {
      config: [
        { reference: 'bullet', levels: [lvl(LevelFormat.BULLET, '•', 0), lvl(LevelFormat.BULLET, '◦', 1), lvl(LevelFormat.BULLET, '▪', 2)] },
        { reference: 'num', levels: [lvl(LevelFormat.DECIMAL, '%1.', 0), lvl(LevelFormat.LOWER_LETTER, '%2.', 1), lvl(LevelFormat.LOWER_ROMAN, '%3.', 2)] },
      ],
    },
    sections,
  })
}

export const buildDocx = (doc: Doc, fmt: Fmt) => Packer.toBlob(make(doc, fmt))
