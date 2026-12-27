import { expect, test } from 'vitest'
import type { Comp, Wire } from '../lib/types'
import { EXAMPLES } from './examples'
import { Sim, timing } from './solver'
const load = (n: string) => { const it = EXAMPLES.find(e => e.name === n)!.make(), cs = it.filter((i): i is Comp => i.t === 'comp'); return { cs, sim: new Sim(cs, it.filter((i): i is Wire => i.t === 'wire')) } }
const mag = (z: [number, number]) => Math.hypot(...z), deg = (z: [number, number]) => Math.atan2(z[1], z[0]) * 180 / Math.PI
test('a balanced star load carries equal currents 120° apart', () => {
  const { cs, sim } = load('Y source, Y load'), s = cs.find(c => c.type === 'three')!, a = sim.ac(50)
  for (const k of [0, 1, 2]) { expect(mag(a.i(s.id, k))).toBeCloseTo(6.5, 2); expect(((deg(a.i(s.id, k)) + 120 * k) % 360 + 540) % 360 - 180).toBeCloseTo(0, 1) }
})
test('an uneven load returns its difference through the neutral, in time and in steady state', () => {
  const { cs, sim } = load('Y source, Y load with neutral'), s = cs.find(c => c.type === 'three')!, am = cs.find(c => c.type === 'ammeter')!, a = sim.ac(50)
  expect(mag(a.i(s.id, 0))).toBeCloseTo(13, 1); expect(mag(a.i(s.id, 1))).toBeCloseTo(6.5, 1); expect(mag(a.i(s.id, 2))).toBeCloseTo(3.25, 1)
  const want = Math.sqrt(13 ** 2 + 6.5 ** 2 + 3.25 ** 2 - 13 * 6.5 - 6.5 * 3.25 - 13 * 3.25); expect(mag(a.i(am.id))).toBeCloseTo(want, 1)
  const { dt } = timing(cs); let mx = 0; for (let t = 0; t < 0.04; t += dt) { sim.step(dt); mx = Math.max(mx, Math.abs(sim.i(am.id))) } expect(Math.abs(mx - want)).toBeLessThan(0.05)
})
test('a delta load sees the line voltage', () => { const { cs, sim } = load('Y source, delta load'), a = sim.ac(50); for (const r of cs.filter(c => c.type === 'resistor')) expect(mag(a.v(r.id))).toBeCloseTo(325 * Math.sqrt(3), 0) })
test('steady state matches Ohm for a series RLC', () => { const { cs, sim } = load('Series RLC'), a = sim.ac(50), w = 100 * Math.PI, X = w * 0.2 - 1 / (w * 1.5e-4), src = cs.find(c => c.type === 'ac')!; expect(mag(a.i(src.id))).toBeCloseTo(10 / Math.hypot(30, X), 3); expect(deg(a.i(src.id))).toBeCloseTo(-Math.atan2(X, 30) * 180 / Math.PI, 1) })

test('a delta source drives a star load with currents √3 smaller than its line voltage suggests', () => {
  const { cs, sim } = load('Delta source, Y load'), s = cs.find(c => c.type === 'delta')!, a = sim.ac(50)
  for (const k of [0, 1, 2]) { expect(mag(a.v(s.id, k))).toBeCloseTo(563, 0); expect(mag(a.i(s.id, k))).toBeCloseTo(563 / Math.sqrt(3) / 50, 2) }
  for (const r of cs.filter(c => c.type === 'resistor')) expect(mag(a.v(r.id))).toBeCloseTo(563 / Math.sqrt(3), 0)
  const { dt } = timing(cs); let mx = 0, sum = 0; for (let t = 0; t < 0.04; t += dt) { sim.step(dt); mx = Math.max(mx, Math.abs(sim.i(s.id, 1))); sum = Math.max(sum, Math.abs(sim.i(s.id, 0) + sim.i(s.id, 1) + sim.i(s.id, 2))) } expect(mx).toBeCloseTo(563 / Math.sqrt(3) / 50, 1); expect(sum).toBeLessThan(1e-6)
})
test('a delta source and delta load share the line voltage, and stay finite with an earth on one line', () => {
  const { cs, sim } = load('Delta source, delta load'), s = cs.find(c => c.type === 'delta')!, a = sim.ac(50); for (const r of cs.filter(c => c.type === 'resistor')) expect(mag(a.v(r.id))).toBeCloseTo(563, 0); expect(mag(a.i(s.id, 0))).toBeCloseTo(563 / 150 * Math.sqrt(3), 1)
  const g = { ...cs[0], id: 'g', type: 'ground', x: -120, y: 20, rot: 0, p: {}, len: undefined } as Comp, it = EXAMPLES.find(e => e.name === 'Delta source, delta load')!.make(), c2 = [...it.filter((i): i is Comp => i.t === 'comp'), g], s2 = new Sim(c2, it.filter((i): i is Wire => i.t === 'wire')); for (let k = 0; k < 50; k++) s2.step(1e-4); expect(Math.abs(s2.i(c2.find(c => c.type === 'delta')!.id))).toBeLessThan(10)
})
