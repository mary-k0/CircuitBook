import { openDB } from 'idb'
import type { Page } from './types'
const db = openDB('circuitbook', 1, {
  upgrade(d) { d.createObjectStore('kv'); d.createObjectStore('pages', { keyPath: 'id' }); d.createObjectStore('blobs') },
})
export const kvGet = async <T,>(k: string): Promise<T | undefined> => (await db).get('kv', k)
export const kvSet = async (k: string, v: unknown) => { await (await db).put('kv', v, k) }
export const pageGet = async (id: string): Promise<Page | undefined> => (await db).get('pages', id)
export const pagePut = async (p: Page) => { await (await db).put('pages', p) }
export const pagesPut = async (ps: Page[]) => { const tx = (await db).transaction('pages', 'readwrite'); for (const p of ps) tx.store.put(p); await tx.done }
export const pageDel = async (id: string) => { await (await db).delete('pages', id) }
export const pagesAll = async (): Promise<Page[]> => (await db).getAll('pages')
export const blobPut = async (id: string, b: Blob) => { await (await db).put('blobs', b, id) }
export const blobGet = async (id: string): Promise<Blob | undefined> => (await db).get('blobs', id)
/** Deletes pictures that no page, cover or clipboard item uses any more. */
export async function tidyBlobs(kept: () => string[]) {
  const d = await db, keys = await d.getAllKeys('blobs'); if (!keys.length) return
  const used = new Set<string>(); let c = await d.transaction('pages').store.openCursor()
  while (c) { const p = c.value as Page; if (p.pdf) used.add(p.pdf.blob); for (const b of p.book ?? []) if (b.img) used.add(b.img); for (const i of p.items) if (i.t === 'image') used.add(i.blob); c = await c.continue() }
  kept().forEach(k => used.add(k)); for (const k of keys) if (!used.has(k as string)) await d.delete('blobs', k)
}
export async function replaceAll(kv: Record<string, unknown>, pages: Page[], blobs: [string, Blob][]) {
  const tx = (await db).transaction(['kv', 'pages', 'blobs'], 'readwrite')
  await tx.objectStore('pages').clear(); await tx.objectStore('blobs').clear()
  for (const [k, v] of Object.entries(kv)) tx.objectStore('kv').put(v, k)
  for (const p of pages) tx.objectStore('pages').put(p)
  for (const [k, b] of blobs) tx.objectStore('blobs').put(b, k)
  await tx.done
}
const urls = new Map<string, Promise<string | null>>()
export function blobURL(id: string): Promise<string | null> {
  let p = urls.get(id)
  if (!p) { p = blobGet(id).then(b => { if (!b) { urls.delete(id); return null } return URL.createObjectURL(b) }); urls.set(id, p) }
  return p
}
