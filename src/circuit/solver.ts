import type { Comp, Pt, Wire } from '../lib/types'
import { DEF, is3, pinPos, route } from './parts'
/*
 * Modified nodal analysis with trapezoidal integration. Wires are tiny resistors, so every wire
 * segment has its own real current, which the flow animation uses. Logic gates sit in the same
 * matrix: inputs load the net lightly, outputs drive 0 V or 5 V through 50 ohms.
 */
const RW = 1e-3, HIGH = 5, TH = 2.5, GATES = ['and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor']
export interface Seg { wire: string; pts: Pt[]; n1: number; n2: number; i: number }
interface St { v: number; i: number }
export class Sim {
  /** Which separate circuit each part belongs to. */
  group = new Map<string, number>()
  t = 0; N = 0; segs: Seg[] = []; warn = ''
  private pin = new Map<string, number[]>(); private x: Float64Array = new Float64Array(0); private vs = new Map<string, number>(); private M = 0
  private st = new Map<string, St>(); private lu: Float64Array | null = null; private perm: Int32Array | null = null; private luDt = 0
  private be = true; private gnd: number[] = []; /** Lines of a delta source with no ground of its own, held loosely around 0 V. */ private soft: number[] = []; private nonlin: boolean; private out = new Map<string, boolean>(); private vd = new Map<string, number>()
  constructor(public comps: Comp[], public wires: Wire[]) {
    this.nonlin = comps.some(c => c.type === 'diode' || c.type === 'led'); this.build()
  }
  private build() {
    const pts: { p: Pt; own: string }[] = [], par: number[] = []
    const find = (i: number): number => par[i] === i ? i : (par[i] = find(par[i]))
    const add = (p: Pt, own: string) => { pts.push({ p, own }); par.push(par.length); return pts.length - 1 }
    const near = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 7
    const pinIdx = new Map<string, number[]>(); const cm = new Map(this.comps.map(c => [c.id, c]))
    for (const c of this.comps) pinIdx.set(c.id, DEF[c.type].pins.map((_, i) => add(pinPos(c, i), c.id)))
    const rs = this.wires.map(w => { const r = route(w, cm); return { w, r, a: add(r[0], w.id), b: add(r[r.length - 1], w.id) } })
    for (let i = 0; i < pts.length; i++) for (let j = 0; j < i; j++) if (near(pts[i].p, pts[j].p)) par[find(i)] = find(j)
    // a point touching the middle of a wire becomes a junction there
    const raw: { wire: string; pts: Pt[]; a: number; b: number }[] = []
    for (const { w, r, a, b } of rs) {
      const len: number[] = [0]; for (let k = 1; k < r.length; k++) len.push(len[k - 1] + Math.hypot(r[k][0] - r[k - 1][0], r[k][1] - r[k - 1][1]))
      const L = len[len.length - 1], cuts: { s: number; i: number }[] = []
      pts.forEach((q, i) => {
        if (q.own === w.id || find(i) === find(a) || find(i) === find(b)) return
        for (let k = 1; k < r.length; k++) {
          const [x1, y1] = r[k - 1], [x2, y2] = r[k], d2 = (x2 - x1) ** 2 + (y2 - y1) ** 2; if (!d2) continue
          const u = Math.max(0, Math.min(1, ((q.p[0] - x1) * (x2 - x1) + (q.p[1] - y1) * (y2 - y1)) / d2))
          if (Math.hypot(q.p[0] - x1 - u * (x2 - x1), q.p[1] - y1 - u * (y2 - y1)) < 5) { const s = len[k - 1] + u * Math.sqrt(d2); if (s > 1 && s < L - 1 && !cuts.some(c => find(c.i) === find(i))) cuts.push({ s, i }); break }
        }
      })
      cuts.sort((p, q) => p.s - q.s)
      const at = (s: number): Pt => { let k = 1; while (k < len.length - 1 && len[k] < s) k++; const u = (s - len[k - 1]) / (len[k] - len[k - 1] || 1); return [r[k - 1][0] + u * (r[k][0] - r[k - 1][0]), r[k - 1][1] + u * (r[k][1] - r[k - 1][1])] }
      const stops = [{ s: 0, i: a }, ...cuts, { s: L, i: b }]
      for (let k = 1; k < stops.length; k++) raw.push({ wire: w.id, a: stops[k - 1].i, b: stops[k].i, pts: [at(stops[k - 1].s), ...r.filter((_, q) => len[q] > stops[k - 1].s + 0.01 && len[q] < stops[k].s - 0.01), at(stops[k].s)] })
    }
    const id = new Map<number, number>(); const node = (i: number) => { const f = find(i); if (!id.has(f)) id.set(f, id.size); return id.get(f)! }
    for (const c of this.comps) this.pin.set(c.id, pinIdx.get(c.id)!.map(node))
    this.segs = raw.map(s => ({ wire: s.wire, pts: s.pts, n1: node(s.a), n2: node(s.b), i: 0 }))
    this.N = id.size
    // every separate circuit needs a reference: its ground symbol, or the minus side of its first source
    const isl = Array.from({ length: this.N }, (_, i) => i); const fi = (i: number): number => isl[i] === i ? i : (isl[i] = fi(isl[i]))
    for (const s of this.segs) isl[fi(s.n1)] = fi(s.n2)
    for (const c of this.comps) { const p = this.pin.get(c.id)!; if (!this.logic(c)) for (let k = 1; k < p.length; k++) isl[fi(p[k])] = fi(p[0]) }
    const gp = isl.slice(); const gf = (i: number): number => gp[i] === i ? i : (gp[i] = gf(gp[i]))
    for (const c of this.comps) { const p = this.pin.get(c.id)!; for (let k = 1; k < p.length; k++) gp[gf(p[k])] = gf(p[0]) }
    for (const c of this.comps) this.group.set(c.id, gf(this.pin.get(c.id)![0])); for (const s of this.segs) this.group.set(s.wire, gf(s.n1))
    const has = new Set<number>()
    for (const c of this.comps) if (c.type === 'ground') { const n = this.pin.get(c.id)![0]; this.gnd.push(n); has.add(fi(n)) }
    for (const c of this.comps) if (['battery', 'dc', 'ac', 'three'].includes(c.type)) { const n = this.pin.get(c.id)![c.type === 'three' ? 3 : 1]; if (!has.has(fi(n))) { has.add(fi(n)); this.gnd.push(n) } }
    for (const c of this.comps) if (c.type === 'delta') { const p = this.pin.get(c.id)!; if (!has.has(fi(p[0]))) { has.add(fi(p[0])); this.soft.push(...p) } }
    let m = this.N; for (const c of this.comps) if (is3(c.type)) { this.vs.set(c.id, m); m += 3 } else if (['battery', 'dc', 'ac', 'ammeter'].includes(c.type)) this.vs.set(c.id, m++)
    this.M = m; this.x = new Float64Array(m)
    for (const c of this.comps) { if (c.type === 'capacitor' || c.type === 'inductor') this.st.set(c.id, { v: 0, i: 0 }); if (GATES.includes(c.type)) this.out.set(c.id, false) }
  }
  /** The two ends of one winding of a source. */
  private ends(c: Comp, q: number): [number, number] { const p = this.pin.get(c.id)!; return c.type === 'three' ? [p[q], p[3]] : c.type === 'delta' ? [p[q], p[(q + 1) % 3]] : [p[0], p[1]] }
  private logic(c: Comp) { return DEF[c.type].group === 'Logic' }
  /** Swap in edited values without losing charge or time. */
  update(comps: Comp[]) { this.comps = comps; this.lu = null; this.be = true }
  private high(c: Comp): boolean {
    if (c.type === 'input') return !!c.p.on
    if (c.type === 'clock') return (this.t * c.p.f) % 1 < 0.5
    return this.out.get(c.id) ?? false
  }
  private srcV(c: Comp, t: number) { return c.type === 'ammeter' ? 0 : c.type === 'ac' ? c.p.v * Math.sin(2 * Math.PI * c.p.f * t + (c.p.ph ?? 0) * Math.PI / 180) : c.p.v }
  step(dt: number) {
    const M = this.M; if (!M) return
    for (const c of this.comps) if (GATES.includes(c.type)) {
      const p = this.pin.get(c.id)!, a = this.x[p[0]] > TH, b = p.length > 2 && this.x[p[1]] > TH
      this.out.set(c.id, { and: a && b, or: a || b, not: !a, nand: !(a && b), nor: !(a || b), xor: a !== b, xnor: a === b }[c.type]!)
    }
    this.t += dt; const be = this.be
    const rhs = (z: Float64Array) => {
      for (const c of this.comps) {
        const p = this.pin.get(c.id)!, s = this.st.get(c.id)
        if (is3(c.type)) for (let k = 0; k < 3; k++) z[this.vs.get(c.id)! + k] = c.p.v * Math.sin(2 * Math.PI * (c.p.f * this.t - k / 3))
        else if (this.vs.has(c.id)) z[this.vs.get(c.id)!] = this.srcV(c, this.t)
        else if (c.type === 'capacitor') { const g = (be ? 1 : 2) * c.p.c / dt, ieq = g * s!.v + (be ? 0 : s!.i); z[p[0]] += ieq; z[p[1]] -= ieq }
        else if (c.type === 'inductor') { const g = dt / ((be ? 1 : 2) * c.p.l), ieq = s!.i + (be ? 0 : g * s!.v); z[p[0]] -= ieq; z[p[1]] += ieq }
        else if (this.logic(c) && c.type !== 'output') z[p[p.length - 1]] += this.high(c) ? HIGH / 50 : 0
      }
    }
    const mat = (): Float64Array => {
      const A = new Float64Array(M * M); const g2 = (a: number, b: number, g: number) => { A[a * M + a] += g; A[b * M + b] += g; A[a * M + b] -= g; A[b * M + a] -= g }
      for (let i = 0; i < this.N; i++) A[i * M + i] += 1e-12
      for (const n of this.gnd) A[n * M + n] += 1e6
      for (const n of this.soft) A[n * M + n] += 1e-6
      for (const s of this.segs) if (s.n1 !== s.n2) g2(s.n1, s.n2, 1 / RW)
      for (const c of this.comps) {
        const p = this.pin.get(c.id)!
        if (this.vs.has(c.id)) for (let q = 0; q < (is3(c.type) ? 3 : 1); q++) { const k = this.vs.get(c.id)! + q, [a, b] = this.ends(c, q); A[a * M + k] += 1; A[b * M + k] -= 1; A[k * M + a] += 1; A[k * M + b] -= 1; A[k * M + k] -= c.type === 'delta' ? 1e-3 : 1e-6 }
        else if (c.type === 'resistor' || c.type === 'lamp') g2(p[0], p[1], 1 / Math.max(1e-6, c.p.r))
        else if (c.type === 'switch') g2(p[0], p[1], c.p.on ? 1 / RW : 1e-12)
        else if (c.type === 'voltmeter') g2(p[0], p[1], 1e-7)
        else if (c.type === 'capacitor') g2(p[0], p[1], (be ? 1 : 2) * c.p.c / dt)
        else if (c.type === 'inductor') g2(p[0], p[1], dt / ((be ? 1 : 2) * c.p.l))
        else if (this.logic(c)) { const o = c.type === 'output' ? -1 : p.length - 1; p.forEach((n, i) => { A[n * M + n] += i === o ? 1 / 50 : 1e-6 }) }
      }
      return A
    }
    if (!this.nonlin) {
      if (!this.lu || this.luDt !== dt) { this.lu = mat(); this.perm = factor(this.lu, M); this.luDt = dt }
      const z = new Float64Array(M); rhs(z); this.x = solve(this.lu, this.perm!, M, z)
    } else {
      const base = mat(), z0 = new Float64Array(M); rhs(z0); let x: Float64Array = this.x
      const ds = this.comps.filter(c => c.type === 'diode' || c.type === 'led')
      for (let it = 0; it < 80; it++) {
        const A = base.slice(), z = z0.slice()
        for (const c of ds) {
          const p = this.pin.get(c.id)!, { is, nvt } = dio(c), vd = this.vd.get(c.id) ?? 0, e = Math.exp(Math.min(vd / nvt, 200)), g = is * e / nvt + 1e-12, ieq = is * (e - 1) - g * vd
          A[p[0] * M + p[0]] += g; A[p[1] * M + p[1]] += g; A[p[0] * M + p[1]] -= g; A[p[1] * M + p[0]] -= g; z[p[0]] -= ieq; z[p[1]] += ieq
        }
        const pm = factor(A, M), nx = solve(A, pm, M, z); let ok = true
        for (const c of ds) {
          const p = this.pin.get(c.id)!, { is, nvt } = dio(c), old = this.vd.get(c.id) ?? 0; let v = nx[p[0]] - nx[p[1]]
          const crit = nvt * Math.log(nvt / (1.414 * is))
          if (v > crit && Math.abs(v - old) > 2 * nvt) { v = old > 0 ? (1 + (v - old) / nvt > 0 ? old + nvt * Math.log(1 + (v - old) / nvt) : crit) : nvt * Math.log(Math.max(v, nvt) / nvt) }
          if (Math.abs(v - old) > 1e-6 + 1e-6 * Math.abs(v)) ok = false
          this.vd.set(c.id, v)
        }
        x = nx; if (ok) break
      }
      this.x = x
    }
    for (const [id, s] of this.st) {
      const c = this.comps.find(q => q.id === id)!, p = this.pin.get(id)!, v = this.x[p[0]] - this.x[p[1]]
      if (c.type === 'capacitor') { const g = (be ? 1 : 2) * c.p.c / dt; s.i = g * (v - s.v) - (be ? 0 : s.i) }
      else { const g = dt / ((be ? 1 : 2) * c.p.l); s.i = s.i + g * (v + (be ? 0 : s.v)) }
      s.v = v
    }
    if (be) { this.be = false; this.lu = null }
    let mx = 0; for (const s of this.segs) { s.i = s.n1 === s.n2 ? 0 : (this.x[s.n1] - this.x[s.n2]) / RW; mx = Math.max(mx, Math.abs(s.i)) }
    this.warn = mx > 500 ? 'Short circuit: the current is far beyond what real parts survive.' : ''
  }
  /** Voltage across a part. Logic parts report the level on their output, or input for Output. */
  v(id: string, k = 0): number { const p = this.pin.get(id), c = this.comps.find(q => q.id === id); if (!p || !c) return 0; if (is3(c.type)) { const [a, b] = this.ends(c, k); return this.x[a] - this.x[b] } return this.logic(c) ? this.x[p[p.length - 1]] : p.length < 2 ? this.x[p[0]] : this.x[p[0]] - this.x[p[1]] }
  /** Current through a part, first pin to second. Sources report what they deliver. */
  i(id: string, k = 0): number {
    const c = this.comps.find(q => q.id === id), p = this.pin.get(id); if (!c || !p) return 0; const v = this.v(id)
    if (c.type === 'delta') { const w = this.vs.get(id)!; return this.x[w + (k + 2) % 3] - this.x[w + k] } // what leaves through the line
    if (this.vs.has(id)) return (c.type === 'ammeter' ? 1 : -1) * this.x[this.vs.get(id)! + k]
    if (c.type === 'resistor' || c.type === 'lamp') return v / Math.max(1e-6, c.p.r)
    if (c.type === 'switch') return c.p.on ? v / RW : 0
    if (c.type === 'voltmeter') return v * 1e-7
    if (this.st.has(id)) return this.st.get(id)!.i
    if (c.type === 'diode' || c.type === 'led') { const { is, nvt } = dio(c); return is * (Math.exp(Math.min(v / nvt, 200)) - 1) }
    if (this.logic(c)) return c.type === 'output' ? v * 1e-6 : ((this.high(c) ? HIGH : 0) - v) / 50
    return 0
  }
  /** The wire or pin nearest to a point, and what a meter would read there against ground. */
  probe(x: number, y: number, r = 40): { at: Pt; read: () => { v: number; i: number } } | null {
    let d = r, out: { at: Pt; read: () => { v: number; i: number } } | null = null
    for (const s of this.segs) for (let k = 1; k < s.pts.length; k++) { const [x1, y1] = s.pts[k - 1], [x2, y2] = s.pts[k], l = (x2 - x1) ** 2 + (y2 - y1) ** 2, u = l ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / l)) : 0, at: Pt = [x1 + u * (x2 - x1), y1 + u * (y2 - y1)], e = Math.hypot(x - at[0], y - at[1]); if (e < d - 0.01) { d = e; out = { at, read: () => ({ v: this.x[s.n1], i: s.i }) } } }
    for (const c of this.comps) DEF[c.type].pins.forEach((_, k) => { const at = pinPos(c, k), e = Math.hypot(x - at[0], y - at[1]); if (e < d - 3) { d = e; const n = this.pin.get(c.id)![k]; out = { at, read: () => ({ v: this.x[n], i: this.i(c.id, is3(c.type) ? Math.min(k, 2) : 0) }) } } }); return out
  }
  /** Steady state at one frequency, as complex peak values measured against sin(ωt). Batteries and DC sources count as 0 V. */
  ac(f: number): { v: (id: string, k?: number) => Cx; i: (id: string, k?: number) => Cx } {
    const M = this.M, w = 2 * Math.PI * f, A = new Float64Array(M * M), B = new Float64Array(M * M), zr = new Float64Array(M), zi = new Float64Array(M), cm = new Map(this.comps.map(c => [c.id, c]))
    const y = (c: Comp): Cx => c.type === 'resistor' || c.type === 'lamp' ? [1 / Math.max(1e-6, c.p.r), 0] : c.type === 'capacitor' ? [0, w * c.p.c] : c.type === 'inductor' ? [0, -1 / (w * c.p.l)] : c.type === 'switch' ? [c.p.on ? 1 / RW : 1e-12, 0] : [1e-12, 0]
    const put = (a: number, b: number, [g, h]: Cx) => { for (const [i, j, s] of [[a, a, 1], [b, b, 1], [a, b, -1], [b, a, -1]]) { A[i * M + j] += s * g; B[i * M + j] += s * h } }
    for (let i = 0; i < this.N; i++) A[i * M + i] += 1e-12; for (const n of this.gnd) A[n * M + n] += 1e6; for (const n of this.soft) A[n * M + n] += 1e-6; for (const s of this.segs) if (s.n1 !== s.n2) put(s.n1, s.n2, [1 / RW, 0])
    for (const c of this.comps) {
      const p = this.pin.get(c.id)!, b0 = this.vs.get(c.id); if (b0 == null) { if (p.length === 2) put(p[0], p[1], y(c)); continue }
      const three = is3(c.type); for (let q = 0; q < (three ? 3 : 1); q++) { const k = b0 + q, [a, b] = this.ends(c, q), g = three ? -q * 2 * Math.PI / 3 : (c.p.ph ?? 0) * Math.PI / 180, v = three || c.type === 'ac' ? c.p.v : 0; A[a * M + k] += 1; A[b * M + k] -= 1; A[k * M + a] += 1; A[k * M + b] -= 1; A[k * M + k] -= c.type === 'delta' ? 1e-3 : 1e-6; zr[k] = v * Math.cos(g); zi[k] = v * Math.sin(g) }
    }
    csolve(A, B, zr, zi, M); const x = (n: number): Cx => [zr[n], zi[n]], v = (id: string, k = 0): Cx => { const c = cm.get(id)!, p = this.pin.get(id)!, [ea, eb] = this.ends(c, k), a = x(is3(c.type) ? ea : p[k]), b = is3(c.type) ? x(eb) : p.length > 1 ? x(p[1]) : [0, 0]; return [a[0] - b[0], a[1] - b[1]] }
    return { v, i: (id, k = 0) => { const c = cm.get(id)!, b = this.vs.get(id); if (b != null) { if (c.type === 'delta') { const q = x(b + (k + 2) % 3), r = x(b + k); return [q[0] - r[0], q[1] - r[1]] } const q = x(b + k), s = c.type === 'ammeter' ? 1 : -1; return [s * q[0], s * q[1]] } const [g, h] = y(c), u = v(id); return [g * u[0] - h * u[1], g * u[1] + h * u[0]] } }
  }
  isHigh(id: string) { return this.v(id) > TH }
}
export type Cx = [number, number]
/** Gaussian elimination on A + jB, leaving the answer in zr + j·zi. */
function csolve(A: Float64Array, B: Float64Array, zr: Float64Array, zi: Float64Array, n: number) {
  for (let k = 0; k < n; k++) {
    let m = k, b = 0; for (let i = k; i < n; i++) { const v = Math.hypot(A[i * n + k], B[i * n + k]); if (v > b) { b = v; m = i } }
    if (!b) { A[k * n + k] = 1e-18; b = 1e-18; m = k }
    if (m !== k) { for (let j = k; j < n; j++) for (const X of [A, B]) { const t = X[k * n + j]; X[k * n + j] = X[m * n + j]; X[m * n + j] = t } for (const z of [zr, zi]) { const t = z[k]; z[k] = z[m]; z[m] = t } }
    const dr = A[k * n + k], di = B[k * n + k], d = dr * dr + di * di
    for (let i = k + 1; i < n; i++) { const a = A[i * n + k], c = B[i * n + k]; if (!a && !c) continue; const fr = (a * dr + c * di) / d, fi = (c * dr - a * di) / d; for (let j = k; j < n; j++) { const p = A[k * n + j], q = B[k * n + j]; A[i * n + j] -= fr * p - fi * q; B[i * n + j] -= fr * q + fi * p } const p = zr[k], q = zi[k]; zr[i] -= fr * p - fi * q; zi[i] -= fr * q + fi * p }
  }
  for (let i = n - 1; i >= 0; i--) { let r = zr[i], s = zi[i]; for (let j = i + 1; j < n; j++) { const a = A[i * n + j], b = B[i * n + j]; r -= a * zr[j] - b * zi[j]; s -= a * zi[j] + b * zr[j] } const a = A[i * n + i], b = B[i * n + i], d = a * a + b * b; zr[i] = (r * a + s * b) / d; zi[i] = (s * a - r * b) / d }
}
const dio = (c: Comp) => c.type === 'led' ? { is: 1e-18, nvt: 0.0517 } : { is: 1e-14, nvt: 0.02585 }
function factor(A: Float64Array, n: number): Int32Array {
  const p = new Int32Array(n); for (let i = 0; i < n; i++) p[i] = i
  for (let k = 0; k < n; k++) {
    let m = k, b = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > b) { b = v; m = i } }
    if (m !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[m * n + j]; A[m * n + j] = t } const t = p[k]; p[k] = p[m]; p[m] = t }
    const d = A[k * n + k] || 1e-18; A[k * n + k] = d
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / d; if (!f) continue; A[i * n + k] = f; for (let j = k + 1; j < n; j++) A[i * n + j] -= f * A[k * n + j] }
  }
  return p
}
function solve(A: Float64Array, p: Int32Array, n: number, b: Float64Array): Float64Array {
  const x = new Float64Array(n)
  for (let i = 0; i < n; i++) { let s = b[p[i]]; for (let j = 0; j < i; j++) s -= A[i * n + j] * x[j]; x[i] = s }
  for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i] }
  return x
}
/** Picks a step size and how much circuit time passes per real second, so waveforms are readable. */
export function timing(comps: Comp[]): { dt: number; rate: number } {
  const f = comps.filter(c => c.type === 'ac' || is3(c.type) || c.type === 'clock').map(c => c.p.f)
  if (f.length) { const lo = Math.min(...f), hi = Math.max(...f), rate = 0.5 / lo; return { rate, dt: Math.max(1 / (hi * 120), rate / 60 / 300) } }
  const R = comps.filter(c => c.type === 'resistor' || c.type === 'lamp').reduce((s, c) => s + c.p.r, 0) || 1
  const tau = comps.map(c => c.type === 'capacitor' ? c.p.c * R : c.type === 'inductor' ? c.p.l / R : 0).filter(Boolean)
  const L = comps.filter(c => c.type === 'inductor'), C = comps.filter(c => c.type === 'capacitor')
  if (L.length && C.length) tau.push(6 * Math.sqrt(L[0].p.l * C[0].p.c))
  if (!tau.length) return { rate: 1, dt: 1 / 120 }
  const rate = Math.max(...tau) * 1.2, fast = Math.min(...tau) / 40
  return { rate, dt: Math.max(Math.min(rate / 60 / 4, fast), rate / 60 / 200) }
}
