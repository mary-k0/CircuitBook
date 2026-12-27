/* Turns a PDF or an EPUB into a notebook you can write on. */
import { blobPut } from './db'
import { layout, readEpub } from './epub'
import { shrink } from './native'
import { addNotebook, blankCover, blankPage } from './store'
import type { Cover, Page, PageSize } from './types'
import { MM, uid } from './util'
import { FONT } from '../editor/render'
import { SIZES } from '../editor/paper'
const base = (n: string) => n.replace(/\.(pdf|epub)$/i, '').replace(/[_]+/g, ' ').trim()
export const IMPORTS = 'application/pdf,application/epub+zip,.pdf,.epub'
/** Resolves to the new notebook's id. */
export async function importFile(f: File, folderId: string | null): Promise<string> {
  const head = new Uint8Array(await f.slice(0, 1024).arrayBuffer()), sig = String.fromCharCode(...head); if (sig.includes('%PDF')) return importPdf(f, folderId); if (sig.startsWith('PK')) return importEpub(f, folderId)
  throw new Error('Choose a PDF or an EPUB book')
}
async function importPdf(f: File, folderId: string | null) {
  const { openPdf } = await import('../editor/pdf'), k = uid(), d = await openPdf(k, f), v = (await d.getPage(1)).getViewport({ scale: 1 }), land = v.width > v.height, W = (land ? 297 : 210) * MM, id = uid(), pages: Page[] = []; await blobPut(k, f)
  for (let i = 1; i <= d.numPages; i++) { const q = (await d.getPage(i)).getViewport({ scale: 1 }); pages.push({ ...blankPage(id), id: uid() + i, pdf: { blob: k, page: i }, dim: [W, W * q.height / q.width] }) }
  const t = ((await d.getMetadata().catch(() => null))?.info as { Title?: string } | undefined)?.Title?.trim(); void t // file names are nearly always clearer than the title stored inside
  return addNotebook({ id, folderId, title: base(f.name) || t || 'Imported PDF', cover: { ...blankCover(), kind: 'none' }, mode: 'paged', size: 'A4', orientation: land ? 'landscape' : 'portrait', paper: { style: 'blank', grid: 8, tint: '#ffffff' } }, pages)
}
async function importEpub(f: File, folderId: string | null) {
  const b = await readEpub(await f.arrayBuffer()), size: PageSize = 'A5', [w, h] = SIZES[size].map(v => v * MM), pics = new Map<string, { key: string; w: number; h: number }>(), c = document.createElement('canvas').getContext('2d')!; await Promise.all([document.fonts.load('400 15px "Plus Jakarta Sans Variable"'), document.fonts.load('700 15px "Plus Jakarta Sans Variable"')])
  const keep = async (src: string) => { if (pics.has(src)) return; const e = b.files.get(src), type = b.types.get(src) ?? ''; if (!e || !/^image\/(png|jpe?g|gif|webp)/.test(type)) return; try { const s = await shrink(new Blob([await e.data()], { type }), 1500), key = uid() + pics.size; await blobPut(key, s.blob); pics.set(src, { key, w: s.w, h: s.h }) } catch { /* a picture that can't be read is left out */ } }
  for (const q of b.blocks) if (q.k === 'img') await keep(q.src); if (b.cover) await keep(b.cover)
  const sheets = layout(b.blocks, { w, h, mx: 13 * MM, my: 15 * MM }, (t, s, B, I) => { c.font = `${I ? 'italic ' : ''}${B ? 700 : 400} ${s}px ${FONT}`; return c.measureText(t).width }, src => pics.get(src) ?? null), id = uid(), pages = sheets.map((book, i): Page => ({ ...blankPage(id), id: uid() + i, book }))
  const cv = b.cover ? pics.get(b.cover) : undefined, cover: Cover = cv ? { ...blankCover(), kind: 'image', blob: cv.key, label: false } : { ...blankCover(), color: '#3f6fae' }
  return addNotebook({ id, folderId, title: b.title || base(f.name) || 'Imported book', cover, mode: 'paged', size, orientation: 'portrait', paper: { style: 'blank', grid: 8, tint: '#ffffff' } }, pages)
}
