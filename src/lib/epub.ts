/* Reads EPUB books without any outside library and lays them out as pages you can write on. */
import type { BookBit } from './types'
export interface Entry { name: string; data: () => Promise<Uint8Array<ArrayBuffer>> }
const LIMIT = 80e6
/** The files inside a ZIP. Nothing is unpacked until it's asked for. */
export function unzip(buf: ArrayBuffer): Map<string, Entry> {
  const d = new DataView(buf), n = buf.byteLength, out = new Map<string, Entry>(), bad = () => new Error('That file is not an EPUB book.'); let e = -1
  for (let i = n - 22; i >= Math.max(0, n - 65557); i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break } if (e < 0) throw bad()
  let p = d.getUint32(e + 16, true); const count = d.getUint16(e + 10, true), txt = new TextDecoder()
  for (let k = 0; k < count; k++) {
    if (p + 46 > n || d.getUint32(p, true) !== 0x02014b50) throw bad(); const how = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), full = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true), name = txt.decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true)
    out.set(name, { name, data: async () => {
      if (full > LIMIT || at + 30 > n) throw bad(); const s = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true); if (s + size > n) throw bad(); const raw = new Uint8Array(buf.slice(s, s + size)); if (!how) return raw; if (how !== 8) throw bad()
      const r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts: Uint8Array[] = []; let len = 0; for (;;) { const q = await r.read(); if (q.done) break; len += q.value.length; if (len > LIMIT) { r.cancel(); throw bad() } parts.push(q.value) } const o = new Uint8Array(len); let w = 0; for (const q of parts) { o.set(q, w); w += q.length } return o
    } })
  } return out
}
/** Follows a link from one file to another inside the book. */
export function join(base: string, href: string): string { let h = href.split('#')[0]; try { h = decodeURIComponent(h) } catch { /* keep as written */ } const o = h.startsWith('/') ? [] : base.split('/').slice(0, -1); for (const s of h.split('/')) if (s === '..') o.pop(); else if (s && s !== '.') o.push(s); return o.join('/') }
export interface Run { t: string; b?: boolean; i?: boolean }
export type Block = { k: 'text'; runs: Run[]; size: number; bold?: boolean; indent: number; center?: boolean; gap: number; mark?: string } | { k: 'img'; src: string } | { k: 'break' } | { k: 'rule' }
const HEAD: Record<string, number> = { h1: 25, h2: 21, h3: 18, h4: 16.5, h5: 15.5, h6: 15.5 }, BLOCK = new Set(['p', 'div', 'section', 'article', 'blockquote', 'li', 'ul', 'ol', 'dl', 'dt', 'dd', 'pre', 'figure', 'figcaption', 'table', 'tr', 'header', 'footer', 'main', 'aside', 'nav', 'body', 'address', ...Object.keys(HEAD)])
/** Turns a chapter into plain blocks of text and pictures. Scripts, styles and links to the web are left behind. */
export function readBlocks(root: Element, file: string): Block[] {
  const out: Block[] = []; let runs: Run[] = [], st = { size: 15, bold: false, indent: 0, center: false, gap: 9 }, mark: string | undefined
  const flush = () => { const t = runs.map(r => r.t).join(''); if (t.trim()) { out.push({ k: 'text', runs, ...st, mark }); mark = undefined } runs = [] }
  const walk = (n: Node, b: boolean, i: boolean, pre: boolean) => {
    if (n.nodeType === 3) { const t = pre ? n.nodeValue! : n.nodeValue!.replace(/[\s\u00ad]+/g, ' '); if (t) runs.push({ t, b, i }); return } if (n.nodeType !== 1) return
    const e = n as Element, tag = e.localName.toLowerCase(); if (['script', 'style', 'head', 'title', 'rt', 'rp', 'audio', 'video', 'iframe', 'object', 'form', 'template'].includes(tag)) return
    if (tag === 'br') { flush(); return } if (tag === 'hr') { flush(); out.push({ k: 'rule' }); return }
    if (tag === 'img' || tag === 'image') { const s = e.getAttribute('src') ?? e.getAttribute('href') ?? e.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ?? e.getAttribute('xlink:href'); if (s && !/^[a-z]+:/i.test(s)) { flush(); out.push({ k: 'img', src: join(file, s) }) } return }
    if (tag === 'svg') { e.querySelectorAll('image').forEach(q => walk(q, b, i, pre)); return }
    if (tag === 'td' || tag === 'th') { if (runs.some(r => r.t.trim())) runs.push({ t: '   ' }); e.childNodes.forEach(c => walk(c, b || tag === 'th', i, pre)); return }
    const B = b || tag === 'b' || tag === 'strong', I = i || ['i', 'em', 'cite', 'dfn'].includes(tag); if (!BLOCK.has(tag)) { e.childNodes.forEach(c => walk(c, B, I, pre)); return }
    flush(); const was = st, css = (e.getAttribute('style') ?? '') + (e.getAttribute('align') ?? ''); st = { ...st, center: st.center || /center/.test(css) }; if (HEAD[tag]) st = { ...st, size: HEAD[tag], bold: true, gap: 14 }; if (tag === 'blockquote' || tag === 'dd') st = { ...st, indent: st.indent + 24 }
    if (tag === 'li') { st = { ...st, indent: st.indent + 20, gap: 5 }; const p = e.parentElement; mark = p?.localName === 'ol' ? `${[...p.children].indexOf(e) + 1}.` : '•' }
    e.childNodes.forEach(c => walk(c, b, i, pre || tag === 'pre')); flush(); st = was
  }
  walk(root, false, false, false); flush(); return out
}
export interface Sheet { w: number; h: number; mx: number; my: number }
export type Measure = (t: string, size: number, b: boolean, i: boolean) => number
/** Breaks blocks into lines and lines into pages. `pic` gives the size and storage key of a picture. */
export function layout(blocks: Block[], s: Sheet, measure: Measure, pic: (src: string) => { key: string; w: number; h: number } | null): BookBit[][] {
  const pages: BookBit[][] = [[]]; let y = s.my; const W = s.w - 2 * s.mx, end = s.h - s.my, turn = () => { pages.push([]); y = s.my }, now = () => pages[pages.length - 1]
  for (let q = 0; q < blocks.length; q++) {
    const b = blocks[q]; if (b.k === 'break') { if (now().length) turn(); continue } if (b.k === 'rule') { y += 18; if (y > end - 20) turn(); continue }
    if (b.k === 'img') { const p = pic(b.src); if (!p) continue; const z = Math.min(1, W / p.w, (end - s.my) / p.h), w = p.w * z, h = p.h * z; if (y + h > end + 1 && now().length) turn(); now().push({ x: s.mx + (W - w) / 2, y, w, h, img: p.key }); y += h + 12; continue }
    const lh = b.size * (b.bold ? 1.3 : 1.55), maxW = W - b.indent, x0 = s.mx + b.indent, bits: { t: string; b: boolean; i: boolean; w: number; sp: boolean }[] = []
    for (const r of b.runs) for (const t of r.t.split(/(\s+)/)) { if (!t) continue; const B = !!(r.b || b.bold), I = !!r.i, sp = !t.trim(), w = measure(sp ? ' ' : t, b.size, B, I); if (sp && t.includes('\n')) { bits.push({ t: '\n', b: B, i: I, w: 0, sp: true }); continue }
      if (w <= maxW || sp) bits.push({ t: sp ? ' ' : t, b: B, i: I, w, sp }); else { let c = ''; for (const ch of t) { if (c && measure(c + ch, b.size, B, I) > maxW) { bits.push({ t: c, b: B, i: I, w: measure(c, b.size, B, I), sp: false }); c = '' } c += ch } if (c) bits.push({ t: c, b: B, i: I, w: measure(c, b.size, B, I), sp: false }) } }
    if (b.bold && y + lh * 3.4 > end && now().length) turn(); let line: typeof bits = [], lw = 0, first = true
    const put = () => { while (line.length && line[line.length - 1].sp) lw -= line.pop()!.w; if (!line.length) { lw = 0; return } if (y + lh > end && now().length) turn(); let x = x0 + (b.center ? (maxW - lw) / 2 : 0); if (first && b.mark) now().push({ x: x0 - 18, y, s: b.size, t: b.mark }); first = false
      let cur: BookBit | null = null; for (const p of line) { if (cur && !!cur.b === p.b && !!cur.i === p.i) cur.t += p.t; else { if (cur?.i && !p.i) x += b.size * 0.12; cur = { x, y, s: b.size, t: p.t, ...(p.b ? { b: true } : {}), ...(p.i ? { i: true } : {}) }; now().push(cur) } x += p.w } y += lh; line = []; lw = 0 }
    for (const p of bits) { if (p.t === '\n') { put(); continue } if (p.sp && !line.length) continue; if (!p.sp && lw + p.w > maxW + 0.01 && line.length) { const last = line[line.length - 1]; if (last.sp || true) put() } line.push(p); lw += p.w } put(); y += b.gap
  }
  while (pages.length > 1 && !pages[pages.length - 1].length) pages.pop(); return pages
}
const parse = (t: string, soft = false) => { const d = new DOMParser().parseFromString(t, soft ? 'application/xhtml+xml' : 'application/xml'); return soft && d.querySelector('parsererror') ? new DOMParser().parseFromString(t, 'text/html') : d }
export interface Book { title: string; author: string; cover: string | null; blocks: Block[]; files: Map<string, Entry>; types: Map<string, string> }
export async function readEpub(buf: ArrayBuffer): Promise<Book> {
  const files = unzip(buf), text = async (n: string) => { const f = files.get(n); if (!f) throw new Error('That book is missing some of its files.'); return new TextDecoder().decode(await f.data()) }, enc = files.get('META-INF/encryption.xml')
  if (enc && /EncryptedData/.test(await text('META-INF/encryption.xml')) && [...parse(await text('META-INF/encryption.xml')).getElementsByTagNameNS('*', 'CipherReference')].some(r => /\.x?html?$/i.test(r.getAttribute('URI') ?? ''))) throw new Error('This book is locked by the shop it came from, so it can\'t be opened here.')
  const opf = parse(await text('META-INF/container.xml')).getElementsByTagNameNS('*', 'rootfile')[0]?.getAttribute('full-path'); if (!opf) throw new Error('That file is not an EPUB book.')
  const x = parse(await text(opf)), all = (n: string) => [...x.getElementsByTagNameNS('*', n)], items = new Map(all('item').map(i => [i.getAttribute('id')!, { href: join(opf, i.getAttribute('href') ?? ''), type: i.getAttribute('media-type') ?? '', props: i.getAttribute('properties') ?? '' }])), one = (n: string) => all(n)[0]?.textContent?.trim() ?? ''
  const meta = all('meta').find(m => m.getAttribute('name') === 'cover')?.getAttribute('content'), cov = [...items.values()].find(i => /cover-image/.test(i.props)) ?? (meta ? items.get(meta) : undefined), blocks: Block[] = []
  for (const r of all('itemref')) { const i = items.get(r.getAttribute('idref') ?? ''); if (!i || !/html/.test(i.type) || !files.has(i.href) || /\bnav\b/.test(i.props)) continue; const d = parse(await text(i.href), true), body = d.querySelector('body'); if (!body) continue; const b = readBlocks(body, i.href); if (b.length) blocks.push({ k: 'break' }, ...b) }
  if (!blocks.length) throw new Error('No text was found in that book.')
  return { title: one('title'), author: one('creator'), cover: cov && /^image\//.test(cov.type) ? cov.href : null, blocks, files, types: new Map([...items.values()].map(i => [i.href, i.type])) }
}
