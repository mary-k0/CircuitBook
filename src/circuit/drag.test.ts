import { describe, expect, it } from 'vitest'
import { DEFS, dragComp, pinPos } from './parts'
import { EXAMPLES } from './examples'
import { Sim, timing } from './solver'
import type { Comp, Wire } from '../lib/types'
const near = (a: number[], b: number[]) => { expect(a[0]).toBeCloseTo(b[0], 4); expect(a[1]).toBeCloseTo(b[1], 4) }
describe('drawing parts by dragging', () => {
  it('puts two-pin parts exactly between the ends, in every direction', () => { for (const [x, y] of [[120, 0], [-120, 0], [0, 130], [0, -130]]) { const c = dragComp('a', 'resistor', [50, 50], [50 + x, 50 + y]); near(pinPos(c, 0), [50, 50]); near(pinPos(c, 1), [50 + x, 50 + y]) } })
  it('keeps every pin on the grid', () => { for (const d of DEFS) for (const b of [[70, 5], [-90, 0], [10, 150], [0, -110]]) { const c = dragComp('a', d.type, [20, 30], [20 + b[0], 30 + b[1]]); d.pins.forEach((_, i) => pinPos(c, i).forEach(v => expect(Math.abs(v / 10 - Math.round(v / 10))).toBeLessThan(1e-4))) } })
  it('starts one-pin parts and gates on the pin they were pulled from', () => { for (const t of ['ground', 'input', 'output', 'clock', 'and']) for (const b of [[0, 60], [60, 0], [-60, 0], [0, -60]]) near(pinPos(dragComp('a', t, [0, 0], b as [number, number], true), 0), [0, 0]) })
})
const sim = (name: string) => { const its = EXAMPLES.find(e => e.name === name)!.make(), cs = its.filter((i): i is Comp => i.t === 'comp'), s = new Sim(cs, its.filter((i): i is Wire => i.t === 'wire')), of = (t: string) => cs.filter(c => c.type === t); return { s, of, cs } }
describe('example circuits', () => {
  it('are each one connected circuit', () => { for (const e of EXAMPLES) { const { s, cs } = sim(e.name); expect(new Set(cs.map(c => s.group.get(c.id))).size, e.name).toBe(1) } })
  it('LED lights, divider divides', () => { let q = sim('LED with resistor'); for (let i = 0; i < 5; i++) q.s.step(0.01); expect(q.s.i(q.of('led')[0].id)).toBeGreaterThan(0.01); q = sim('Voltage divider'); for (let i = 0; i < 3; i++) q.s.step(0.01); expect(q.s.v(q.of('voltmeter')[0].id)).toBeCloseTo(8, 2) })
  it('rectifier output stays positive', () => { const q = sim('Half-wave rectifier'), { dt } = timing(q.cs); let lo = 99; for (let i = 0; i < 12000; i++) { q.s.step(dt); if (q.s.t > 0.06) lo = Math.min(lo, q.s.v(q.of('resistor')[0].id)) } expect(q.s.t).toBeGreaterThan(0.06); expect(lo).toBeGreaterThan(5) })
  it('half adder adds', () => { for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const q = sim('Half adder'); q.of('input')[0].p.on = a; q.of('input')[1].p.on = b; for (let i = 0; i < 8; i++) q.s.step(0.01); expect(q.of('output').map(o => +q.s.isHigh(o.id))).toEqual([a ^ b, a & b]) } })
})
