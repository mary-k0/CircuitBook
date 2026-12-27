/* Phasor and locus diagrams: the numbers behind them, and the drawings themselves. */
import type { Comp, Item, Wire } from '../lib/types'
import { fmtUnit } from '../lib/util'
import { DEF, is3 } from './parts'
import { Sim, type Cx } from './solver'
export const mag = (z: Cx) => Math.hypot(z[0], z[1]), deg = (z: Cx) => Math.atan2(z[1], z[0]) * 180 / Math.PI, polar = (m: number, d: number): Cx => [m * Math.cos(d * Math.PI / 180), m * Math.sin(d * Math.PI / 180)]
export const add = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]], sub = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]], scale = (a: Cx, k: number): Cx => [a[0] * k, a[1] * k], mul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
export const div = (a: Cx, b: Cx): Cx => { const d = b[0] ** 2 + b[1] ** 2 || 1e-300; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d] }
export const degText = (d: number) => { const r = Math.round(d * 10) / 10; return `${(Object.is(r, -0) || r === -180 ? Math.abs(r) : r).toString().replace('-', '−')}°` }
export interface Ph { id: string; s: string; sub: string; unit: 'V' | 'A'; z: Cx; color?: string }
export interface Part { id: string; type: 'R' | 'L' | 'C'; sub: string; name: string; value: number; v: Cx; i: Cx }
export interface Net { f: number; comps: Comp[]; wires: Wire[]; src: Comp; vs: Cx; is: Cx; parts: Part[]; kind: 'series' | 'parallel' | 'mixed' | 'three'; three?: { v: Cx[]; i: Cx[]; /** Voltages run from line to line. */ delta: boolean; star: Cx[] }; odd: string[]; mixedF: boolean }
const KIND: Record<string, Part['type']> = { resistor: 'R', lamp: 'R', inductor: 'L', capacitor: 'C' }
const LINEAR = ['resistor', 'lamp', 'inductor', 'capacitor', 'ac', 'three', 'delta', 'ammeter', 'voltmeter', 'switch', 'ground']
/** Solves the circuit around the first AC source. Values are RMS. Null when there is nothing to draw from. */
export function readNet(items: Item[]): Net | null {
  let comps = items.filter((i): i is Comp => i.t === 'comp'), wires = items.filter((i): i is Wire => i.t === 'wire'); const src = comps.find(c => is3(c.type)) ?? comps.find(c => c.type === 'ac'); if (!src) return null
  const all = new Sim(comps, wires), g = all.group.get(src.id); comps = comps.filter(c => all.group.get(c.id) === g); wires = wires.filter(w => all.group.get(w.id) === g)
  return solve(new Sim(comps, wires), comps, wires, src)
}
/** Source voltage for one line. A delta source has no star point, so the middle of its triangle stands in for one. */
const lineV = (a: ReturnType<Sim['ac']>, s: Comp, k = 0): Cx => s.type === 'delta' ? scale(sub(a.v(s.id, k), a.v(s.id, (k + 2) % 3)), 1 / 3) : a.v(s.id, k)
function solve(sim: Sim, comps: Comp[], wires: Wire[], src: Comp): Net | null {
  const f = src.p.f, a = sim.ac(f), k = Math.SQRT1_2, r = (z: Cx) => scale(z, k), delta = src.type === 'delta', three = is3(src.type) ? { v: [0, 1, 2].map(n => r(a.v(src.id, n))), i: [0, 1, 2].map(n => r(a.i(src.id, n))), delta, star: [0, 1, 2].map(n => r(lineV(a, src, n))) } : undefined, vs = r(lineV(a, src)), is = r(a.i(src.id)), n: Record<string, number> = {}, total: Record<string, number> = {}
  comps.forEach(c => { const t = KIND[c.type]; if (t) total[t] = (total[t] ?? 0) + 1 })
  const cos = (p: Cx, q: Cx) => (p[0] * q[0] + p[1] * q[1]) / (mag(p) * mag(q) || 1), refs: [Cx, Cx][] = three ? three.star.flatMap((v, j): [Cx, Cx][] => delta ? [[v, three.i[j]], [three.v[j], sub(three.i[j], three.i[(j + 1) % 3])]] : [[v, three.i[j]]]) : [[vs, is]], parts: Part[] = []
  for (const c of comps) {
    const t = KIND[c.type]; if (!t) continue; n[t] = (n[t] ?? 0) + 1; let v = r(a.v(c.id)), i = r(a.i(c.id))
    // which way round a part was drawn shouldn't matter, so measure it in the direction of the source's current
    let best = 0; for (const [V, I] of refs) { const s = cos(v, V) + cos(i, I); if (Math.abs(s) > Math.abs(best) + 1e-9) best = s } if (best < -1e-9) { v = scale(v, -1); i = scale(i, -1) }
    parts.push({ id: c.id, type: t, sub: t + (total[t] > 1 ? n[t] : ''), name: DEF[c.type].name + (total[t] > 1 ? ' ' + n[t] : ''), value: c.p[{ R: 'r', L: 'l', C: 'c' }[t]], v, i })
  }
  if (!parts.length || !isFinite(mag(is)) || parts.some(p => !isFinite(mag(p.v)))) return null
  const near = (x: number, y: number) => Math.abs(x - y) < 2e-3 * Math.max(x, y, 1e-12), kind = three ? 'three' : parts.every(p => near(mag(p.i), mag(is))) ? 'series' : parts.every(p => near(mag(p.v), mag(vs))) ? 'parallel' : 'mixed'
  return { f, comps, wires, src, vs, is, parts, kind, three, odd: [...new Set(comps.filter(c => !LINEAR.includes(c.type)).map(c => DEF[c.type].name))], mixedF: new Set(comps.filter(c => c.type === 'ac' || is3(c.type)).map(c => c.p.f)).size > 1 }
}
export const VC = '#2a5fb8', IC = '#b8541a', L3 = ['#2a5fb8', '#b8541a', '#1d7a55']
export function netPhasors(n: Net): Ph[] {
  if (n.three) return [...n.three.v.map((z, j): Ph => ({ id: 'v' + j, s: 'V', sub: n.three!.delta ? ['12', '23', '31'][j] : String(j + 1), unit: 'V', z, color: L3[j] })), ...n.three.i.map((z, j): Ph => ({ id: 'i' + j, s: 'I', sub: String(j + 1), unit: 'A', z, color: L3[j] })), ...(n.three.delta ? [] : [{ id: 'in', s: 'I', sub: 'N', unit: 'A' as const, z: n.three.i.reduce(add), color: '#555b66' }])]
  const src: Ph[] = [{ id: 'vs', s: 'V', sub: 'S', unit: 'V', z: n.vs }, { id: 'is', s: 'I', sub: '', unit: 'A', z: n.is }]
  return [...src, ...n.parts.flatMap((p): Ph[] => [...(n.kind === 'parallel' ? [] : [{ id: 'v' + p.id, s: 'V', sub: p.sub, unit: 'V' as const, z: p.v }]), ...(n.kind === 'series' ? [] : [{ id: 'i' + p.id, s: 'I', sub: p.sub, unit: 'A' as const, z: p.i }])])]
}

/* ---- drawing ---- */
export const BW = 640, BH = 480, SQ = 40
const esc = (s: string) => s.replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`), n1 = (v: number) => +v.toFixed(1), FONT = 'font-family="Plus Jakarta Sans Variable, Segoe UI, Roboto, sans-serif"'
/** The smallest tidy step (1, 2 or 5) that keeps `max` within `squares`. */
export function nice(max: number, squares: number): number { const m = max / squares; if (!(m > 0)) return 1; const e = 10 ** Math.floor(Math.log10(m) + 1e-9); return Number(([1, 2, 5, 10].find(s => s * e >= m * 0.999)! * e).toPrecision(1)) }
const gridArt = (ox: number, oy: number) => { let d = ''; for (let x = 0; x <= BW; x += SQ) d += `M${x} 0V${BH}`; for (let y = 0; y <= BH; y += SQ) d += `M0 ${y}H${BW}`; return `<rect width="${BW}" height="${BH}" fill="#ffffff"/><path d="${d}" stroke="#d9e0ec" stroke-width="1"/><path d="M0 ${oy}H${BW}M${ox} 0V${BH}" stroke="#7d8798" stroke-width="1.4"/>` }
const wrap = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
export function arrow(a: Cx, b: Cx, color: string, w = 3, dash = ''): string {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) return `<circle cx="${n1(a[0])}" cy="${n1(a[1])}" r="4" fill="${color}"/>`; const h = Math.min(13, L * 0.5), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, x = b[0] - ux * h, y = b[1] - uy * h
  return `<path d="M${n1(a[0])} ${n1(a[1])}L${n1(x)} ${n1(y)}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/><path d="M${n1(b[0])} ${n1(b[1])}L${n1(x - uy * h * 0.42)} ${n1(y + ux * h * 0.42)}L${n1(x + uy * h * 0.42)} ${n1(y - ux * h * 0.42)}Z" fill="${color}"/>`
}
const word = (x: number, y: number, s: string, sub: string, color: string, anchor = 'middle', size = 17) => `<text x="${n1(x)}" y="${n1(y)}" ${s.length < 3 ? 'font-family="Georgia, Noto Serif, serif" font-style="italic"' : FONT} font-size="${s.length < 3 ? size + 3 : size}" font-weight="700" text-anchor="${anchor}" fill="${color}" stroke="#ffffff" stroke-width="4" paint-order="stroke">${esc(s)}${sub ? `<tspan font-size="${size * 0.72}" dy="${n1(size * 0.26)}">${esc(sub)}</tspan>` : ''}</text>`
export interface View { v: number; i: number }
export const viewFor = (ps: Ph[], chain: Ph[] = []): View => { let v = 0, i = 0; const see = (u: string, z: Cx) => { if (u === 'V') v = Math.max(v, mag(z)); else i = Math.max(i, mag(z)) }; ps.forEach(p => see(p.unit, p.z)); let s: Cx = [0, 0]; chain.forEach(p => see(p.unit, s = add(s, p.z))); return { v: nice(v, 5), i: nice(i, 3.4) } }
export const toXY = (p: Pick<Ph, 'unit' | 'z'>, w: View): Cx => { const k = SQ / (p.unit === 'V' ? w.v : w.i); return [BW / 2 + p.z[0] * k, BH / 2 - p.z[1] * k] }
export const fromXY = (x: number, y: number, unit: 'V' | 'A', w: View): Cx => { const k = (unit === 'V' ? w.v : w.i) / SQ; return [(x - BW / 2) * k, (BH / 2 - y) * k] }
/** `chain` arrows are joined head to tail. `extra` is drawn on top. */
export function phasorSVG(ps: Ph[], w: View, o: { chain?: Ph[]; arc?: { from: number; to: number; text: string }; extra?: string } = {}): string {
  const O: Cx = [BW / 2, BH / 2], chain = o.chain ?? [], ids = new Set(chain.map(p => p.id)); let g = '', t = ''; const spots: Cx[] = [], label = (p: Ph, a: Cx, b: Cx) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let x = b[0] + (b[0] - a[0]) / L * 17, y = b[1] + (b[1] - a[1]) / L * 17 + 6; if (ids.has(p.id)) { x = (a[0] + b[0]) / 2 + (b[1] - a[1]) / L * 18; y = (a[1] + b[1]) / 2 - (b[0] - a[0]) / L * 18 + 6 }
    for (let k = 0; k < 8 && spots.some(q => Math.abs(q[0] - x) < 26 && Math.abs(q[1] - y) < 18); k++) y += k % 2 ? -19 * (k + 1) : 19 * (k + 1); x = Math.max(20, Math.min(BW - 20, x)); y = Math.max(18, Math.min(BH - 12, y)); spots.push([x, y]); t += word(x, y, p.s, p.sub, col(p)) }, col = (p: Ph) => p.color ?? (p.unit === 'V' ? VC : IC)
  if (o.arc && Math.abs(o.arc.to - o.arc.from) > 1.5) { const R = 46, P = (d: number, r = R): Cx => [O[0] + r * Math.cos(d * Math.PI / 180), O[1] - r * Math.sin(d * Math.PI / 180)], a = P(o.arc.from), b = P(o.arc.to), m = P((o.arc.from + o.arc.to) / 2, R + 20); g += `<path d="M${n1(a[0])} ${n1(a[1])}A${R} ${R} 0 0 ${o.arc.to > o.arc.from ? 0 : 1} ${n1(b[0])} ${n1(b[1])}" stroke="#555b66" stroke-width="2"/>`; t += word(m[0], m[1] + 5, o.arc.text, '', '#3d434e', 'middle', 14) }
  for (const p of [...ps].sort((a, b) => +(a.unit === 'A') - +(b.unit === 'A'))) { if (ids.has(p.id)) continue; const b = toXY(p, w); g += arrow(O, b, col(p), p.unit === 'V' ? 3.4 : 2.6, p.unit === 'A' ? '7 5' : ''); label(p, O, b) }
  let s: Cx = [0, 0]; for (const p of chain) { const a = toXY({ unit: p.unit, z: s }, w); s = add(s, p.z); const b = toXY({ unit: p.unit, z: s }, w); g += arrow(a, b, col(p), 3, p.unit === 'A' ? '7 5' : ''); label(p, a, b) }
  const us = new Set([...ps, ...chain].map(p => p.unit)), key = [us.has('V') ? `1 square = ${fmtUnit(w.v, 'V')}` : '', us.has('A') ? `1 square = ${fmtUnit(w.i, 'A')} (dashed)` : ''].filter(Boolean); key.forEach((k, j) => { t += word(12, BH - 12 - (key.length - 1 - j) * 19, k, '', '#3d434e', 'start', 13) })
  return wrap(gridArt(...O) + g + t + (o.extra ?? ''))
}

/* ---- locus ---- */
export interface Vary { id: string; k: string; name: string; sym: string; unit: string; now: number }
/** Everything in the circuit whose value could be swept. */
export const varies = (n: Net): Vary[] => [...n.parts.map(p => ({ id: p.id, k: { R: 'r', L: 'l', C: 'c' }[p.type], name: p.name, sym: p.sub, unit: { R: 'Ω', L: 'H', C: 'F' }[p.type], now: p.value })), { id: n.src.id, k: 'f', name: 'Frequency', sym: 'f', unit: 'Hz', now: n.f }]
export type Want = 'I' | 'Z'
export interface Locus { pts: { val: number; z: Cx }[]; now: number; zero: Cx; inf: Cx; circle: { c: Cx; r: number } | null; line: boolean; unit: string }
export function locus(n: Net, vary: Vary, want: Want, count = 181): Locus {
  const sim = new Sim(n.comps, n.wires), ref = Math.atan2(n.vs[1], n.vs[0]), turn: Cx = [Math.cos(-ref), Math.sin(-ref)]
  const at = (val: number): Cx => { const cs = n.comps.map(c => c.id === vary.id ? { ...c, p: { ...c.p, [vary.k]: val } } : c); sim.update(cs); const a = sim.ac(vary.k === 'f' ? val : n.f), v = lineV(a, n.src), i = a.i(n.src.id); return want === 'Z' ? div(v, i) : scale(mul(i, turn), Math.SQRT1_2) }
  const pts = Array.from({ length: count }, (_, k) => { const val = vary.now * 10 ** ((k / (count - 1) - 0.5) * 6); return { val, z: at(val) } }), now = (count - 1) / 2, zero = at(vary.now * 1e-6), inf = at(vary.now * 1e6)
  // three points spread along the curve give the circle; it only counts if every other point lies on it
  let circle: Locus['circle'] = null; const far = Math.max(...pts.map(p => mag(sub(p.z, pts[0].z)))), use = want === 'I' ? pts : pts.filter(p => mag(p.z) < 50 * mag(pts[now].z)), A = use[0].z, C = use[use.length - 1].z; let B = pts[now].z, bd = 0; for (const p of use) { const e = Math.min(mag(sub(p.z, A)), mag(sub(p.z, C))); if (e > bd) { bd = e; B = p.z } }
  const D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])), S = Math.max(...use.map(p => mag(sub(p.z, A)))) || 1; const line = Math.abs(D) < 1e-3 * S * S
  if (!line) { const q = (p: Cx) => p[0] ** 2 + p[1] ** 2, c: Cx = [(q(A) * (B[1] - C[1]) + q(B) * (C[1] - A[1]) + q(C) * (A[1] - B[1])) / D, (q(A) * (C[0] - B[0]) + q(B) * (A[0] - C[0]) + q(C) * (B[0] - A[0])) / D], r = mag(sub(A, c)); if (use.every(p => Math.abs(mag(sub(p.z, c)) - r) < 0.01 * r)) circle = { c, r } }
  if (circle) { const r = circle.r; circle.c = circle.c.map(q => Math.abs(q) < r * 1e-3 ? 0 : q) as Cx } void far; return { pts, now, zero, inf, circle, line, unit: want === 'Z' ? 'Ω' : 'A' }
}
export interface LView { k: number; ox: number; oy: number }
export function locusView(l: Locus, want: Want): LView { const lim = want === 'Z' ? 4 * mag(l.pts[l.now].z) : Infinity; return viewOf(l.pts.map(p => p.z).filter(z => mag(z) <= lim)) }
export function viewOf(all: Cx[]): LView {
  const zs = [[0, 0] as Cx, ...all], x0 = Math.min(...zs.map(z => z[0])), x1 = Math.max(...zs.map(z => z[0])), y0 = Math.min(...zs.map(z => z[1])), y1 = Math.max(...zs.map(z => z[1])), k = Math.max(nice(x1 - x0, 11.5), nice(y1 - y0, 7.5))
  const r = (v: number) => Math.round(v / SQ) * SQ; return { k, ox: r(BW / 2 - (x0 + x1) / 2 / k * SQ), oy: r(BH / 2 + (y0 + y1) / 2 / k * SQ) }
}
export const lxy = (z: Cx, v: LView): Cx => [v.ox + z[0] / v.k * SQ, v.oy - z[1] / v.k * SQ], lz = (x: number, y: number, v: LView): Cx => [(x - v.ox) / SQ * v.k, (v.oy - y) / SQ * v.k]
export function locusSVG(l: Locus, w: LView, vary: Vary, want: Want, o: { at?: number; curve?: boolean; zero?: boolean; inf?: boolean; circle?: boolean; extra?: string } = {}): string {
  const col = want === 'Z' ? '#6a3fb0' : IC, O: Cx = [w.ox, w.oy]; let g = '', t = ''
  for (let x = w.ox % SQ; x <= BW; x += SQ) { const q = Math.round((x - w.ox) / SQ); if (q && q % 2 === 0 && x > 24 && x < BW - 30) t += `<text x="${x}" y="${w.oy + 15}" ${FONT} font-size="11" text-anchor="middle" fill="#59606d">${fmtUnit(q * w.k, l.unit, 2)}</text>` } for (let y = w.oy % SQ; y <= BH; y += SQ) { const q = Math.round((w.oy - y) / SQ); if (q && q % 2 === 0 && y > 14 && y < BH - 26) t += `<text x="${w.ox - 6}" y="${y + 4}" ${FONT} font-size="11" text-anchor="end" fill="#59606d">${fmtUnit(q * w.k, l.unit, 2)}</text>` }
  if (o.circle && l.circle) { const c = lxy(l.circle.c, w); g += `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(l.circle.r / w.k * SQ)}" stroke="#8a93a3" stroke-width="1.6" stroke-dasharray="4 5"/><path d="M${n1(c[0] - 5)} ${n1(c[1])}h10M${n1(c[0])} ${n1(c[1] - 5)}v10" stroke="#59606d" stroke-width="2"/>` }
  if (want === 'I') { g += arrow(O, [Math.min(BW - 30, w.ox + SQ * 3.4), w.oy], VC, 2.4); t += word(Math.min(BW - 14, w.ox + SQ * 3.4 + 14), w.oy - 8, 'V', '', VC) } else { t += word(BW - 10, w.oy - 8, 'R', '', '#3d434e', 'end', 14); t += word(w.ox + 14, 18, 'X', '', '#3d434e', 'start', 14) }
  if (o.curve !== false) { const P = l.pts.map(p => lxy(p.z, w)).filter(p => p[0] > -900 && p[0] < BW + 900 && p[1] > -900 && p[1] < BH + 900); g += `<path d="M${P.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L')}" stroke="${col}" stroke-width="3.4"/>` }
  const dot = (z: Cx, text: string, up: boolean) => { const p = lxy(z, w); if (!(p[0] > 0 && p[0] < BW && p[1] > 0 && p[1] < BH)) return; g += `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="5" fill="#ffffff" stroke="${col}" stroke-width="2.6"/>`; t += word(Math.max(44, Math.min(BW - 44, p[0])), p[1] + (up ? -13 : 30), text, '', '#3d434e', 'middle', 13) }
  const same = mag(sub(l.zero, l.inf)) < w.k * 0.3; if (o.zero !== false) dot(l.zero, same && o.inf !== false ? `${vary.sym} → 0 and ∞` : `${vary.sym} → 0`, true); if (o.inf !== false && !(same && o.zero !== false)) dot(l.inf, `${vary.sym} → ∞`, l.inf[1] >= l.zero[1])
  if (o.at != null) { const z = l.pts[o.at].z, p = lxy(z, w); g += arrow(O, p, col, 3); t += word(p[0] + (p[0] >= w.ox ? 16 : -16), p[1] + (p[1] > w.oy ? 22 : -12), want, '', col) }
  t += word(12, BH - 12, `1 square = ${fmtUnit(w.k, l.unit)}`, '', '#3d434e', 'start', 13); return wrap(gridArt(...O) + g + t + (o.extra ?? ''))
}
/** The circle that fits a set of points best, or null when they lie on a line. */
export function fitCircle(zs: Cx[]): { c: Cx; r: number } | null {
  if (zs.length < 3) return null; const m = scale(zs.reduce(add), 1 / zs.length), S = { uu: 0, vv: 0, uv: 0, uz: 0, vz: 0, z: 0 }
  for (const p of zs) { const [u, v] = sub(p, m), q = u * u + v * v; S.uu += u * u; S.vv += v * v; S.uv += u * v; S.uz += u * q; S.vz += v * q; S.z += q }
  const D = S.uu * S.vv - S.uv ** 2; if (Math.abs(D) < 1e-5 * (S.uu + S.vv) ** 2) return null; const u = (S.uz * S.vv - S.vz * S.uv) / D / 2, v = (S.vz * S.uu - S.uz * S.uv) / D / 2; return { c: add(m, [u, v]), r: Math.sqrt(u * u + v * v + S.z / zs.length) }
}
export function pointsView(pts: { z: Cx }[], circle: boolean): LView { const zs = pts.map(p => p.z), c = circle ? fitCircle(zs) : null, big = Math.max(...zs.map(mag), 1e-12); return viewOf(zs.length ? [...zs, ...(c && c.r < 4 * big ? [add(c.c, [c.r, c.r]), sub(c.c, [c.r, c.r])] : [])] : [[1, 1]]) }
/** A locus from points you already have: measured currents or impedances, joined by the circle that fits them. */
export function pointsSVG(pts: { id: string; z: Cx }[], unit: 'A' | 'Ω', circle: boolean, w: LView = pointsView(pts, circle), held?: string): string {
  const col = unit === 'Ω' ? '#6a3fb0' : IC, O: Cx = [w.ox, w.oy], c = circle ? fitCircle(pts.map(p => p.z)) : null; let g = '', t = ''
  if (c) { const q = lxy(c.c, w), r = c.r / w.k * SQ; g += `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1(r)}" stroke="${col}" stroke-width="3.4"/><path d="M${n1(q[0] - 5)} ${n1(q[1])}h10M${n1(q[0])} ${n1(q[1] - 5)}v10" stroke="#59606d" stroke-width="2"/>` } else if (pts.length > 1) g += `<path d="M${pts.map(p => lxy(p.z, w).map(n1).join(' ')).join('L')}" stroke="${col}" stroke-width="3.4"/>`
  pts.forEach((p, i) => { const q = lxy(p.z, w); g += arrow(O, q, col, 1.8, '5 5') + `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${held === p.id ? 9 : 6}" fill="#ffffff" stroke="${col}" stroke-width="2.6"/>`; t += word(q[0] + (q[0] >= O[0] ? 15 : -15), q[1] - 10, String(i + 1), '', '#3d434e', 'middle', 14) })
  t += word(BW - 10, w.oy - 8, unit === 'Ω' ? 'R' : 'V', '', unit === 'Ω' ? '#3d434e' : VC, 'end', 14); if (unit === 'Ω') t += word(w.ox + 14, 18, 'X', '', '#3d434e', 'start', 14)
  t += word(12, BH - 12, `1 square = ${fmtUnit(w.k, unit)}`, '', '#3d434e', 'start', 13); return wrap(gridArt(...O) + g + t)
}
