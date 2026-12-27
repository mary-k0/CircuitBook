import type { Pt } from '../lib/types'
/** Shapes as SVG paths, so the toolbar shows exactly what lands on the page. */
const poly = (pts: Pt[], w: number, h: number) => 'M' + pts.map(([x, y]) => `${+(x * w).toFixed(2)} ${+(y * h).toFixed(2)}`).join('L') + 'Z'
const reg = (n: number, off = -90): Pt[] => { const p = Array.from({ length: n }, (_, i) => { const a = (off + i * 360 / n) * Math.PI / 180; return [Math.cos(a), Math.sin(a)] as Pt }); const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0, H = Math.max(...ys) - y0; return p.map(([x, y]) => [(x - x0) / W, (y - y0) / H]) }
const starP: Pt[] = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.2 : 0.5; return [0.5 + Math.cos(a) * r * 1.05, 0.525 + Math.sin(a) * r * 1.05] })
export const SHAPES: Record<string, [string, (w: number, h: number) => string]> = {
  line: ['Line', (w, h) => `M0 ${h}L${w} 0`],
  arrow: ['Arrow', (w, h) => arrow([[0, h], [w, 0]])],
  dblarrow: ['Double arrow', (w, h) => arrow([[0, h], [w, 0]], true)],
  rect: ['Rectangle', (w, h) => `M0 0H${w}V${h}H0Z`],
  round: ['Rounded', (w, h) => { const r = Math.min(w, h) * 0.22; return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z` }],
  ellipse: ['Circle', (w, h) => `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 0 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 0 0 ${h / 2}Z`],
  triangle: ['Triangle', (w, h) => poly([[0.5, 0], [1, 1], [0, 1]], w, h)],
  right: ['Right triangle', (w, h) => poly([[0, 0], [1, 1], [0, 1]], w, h)],
  diamond: ['Diamond', (w, h) => poly([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], w, h)],
  para: ['Parallelogram', (w, h) => poly([[0.25, 0], [1, 0], [0.75, 1], [0, 1]], w, h)],
  trap: ['Trapezium', (w, h) => poly([[0.22, 0], [0.78, 0], [1, 1], [0, 1]], w, h)],
  pent: ['Pentagon', (w, h) => poly(reg(5), w, h)], hexa: ['Hexagon', (w, h) => poly(reg(6, 0), w, h)], octa: ['Octagon', (w, h) => poly(reg(8, 22.5), w, h)],
  star: ['Star', (w, h) => poly(starP, w, h)],
  heart: ['Heart', (w, h) => `M${w / 2} ${h}C${-w * 0.35} ${h * 0.45} ${w * 0.1} ${-h * 0.25} ${w / 2} ${h * 0.24}C${w * 0.9} ${-h * 0.25} ${w * 1.35} ${h * 0.45} ${w / 2} ${h}Z`],
  cloud: ['Speech bubble', (w, h) => `M${w * 0.1} 0H${w * 0.9}Q${w} 0 ${w} ${h * 0.14}V${h * 0.62}Q${w} ${h * 0.76} ${w * 0.9} ${h * 0.76}H${w * 0.42}L${w * 0.2} ${h}V${h * 0.76}H${w * 0.1}Q0 ${h * 0.76} 0 ${h * 0.62}V${h * 0.14}Q0 0 ${w * 0.1} 0Z`],
  cube: ['Cube', (w, h) => `M0 ${h * 0.28}L${w * 0.28} 0H${w}V${h * 0.72}L${w * 0.72} ${h}H0ZM0 ${h * 0.28}H${w * 0.72}V${h}M${w * 0.72} ${h * 0.28}L${w} 0`],
  cyl: ['Cylinder', (w, h) => `M0 ${h * 0.13}A${w / 2} ${h * 0.13} 0 0 1 ${w} ${h * 0.13}V${h * 0.87}A${w / 2} ${h * 0.13} 0 0 1 0 ${h * 0.87}ZM0 ${h * 0.13}A${w / 2} ${h * 0.13} 0 0 0 ${w} ${h * 0.13}`],
  axes3: ['3D axes', (w, h) => {
    const o: Pt = [w * 0.4, h * 0.6], a = Math.min(w, h) * 0.06, t = Math.min(w, h) * 0.045
    const ax = ([x, y]: Pt) => { const q = Math.atan2(y - o[1], x - o[0]), p = (s: number) => `${x - a * 1.7 * Math.cos(q + s)} ${y - a * 1.7 * Math.sin(q + s)}`; return `M${o[0]} ${o[1]}L${x} ${y}M${p(0.5)}L${x} ${y}L${p(-0.5)}` }
    const big = Math.min(w, h) > 60, z: Pt = [o[0], 0], y: Pt = [w, o[1]], x: Pt = [0, h]
    const L = big ? `M${z[0] + t * 2.4} ${t * 0.6}h${t * 2}l${-t * 2} ${t * 2.4}h${t * 2}M${y[0] - t * 2.2} ${y[1] + t * 2}l${t} ${t * 1.4}l${t}-${t * 1.4}M${y[0] - t * 1.2} ${y[1] + t * 3.4}v${t * 1.6}M${x[0] + t * 4.8} ${x[1] - t * 2.2}l${t * 2} ${t * 2.4}m0-${t * 2.4}l${-t * 2} ${t * 2.4}` : ''
    return ax(z) + ax(y) + ax(x) + L }],
  axes: ['Graph axes', (w, h) => { const a = Math.min(w, h) * 0.07; return `M${w * 0.1} ${h}V0M${w * 0.1 - a} ${a * 1.5}L${w * 0.1} 0L${w * 0.1 + a} ${a * 1.5}M0 ${h * 0.9}H${w}M${w - a * 1.5} ${h * 0.9 - a}L${w} ${h * 0.9}L${w - a * 1.5} ${h * 0.9 + a}` }],
}
export const LINEAR = ['line', 'arrow', 'dblarrow']
export function arrow([a, b]: Pt[], both = false) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.min(18, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.4)
  const hd = (p: Pt, q: number) => `M${p[0] - L * Math.cos(q - 0.45)} ${p[1] - L * Math.sin(q - 0.45)}L${p[0]} ${p[1]}L${p[0] - L * Math.cos(q + 0.45)} ${p[1] - L * Math.sin(q + 0.45)}`
  return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}` + hd(b, an) + (both ? hd(a, an + Math.PI) : '')
}
export function shapePath(kind: string, w: number, h: number, pts?: number[]): string {
  if (pts) {
    const p: Pt[] = []; for (let i = 0; i < pts.length; i += 2) p.push([pts[i] * w, pts[i + 1] * h])
    if (kind === 'line') return `M${p[0]}L${p[1]}`; if (LINEAR.includes(kind)) return arrow(p, kind === 'dblarrow'); return 'M' + p.map(q => q.join(' ')).join('L') + 'Z'
  }
  return (SHAPES[kind] ?? SHAPES.rect)[1](w, h)
}
export interface Snap { kind: string; x: number; y: number; w: number; h: number; pts?: number[] }
/** Turns a held pen stroke into a clean shape, or null if it doesn't look like one. */
export function recognise(raw: number[]): Snap | null {
  const p: Pt[] = []; for (let i = 0; i < raw.length; i += 3) p.push([raw[i], raw[i + 1]]); if (p.length < 4) return null
  let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (len < 24) return null
  const a = p[0], b = p[p.length - 1], gap = Math.hypot(a[0] - b[0], a[1] - b[1])
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y
  const box = (q: Pt[], kind: string): Snap => { const X = Math.min(...q.map(v => v[0])), Y = Math.min(...q.map(v => v[1])), W = Math.max(1, Math.max(...q.map(v => v[0])) - X), H = Math.max(1, Math.max(...q.map(v => v[1])) - Y); return { kind, x: X, y: Y, w: W, h: H, pts: q.flatMap(v => [(v[0] - X) / W, (v[1] - Y) / H]) } }
  if (gap > len * 0.86) { const c: Pt = [...b]; if (Math.abs(a[0] - b[0]) < gap * 0.06) c[0] = a[0]; if (Math.abs(a[1] - b[1]) < gap * 0.06) c[1] = a[1]; return box([a, c], 'line') }
  if (gap > len * 0.2) return null
  const cx = x + w / 2, cy = y + h / 2, er = p.reduce((s, q) => s + Math.abs(Math.hypot((q[0] - cx) / (w / 2 || 1), (q[1] - cy) / (h / 2 || 1)) - 1), 0) / p.length
  // corners: start from the point farthest from the middle so a corner is always an end of the walk
  let k = 0, far = 0; p.forEach((q, i) => { const d = Math.hypot(q[0] - cx, q[1] - cy); if (d > far) { far = d; k = i } })
  const ring = [...p.slice(k), ...p.slice(0, k)]; const cs = rdp([...ring, ring[0]], Math.max(w, h) * 0.11).slice(0, -1)
  if (cs.length === 4) { // nearly square to the page becomes a true rectangle
    const sk = cs.reduce((s, q) => s + Math.min(Math.abs(q[0] - x), Math.abs(q[0] - x - w)) + Math.min(Math.abs(q[1] - y), Math.abs(q[1] - y - h)), 0) / 4
    if (sk < Math.max(w, h) * 0.13 && er > 0.07) { const s = Math.abs(w - h) < Math.max(w, h) * 0.12 ? (w + h) / 2 : 0; return { kind: 'rect', x, y, w: s || w, h: s || h } }
  }
  if (er < 0.1) { const s = Math.abs(w - h) < Math.max(w, h) * 0.16 ? (w + h) / 2 : 0; return s ? { kind: 'ellipse', x: cx - s / 2, y: cy - s / 2, w: s, h: s } : { kind: 'ellipse', x, y, w, h } }
  if (cs.length >= 3 && cs.length <= 6) return box(cs, 'poly')
  return null
}
/** The clean outline as pen points, so a tidied shape stays ordinary ink. */
export function snapPoints(s: Snap): Pt[] {
  if (s.kind === 'ellipse') { const n = Math.max(28, Math.round((s.w + s.h) * 0.5)); return Array.from({ length: n + 2 }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return [s.x + s.w / 2 + Math.cos(a) * s.w / 2, s.y + s.h / 2 + Math.sin(a) * s.h / 2] as Pt }) }
  const c: Pt[] = []; if (s.pts) for (let i = 0; i < s.pts.length; i += 2) c.push([s.x + s.pts[i] * s.w, s.y + s.pts[i + 1] * s.h]); else c.push([s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h])
  // closed shapes start halfway along a side, so every corner joins properly
  if (s.kind !== 'line') { const m: Pt = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2]; c.push(c.shift()!); c.unshift(m); c.push([...m]) }
  const out: Pt[] = [c[0]]; for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]) }
  return out
}
function rdp(p: Pt[], e: number): Pt[] {
  if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0
  for (let i = 1; i < p.length - 1; i++) { const d = L < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > m) { m = d; k = i } }
  return m > e ? [...rdp(p.slice(0, k + 1), e).slice(0, -1), ...rdp(p.slice(k), e)] : [a, b]
}
