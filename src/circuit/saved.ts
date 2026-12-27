/* Diagrams kept in the simulator's library, built from numbers instead of a circuit. */
import type { Diagram, Item } from '../lib/types'
import { uid } from '../lib/util'
import { dragComp } from './parts'
import { locus, locusSVG, locusView, netPhasors, phasorSVG, pointsSVG, polar, readNet, varies, viewFor } from './phasor'
export type Values = Diagram['rlc']
export const newDiagram = (k: Diagram['k']): Diagram => ({ k, own: true, arrows: [{ id: 'a', s: 'V', sub: '', unit: 'V', z: [10, 0] }, { id: 'b', s: 'I', sub: '', unit: 'A', z: polar(2, -35) }], rlc: { join: 'series', v: 230, f: 50, r: 50, l: 0.1, c: 0 }, vary: 0, want: 'I', pts: [{ id: 'a', z: polar(1, -80) }, { id: 'b', z: polar(4, -45) }, { id: 'c', z: polar(5, -20) }], unit: 'A', circle: true })
/** A plain series or parallel circuit with these values. A part whose value is 0 is left out. */
export function valueItems(q: Values): Item[] {
  const parts = ([['resistor', 'r', q.r], ['inductor', 'l', q.l], ['capacitor', 'c', q.c]] as const).filter(p => p[2] > 0), id = uid(), out: Item[] = [], wire = (ax: number, ay: number, bx: number, by: number) => out.push({ t: 'wire', id: id + out.length, a: { x: ax, y: ay }, b: { x: bx, y: by } })
  if (!parts.length || !(q.v > 0) || !(q.f > 0)) return []
  const src = dragComp(id + 's', 'ac', [-200, 0], [-200, 160]); Object.assign(src.p, { v: q.v * Math.SQRT2, f: q.f }); out.push(src); const end = -200 + 120 * parts.length
  parts.forEach(([t, k, v], i) => { const x = -200 + 120 * i, c = q.join === 'series' ? dragComp(id + t, t, [x, 0], [x + 120, 0]) : dragComp(id + t, t, [x + 120, 0], [x + 120, 160]); c.p[k] = v; out.push(c) })
  if (q.join === 'series') { wire(end, 0, end, 160); wire(end, 160, -200, 160) } else { wire(-200, 0, end, 0); wire(end, 160, -200, 160) } return out
}
export function diagramSVG(d: Diagram): string | null {
  if (d.k === 'phasor' && d.own) return phasorSVG(d.arrows, viewFor(d.arrows)); if (d.k === 'locus' && d.own) return pointsSVG(d.pts, d.unit, d.circle)
  const n = readNet(valueItems(d.rlc)); if (!n) return null; if (d.k === 'phasor') { const p = netPhasors(n); return phasorSVG(p, viewFor(p)) }
  const l = varies(n), v = l[d.vary] ?? l[0], q = locus(n, v, d.want); return locusSVG(q, locusView(q, d.want), v, d.want, { at: q.now })
}
