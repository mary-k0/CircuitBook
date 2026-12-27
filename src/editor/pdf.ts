import type { PDFDocumentProxy } from 'pdfjs-dist'
import { blobGet } from '../lib/db'
import { onImage } from './render'
let lib: Promise<typeof import('pdfjs-dist')> | null = null
const load = () => lib ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([m, w]) => { m.GlobalWorkerOptions.workerSrc = w.default; return m })
const docs = new Map<string, Promise<PDFDocumentProxy>>()
export function openPdf(id: string, data?: Blob) {
  let d = docs.get(id); if (!d) { d = (async () => { const b = data ?? await blobGet(id); if (!b) throw new Error('missing pdf'); return (await load()).getDocument({ data: new Uint8Array(await b.arrayBuffer()) }).promise })(); docs.set(id, d) } return d
}
const cache = new Map<string, { c: HTMLCanvasElement | null; busy: boolean; w: number }>()
export async function renderPdf(id: string, page: number, w: number): Promise<HTMLCanvasElement> {
  const pg = await (await openPdf(id)).getPage(page), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: w / v0.width })
  const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvas: c, viewport: v }).promise; return c
}
export function pdfCanvas(id: string, page: number, want: number): HTMLCanvasElement | null {
  const k = id + page, w = Math.min(2600, Math.ceil(want / 600) * 600); let e = cache.get(k); if (!e) { e = { c: null, busy: false, w: 0 }; cache.set(k, e) }
  if (w > e.w && !e.busy) { e.busy = true; renderPdf(id, page, w).then(c => { e.c = c; e.w = w; e.busy = false; onImage() }, () => { e.w = 1e9; e.busy = false }) }
  if (cache.size > 14) for (const [q, v] of cache) { if (cache.size <= 14) break; if (q !== k && !v.busy) cache.delete(q) }
  return e.c
}
