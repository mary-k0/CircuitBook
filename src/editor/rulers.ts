import type { Pt, RulerSet } from '../lib/types'
import { MM } from '../lib/util'
/* Drawing guides. Everything here is in world units, with 0,0 at the middle of the guide. */
export interface Ruler { x: number; y: number; a: number }
export type RulerKind = RulerSet['kind']
export const RULERS: Record<RulerKind, string> = { straight: 'Ruler', set45: '45° set square', set60: '30/60° set square', protractor: 'Protractor', circle: 'Circle' }
/** An edge the pen can follow: a straight side or a round one. */
export type Edge = { k: 'line'; p: Pt; d: Pt; len: number } | { k: 'arc'; c: Pt; r: number; half: boolean; a: number }
const rot = (p: Pt, a: number): Pt => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c] }
/** Corners of the straight-sided guides. */
export function corners(s: RulerSet): Pt[] {
  if (s.kind === 'straight') { const l = s.len * MM / 2, h = s.width * MM / 2; return [[-l, -h], [l, -h], [l, h], [-l, h]] }
  if (s.kind === 'set45') { const q = s.size * MM; return [[-q / 3, -q * 2 / 3], [q * 2 / 3, q / 3], [-q / 3, q / 3]] }
  if (s.kind === 'set60') { const w = s.size * MM, h = w / Math.sqrt(3); return [[-w / 3, -h * 2 / 3], [w * 2 / 3, h / 3], [-w / 3, h / 3]] }
  return []
}
export const radius = (s: RulerSet) => s.size * MM / 2
/** Half the width and height of the box around a guide, before it is turned. */
export function extent(s: RulerSet): Pt { const c = corners(s); if (c.length) return [Math.max(...c.map(p => Math.abs(p[0]))), Math.max(...c.map(p => Math.abs(p[1])))]; return [radius(s), radius(s)] }
export function edges(r: Ruler, s: RulerSet): Edge[] {
  const a = r.a * Math.PI / 180, w = (p: Pt): Pt => { const q = rot(p, a); return [q[0] + r.x, q[1] + r.y] }, line = (p: Pt, q: Pt): Edge => { const A = w(p), B = w(q), l = Math.hypot(B[0] - A[0], B[1] - A[1]); return { k: 'line', p: A, d: [(B[0] - A[0]) / l, (B[1] - A[1]) / l], len: l } }
  const c = corners(s); if (s.kind === 'straight') return [line(c[0], c[1]), line(c[3], c[2])]; if (c.length) return c.map((p, i) => line(p, c[(i + 1) % c.length]))
  const R = radius(s), arc: Edge = { k: 'arc', c: [r.x, r.y], r: R, half: s.kind === 'protractor', a }; return s.kind === 'protractor' ? [arc, line([-R, 0], [R, 0])] : [arc]
}
/** The closest point on an edge. */
export function onEdge(e: Edge, p: Pt): Pt {
  if (e.k === 'line') { const u = (p[0] - e.p[0]) * e.d[0] + (p[1] - e.p[1]) * e.d[1]; return [e.p[0] + u * e.d[0], e.p[1] + u * e.d[1]] }
  let t = Math.atan2(p[1] - e.c[1], p[0] - e.c[0]); if (e.half) { let l = t - e.a; l = Math.atan2(Math.sin(l), Math.cos(l)); if (l > 0) l = l > Math.PI / 2 ? -Math.PI : 0; t = l + e.a }
  return [e.c[0] + Math.cos(t) * e.r, e.c[1] + Math.sin(t) * e.r]
}
/** The edge within reach of the pen, if any. */
export function nearEdge(es: Edge[], p: Pt, reach: number): Edge | null {
  let b: Edge | null = null, d = reach; for (const e of es) { if (e.k === 'line') { const u = (p[0] - e.p[0]) * e.d[0] + (p[1] - e.p[1]) * e.d[1]; if (u < -10 || u > e.len + 10) continue } const q = onEdge(e, p), k = Math.hypot(q[0] - p[0], q[1] - p[1]); if (k < d) { d = k; b = e } } return b
}
/** Points between two spots on a round edge, so quick strokes stay round. */
export function along(e: Edge, a: Pt, b: Pt): Pt[] {
  if (e.k === 'line') return [b]; const t0 = Math.atan2(a[1] - e.c[1], a[0] - e.c[0]); let d = Math.atan2(b[1] - e.c[1], b[0] - e.c[0]) - t0; d = Math.atan2(Math.sin(d), Math.cos(d)); const n = Math.max(1, Math.ceil(Math.abs(d) * e.r / 6))
  return Array.from({ length: n }, (_, i) => { const t = t0 + d * (i + 1) / n; return [e.c[0] + Math.cos(t) * e.r, e.c[1] + Math.sin(t) * e.r] as Pt })
}
