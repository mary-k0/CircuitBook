/* Ink that runs from one page onto another is kept as one piece per page, each a little longer than its page so the join doesn't show. */
import type { Pt, Stroke, Tape } from '../lib/types'
/** The parts of a line that lie on a page of this size, once its points are moved by `d`. */
export function onPage<T extends Stroke | Tape>(k: T, d: Pt, w: number, h: number): number[][] {
  const st = k.t === 'stroke' ? 3 : 2, n = k.pts.length / st, m = k.width * 2 + 30, pts = k.pts.map((v, i) => i % st === 0 ? v + d[0] : i % st === 1 ? v + d[1] : v), at = (i: number): Pt => [pts[i * st], pts[i * st + 1]]
  const inside = (p: Pt, g: number) => p[0] > -g && p[1] > -g && p[0] < w + g && p[1] < h + g, touches = (a: Pt, b: Pt) => { const c = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let q = 0; q <= c; q++) if (inside([a[0] + (b[0] - a[0]) * q / c, a[1] + (b[1] - a[1]) * q / c], 0)) return true; return false }
  let on = n === 1 && inside(at(0), 0); for (let i = 1; i < n && !on; i++) on = touches(at(i - 1), at(i)); if (!on) return []
  if (n < 9 || (k.t === 'stroke' && k.still)) return [pts]
  const keep = Array.from({ length: n }, (_, i) => inside(at(i), m)), out: number[][] = []; let run: number[] | null = null
  for (let i = 0; i < n; i++) { if (keep[i] || keep[i - 1] || keep[i + 1]) (run ??= []).push(...pts.slice(i * st, i * st + st)); else if (run) { out.push(run); run = null } } if (run) out.push(run)
  return out.filter(r => { for (let i = st; i < r.length; i += st) if (touches([r[i - st], r[i - st + 1]], [r[i], r[i + 1]])) return true; return false })
}
