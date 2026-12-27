import { EMBLEMS } from '../theme/icons'
import type { Folder, Notebook } from './types'
const toks = (t: string) => new Set((t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).map(w => w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w).filter(w => !/^(the|and|for|with|from|note|notebook|untitled|copy|new|page|week|part|chapter|lecture|my|\d+)$/.test(w)))
/** Two words count as the same when one starts with the other, so "circuit" finds "circuitry". */
const same = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)))
/** Folders that fit a title, best first: by the folder's own name, then its icon, then what's already inside. */
export function suggestFolders(title: string, tags: string[], folders: Folder[], nbs: Notebook[], self?: string): Folder[] {
  const want = [...new Set([...toks(title), ...tags.flatMap(t => [...toks(t)])])]; if (!want.length) return []
  const hit = (set: Iterable<string>) => { const l = [...set]; return want.filter(w => l.some(x => same(w, x))).length }
  return folders.map(f => { const inside = nbs.filter(n => n.folderId === f.id && n.id !== self); let s = hit(toks(f.name)) * 6 + (f.icon !== 'none' ? hit(toks(EMBLEMS[f.icon]?.[0] ?? '')) * 3 : 0); for (const n of inside) s += Math.min(3, hit(toks(n.title)) * 2 + n.tags.filter(t => tags.includes(t)).length * 2 + hit(n.tags.flatMap(t => [...toks(t)]))); return { f, s } }).filter(x => x.s >= 2).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.f)
}
