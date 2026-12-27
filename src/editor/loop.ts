import type { Item, Settings, Stroke } from '../lib/types'
type Pt = [number, number]
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const inside = (p: Pt, poly: Pt[]) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > p[1] !== yj > p[1] && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) r = !r } return r }
/** Handwriting: pen strokes, but not highlighter. */
export const isInk = (i: Item): i is Stroke => i.t === 'stroke' && i.pen !== 'highlighter'
/** The strokes a line goes around. */
export const inLoop = (ink: Stroke[], L: Pt[]): Stroke[] => L.length < 4 ? [] : ink.filter(i => { let n = 0; for (let k = 0; k < i.pts.length; k += 3) if (inside([i.pts[k], i.pts[k + 1]], L)) n++; return n > i.pts.length / 3 * 0.55 })
/** Colour, thickness and size, each only when it's switched on. Size keeps the group on its line and leaves the thickness alone. */
export function restyled(items: Item[], ids: Set<string>, r: Settings['restyle']): Item[] {
  const s = r.useScale ? r.scale : 1; let x = Infinity, y = -Infinity
  for (const i of items) if (i.t === 'stroke' && ids.has(i.id)) for (let k = 0; k < i.pts.length; k += 3) { x = Math.min(x, i.pts[k]); y = Math.max(y, i.pts[k + 1]) }
  return items.map(i => i.t !== 'stroke' || !ids.has(i.id) ? i : { ...i, ...(s === 1 ? {} : { pts: i.pts.map((v, k) => k % 3 === 0 ? x + (v - x) * s : k % 3 === 1 ? y + (v - y) * s : v) }), ...(r.useColor ? { color: r.color } : {}), ...(r.useWidth ? { width: r.width } : {}) })
}
