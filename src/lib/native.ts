/* Talks to the Android wrapper. In a plain browser `native` is false and web fallbacks are used. */
import { blobToDataURL, dataURLToBlob } from './util'
interface Bridge { call(id: string, method: string, args: string): void }
const B = (window as any).CB as Bridge | undefined
export const native = !!B
const wait = new Map<string, { res: (v: any) => void; rej: (e: Error) => void }>(); let n = 0
;(window as any).__cb = (id: string, ok: boolean, v: any) => { const w = wait.get(id); wait.delete(id); if (w) ok ? w.res(v) : w.rej(new Error(String(v))) }
export function call<T = any>(m: string, args: Record<string, unknown> = {}): Promise<T> { return new Promise((res, rej) => { if (!B) return rej(new Error('Only available in the Android app')); const id = 'c' + n++; wait.set(id, { res, rej }); B.call(id, m, JSON.stringify(args)) }) }
export async function saveFile(name: string, blob: Blob): Promise<boolean> {
  if (!native) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true }
  const d = (await blobToDataURL(blob)).split(',')[1], id = await call<string>('saveBegin'); for (let i = 0; i < d.length; i += 400000) await call('saveChunk', { id, data: d.slice(i, i + 400000) }); return call<boolean>('saveEnd', { id, name, mime: blob.type || 'application/octet-stream' })
}
export const openLink = (url: string) => { if (native) call('open', { url }).catch(() => {}); else window.open(url, '_blank', 'noopener') }
export const immersive = (on: boolean) => { if (native) call('immersive', { on }).catch(() => {}) }
/** Fetches a picture. The Android app can follow Pinterest links and reach sites that browsers can't read from. */
export async function fetchImage(url: string): Promise<Blob> {
  if (native) return dataURLToBlob(await call<string>('fetchImage', { url }))
  const r = await fetch(url); if (!r.ok) throw new Error('The picture could not be downloaded'); const b = await r.blob(); if (!b.type.startsWith('image/')) throw new Error('That link is not a picture'); return b
}
/** Shrinks big pictures so notebooks stay light. */
export async function shrink(b: Blob, max = 1800): Promise<{ blob: Blob; w: number; h: number }> {
  const m = await createImageBitmap(b), k = Math.min(1, max / Math.max(m.width, m.height)); if (k === 1 && b.size < 1.5e6) return { blob: b, w: m.width, h: m.height }
  const c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); c.getContext('2d')!.drawImage(m, 0, 0, c.width, c.height); const png = b.type === 'image/png'
  return { blob: await new Promise<Blob>((r, j) => c.toBlob(q => q ? r(q) : j(new Error('Could not read that picture')), png ? 'image/png' : 'image/jpeg', 0.9)), w: c.width, h: c.height }
}
