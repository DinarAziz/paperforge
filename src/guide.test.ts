import { expect, it } from 'vitest'
import { fillGuides, guidesLeft } from './guide'
import { newDoc } from './presets'

it('puts hints under empty sub-headings only', () => {
  const ch = newDoc('Makalah').chapters[0]
  const r = fillGuides(ch.body, ch.title)
  expect(guidesLeft(r)).toBe(3)
  expect(JSON.stringify(r)).toContain('kondisi nyata')
  expect(guidesLeft(fillGuides(r, ch.title))).toBe(3) // running twice adds nothing
  expect(guidesLeft(fillGuides(null, 'PEMBAHASAN'))).toBe(1)
})
