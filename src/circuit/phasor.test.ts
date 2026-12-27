import { expect, test } from 'vitest'
import type { Comp } from '../lib/types'
import { EXAMPLES } from './examples'
import { add, deg, locus, mag, netPhasors, phasorSVG, readNet, sub, varies, viewFor } from './phasor'
const net = (n: string) => readNet(EXAMPLES.find(e => e.name === n)!.make())!
test('series part voltages add up to the source, whichever way round they are drawn', () => {
  const items = EXAMPLES.find(e => e.name === 'Series RLC')!.make(), n = readNet(items)!; expect(n.kind).toBe('series'); expect(mag(sub(n.parts.map(p => p.v).reduce(add), n.vs))).toBeLessThan(0.01)
  const r = n.parts.find(p => p.type === 'R')!, l = n.parts.find(p => p.type === 'L')!, c = n.parts.find(p => p.type === 'C')!; expect(deg(r.v) - deg(n.is)).toBeCloseTo(0, 1); expect(deg(l.v) - deg(n.is)).toBeCloseTo(90, 0); expect(deg(c.v) - deg(n.is)).toBeCloseTo(-90, 0)
})
test('parallel branch currents add up to the source current', () => { const n = net('Parallel RLC'); expect(n.kind).toBe('parallel'); expect(mag(sub(n.parts.map(p => p.i).reduce(add), n.is)) / mag(n.is)).toBeLessThan(0.01) })
test('three-phase voltages sit 120° apart', () => { const n = net('Y source, Y load with neutral'); expect(n.kind).toBe('three'); expect(deg(n.three!.v[1])).toBeCloseTo(-120, 1); expect(deg(n.three!.v[2])).toBeCloseTo(120, 1) })
test('the current locus of a series RL circuit with R varying is a half circle of diameter V / X', () => {
  const n = net('Series RL'), v = varies(n), l = locus(n, v[0], 'I'), X = 2 * Math.PI * 50 * 0.127; expect(l.circle!.r * 2).toBeCloseTo(mag(n.vs) / X, 3); expect(l.circle!.c[0]).toBeCloseTo(0, 3); expect(mag(l.inf)).toBeLessThan(1e-3)
  expect(locus(n, v[1], 'I').circle!.r * 2).toBeCloseTo(mag(n.vs) / 30, 3); expect(locus(n, v[0], 'Z').line).toBe(true)
})
test('every example with an AC source draws without broken numbers', () => { for (const e of EXAMPLES) { const it = e.make(); if (!it.some(i => i.t === 'comp' && ['ac', 'three', 'delta'].includes((i as Comp).type))) continue; const n = readNet(it); if (!n) continue; const p = netPhasors(n); expect(phasorSVG(p, viewFor(p))).not.toMatch(/NaN|Infinity/) } })
