import type { ClipItem, Comp, Img, Item, Wire } from '../lib/types'
import { blobPut } from '../lib/db'
import { useStore } from '../lib/store'
import { fmtUnit, uid } from '../lib/util'
import { DEF, is3, pinPos, route, span } from './parts'
const esc = (s: string) => s.replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`), n = (v: number) => +v.toFixed(2)
/** The circuit as a stand-alone SVG drawing, sized to fit. */
export function circuitSVG(items: Item[], colored = true): { svg: string; w: number; h: number } | null {
  const comps = items.filter((i): i is Comp => i.t === 'comp'), wires = items.filter((i): i is Wire => i.t === 'wire'), cm = new Map(comps.map(c => [c.id, c])), ink = '#23262f', wire = colored ? '#3a4668' : ink; if (!comps.length && !wires.length) return null
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const see = (x: number, y: number, p = 0) => { x0 = Math.min(x0, x - p); y0 = Math.min(y0, y - p); x1 = Math.max(x1, x + p); y1 = Math.max(y1, y + p) }, out: string[] = [], ends = new Map<string, number>(), end = (x: number, y: number) => { const k = n(x) + ' ' + n(y); ends.set(k, (ends.get(k) ?? 0) + 1) }
  for (const w of wires) { const r = route(w, cm); r.forEach(p => see(p[0], p[1])); end(...r[0]); end(...r[r.length - 1]); out.push(`<path d="M${r.map(p => n(p[0]) + ' ' + n(p[1])).join('L')}" stroke="${wire}"/>`) }
  for (const c of comps) {
    const d = DEF[c.type], L = span(c), base = c.type === 'ground' ? 20 : 40, side = Math.round(c.rot / 90) % 2 !== 0; let s = ''
    if (L > base) s += `<path d="${c.type === 'ground' ? `M0-20V${-L}` : d.pins.map(([x, y]) => `M${x} ${y}H${Math.sign(x) * L}`).join('')}" stroke="${colored && c.type === 'resistor' ? '#8a5a1c' : colored && c.type === 'inductor' ? '#7a3fa0' : ink}"/>`
    for (const p of d.parts) s += `<path d="${p.d}" fill="${colored && p.f ? p.f : 'none'}" stroke="${p.s === 'none' ? 'none' : colored && p.s ? p.s : ink}"${p.w ? ` stroke-width="${p.w}"` : ''}/>`
    if (c.type === 'switch') s += `<path d="M-17-1${c.p.on ? 'L17-1' : 'L14-16'}" stroke="${ink}" stroke-width="2.4"/>`
    out.push(`<g transform="translate(${n(c.x)} ${n(c.y)}) rotate(${c.rot})">${s}</g>`); d.pins.forEach((_, i) => { const p = pinPos(c, i); see(p[0], p[1]); end(...p) }); see(c.x, c.y, d.h)
    let t = c.type === 'input' ? (c.p.on ? '1' : '0') : d.value ? fmtUnit(c.p[d.value], d.params.find(p => p.k === d.value)!.unit) : ''; if (c.type === 'ac' || is3(c.type)) t += ', ' + fmtUnit(c.p.f, 'Hz'); if (c.p.ph) t += `, ${c.p.ph}°`
    if (t) { const mid = c.type === 'input', x = side && !mid ? c.x + d.h + 6 : c.x, y = mid ? c.y + 5 : side ? c.y + 4 : c.y + d.h + 15; out.push(`<text x="${n(x)}" y="${n(y)}" text-anchor="${side && !mid ? 'start' : 'middle'}" font-size="${mid ? 15 : 11}">${esc(t)}</text>`); if (side) see(x + t.length * 7, y); else see(x, y + 3, 0) }
  }
  for (const [k, v] of ends) if (v > 2) { const [x, y] = k.split(' '); out.push(`<circle cx="${x}" cy="${y}" r="3.6" fill="${wire}" stroke="none"/>`) }
  const p = 12, w = n(x1 - x0 + 2 * p), h = n(y1 - y0 + 2 * p); return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${n(x0 - p)} ${n(y0 - p)} ${w} ${h}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g>${out.filter(s => !s.startsWith('<text')).join('')}</g><g fill="${ink}" font-family="JetBrains Mono, Consolas, monospace" font-weight="600">${out.filter(s => s.startsWith('<text')).join('')}</g></svg>` }
}
/** Turns SVG markup into a picture that can sit on a page. */
export async function svgImage(text: string, max = 700): Promise<Img | null> {
  const e = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement; if (e.nodeName !== 'svg') return null
  const vb = (e.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number), num = (a: string) => { const v = e.getAttribute(a) ?? ''; return /%$/.test(v) ? NaN : parseFloat(v) }, w = num('width') || vb[2] || 300, h = num('height') || vb[3] || 200; e.setAttribute('width', String(w)); e.setAttribute('height', String(h)); if (!e.getAttribute('xmlns')) return svgImage(text.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'), max)
  const k = uid(), z = Math.min(1, max / w, 900 / h); await blobPut(k, new Blob([new XMLSerializer().serializeToString(e)], { type: 'image/svg+xml' })); return { t: 'image', id: uid(), x: 0, y: 0, w: w * z, h: h * z, rot: 0, blob: k }
}
/** Puts the drawing on the clipboard and in the notebook's clipboard tray. Returns false when there was no circuit. */
export async function copyCircuitSVG(items: Item[], colored: boolean): Promise<boolean> {
  const r = circuitSVG(items, colored); if (!r) return false; const wrote = navigator.clipboard?.writeText(r.svg).catch(() => {}), im = await svgImage(r.svg); await wrote
  if (im) { const clip: ClipItem = { id: uid(), items: [im], thumb: 'data:image/svg+xml,' + encodeURIComponent(r.svg) }; useStore.setState(q => ({ clips: [clip, ...q.clips].slice(0, 30) })) } return true
}
