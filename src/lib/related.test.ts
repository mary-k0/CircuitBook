import { describe, expect, it } from 'vitest'
import { libraryMap, noteMap, words } from './related'
import type { Notebook } from './types'
const nb = (id: string, title: string, o: Partial<Notebook> = {}) => ({ id, title, tags: [], folderId: null, pages: [id + '1'], ...o }) as unknown as Notebook
const a = nb('a', 'Capacitors', { tags: ['physics'], notes: { a1: '# Charge\nSee [[Filters]] and [[Nowhere]]. Impedance matters.' } }), b = nb('b', 'Filters', { notes: { b1: 'The impedance of a capacitor' } }), c = nb('c', 'Optics', { tags: ['physics'] }), d = nb('d', 'Recipes')
describe('mind maps', () => {
  it('folds plurals and skips filler words', () => { expect([...words('Capacitors with these notes, capacitor')]).toEqual(['capacitor']) })
  it('puts related notebooks around a note', () => {
    const m = noteMap(a, [a, b, c, d], []), get = (k: string) => m.filter(x => x.kind === k).flatMap(x => x.leaves)
    expect(get('link').map(l => [l.nb, !!l.missing])).toEqual([['b', false], [undefined, true]]); expect(get('tag').map(l => l.nb)).toEqual(['c']); expect(get('page')[0].label).toBe('Charge'); expect(m.flatMap(x => x.leaves).some(l => l.nb === 'd')).toBe(false)
    expect(noteMap(b, [a, b, c, d], []).find(x => x.kind === 'back')!.leaves[0].nb).toBe('a')
  })
  it('finds shared topics and leaves nothing out of the library map', () => {
    const m = libraryMap([a, b, c, d], []); expect(m.filter(x => x.kind === 'topic').length).toBe(1); expect(new Set(m.flatMap(x => x.leaves.map(l => l.nb))).size).toBe(4)
  })
})
