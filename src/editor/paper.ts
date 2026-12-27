import type { Paper } from '../lib/types'
import { hexA, lum, MM } from '../lib/util'
export const PAPERS: [string, string][] = [['blank', 'Blank'], ['ruled', 'Ruled'], ['grid', 'Square grid'], ['dots', 'Dot grid'], ['iso', 'Isometric'], ['hex', 'Hexagons'], ['cornell', 'Cornell'], ['music', 'Music staff'], ['planner', 'Planner'], ['month', 'Month'], ['dictionary', 'Dictionary']]
export const TINTS: [string, string][] = [['#ffffff', 'White'], ['#fbf5e6', 'Cream'], ['#eef6ea', 'Mint'], ['#fdeff2', 'Blush'], ['#eaf2fb', 'Sky'], ['#f1ecfa', 'Lilac'], ['#26282e', 'Charcoal'], ['#12305a', 'Blueprint']]
export const SIZES: Record<string, [number, number]> = { A3: [297, 420], A4: [210, 297], A5: [148, 210], A6: [105, 148], B5: [176, 250], B6: [125, 176], B7: [88, 125] }
export interface Rect { x: number; y: number; w: number; h: number }
/** Draws paper inside `v` (the visible part). `page` is the whole sheet, or null for a whiteboard. */
export function drawPaper(c: CanvasRenderingContext2D, v: Rect, page: Rect | null, p: Paper, zoom: number) {
  c.fillStyle = p.tint; c.fillRect(v.x, v.y, v.w, v.h)
  const dark = lum(p.tint) < 0.25, ink = dark ? '#dfe8f7' : '#3a5a8c', g = p.grid * MM; if (p.style === 'blank' || g * zoom < 3) return
  const x0 = Math.floor(v.x / g) * g, y0 = Math.floor(v.y / g) * g, x1 = v.x + v.w, y1 = v.y + v.h, P = page ?? v, lw = Math.max(0.6, 0.7 / zoom)
  c.save(); c.beginPath(); c.rect(v.x, v.y, v.w, v.h); c.clip(); c.lineWidth = lw; c.strokeStyle = hexA(ink, dark ? 0.28 : 0.3); c.fillStyle = hexA(ink, dark ? 0.5 : 0.45); c.beginPath()
  const H = (from: number, to: number, a = v.x, b = x1, st = g) => { for (let y = from; y < to; y += st) if (y >= v.y - 1 && y <= y1 + 1) { c.moveTo(a, y); c.lineTo(b, y) } }
  const red = (x: number) => { c.stroke(); c.beginPath(); c.strokeStyle = hexA('#d9486a', 0.55); c.moveTo(x, v.y); c.lineTo(x, y1); c.stroke(); c.beginPath() }
  switch (p.style) {
    case 'ruled': H(page ? P.y + g * 3 : y0, y1); if (page) red(P.x + 25 * MM > P.x + P.w * 0.3 ? P.x + P.w * 0.14 : P.x + 25 * MM); break
    case 'grid': for (let x = x0; x <= x1; x += g) { c.moveTo(x, v.y); c.lineTo(x, y1) } H(y0, y1 + g); break
    case 'dots': { const r = Math.max(0.9, 1 / zoom); for (let x = x0; x <= x1; x += g) for (let y = y0; y <= y1; y += g) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7) } c.fill(); c.beginPath(); break }
    case 'iso': { const s = g * Math.sqrt(3); for (let x = Math.floor(v.x / s) * s; x <= x1; x += s / 2) { c.moveTo(x, v.y); c.lineTo(x, y1) }
      const k = 1 / Math.sqrt(3); for (let b = Math.floor((v.y - x1 * k) / g) * g; b < y1 - v.x * k + g; b += g) { c.moveTo(v.x, b + v.x * k); c.lineTo(x1, b + x1 * k) } for (let b = Math.floor((v.y + v.x * k) / g) * g; b < y1 + x1 * k + g; b += g) { c.moveTo(v.x, b - v.x * k); c.lineTo(x1, b - x1 * k) } break }
    case 'hex': { const r = g * 0.75, w = r * Math.sqrt(3), rh = r * 1.5; for (let j = Math.floor(v.y / rh) - 1; j * rh < y1 + r; j++) for (let i = Math.floor(v.x / w) - 1; i * w < x1 + w; i++) { const x = i * w + (j & 1 ? w / 2 : 0), y = j * rh; c.moveTo(x, y - r); c.lineTo(x + w / 2, y - r / 2); c.lineTo(x + w / 2, y + r / 2); c.lineTo(x, y + r) } break }
    case 'cornell': { const lx = P.x + P.w * 0.28, top = P.y + P.h * 0.09, bot = page ? P.y + P.h * 0.8 : y1; H(top + g, bot, lx); c.stroke(); c.beginPath(); c.strokeStyle = hexA('#d9486a', 0.55); c.lineWidth = lw * 1.8; c.moveTo(P.x, top); c.lineTo(P.x + P.w, top); c.moveTo(lx, top); c.lineTo(lx, bot); if (page) { c.moveTo(P.x, bot); c.lineTo(P.x + P.w, bot) } break }
    case 'music': { const s = g / 3.2, set = s * 11, m = page ? 12 * MM : 0; for (let y = page ? P.y + set * 0.7 : Math.floor(v.y / set) * set; y + s * 4 < (page ? P.y + P.h - 10 : y1 + set); y += set) H(y, y + s * 4.5, page ? P.x + m : v.x, page ? P.x + P.w - m : x1, s); break }
    case 'planner': { const m = page ? P.w * 0.05 : 0, days = 7, top = P.y + P.h * 0.1, ch = (P.h * 0.86) / 4, cw = (P.w - 2 * m) / 2; if (!page) { H(y0, y1 + g); break }
      c.stroke(); c.beginPath(); c.lineWidth = lw * 1.6; const nm = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Notes']; c.font = `600 ${Math.max(9, P.w * 0.018)}px "Plus Jakarta Sans Variable", sans-serif`
      for (let i = 0; i <= days; i++) { const x = P.x + m + (i % 2) * cw, y = top + Math.floor(i / 2) * ch; c.rect(x, y, cw, ch); c.fillText(nm[i], x + 8, y + P.w * 0.03) } c.stroke(); c.beginPath(); c.lineWidth = lw
      for (let i = 0; i <= days; i++) { const x = P.x + m + (i % 2) * cw, y = top + Math.floor(i / 2) * ch; for (let q = y + g * 1.6; q < y + ch - 3; q += g) { c.moveTo(x + 8, q); c.lineTo(x + cw - 8, q) } } break }
    case 'month': { if (!page) { H(y0, y1 + g); break } const h = Math.min(P.h, P.w * 1.45), m = P.w * 0.05, cw = (P.w - 2 * m) / 7, top = P.y + h * 0.145, wide = P.w > h, notes = wide ? 0 : h * 0.2, ch = (h * 0.955 - (top - P.y) - notes) / 6, fs = Math.max(8, P.w * 0.017)
      c.font = `600 ${fs}px "Plus Jakarta Sans Variable", sans-serif`; c.fillText('Month', P.x + m, P.y + h * 0.045); c.moveTo(P.x + m, P.y + h * 0.085); c.lineTo(P.x + m + P.w * 0.42, P.y + h * 0.085); c.fillText('Year', P.x + P.w * 0.72, P.y + h * 0.045); c.moveTo(P.x + P.w * 0.72, P.y + h * 0.085); c.lineTo(P.x + P.w - m, P.y + h * 0.085); c.textAlign = 'center'; ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, i) => c.fillText(d, P.x + m + cw * (i + 0.5), top - fs * 0.6)); c.textAlign = 'left'
      for (let i = 0; i <= 7; i++) { c.moveTo(P.x + m + i * cw, top); c.lineTo(P.x + m + i * cw, top + 6 * ch) } for (let j = 0; j <= 6; j++) { c.moveTo(P.x + m, top + j * ch); c.lineTo(P.x + P.w - m, top + j * ch) } c.lineWidth = lw * 1.5; c.stroke(); c.beginPath(); c.lineWidth = lw; const s = Math.min(cw, ch) * 0.27
      for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) { const x = P.x + m + i * cw, y = top + j * ch; c.moveTo(x + s, y); c.lineTo(x + s, y + s); c.lineTo(x, y + s) } // small corner for the date
      if (notes) { const y = top + 6 * ch + fs * 2; c.fillText('Notes', P.x + m, y); for (let q = y + g; q < P.y + h * 0.985; q += g) { c.moveTo(P.x + m, q); c.lineTo(P.x + P.w - m, q) } } break }
    case 'dictionary': { if (!page) { H(y0, y1 + g); break } const h = Math.min(P.h, P.w * 1.6), tab = P.w * 0.05, m = P.w * 0.045, R = P.x + P.w - tab - m * 0.6, L = P.x + m, top = P.y + h * 0.115, c1 = L + (R - L) * 0.28, c2 = L + (R - L) * 0.4, fs = Math.max(8, P.w * 0.017), box = h * 0.065
      c.font = `600 ${fs}px "Plus Jakarta Sans Variable", sans-serif`; c.rect(L, P.y + h * 0.022, box, box); c.fillText('Letter', L + box + fs * 0.7, P.y + h * 0.022 + fs); c.fillText('Word', L, top - fs * 0.6); c.fillText('Type', c1 + fs * 0.6, top - fs * 0.6); c.fillText('Meaning and example', c2 + fs * 0.6, top - fs * 0.6)
      c.stroke(); c.beginPath(); H(top + g, P.y + P.h - g * 0.6, L, R); c.stroke(); c.beginPath(); c.strokeStyle = hexA('#d9486a', 0.55); c.lineWidth = lw * 1.6; const bot = P.y + P.h - g * 0.6; c.moveTo(L, top); c.lineTo(R, top); c.moveTo(c1, top); c.lineTo(c1, bot); c.moveTo(c2, top); c.lineTo(c2, bot); c.stroke(); c.beginPath(); c.strokeStyle = hexA(ink, dark ? 0.28 : 0.3); c.lineWidth = lw
      const th = h / 26; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${Math.min(fs * 0.95, th * 0.6)}px "Plus Jakarta Sans Variable", sans-serif`; for (let i = 0; i < 26; i++) { const y = P.y + i * th; if (i % 2) { c.save(); c.globalAlpha = 0.18; c.fillRect(P.x + P.w - tab, y, tab, th); c.restore() } c.fillText(String.fromCharCode(65 + i), P.x + P.w - tab / 2, y + th / 2) } c.moveTo(P.x + P.w - tab, P.y); c.lineTo(P.x + P.w - tab, P.y + h); break }
  }
  c.stroke(); c.restore()
}
