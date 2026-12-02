import Image from '@tiptap/extension-image'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import { TableKit } from '@tiptap/extension-table'
import StarterKit from '@tiptap/starter-kit'
import { Caption } from './caption'
import { Footnote } from './footnote'

// Shared by the editor and the Word import, so imported content fits the editor's schema exactly.
export const EXT = [
  StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, code: false, horizontalRule: false, link: false }),
  Image,
  Subscript,
  Superscript,
  TableKit,
  Caption,
  Footnote,
]
