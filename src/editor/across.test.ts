import { describe, expect, it } from 'vitest'
import { onPage } from './across'
import type { Stroke } from '../lib/types'
const line = (x0: number, x1: number, n: number): Stroke => ({ t: 'stroke', id: 'a', pen: 'fountain', color: '#000000', width: 3, pts: Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), 50, 0.5]).flat() })
describe('ink across two pages', () => {
  it('splits a line at the fold, with both halves reaching past it', () => {
    const k = line(100, 700, 61), a = onPage(k, [0, 0], 400, 600), b = onPage(k, [-400, 0], 400, 600)
    expect([a.length, b.length]).toEqual([1, 1]); expect(a[0][0]).toBe(100); expect(a[0].at(-3)).toBeGreaterThan(400); expect(a[0].at(-3)).toBeLessThan(470); expect(b[0][0]).toBeLessThan(0); expect(b[0].at(-3)).toBe(300)
  })
  it('leaves nothing on a page the line never reaches', () => { expect(onPage(line(100, 300, 40), [-400, 0], 400, 600)).toEqual([]) })
  it('keeps a straight two-point line whole on both pages', () => { const k = line(100, 700, 2); expect(onPage(k, [0, 0], 400, 600)[0].length).toBe(6); expect(onPage(k, [-400, 0], 400, 600)[0].length).toBe(6) })
  it('gives two pieces when a line leaves a page and comes back', () => { const k = line(100, 700, 61), back = line(700, 100, 61); expect(onPage({ ...k, pts: [...k.pts, ...back.pts] }, [0, 0], 400, 600).length).toBe(2) })
})
