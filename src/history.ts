// Version history: a copy of the document every ten minutes of work, kept on this device (last 30).
import { del, get, set } from 'idb-keyval'
import { docStats } from './stats'
import type { Doc } from './types'

export type Snap = { t: number; doc: Doc; words: number }
const key = (id: string) => `pf-snap:${id}`
const GAP = 10 * 60 * 1000

export const snaps = async (id: string): Promise<Snap[]> => (await get<Snap[]>(key(id))) ?? []
export const dropSnaps = (id: string) => del(key(id))

export async function snapshot(id: string, doc: Doc, force = false) {
  const list = await snaps(id)
  const last = list[0]
  if (last && !force && Date.now() - last.t < GAP) return
  if (last && JSON.stringify(last.doc) === JSON.stringify(doc)) return
  await set(key(id), [{ t: Date.now(), doc, words: docStats(doc).total }, ...list].slice(0, 30))
}
