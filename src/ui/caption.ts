import { Node as TNode } from '@tiptap/react'

// Keterangan tabel/gambar. Nomor ("Tabel 2.1") dihitung saat dokumen dibuat, tidak disimpan.
export const Caption = TNode.create({
  name: 'caption',
  group: 'block',
  content: 'inline*',
  addAttributes() {
    return {
      kind: {
        default: 'Gambar',
        parseHTML: (el: HTMLElement) => el.getAttribute('data-kind') ?? 'Gambar',
        renderHTML: (a: Record<string, string>) => ({ 'data-kind': a.kind }),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'p[data-caption]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { ...HTMLAttributes, 'data-caption': '' }, 0]
  },
})
