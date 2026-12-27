import { describe, expect, it } from 'vitest'
import { newComp, pinPos } from './parts'
import { Sim } from './solver'
import type { Comp, Wire } from '../lib/types'
let n = 0
const w = (a: Comp, i: number, b: Comp, j: number): Wire => { const p = pinPos(a, i), q = pinPos(b, j); return { t: 'wire', id: 'w' + n++, a: { x: p[0], y: p[1], c: a.id, pin: i }, b: { x: q[0], y: q[1], c: b.id, pin: j } } }
const c = (type: string, x: number, y: number, p = {}) => { const k = newComp('c' + n++, type, x, y); Object.assign(k.p, p); return k }
const run = (s: Sim, dt: number, steps: number, f?: () => void) => { for (let i = 0; i < steps; i++) { s.step(dt); f?.() } }
describe('solver', () => {
  it('divides voltage', () => {
    const b = c('battery', 0, 0, { v: 9 }), r1 = c('resistor', 0, 200, { r: 1000 }), r2 = c('resistor', 200, 200, { r: 2000 })
    const s = new Sim([b, r1, r2], [w(b, 0, r1, 0), w(r1, 1, r2, 0), w(r2, 1, b, 1)]); run(s, 0.01, 3)
    expect(s.v(r2.id)).toBeCloseTo(6, 3); expect(s.i(b.id)).toBeCloseTo(0.003, 6); expect(Math.abs(s.segs[0].i)).toBeCloseTo(0.003, 5)
  })
  it('charges a capacitor to 63.2% after one time constant', () => {
    const b = c('dc', 0, 0, { v: 10 }), r = c('resistor', 0, 200, { r: 1000 }), k = c('capacitor', 200, 200, { c: 1e-4 })
    const s = new Sim([b, r, k], [w(b, 0, r, 0), w(r, 1, k, 0), w(k, 1, b, 1)]); run(s, 0.0005, 200)
    expect(s.v(k.id)).toBeGreaterThan(6.28); expect(s.v(k.id)).toBeLessThan(6.36)
  })
  it('gives the right RL impedance on AC', () => {
    const f = 50, a = c('ac', 0, 0, { v: 10, f }), r = c('resistor', 0, 200, { r: 100 }), l = c('inductor', 200, 200, { l: 0.5 })
    const s = new Sim([a, r, l], [w(a, 0, r, 0), w(r, 1, l, 0), w(l, 1, a, 1)]); const dt = 1 / (f * 200); run(s, dt, 2000)
    let q = 0; run(s, dt, 200, () => { q += s.i(r.id) ** 2 })
    expect(Math.sqrt(q / 200)).toBeCloseTo(10 / Math.SQRT2 / Math.hypot(100, 2 * Math.PI * f * 0.5), 4)
  })
  it('drops about 0.7 V across a diode and blocks in reverse', () => {
    const b = c('battery', 0, 0, { v: 5 }), r = c('resistor', 0, 200, { r: 430 }), d = c('diode', 200, 200)
    const s = new Sim([b, r, d], [w(b, 0, r, 0), w(r, 1, d, 0), w(d, 1, b, 1)]); run(s, 0.01, 5)
    expect(s.v(d.id)).toBeGreaterThan(0.6); expect(s.v(d.id)).toBeLessThan(0.8); expect(s.i(d.id)).toBeCloseTo(s.i(r.id), 5)
    const z = new Sim([b, r, d], [w(b, 0, r, 0), w(r, 1, d, 1), w(d, 0, b, 1)]); run(z, 0.01, 5); expect(Math.abs(z.i(r.id))).toBeLessThan(1e-6)
  })
  it('evaluates every gate', () => {
    const t: Record<string, number[]> = { and: [0, 0, 0, 1], or: [0, 1, 1, 1], nand: [1, 1, 1, 0], nor: [1, 0, 0, 0], xor: [0, 1, 1, 0], xnor: [1, 0, 0, 1] }
    for (const [g, tt] of Object.entries(t)) tt.forEach((want, k) => {
      const a = c('input', 0, 0, { on: k >> 1 }), b = c('input', 0, 100, { on: k & 1 }), q = c(g, 200, 50), o = c('output', 400, 50)
      const s = new Sim([a, b, q, o], [w(a, 0, q, 0), w(b, 0, q, 1), w(q, 2, o, 0)]); run(s, 0.01, 6); expect(+s.isHigh(o.id), g + k).toBe(want)
    })
  })
  it('splits current where a wire meets the middle of another wire', () => {
    const b = c('battery', 0, 0, { v: 6 }), r1 = c('resistor', 0, 200, { r: 100 }), r2 = c('resistor', 0, 400, { r: 200 })
    const top = w(b, 0, r1, 0), ret = w(r1, 1, b, 1), p = pinPos(r2, 0), q = pinPos(r2, 1)
    // these wires end on the vertical runs of the first two wires, not on a pin
    const s = new Sim([b, r1, r2], [top, ret, w(r2, 0, r1, 0), w(r2, 1, r1, 1)]); void p; void q; run(s, 0.01, 3)
    expect(s.i(b.id)).toBeCloseTo(0.09, 4); expect(s.i(r2.id)).toBeCloseTo(0.03, 4)
  })
  it('joins a loose wire end to the wire it lands on', () => {
    const b = c('battery', 0, 0, { v: 6 }), r1 = c('resistor', 0, 200, { r: 100 }), r2 = c('resistor', -300, 100, { r: 200 })
    const top = w(b, 0, r1, 0), ret = w(r1, 1, b, 1)
    const s0 = new Sim([b, r1], [top, ret]); const mid = s0.segs[0].pts[Math.floor(s0.segs[0].pts.length / 2)]
    const tap: Wire = { t: 'wire', id: 'tap', a: { x: -260, y: 100, c: r2.id, pin: 1 }, b: { x: mid[0], y: mid[1] } }
    const s = new Sim([b, r1, r2], [top, ret, tap, w(r2, 0, b, 1)]); run(s, 0.01, 3); expect(s.i(r2.id)).not.toBe(0); expect(Math.abs(s.i(r2.id))).toBeCloseTo(0.03, 4)
  })
  it('survives a short circuit and says so', () => {
    const b = c('battery', 0, 0), s1 = c('switch', 0, 200); const s = new Sim([b, s1], [w(b, 0, s1, 0), w(s1, 1, b, 1)]); run(s, 0.01, 2); expect(s.warn).toContain('Short')
  })
})
