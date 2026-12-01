import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { useT } from '../i18n'
import { readImage } from '../image'
import { useStore } from '../store'
import type { Meta } from '../types'
import { Field, Group } from './kit'

type Key = Exclude<keyof Meta, 'logo'>

export function MetaForm() {
  const m = useStore((s) => s.doc.meta)
  const set = useStore((s) => s.meta)
  const pick = useRef<HTMLInputElement>(null)
  const t = useT().meta

  const text = (k: Key, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input className="input" value={m[k]} onChange={(e) => set({ [k]: e.target.value })} />
    </Field>
  )
  const area = (k: Key, label: string, rows: number, hint?: string, placeholder?: string) => (
    <Field label={label} hint={hint}>
      <textarea className="input" rows={rows} placeholder={placeholder} value={m[k]} onChange={(e) => set({ [k]: e.target.value })} />
    </Field>
  )

  return (
    <div className="grid gap-6">
      <Group title={t.titleGroup}>
        <div className="grid gap-4">
          {text('jenis', t.jenis, t.jenisHint)}
          {area('judul', t.judul, 2)}
          {area('tujuan', t.tujuan, 2, undefined, t.tujuanHold)}
        </div>
      </Group>

      <Group title={t.logo}>
        <div className="flex items-center gap-4">
          <div className="grid size-20 flex-none place-items-center overflow-hidden rounded-lg border border-line-strong bg-paper">
            {m.logo ? <img src={m.logo.src} alt={t.logoAlt} className="max-h-full max-w-full object-contain p-1.5" /> : <ImagePlus size={22} className="text-ink-3" aria-hidden />}
          </div>
          <div className="grid gap-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn" onClick={() => pick.current?.click()}>
                <ImagePlus size={16} aria-hidden />
                {m.logo ? t.changeLogo : t.pickLogo}
              </button>
              {m.logo && (
                <button type="button" className="btn btn-danger" onClick={() => set({ logo: null })}>
                  <Trash2 size={16} aria-hidden />
                  {t.remove}
                </button>
              )}
            </div>
            <p className="hint !mt-0">{t.logoHint}</p>
          </div>
          <input
            ref={pick}
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) set({ logo: await readImage(f, 600) })
            }}
          />
        </div>
      </Group>

      <Group title={t.people}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('labelPenulis', t.labelPenulis)}
          {text('labelPembimbing', t.labelPembimbing)}
          {area('penulis', t.penulis, 4, t.penulisHint)}
          {area('pembimbing', t.pembimbing, 4, t.pembimbingHint)}
        </div>
      </Group>

      <Group title={t.institution}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('prodi', t.prodi)}
          {text('instansi', t.instansi)}
          {text('kota', t.kota)}
          {text('tahun', t.tahun)}
        </div>
      </Group>
    </div>
  )
}
