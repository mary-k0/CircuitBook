import type { Item, Pt } from '../lib/types'
import { bounds } from './render'
/** True for a tight zigzag, the kind used to cross something out. */
export function isScribble(pts: number[]): boolean {
  const p: Pt[] = []; for (let i = 0; i < pts.length; i += 3) { const q: Pt = [pts[i], pts[i + 1]], l = p[p.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 2) p.push(q) }
  if (p.length < 12) return false; let L = 0, mx = 0, my = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); for (const q of p) { mx += q[0] / p.length; my += q[1] / p.length }
  // the direction the strokes run in
  let sxx = 0, syy = 0, sxy = 0; for (let i = 1; i < p.length; i++) { const x = p[i][0] - p[i - 1][0], y = p[i][1] - p[i - 1][1]; sxx += x * x; syy += y * y; sxy += x * y } const a = Math.atan2(2 * sxy, sxx - syy) / 2, u = p.map(q => (q[0] - mx) * Math.cos(a) + (q[1] - my) * Math.sin(a)), span = Math.max(...u) - Math.min(...u); if (span < 14) return false
  let turns = 0, ext = u[0], dir = 0; for (const v of u) { if (dir >= 0 && v > ext || dir <= 0 && v < ext) { if (!dir && Math.abs(v - u[0]) > span * 0.25) dir = v > u[0] ? 1 : -1; if (dir) ext = v } else if (dir && Math.abs(v - ext) > span * 0.3) { turns++; dir = -dir; ext = v } }
  return turns >= 4 && L > span * 3.4
}
/** What a scribble crosses out: things that lie mostly under it. Ink goes first, highlighter only when there's no ink. */
export function crossedOut(pts: number[], items: Item[]): Set<string> {
  const xs: number[] = [], ys: number[] = []; for (let i = 0; i < pts.length; i += 3) { xs.push(pts[i]); ys.push(pts[i + 1]) } const pad = 5, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad, R = 13
  const near = (x: number, y: number) => { if (x < x0 || x > x1 || y < y0 || y > y1) return false; for (let i = 3; i < pts.length; i += 3) { const ax = pts[i - 3], ay = pts[i - 2], dx = pts[i] - ax, dy = pts[i + 1] - ay, l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; if (Math.hypot(x - ax - u * dx, y - ay - u * dy) < R) return true } return false }
  const ink = new Set<string>(), hi = new Set<string>()
  for (const i of items) {
    if (i.t === 'stroke') { let n = 0, m = 0; for (let k = 0; k < i.pts.length; k += 3) { m++; if (near(i.pts[k], i.pts[k + 1])) n++ } if (n >= m * 0.6) (i.pen === 'highlighter' ? hi : ink).add(i.id) }
    else if (i.t === 'shape' || i.t === 'text') { const b = bounds(i); if (b.x > x0 && b.x + b.w < x1 && b.y > y0 && b.y + b.h < y1) ink.add(i.id) }
  }
  return ink.size ? ink : hi
}
