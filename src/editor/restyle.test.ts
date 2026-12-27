import { expect, test } from 'vitest'
import { inLoop, restyled } from './loop'
import type { Stroke } from '../lib/types'
const s = (id: string, x: number): Stroke => ({ t: 'stroke', id, pen: 'fountain', color: '#000', width: 2, pts: [x, 0, 0.5, x, 10, 0.5, x, 20, 0.5] }), ink = [s('a', 10), s('b', 30), s('c', 60)]
const r = { color: '#f00', useColor: false, width: 7, useWidth: false, scale: 0.6, useScale: false, by: 'arrow' as const }
test('a loop picks what is inside it', () => { expect(inLoop(ink, [[0, -5], [40, -5], [40, 25], [0, 25], [0, -3]]).map(i => i.id)).toEqual(['a', 'b']) })
test('nothing changes that is switched off', () => { expect(restyled(ink, new Set(['a']), r)).toEqual(ink); expect(restyled(ink, new Set(['a']), { ...r, useColor: true })[0]).toEqual({ ...ink[0], color: '#f00' }) })
test('size leaves the thickness alone', () => { const [a, b] = restyled(ink, new Set(['a']), { ...r, useScale: true }) as Stroke[]; expect(a.width).toBe(2); expect(a.pts[1]).toBeCloseTo(8); expect(a.pts[7]).toBe(20); expect(b).toBe(ink[1]) })
