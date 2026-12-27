import { hexA, mix } from '../lib/util'
/* Every pattern is drawn once as a 96 px tile. The picker and the page use the same tile. */
type D = (c: CanvasRenderingContext2D, col: string, dk: string, lt: string) => void
const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } c.fill() }
const wrap = (x: number, y: number, f: (x: number, y: number) => void) => { for (const i of [-96, 0, 96]) for (const j of [-96, 0, 96]) f(x + i, y + j) }
export const TAPES: Record<string, [string, D]> = {
  solid: ['Solid matte', () => {}],
  stripes: ['Washi stripes', (c, _, __, l) => { c.fillStyle = l; for (let i = -96; i < 192; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 14, 0); c.lineTo(i + 110, 96); c.lineTo(i + 96, 96); c.fill() } }],
  gingham: ['Gingham', (c, _, d, l) => { c.fillStyle = l; c.fillRect(0, 0, 96, 96); c.fillStyle = hexA(d, 0.42); for (const i of [0, 48]) { c.fillRect(i, 0, 24, 96); c.fillRect(0, i, 96, 24) } }],
  dots: ['Pastel dots', (c, _, __, l) => { c.fillStyle = l; for (const [x, y] of [[24, 24], [72, 24], [0, 72], [48, 72], [96, 72]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill() } }],
  stars: ['Starry', (c, _, __, l) => { c.fillStyle = l; star(c, 26, 28, 14); star(c, 74, 66, 17); star(c, 72, 18, 6); star(c, 22, 78, 7) }],
  hearts: ['Hearts', (c, _, __, l) => { c.fillStyle = l; for (const [x, y, s] of [[26, 28, 1], [74, 72, 1.15]]) { c.beginPath(); c.moveTo(x, y + 14 * s); c.bezierCurveTo(x - 28 * s, y - 6 * s, x - 12 * s, y - 22 * s, x, y - 7 * s); c.bezierCurveTo(x + 12 * s, y - 22 * s, x + 28 * s, y - 6 * s, x, y + 14 * s); c.fill() } }],
  daisies: ['Daisies', (c) => { for (const [x, y] of [[26, 26], [74, 74]]) { c.fillStyle = '#fffdf4'; for (let i = 0; i < 6; i++) { c.save(); c.translate(x, y); c.rotate(i * Math.PI / 3); c.beginPath(); c.ellipse(0, -11, 6, 10, 0, 0, 7); c.fill(); c.restore() } c.fillStyle = '#f2b632'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill() } }],
  waves: ['Waves', (c, _, __, l) => { c.strokeStyle = l; c.lineWidth = 6; for (let y = 12; y < 110; y += 24) { c.beginPath(); for (let x = -4; x <= 100; x += 4) c.lineTo(x, y + Math.sin(x / 96 * Math.PI * 4) * 6); c.stroke() } }],
  paws: ['Paw prints', (c, _, d) => { c.fillStyle = hexA(d, 0.75); for (const [x, y] of [[26, 30], [74, 76]]) { c.beginPath(); c.ellipse(x, y + 5, 10, 8, 0, 0, 7); c.fill(); for (const [a, b] of [[-12, -4], [-5, -11], [5, -11], [12, -4]]) { c.beginPath(); c.arc(x + a, y + b, 4, 0, 7); c.fill() } } }],
  leaves: ['Leaves', (c, _, d, l) => { [[24, 30, 0.6, l], [72, 24, -0.7, d], [48, 74, 0.2, l], [92, 78, 1.2, d]].forEach(([x, y, a, f]) => wrap(x as number, y as number, (X, Y) => { c.save(); c.translate(X, Y); c.rotate(a as number); c.fillStyle = hexA(f as string, 0.8); c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(14, 0, 0, 18); c.quadraticCurveTo(-14, 0, 0, -18); c.fill(); c.restore() })) }],
  checks: ['Checkerboard', (c, _, __, l) => { c.fillStyle = l; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(i * 24, j * 24, 24, 24) }],
  blueprint: ['Blueprint', (c) => { c.fillStyle = '#1f4e8c'; c.fillRect(0, 0, 96, 96); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= 96; i += 24) { c.moveTo(i, 0); c.lineTo(i, 96); c.moveTo(0, i); c.lineTo(96, i) } c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 48); c.lineTo(28, 48); for (let i = 0; i < 4; i++) { c.lineTo(33 + i * 10, i % 2 ? 58 : 38) } c.lineTo(68, 48); c.lineTo(96, 48); c.stroke() }],
}
const cache = new Map<string, HTMLCanvasElement>()
export function tapeTile(id: string, color: string): HTMLCanvasElement {
  const k = id + color; let t = cache.get(k); if (t) return t
  t = document.createElement('canvas'); t.width = t.height = 96; const c = t.getContext('2d')!; c.fillStyle = color; c.fillRect(0, 0, 96, 96)
  ;(TAPES[id] ?? TAPES.solid)[1](c, color, mix(color, '#1a1420', 0.4), mix(color, '#ffffff', 0.68)); cache.set(k, t); return t
}
const urls = new Map<string, string>()
export const tapeURL = (id: string, color: string) => { const k = id + color; let u = urls.get(k); if (!u) { u = tapeTile(id, color).toDataURL(); urls.set(k, u) } return u }
