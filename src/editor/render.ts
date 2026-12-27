import { getStroke } from 'perfect-freehand'
import type { BookBit, Comp, Item, PenId, Pt, Shape, Stroke, Tape, TextItem, Wire } from '../lib/types'
import { DEF, is3, pinPos, route, span } from '../circuit/parts'
import type { Sim } from '../circuit/solver'
import { blobURL } from '../lib/db'
import { fmtUnit, hexA } from '../lib/util'
import { shapePath } from './shapes'
import { tapeTile } from './tape'
type C = CanvasRenderingContext2D
export const PENS: Record<PenId, { name: string; min: number; max: number; opt?: any }> = {
  fountain: { name: 'Fountain pen', min: 1, max: 12, opt: { thinning: 0.6, smoothing: 0.5, streamline: 0.42 } },
  ballpoint: { name: 'Ballpoint', min: 0.8, max: 8, opt: { thinning: 0.14, smoothing: 0.5, streamline: 0.4 } },
  technical: { name: 'Technical pen', min: 0.5, max: 8, opt: { thinning: 0, smoothing: 0.5, streamline: 0.35 } },
  pencil: { name: 'Pencil', min: 1, max: 12, opt: { thinning: 0.4, smoothing: 0.4, streamline: 0.3 } },
  calligraphy: { name: 'Calligraphy', min: 2, max: 24 },
  brush: { name: 'Brush', min: 2, max: 40, opt: { thinning: 0.82, smoothing: 0.6, streamline: 0.5, start: { taper: 14 }, end: { taper: 24 } } },
  liner: { name: 'Straight lines', min: 0.8, max: 14 },
  highlighter: { name: 'Highlighter', min: 6, max: 60 },
}
const paths = new WeakMap<object, Path2D>()
export function smooth(pts: number[], step = 3): Path2D {
  const p = new Path2D(), n = pts.length / step; if (!n) return p; p.moveTo(pts[0], pts[1])
  if (n < 3) { p.lineTo(pts[(n - 1) * step] + 0.01, pts[(n - 1) * step + 1]); return p }
  for (let i = 1; i < n - 1; i++) { const x = pts[i * step], y = pts[i * step + 1]; p.quadraticCurveTo(x, y, (x + pts[(i + 1) * step]) / 2, (y + pts[(i + 1) * step + 1]) / 2) }
  p.lineTo(pts[(n - 1) * step], pts[(n - 1) * step + 1]); return p
}
function outline(s: Stroke, live: boolean): Path2D {
  if (s.pen === 'highlighter' || s.pen === 'liner') return smooth(s.pts)
  if (s.pen === 'calligraphy') {
    const p = new Path2D(), h = s.width / 2, nx = h * 0.77, ny = -h * 0.64, q = s.pts
    for (let i = 0; i < Math.max(3, q.length - 3); i += 3) { const j = Math.min(i + 3, q.length - 3), k = 0.55 + q[i + 2] * 0.9, m = 0.55 + q[j + 2] * 0.9; const x = q[i], y = q[i + 1], X = q[j] + (i === j ? 1 : 0), Y = q[j + 1]
      // keep every quad wound the same way so overlaps never cancel out
      const cr = (X - x) * ny - (Y - y) * nx, g = cr > 0 ? 1 : -1; p.moveTo(x + g * nx * k, y + g * ny * k); p.lineTo(X + g * nx * m, Y + g * ny * m); p.lineTo(X - g * nx * m, Y - g * ny * m); p.lineTo(x - g * nx * k, y - g * ny * k); p.closePath() }
    return p
  }
  const pts: [number, number, number][] = []; let flat = true; for (let i = 0; i < s.pts.length; i += 3) { pts.push([s.pts[i], s.pts[i + 1], s.pts[i + 2]]); if (s.pts[i + 2] !== 0.5) flat = false }
  const o = s.still ? getStroke(pts, { size: s.width * 1.1, thinning: PENS[s.pen].opt.thinning, smoothing: 0, streamline: 0, simulatePressure: false, last: true }) : getStroke(pts, { size: s.width * (s.pen === 'fountain' ? 1.35 : s.pen === 'brush' ? 1.5 : 1.1), ...PENS[s.pen].opt, simulatePressure: flat, last: !live })
  const p = new Path2D(); if (!o.length) return p; p.moveTo((o[0][0] + o[o.length - 1][0]) / 2, (o[0][1] + o[o.length - 1][1]) / 2)
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) } p.closePath(); return p
}
let grain: HTMLCanvasElement | null = null; const grains = new Map<string, HTMLCanvasElement>()
function pencilFill(c: C, color: string) {
  let t = grains.get(color); if (!t) { t = document.createElement('canvas'); t.width = t.height = 64; const g = t.getContext('2d')!; let s = 7; g.fillStyle = color; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { s = (s * 16807) % 2147483647; g.globalAlpha = 0.35 + 0.6 * (s / 2147483647); g.fillRect(x, y, 1, 1) } grains.set(color, t) } grain = t
  const p = c.createPattern(grain, 'repeat')!; p.setTransform(new DOMMatrix().scale(0.6)); return p
}
export const dashes = (d: Stroke['dash'], w: number) => d === 'dashed' ? [w * 3 + 6, w * 2 + 5] : d === 'dotted' ? [0.01, w * 2 + 3] : []
export function drawStroke(c: C, s: Stroke, dark = false, live = false) {
  let p = live ? undefined : paths.get(s); if (!p) { p = outline(s, live); if (!live) paths.set(s, p) }
  if (s.pen === 'highlighter') { c.save(); c.globalCompositeOperation = dark ? 'source-over' : 'multiply'; c.globalAlpha = dark ? 0.38 : 0.6; c.strokeStyle = s.color; c.lineWidth = s.width; c.lineCap = 'butt'; c.lineJoin = 'round'; c.stroke(p); c.restore(); if (s.ear) { const b = bounds(s); drawEar(c, b.x + b.w - s.width / 2, b.y, Math.min(30, Math.max(16, s.width * 0.9)), s.color) } return }
  if (s.pen === 'liner') { c.save(); c.strokeStyle = s.color; c.lineWidth = s.width; c.lineCap = s.dash === 'dashed' ? 'butt' : 'round'; c.setLineDash(dashes(s.dash, s.width)); c.stroke(p); c.restore(); return }
  c.fillStyle = s.pen === 'pencil' ? pencilFill(c, s.color) : s.color; c.fill(p)
}
function ribbon(pts: number[], w: number): Path2D {
  const L: Pt[] = [], R: Pt[] = [], n = pts.length / 2; const P = (i: number): Pt => [pts[i * 2], pts[i * 2 + 1]]
  for (let i = 0; i < n; i++) { const a = P(Math.max(0, i - 1)), b = P(Math.min(n - 1, i + 1)), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * w / 2, ny = (b[0] - a[0]) / d * w / 2, q = P(i); L.push([q[0] + nx, q[1] + ny]); R.push([q[0] - nx, q[1] - ny]) }
  const p = new Path2D(); [...L, ...R.reverse()].forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); return p
}
export function drawTape(c: C, t: Tape) {
  let p = paths.get(t); if (!p) { p = t.revealed ? ribbon(t.pts, t.width) : smooth(t.pts, 2); paths.set(t, p) }
  if (t.revealed) { c.save(); c.fillStyle = hexA(t.color, 0.1); c.fill(p); c.strokeStyle = t.color; c.lineWidth = 1.6; c.setLineDash([6, 4]); c.stroke(p); c.restore(); return }
  const f = c.createPattern(tapeTile(t.pattern, t.color), 'repeat')!, dx = t.pts[t.pts.length - 2] - t.pts[0], dy = t.pts[t.pts.length - 1] - t.pts[1]
  f.setTransform(new DOMMatrix().translate(t.pts[0], t.pts[1]).rotate(Math.atan2(dy, dx) * 180 / Math.PI).scale(0.34)); c.save(); c.strokeStyle = f; c.lineWidth = t.width; c.lineCap = 'butt'; c.lineJoin = 'round'; c.stroke(p); c.restore()
}
export function drawShape(c: C, s: Shape) {
  let p = paths.get(s); if (!p) { p = new Path2D(shapePath(s.kind, s.w, s.h, s.pts)); paths.set(s, p) }
  c.save(); c.translate(s.x + s.w / 2, s.y + s.h / 2); c.rotate(s.rot * Math.PI / 180); c.translate(-s.w / 2, -s.h / 2); if (s.fill) { c.fillStyle = hexA(s.color, 0.2); c.fill(p) } c.strokeStyle = s.color; c.lineWidth = s.width; c.lineCap = c.lineJoin = 'round'; c.stroke(p); c.restore()
}
const imgs = new Map<string, HTMLImageElement | null>()
const waiting = new Set<() => void>(); export const onImage = () => waiting.forEach(f => f()); export const setOnImage = (f: () => void) => { waiting.add(f); return () => { waiting.delete(f) } }
export function image(blob: string): HTMLImageElement | null {
  const i = imgs.get(blob); if (i !== undefined) return i; imgs.set(blob, null)
  blobURL(blob).then(u => { if (!u) return; const m = new Image(); m.onload = () => { imgs.set(blob, m); onImage() }; m.src = u }); return null
}
/** Resolves once every picture used by these items is ready, for exports and thumbnails. */
export async function preload(items: Item[]) { for (const i of items) if (i.t === 'image') for (let k = 0; k < 60 && !image(i.blob); k++) await new Promise(r => setTimeout(r, 30)) }
const partPath = new Map<string, Path2D>(); const pp = (d: string) => { let p = partPath.get(d); if (!p) { p = new Path2D(d); partPath.set(d, p) } return p }
export function drawComp(c: C, k: Comp, colored: boolean, ink: string, sim?: Sim | null) {
  const d = DEF[k.type]; if (!d) return; c.save(); c.translate(k.x, k.y); c.rotate(k.rot * Math.PI / 180); c.lineCap = c.lineJoin = 'round'
  const glow = sim && (k.type === 'lamp' ? Math.min(1, Math.abs(sim.v(k.id) * sim.i(k.id)) / 0.5) : k.type === 'led' ? Math.min(1, Math.max(0, sim.i(k.id)) / 0.01) : 0)
  if (glow && glow > 0.02) { const g = c.createRadialGradient(0, 0, 4, 0, 0, 46), h = k.type === 'led' ? '#ff4d4d' : '#ffd23d'; g.addColorStop(0, hexA(h, 0.85 * glow)); g.addColorStop(1, hexA(h, 0)); c.fillStyle = g; c.fillRect(-46, -46, 92, 92) }
  const on = k.type === 'input' ? !!k.p.on : (k.type === 'output' || k.type === 'clock') && sim ? sim.isHigh(k.id) : false
  const base = k.type === 'ground' ? 20 : 40, L = span(k); if (L > base) { c.strokeStyle = colored && k.type === 'resistor' ? '#8a5a1c' : colored && k.type === 'inductor' ? '#7a3fa0' : ink; c.lineWidth = 2; c.beginPath(); for (const [x, y] of d.pins) if (k.type === 'ground') { c.moveTo(0, -20); c.lineTo(0, -L) } else { c.moveTo(x, y); c.lineTo(Math.sign(x) * L, y) } c.stroke() }
  d.parts.forEach((q, i) => { const p = pp(q.d); if (q.f && (colored || (on && i === 1))) { c.fillStyle = on && i === 1 ? '#6fd08c' : q.f; c.fill(p) } if (q.s !== 'none') { c.strokeStyle = colored && q.s ? q.s : ink; c.lineWidth = q.w ?? 2; c.stroke(p) } })
  if (k.type === 'switch') { c.strokeStyle = ink; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-17, -1); if (k.p.on) c.lineTo(17, -1); else c.lineTo(14, -16); c.stroke() }
  const upright = () => c.rotate(-k.rot * Math.PI / 180); c.textAlign = 'center'; c.textBaseline = 'middle'
  if (k.type === 'input' || k.type === 'output') { upright(); c.fillStyle = on ? '#0d3a1c' : colored ? '#2a2c36' : ink; c.font = '700 15px "JetBrains Mono Variable", monospace'; c.fillText(k.type === 'output' && !sim ? '?' : on ? '1' : '0', 0, 1) }
  else if (d.value || k.type === 'voltmeter' || k.type === 'ammeter') {
    upright(); const side = Math.round(k.rot / 90) % 2 !== 0; let txt = d.value ? fmtUnit(k.p[d.value], d.params.find(p => p.k === d.value)!.unit) : ''
    if (k.type === 'ac' || is3(k.type)) txt += ', ' + fmtUnit(k.p.f, 'Hz'); if (k.p.ph) txt += `, ${k.p.ph}°`; if (sim && k.type === 'voltmeter') txt = fmtUnit(sim.v(k.id), 'V'); if (sim && k.type === 'ammeter') txt = fmtUnit(sim.i(k.id), 'A')
    if (txt) { c.fillStyle = ink; c.font = '600 11px "JetBrains Mono Variable", monospace'; if (side) { c.textAlign = 'left'; c.fillText(txt, d.h + 6, 0) } else c.fillText(txt, 0, d.h + 11) }
  }
  c.restore()
}
export function drawWire(c: C, w: Wire, comps: Map<string, Comp>, ink: string) { const r = route(w, comps); c.strokeStyle = ink; c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.beginPath(); r.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke() }
export function drawJunctions(c: C, sim: Sim, ink: string) { const n = new Map<string, number>(); for (const s of sim.segs) for (const p of [s.pts[0], s.pts[s.pts.length - 1]]) { const k = Math.round(p[0]) + ',' + Math.round(p[1]); n.set(k, (n.get(k) ?? 0) + 1) } for (const q of sim.comps) DEF[q.type].pins.forEach((_, i) => { const p = pinPos(q, i), k = Math.round(p[0]) + ',' + Math.round(p[1]); n.set(k, (n.get(k) ?? 0) + 1) }); c.fillStyle = ink; for (const [k, v] of n) if (v > 2) { const [x, y] = k.split(',').map(Number); c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill() } }
export const FONT = '"Plus Jakarta Sans Variable", sans-serif'
/** Fonts for text boxes. All of them come with the app or with Android. */
export const FONTS: Record<string, [string, string]> = { clean: ['Clean', FONT], title: ['Headline', '"Bricolage Grotesque Variable", sans-serif'], serif: ['Book', 'Georgia, "Noto Serif", serif'], script: ['Script', '"Dancing Script", "Segoe Script", cursive'], mono: ['Typewriter', '"JetBrains Mono Variable", monospace'] }
export const textFamily = (i: { font?: string }) => (FONTS[i.font ?? 'clean'] ?? FONTS.clean)[1]
export const textFont = (i: { size: number; font?: string; b?: boolean; i?: boolean }) => `${i.i ? 'italic ' : ''}${i.b ? 800 : 500} ${i.size}px ${textFamily(i)}`
let ruler: C | null = null
/** The same text box, tall enough for its words. */
export function fitText(i: TextItem): TextItem { ruler ??= document.createElement('canvas').getContext('2d')!; ruler.font = textFont(i); return { ...i, h: wrapText(ruler, i.text, i.w).length * i.size * 1.35 } }
function drawText(c: C, i: TextItem) {
  c.save(); c.translate(i.x + i.w / 2, i.y + i.h / 2); c.rotate(i.rot * Math.PI / 180); c.font = textFont(i); c.textBaseline = 'top'; const lh = i.size * 1.35, T = Math.max(1, i.size / 15)
  wrapText(c, i.text, i.w).forEach((l, k) => { const w = c.measureText(l).width, x = -i.w / 2 + (i.align === 'center' ? (i.w - w) / 2 : i.align === 'right' ? i.w - w : 0), y = -i.h / 2 + k * lh; if (i.bg && l.trim()) { c.fillStyle = i.bg; c.beginPath(); c.roundRect(x - i.size * 0.25, y - i.size * 0.14, w + i.size * 0.5, lh, i.size * 0.18); c.fill() } c.fillStyle = i.color; c.fillText(l, x, y); if (i.u) c.fillRect(x, y + i.size * 1.08, w, T); if (i.s) c.fillRect(x, y + i.size * 0.58, w, T) }); c.restore()
}
/** The colour of the folded corner, taken from the newest highlight that folds the page. */
export const earOf = (items: Item[]): string | null => { for (let k = items.length - 1; k >= 0; k--) { const i = items[k]; if (i.t === 'stroke' && i.ear) return i.color } return null }
/** A folded corner whose tip is the top right of the page, or of a highlight. */
export function drawEar(c: C, x: number, y: number, s: number, color: string, behind?: string, left = false) {
  c.save(); if (left) { c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0) } c.lineJoin = 'round'; if (behind) { c.fillStyle = behind; c.beginPath(); c.moveTo(x - s, y - 1); c.lineTo(x + 1, y - 1); c.lineTo(x + 1, y + s); c.closePath(); c.fill() }
  c.shadowColor = 'rgba(20,16,30,.35)'; c.shadowBlur = s * 0.25; c.shadowOffsetX = -s * 0.04; c.shadowOffsetY = s * 0.06; c.fillStyle = color; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.86, y + s * 0.86); c.closePath(); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = behind ? 'rgba(20,16,30,.14)' : 'rgba(20,16,30,.26)'; c.fill(); c.restore()
}
/** The printed text and pictures of an imported book. */
export function drawBook(c: C, bits: BookBit[], dark: boolean) {
  c.save(); c.fillStyle = dark ? '#e9ecf4' : '#22242b'; c.textBaseline = 'top'; c.textAlign = 'left'
  for (const b of bits) if (b.img) { const m = image(b.img); if (m) c.drawImage(m, b.x, b.y, b.w!, b.h!) } else { c.font = `${b.i ? 'italic ' : ''}${b.b ? 700 : 400} ${b.s}px ${FONT}`; c.fillText(b.t!, b.x, b.y + b.s! * 0.2) } c.restore()
}
export async function preloadBook(bits: BookBit[] = []) { for (const b of bits) if (b.img) for (let k = 0; k < 60 && !image(b.img); k++) await new Promise(r => setTimeout(r, 30)) }
export function wrapText(c: C, text: string, w: number): string[] { const out: string[] = []; for (const para of text.split('\n')) { let l = ''; for (const word of para.split(' ')) { const t = l ? l + ' ' + word : word; if (l && c.measureText(t).width > w) { out.push(l); l = word } else l = t } out.push(l) } return out }
export interface Opt { dark: boolean; colored: boolean; sim?: Sim | null; skip?: Set<string>; hideTape?: boolean }
export function drawItems(c: C, items: Item[], o: Opt, vis?: (i: Item) => boolean) {
  const ink = o.dark ? '#eef2fb' : '#23262f', comps = new Map(items.filter((i): i is Comp => i.t === 'comp').map(i => [i.id, i])); const tapes: Tape[] = []
  for (const i of items) {
    if (o.skip?.has(i.id) || (vis && !vis(i))) continue
    switch (i.t) {
      case 'stroke': drawStroke(c, i, o.dark); break
      case 'tape': tapes.push(i); break
      case 'shape': drawShape(c, i); break
      case 'image': { const m = image(i.blob); c.save(); c.translate(i.x + i.w / 2, i.y + i.h / 2); c.rotate(i.rot * Math.PI / 180); if (m) c.drawImage(m, -i.w / 2, -i.h / 2, i.w, i.h); else { c.fillStyle = hexA('#808898', 0.2); c.fillRect(-i.w / 2, -i.h / 2, i.w, i.h) } c.restore(); break }
      case 'text': drawText(c, i); break
      case 'wire': drawWire(c, i, comps, o.colored && !o.dark ? '#3a4668' : ink); break
      case 'comp': drawComp(c, i, o.colored, ink, o.sim); break
    }
  }
  if (!o.hideTape) for (const t of tapes) drawTape(c, t) // tape always covers what's beneath it
}
export interface Box { x: number; y: number; w: number; h: number }
const boxes = new WeakMap<object, Box>()
export function bounds(i: Item, comps?: Map<string, Comp>): Box {
  if (i.t !== 'wire') { const b = boxes.get(i); if (b) return b }
  let b: Box
  if (i.t === 'stroke' || i.t === 'tape') { const st = i.t === 'stroke' ? 3 : 2; let a = Infinity, d = Infinity, e = -Infinity, f = -Infinity; for (let k = 0; k < i.pts.length; k += st) { a = Math.min(a, i.pts[k]); e = Math.max(e, i.pts[k]); d = Math.min(d, i.pts[k + 1]); f = Math.max(f, i.pts[k + 1]) } const m = i.width / 2; b = { x: a - m, y: d - m, w: e - a + 2 * m, h: f - d + 2 * m } }
  else if (i.t === 'comp') { const h = DEF[i.type].h, v = Math.round(i.rot / 90) % 2 !== 0, L = span(i); b = v ? { x: i.x - h, y: i.y - L, w: 2 * h, h: 2 * L } : { x: i.x - L, y: i.y - h, w: 2 * L, h: 2 * h } }
  else if (i.t === 'wire') { const r = route(i, comps ?? new Map()); const xs = r.map(p => p[0]), ys = r.map(p => p[1]); const x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y } }
  else { const a = i.rot * Math.PI / 180, w = Math.abs(i.w * Math.cos(a)) + Math.abs(i.h * Math.sin(a)), h = Math.abs(i.w * Math.sin(a)) + Math.abs(i.h * Math.cos(a)); b = { x: i.x + i.w / 2 - w / 2, y: i.y + i.h / 2 - h / 2, w, h } }
  boxes.set(i, b); return b
}
export function union(bs: Box[]): Box { const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y)); return { x, y, w: Math.max(...bs.map(b => b.x + b.w)) - x, h: Math.max(...bs.map(b => b.y + b.h)) - y } }
export const compMap = (items: Item[]) => new Map(items.filter((i): i is Comp => i.t === 'comp').map(i => [i.id, i]))
export { pinPos }
