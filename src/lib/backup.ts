import { blobGet, pagesAll, replaceAll } from './db'
import { DEFAULTS, flushMeta, loadAll, useStore } from './store'
import type { Notebook, Page, Settings } from './types'
import { blobToDataURL, dataURLToBlob } from './util'
export async function makeBackup(): Promise<Blob> {
  await flushMeta(); const s = useStore.getState(), live = new Set([...s.notebooks, ...s.sims].flatMap(n => n.pages)), pages = (await pagesAll()).filter(p => live.has(p.id)), ids = new Set<string>()
  s.notebooks.forEach(n => n.cover.blob && ids.add(n.cover.blob)); pages.forEach(p => { if (p.pdf) ids.add(p.pdf.blob); p.book?.forEach(b => b.img && ids.add(b.img)); p.items.forEach(i => i.t === 'image' && ids.add(i.blob)) }); s.clips.forEach(c => c.items.forEach(i => i.t === 'image' && ids.add(i.blob)))
  const blobs: Record<string, string> = {}; for (const id of ids) { const b = await blobGet(id); if (b) blobs[id] = await blobToDataURL(b) }
  const settings: Settings = { ...s.settings, geminiKey: '', claudeKey: '', driveEmail: '' } // private keys never leave the device
  return new Blob([JSON.stringify({ app: 'CircuitBook', version: 1, date: new Date().toISOString(), kv: { folders: s.folders, notebooks: s.notebooks, tasks: s.tasks, maps: s.maps, sims: s.sims, clips: s.clips, settings }, pages, blobs })], { type: 'application/json' })
}
export interface Parsed { date: string; notebooks: Notebook[]; pages: Page[]; raw: any }
export async function readBackup(b: Blob): Promise<Parsed> {
  let d: any; try { d = JSON.parse(await b.text()) } catch { throw new Error('That file is not a CircuitBook backup.') }
  if (d?.app !== 'CircuitBook' || !Array.isArray(d.kv?.notebooks) || !Array.isArray(d.pages) || typeof d.blobs !== 'object') throw new Error('That file is not a CircuitBook backup.')
  return { date: d.date, notebooks: d.kv.notebooks, pages: d.pages, raw: d }
}
export async function restore(p: Parsed) {
  const cur = useStore.getState().settings, st = { ...DEFAULTS, ...p.raw.kv.settings, geminiKey: cur.geminiKey, claudeKey: cur.claudeKey, driveEmail: cur.driveEmail }
  const kv: Record<string, unknown> = { settings: st }; for (const k of ['folders', 'notebooks', 'tasks', 'maps', 'sims', 'clips']) kv[k] = Array.isArray(p.raw.kv[k]) ? p.raw.kv[k] : []
  await flushMeta(); await replaceAll(kv, p.pages, Object.entries(p.raw.blobs as Record<string, string>).map(([k, u]) => [k, dataURLToBlob(u)])); useStore.setState({ ready: false }); await loadAll()
}
