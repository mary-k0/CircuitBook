import { describe, expect, it, vi } from 'vitest'
vi.hoisted(() => { const g = globalThis as any; g.addEventListener ??= () => {}; g.document ??= { hidden: false, addEventListener() {}, createElement: () => ({ getContext: () => null, style: {} }), documentElement: { style: {} } }; g.window ??= g; g.matchMedia ??= () => ({ matches: false, addEventListener() {} }) })
vi.mock('idb', () => ({ openDB: () => Promise.resolve({}) }))
import { crossedOut, isScribble } from './editor/scribble'
import { suggestFolders } from './lib/suggest'
import { allTopics, topicMap } from './lib/related'
import { spotAt } from './editor/Bar'
import { step125 } from './circuit/Lab'
import { circuitSVG } from './circuit/svg'
import { newComp } from './circuit/parts'
const nb = (id: string, title: string, o: object = {}) => ({ id, title, tags: [], folderId: null, pages: [id + '1'], notes: {}, ...o }) as any
const f = (id: string, name: string, icon = 'none') => ({ id, name, icon, color: '#000', parentId: null, created: 0 }) as any
describe('folder suggestions', () => {
  it('matches the folder name, then what is inside it', () => {
    const F = [f('a', 'Cooking'), f('b', 'Circuits'), f('c', 'School')], N = [nb('1', 'Physics formulas', { folderId: 'c' })]
    expect(suggestFolders('Circuit analysis', [], F, N).map(x => x.id)).toEqual(['b']); expect(suggestFolders('Physics homework', [], F, N).map(x => x.id)).toEqual(['c']); expect(suggestFolders('Untitled notebook', [], F, N)).toEqual([])
  })
})
describe('topic map', () => {
  it('puts a topic in the middle and only related ones around it', () => {
    const N = [nb('1', 'Lab', { tags: ['circuits', 'filters'] }), nb('2', 'Sheet', { tags: ['circuits', 'magnets'] }), nb('3', 'Bread', { tags: ['baking'] })], m = topicMap(allTopics(N, []), N)!
    expect(m.mid.label).toBe('circuits'); expect(m.around.map(t => t.label).sort()).toEqual(['filters', 'magnets'])
  })
  it('uses headings and survives one lonely notebook', () => { const N = [nb('1', 'Lab', { notes: { '11': '# Ohm law\nx' } })]; expect(topicMap(allTopics(N, []), N)!.mid.label).toBe('Ohm law'); const E = [nb('1', 'Lab')]; expect(topicMap(allTopics(E, []), E)!.mid.label).toBe('Lab'); expect(topicMap([], [])).toBeNull() })
})
describe('scribble', () => {
  const zig = Array.from({ length: 80 }, (_, i) => [(i % 16 < 8 ? i % 8 : 8 - i % 8) * 12, i * 0.3, 0.5]).flat() as any
  it('tells a scribble from writing', () => { expect(isScribble(zig)).toBe(true); expect(isScribble(Array.from({ length: 40 }, (_, i) => [i * 5, Math.sin(i / 6) * 10, 0.5]).flat() as any)).toBe(false); expect(isScribble(Array.from({ length: 60 }, (_, i) => [Math.cos(i / 9.5) * 40, Math.sin(i / 9.5) * 40, 0.5]).flat() as any)).toBe(false) })
  it('takes only what it covers', () => { const s = (id: string, y: number) => ({ t: 'stroke', id, pen: 'ball', color: '#000', size: 2, pts: [10, y, 0.5, 45, y, 0.5, 80, y, 0.5] }) as any; const r = crossedOut(zig, [s('a', 12), s('b', 300)]); expect(JSON.stringify([...r as any].map((x: any) => x.id ?? x))).toBe('["a"]') })
})
describe('simulator helpers', () => {
  it('steps scales 1-2-5', () => { expect([step125(1, 1), step125(2, 1), step125(5, 1), step125(1, -1), step125(0.002, -1)]).toEqual([2, 5, 10, 0.5, 0.001]) })
  it('snaps near edges and floats in the middle', () => { const b = { left: 0, top: 0, right: 1000, bottom: 700 }; expect([spotAt(500, 20, b), spotAt(20, 300, b), spotAt(980, 300, b), spotAt(500, 690, b), spotAt(500, 350, b)]).toEqual(['top', 'left', 'right', 'bottom', 'float']) })
  it('draws a circuit as SVG', () => { const r = circuitSVG([newComp('a', 'resistor', 0, 0), newComp('b', 'battery', 0, 80)])!; expect(r.svg).toMatch(/^<svg xmlns/); expect(r.svg).toContain('1 kΩ'); expect(r.w).toBeGreaterThan(80); expect(circuitSVG([])).toBeNull() })
})
