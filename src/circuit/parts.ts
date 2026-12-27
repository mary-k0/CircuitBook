import type { Comp, Pt, Wire } from '../lib/types'
export interface Param { k: string; label: string; unit: string; def: number; min: number; max: number; log?: boolean }
export interface Part { d: string; f?: string; s?: string; w?: number }
export interface Def { type: string; name: string; group: 'Sources' | 'Parts' | 'Meters' | 'Logic'; pins: Pt[]; params: Param[]; parts: Part[]; value?: string; h: number }
const two: Pt[] = [[-40, 0], [40, 0]]
const gin: Pt[] = [[-40, -10], [-40, 10], [40, 0]]
const V: Param = { k: 'v', label: 'Voltage', unit: 'V', def: 9, min: 0.1, max: 400, log: true }
const F: Param = { k: 'f', label: 'Frequency', unit: 'Hz', def: 50, min: 0.1, max: 1e6, log: true }
const leads = 'M-40 0H-22M22 0H40'
const circ = (r: number) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const andB = 'M-20-18H0A18 18 0 0 1 0 18H-20Z', orB = 'M-22-18Q-2-18 20 0Q-2 18-22 18Q-12 0-22-18Z'
const inL = 'M-40-10H-20M-40 10H-20', inO = 'M-40-10H-19M-40 10H-19', bub = 'M20 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z', xl = 'M-27-18Q-17 0-27 18'
export const DEFS: Def[] = [
  { type: 'battery', name: 'Battery', group: 'Sources', pins: two, h: 20, value: 'v', params: [V], parts: [{ d: 'M-40 0H-9M9 0H40' }, { d: 'M-9-18V18', s: '#c4314b', w: 2.4 }, { d: 'M-3-9V9', w: 4 }, { d: 'M3-18V18', s: '#c4314b', w: 2.4 }, { d: 'M9-9V9', w: 4 }, { d: 'M-24-14h8M-20-18v8', s: '#c4314b', w: 1.6 }] },
  { type: 'dc', name: 'DC source', group: 'Sources', pins: two, h: 22, value: 'v', params: [V], parts: [{ d: leads }, { d: circ(22), f: '#fbdcc4', s: '#b8541a' }, { d: 'M-14 0h9M-9.500-4.500v9M6 0h9', s: '#b8541a' }] },
  { type: 'ac', name: 'AC source', group: 'Sources', pins: two, h: 22, value: 'v', params: [{ ...V, label: 'Peak voltage', def: 12 }, F, { k: 'ph', label: 'Phase angle', unit: '°', def: 0, min: -180, max: 180 }], parts: [{ d: leads }, { d: circ(22), f: '#d9e6fb', s: '#2a5fb8' }, { d: 'M-13 0C-9-14-4-14 0 0S9 14 13 0', s: '#2a5fb8' }] },
  { type: 'three', name: 'Y source', group: 'Sources', pins: [[40, -40], [40, 0], [40, 40], [-40, 0]], h: 44, value: 'v', params: [{ ...V, label: 'Peak voltage, line to neutral', def: 325, max: 1000 }, F], parts: [{ d: 'M0-26V-40H40', s: '#8a4b1f', w: 2.4 }, { d: 'M26 0H40', w: 2.4 }, { d: 'M0 26V40H40', s: '#7d828c', w: 2.4 }, { d: 'M-26 0H-40', s: '#2a5fb8', w: 2.4 }, { d: circ(26), f: '#d9e6fb', s: '#2a5fb8' }, { d: 'M0 0V-15M0 0L13 7.500M0 0L-13 7.500', s: '#2a5fb8', w: 2.6 }, { d: 'M-34-12v-8l6 8v-8', s: '#2a5fb8', w: 1.8 }] },
  { type: 'delta', name: 'Delta source', group: 'Sources', pins: [[40, -40], [40, 0], [40, 40]], h: 44, value: 'v', params: [{ ...V, label: 'Peak voltage, line to line', def: 563, max: 1000 }, F], parts: [{ d: 'M0-26V-40H40', s: '#8a4b1f', w: 2.4 }, { d: 'M26 0H40', w: 2.4 }, { d: 'M0 26V40H40', s: '#7d828c', w: 2.4 }, { d: circ(26), f: '#e6defa', s: '#6a3fb0' }, { d: 'M0-15L14 9H-14Z', s: '#6a3fb0', w: 2.6 }] },
  { type: 'ground', name: 'Ground', group: 'Sources', pins: [[0, -20]], h: 14, params: [], parts: [{ d: 'M0-20V0M-14 0H14M-9 6H9M-4 12H4' }] },
  { type: 'resistor', name: 'Resistor', group: 'Parts', pins: two, h: 12, value: 'r', params: [{ k: 'r', label: 'Resistance', unit: 'Ω', def: 1000, min: 0.1, max: 1e7, log: true }], parts: [{ d: 'M-26-9H26V9H-26Z', f: '#f3dfbd', s: 'none' }, { d: 'M-40 0H-24L-20-8L-12 8L-4-8L4 8L12-8L20 8L24 0H40', s: '#8a5a1c' }] },
  { type: 'capacitor', name: 'Capacitor', group: 'Parts', pins: two, h: 18, value: 'c', params: [{ k: 'c', label: 'Capacitance', unit: 'F', def: 10e-6, min: 1e-12, max: 0.1, log: true }], parts: [{ d: 'M-40 0H-5M5 0H40' }, { d: 'M-5-16V16M5-16V16', s: '#1f7a8c', w: 3.4 }] },
  { type: 'inductor', name: 'Inductor', group: 'Parts', pins: two, h: 14, value: 'l', params: [{ k: 'l', label: 'Inductance', unit: 'H', def: 0.1, min: 1e-7, max: 100, log: true }], parts: [{ d: 'M-40 0H-24A6 7 0 0 1-12 0A6 7 0 0 1 0 0A6 7 0 0 1 12 0A6 7 0 0 1 24 0H40', s: '#7a3fa0', w: 2.6 }] },
  { type: 'diode', name: 'Diode', group: 'Parts', pins: two, h: 14, params: [], parts: [{ d: 'M-40 0H-11M11 0H40' }, { d: 'M-11-12V12L11 0Z', f: '#d5d8e0', s: '#3d4152' }, { d: 'M11-12V12', s: '#3d4152' }] },
  { type: 'led', name: 'LED', group: 'Parts', pins: two, h: 20, params: [], parts: [{ d: 'M-40 0H-11M11 0H40' }, { d: 'M-11-12V12L11 0Z', f: '#ffc2c2', s: '#c4314b' }, { d: 'M11-12V12M2-15l7-8M5-23h4v4M10-12l7-8M13-20h4v4', s: '#c4314b', w: 1.8 }] },
  { type: 'lamp', name: 'Lamp', group: 'Parts', pins: two, h: 18, value: 'r', params: [{ k: 'r', label: 'Filament resistance', unit: 'Ω', def: 100, min: 1, max: 1e5, log: true }], parts: [{ d: 'M-40 0H-18M18 0H40' }, { d: circ(18), f: '#fff3c0', s: '#a87a10' }, { d: 'M-12.700-12.700L12.700 12.700M-12.700 12.700L12.700-12.700', s: '#a87a10' }] },
  { type: 'switch', name: 'Switch', group: 'Parts', pins: two, h: 18, params: [{ k: 'on', label: 'Closed', unit: '', def: 1, min: 0, max: 1 }], parts: [{ d: 'M-40 0H-20M20 0H40' }, { d: 'M-20 0m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0M20 0m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0', f: '#ffffff' }] },
  { type: 'voltmeter', name: 'Voltmeter', group: 'Meters', pins: two, h: 20, params: [], parts: [{ d: 'M-40 0H-20M20 0H40' }, { d: circ(20), f: '#dcefe1', s: '#2f7d4f' }, { d: 'M-7-8L0 9L7-8', s: '#2f7d4f' }] },
  { type: 'ammeter', name: 'Ammeter', group: 'Meters', pins: two, h: 20, params: [], parts: [{ d: 'M-40 0H-20M20 0H40' }, { d: circ(20), f: '#f6ddea', s: '#a5386c' }, { d: 'M-7 9L0-8L7 9M-4.500 3H4.500', s: '#a5386c' }] },
  { type: 'input', name: 'Input', group: 'Logic', pins: [[40, 0]], h: 16, params: [{ k: 'on', label: 'High', unit: '', def: 1, min: 0, max: 1 }], parts: [{ d: 'M16 0H40' }, { d: 'M-16-14H16V14H-16Z', f: '#eceef4' }] },
  { type: 'clock', name: 'Clock', group: 'Logic', pins: [[40, 0]], h: 16, value: 'f', params: [{ ...F, def: 1, max: 1000 }], parts: [{ d: 'M16 0H40' }, { d: 'M-16-14H16V14H-16Z', f: '#eceef4' }, { d: 'M-11 6V-6H-4V6H4V-6H11V6', w: 1.8 }] },
  { type: 'and', name: 'AND', group: 'Logic', pins: gin, h: 18, params: [], parts: [{ d: inL + 'M18 0H40' }, { d: andB, f: '#cfe3fa', s: '#2a5fb8' }] },
  { type: 'or', name: 'OR', group: 'Logic', pins: gin, h: 18, params: [], parts: [{ d: inO + 'M20 0H40' }, { d: orB, f: '#d5efd9', s: '#2f7d4f' }] },
  { type: 'not', name: 'NOT', group: 'Logic', pins: [[-40, 0], [40, 0]], h: 16, params: [], parts: [{ d: 'M-40 0H-16M24 0H40' }, { d: 'M-16-15V15L16 0Z', f: '#fbe3c0', s: '#a8620f' }, { d: 'M16 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z', f: '#ffffff', s: '#a8620f' }] },
  { type: 'nand', name: 'NAND', group: 'Logic', pins: gin, h: 18, params: [], parts: [{ d: inL + 'M28 0H40' }, { d: andB, f: '#cfe3fa', s: '#2a5fb8' }, { d: bub, f: '#ffffff', s: '#2a5fb8' }] },
  { type: 'nor', name: 'NOR', group: 'Logic', pins: gin, h: 18, params: [], parts: [{ d: inO + 'M28 0H40' }, { d: orB, f: '#d5efd9', s: '#2f7d4f' }, { d: bub, f: '#ffffff', s: '#2f7d4f' }] },
  { type: 'xor', name: 'XOR', group: 'Logic', pins: gin, h: 18, params: [], parts: [{ d: inL + 'M20 0H40' }, { d: orB, f: '#ecdcf8', s: '#7a3fa0' }, { d: xl, s: '#7a3fa0' }] },
  { type: 'xnor', name: 'XNOR', group: 'Logic', pins: gin, h: 18, params: [], parts: [{ d: inL + 'M28 0H40' }, { d: orB, f: '#ecdcf8', s: '#7a3fa0' }, { d: xl, s: '#7a3fa0' }, { d: bub, f: '#ffffff', s: '#7a3fa0' }] },
  { type: 'output', name: 'Output', group: 'Logic', pins: [[-40, 0]], h: 16, params: [], parts: [{ d: 'M-40 0H-14' }, { d: circ(14), f: '#eceef4' }] },
]
export const DEF: Record<string, Def> = Object.fromEntries(DEFS.map(d => [d.type, d]))
/** Three-phase sources: star has a neutral, delta doesn't. */
export const is3 = (t: string) => t === 'three' || t === 'delta'
export const newComp = (id: string, type: string, x: number, y: number, rot = 0): Comp => ({ t: 'comp', id, type, x, y, rot, p: Object.fromEntries(DEF[type].params.map(p => [p.k, p.def])) })
/** How far the pins sit from the middle. Parts drawn longer get longer leads. */
export const span = (c: Comp) => c.len ?? (c.type === 'ground' ? 20 : 40)
/** A part stretched between the two ends of a drag, the way circuit simulators draw them. */
export function dragComp(id: string, type: string, a: Pt, b: Pt, onPin = false): Comp {
  const dx = b[0] - a[0], dy = b[1] - a[1], flat = Math.abs(dx) >= Math.abs(dy), s = Math.sign(flat ? dx : dy) || 1, ang = flat ? (s > 0 ? 0 : 180) : s > 0 ? 90 : 270, run = Math.round(Math.abs(flat ? dx : dy) / 10) * 10
  const c = newComp(id, type, 0, 0), pins = DEF[type].pins, base = span(c), L = pins.length === 1 ? Math.max(base, run) : Math.max(80, run) / 2; if (L !== base) c.len = L
  c.x = a[0] + (flat ? s * L : 0); c.y = a[1] + (flat ? 0 : s * L); c.rot = type === 'ground' ? (ang + 270) % 360 : pins.length === 1 && pins[0][0] > 0 ? (ang + 180) % 360 : ang
  if (pins.length > 2 && onPin) { const p = pinPos(c, 0); c.x += a[0] - p[0]; c.y += a[1] - p[1] } // a gate pulled out of a pin connects to it with its first input
  return c
}
export function pinPos(c: Comp, i: number): Pt {
  const [ux, uy] = DEF[c.type].pins[i], L = span(c), px = Math.sign(ux) * L, py = c.type === 'ground' ? -L : uy, a = c.rot * Math.PI / 180, cs = Math.round(Math.cos(a) * 1e6) / 1e6, sn = Math.round(Math.sin(a) * 1e6) / 1e6
  return [c.x + px * cs - py * sn, c.y + px * sn + py * cs]
}
export function pinDir(c: Comp, i: number): Pt {
  const [px, py] = DEF[c.type].pins[i]; const [dx, dy] = Math.abs(px) >= Math.abs(py) ? [Math.sign(px), 0] : [0, Math.sign(py)]
  const q = ((Math.round(c.rot / 90) % 4) + 4) % 4
  return ([[dx, dy], [-dy, dx], [-dx, -dy], [dy, -dx]] as Pt[])[q]
}
/** Right-angled route between the ends of a wire. */
export function route(w: Wire, comps: Map<string, Comp>): Pt[] {
  const end = (e: Wire['a']): { p: Pt; d: Pt | null } => { const c = e.c ? comps.get(e.c) : undefined; return c && e.pin != null ? { p: pinPos(c, e.pin), d: pinDir(c, e.pin) } : { p: [e.x, e.y], d: null } }
  const A = end(w.a), B = end(w.b), out: Pt[] = [A.p], tail: Pt[] = [B.p]
  const stub = (e: typeof A, o: Pt): Pt => e.d && (o[0] - e.p[0]) * e.d[0] + (o[1] - e.p[1]) * e.d[1] < -0.5 ? [e.p[0] + e.d[0] * 20, e.p[1] + e.d[1] * 20] : e.p
  const a = stub(A, B.p), b = stub(B, A.p); const as = a !== A.p, bs = b !== B.p
  if (as) out.push(a); if (bs) tail.unshift(b)
  if (Math.abs(a[0] - b[0]) > 0.5 && Math.abs(a[1] - b[1]) > 0.5) {
    // after a stub the wire turns sideways, otherwise it keeps going the way the pin points
    const ha = A.d ? (A.d[0] !== 0) !== as : null, hb = B.d ? (B.d[0] !== 0) !== bs : null
    const h1 = ha ?? (hb == null ? true : !hb), h2 = hb ?? !h1
    if (h1 && h2) { const m = (a[0] + b[0]) / 2; out.push([m, a[1]], [m, b[1]]) }
    else if (!h1 && !h2) { const m = (a[1] + b[1]) / 2; out.push([a[0], m], [b[0], m]) }
    else out.push(h1 ? [b[0], a[1]] : [a[0], b[1]])
  }
  // doubling straight back would run through the part, so step around it
  else if (as && A.d && Math.abs(A.d[0] ? a[1] - b[1] : a[0] - b[0]) < 0.5) out.push(...(A.d[0] ? [[a[0], a[1] + 40], [b[0], b[1] + 40]] : [[a[0] + 40, a[1]], [b[0] + 40, b[1]]]) as Pt[])
  else if (bs && B.d && Math.abs(B.d[0] ? a[1] - b[1] : a[0] - b[0]) < 0.5) out.push(...(B.d[0] ? [[a[0], a[1] + 40], [b[0], b[1] + 40]] : [[a[0] + 40, a[1]], [b[0] + 40, b[1]]]) as Pt[])
  const all = [...out, ...tail]
  return all.filter((p, i) => !i || Math.abs(p[0] - all[i - 1][0]) + Math.abs(p[1] - all[i - 1][1]) > 0.01)
}
