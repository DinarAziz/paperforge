import { Node as TNode } from '@tiptap/react'

// Catatan kaki: titik di teks, isinya disimpan sebagai atribut. Nomor dihitung saat dokumen dibuat (dan lewat CSS di editor).
export const Footnote = TNode.create({
  name: 'footnote',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes() {
    return {
      text: {
        default: '',
        parseHTML: (el: HTMLElement) => el.getAttribute('data-text') ?? '',
        renderHTML: (a: Record<string, string>) => ({ 'data-text': a.text, title: a.text }),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'sup[data-footnote]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['sup', { ...HTMLAttributes, 'data-footnote': '' }]
  },
})
