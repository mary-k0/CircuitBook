import { useEffect, useState } from 'react'
import type { Notebook } from '../lib/types'
import { pageGet } from '../lib/db'
import { useStore } from '../lib/store'
import { lum, MM } from '../lib/util'
import { bounds, compMap, drawBook, drawItems, preloadBook, preload, union } from '../editor/render'
import { drawPaper, SIZES } from '../editor/paper'
export type Look = Pick<Notebook, 'mode' | 'size' | 'orientation' | 'paper'> & Partial<Pick<Notebook, 'id' | 'pages' | 'updated'>>
const W = 480, H = 640, done = new Map<string, { k: string; url: string }>()
/** Draws the top of a note's first page on a 3:4 cover. */
async function draw(n: Look, colored: boolean): Promise<string> {
  const p = n.pages?.[0] ? await pageGet(n.pages[0]) : undefined, items = p?.items ?? [], paper = p?.paper ?? n.paper; await preload(items)
  const [a, b] = SIZES[n.mode === 'scroll' ? 'A4' : n.size], [w, h] = p?.dim ?? (n.orientation === 'portrait' ? [a, b] : [b, a]).map(v => v * MM), cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = W; cv.height = H
  let v = { x: 0, y: 0, w, h: w * H / W }
  if (n.mode === 'board') { const cm = compMap(items), u = items.length ? union(items.map(i => bounds(i, cm))) : { x: 0, y: 0, w: 600, h: 800 }, bw = Math.max(u.w + 80, (u.h + 80) * W / H, 420), bh = bw * H / W; v = { x: u.x + u.w / 2 - bw / 2, y: u.y + u.h / 2 - bh / 2, w: bw, h: bh } }
  const k = W / v.w; c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k)
  if (p?.pdf) { c.fillStyle = '#fff'; c.fillRect(v.x, v.y, v.w, v.h); const { renderPdf } = await import('../editor/pdf'); c.drawImage(await renderPdf(p.pdf.blob, p.pdf.page, W), 0, 0, w, h) }
  else drawPaper(c, v, n.mode === 'board' ? null : { x: 0, y: 0, w, h: Math.max(h, v.h) }, paper, k) // a wide page's paper carries on down to fill the cover
  if (p?.book) { await preloadBook(p.book); drawBook(c, p.book, lum(paper.tint) < 0.25) }
  drawItems(c, items, { dark: lum(paper.tint) < 0.25 && !p?.pdf, colored }); return cv.toDataURL('image/png')
}
export function FirstPage({ n }: { n: Look }) {
  const colored = useStore(s => s.settings.circuitColored), id = n.id ?? 'new', k = [n.updated, n.pages?.[0], n.mode, n.size, n.orientation, n.paper.style, n.paper.grid, n.paper.tint, colored].join('|'), was = done.get(id), [url, setUrl] = useState(was?.url ?? '')
  useEffect(() => { const q = done.get(id); if (q?.k === k) { setUrl(q.url); return } let live = true; draw(n, colored).then(u => { done.set(id, { k, url: u }); if (live) setUrl(u) }).catch(() => {}); return () => { live = false } }, [id, k])
  return url ? <img className="cover-fill" src={url} alt="" draggable={false} /> : null
}
