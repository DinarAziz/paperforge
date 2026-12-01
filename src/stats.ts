import type { JSONContent } from '@tiptap/react'
import type { Doc, Rich } from './types'

const text = (n?: JSONContent | null): string => (n?.text ?? '') + (n?.content ?? []).map((c) => ' ' + text(c)).join('')
export const words = (r: Rich | string): number => (typeof r === 'string' ? r : text(r)).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length

export function docStats(doc: Doc) {
  const chapters = doc.chapters.map((c) => words(c.body))
  const body = chapters.reduce((a, b) => a + b, 0)
  const total = body + words(doc.kataPengantar) + words(doc.abstrak) + words(doc.lampiran)
  return { chapters, body, total, minutes: Math.max(1, Math.round(total / 200)) }
}
