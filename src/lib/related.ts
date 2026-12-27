import type { Folder, Notebook } from './types'
/* Mind maps are worked out from the notes themselves: links, tags, folders and words that notebooks share. */
export interface Leaf { id: string; label: string; nb?: string; page?: string; missing?: boolean }
export interface Branch { id: string; label: string; kind: 'link' | 'back' | 'tag' | 'folder' | 'topic' | 'page' | 'loose'; leaves: Leaf[] }
const STOP = new Set(`about above after again against along also always among another around because been before being below between both cannot could does doing done down during each either else even ever every example from further general given gives have having here hers high into itself just know less like little long made make makes many might more most much must need never next notes note notebook page pages untitled copy chapter lecture lesson week only other ours over part same shall should show since some something still such take than that their them then there these they thing things this those through thus today together under until upon used uses using very want well were what when where whether which while whom whose will with within without would write your yours true false first second third equal equals value values number numbers total okay task tasks todo list important remember question answer find test exam`.split(' '))
/** Words worth comparing, with simple plurals folded together. */
export function words(t: string): Set<string> {
  const o = new Set<string>(); for (const m of t.toLowerCase().replace(/https?:\/\/\S+/g, ' ').match(/\p{L}{4,}/gu) ?? []) { const w = m.length > 4 && /[^s]s$/.test(m) && !/(us|is|ss)$/.test(m) ? m.slice(0, -1) : m; if (!STOP.has(w) && !STOP.has(m)) o.add(w) } return o
}
export const linkNames = (nb: Notebook) => [...new Set(Object.values(nb.notes ?? {}).flatMap(t => [...t.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1].split('#')[0].trim())))]
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const leaf = (n: Notebook, at: string): Leaf => ({ id: at + n.id, label: n.title, nb: n.id })
const textOf = (n: Notebook, extra?: Map<string, string>) => n.title + '\n' + (Object.values(n.notes ?? {}).join('\n') + '\n' + (extra?.get(n.id) ?? '')).replace(/\[\[[^\]]*\]\]/g, ' ')
/** Words that at least two notebooks use, but not nearly all of them. */
export function topics(nbs: Notebook[], extra?: Map<string, string>): Map<string, string[]> {
  const m = new Map<string, string[]>(); for (const n of nbs) for (const w of words(textOf(n, extra))) m.set(w, [...(m.get(w) ?? []), n.id])
  const max = nbs.length < 5 ? nbs.length : Math.ceil(nbs.length * 0.6), tags = new Set(nbs.flatMap(n => n.tags.map(t => t.toLowerCase())))
  const titled = new Map<string, number>(); for (const n of nbs) for (const w of words(n.title)) titled.set(w, (titled.get(w) ?? 0) + 1)
  return new Map([...m].filter(([w, ids]) => ids.length > 1 && ids.length <= max && !tags.has(w)).sort((a, b) => (titled.get(b[0]) ?? 0) - (titled.get(a[0]) ?? 0) || a[1].length - b[1].length || b[0].length - a[0].length))
}
/** Drops topics that only repeat a group already on the map. */
function pickTopics(t: Map<string, string[]>, have: string[][], max: number): [string, string[]][] {
  const seen = new Set(have.map(h => [...h].sort().join())), out: [string, string[]][] = []
  for (const [w, ids] of t) { const k = [...ids].sort().join(); if (seen.has(k)) continue; seen.add(k); out.push([w, ids]); if (out.length >= max) break } return out
}
/** The whole library as one map: folders, tags and shared topics, with notebooks hanging from them. */
export function libraryMap(nbs: Notebook[], folders: Folder[], extra?: Map<string, string>): Branch[] {
  const by = new Map(nbs.map(n => [n.id, n])), out: Branch[] = [], add = (id: string, label: string, kind: Branch['kind'], ids: string[]) => { if (ids.length) out.push({ id, label, kind, leaves: ids.map(i => leaf(by.get(i)!, id)) }) }
  for (const f of folders) add('f' + f.id, f.name, 'folder', nbs.filter(n => n.folderId === f.id).map(n => n.id))
  for (const t of [...new Set(nbs.flatMap(n => n.tags))].sort()) add('t' + t, t, 'tag', nbs.filter(n => n.tags.includes(t)).map(n => n.id))
  for (const [w, ids] of pickTopics(topics(nbs, extra), out.map(b => b.leaves.map(l => l.nb!)), 8)) add('w' + w, cap(w), 'topic', ids)
  const used = new Set(out.flatMap(b => b.leaves.map(l => l.nb))); add('loose', out.length ? 'Everything else' : 'Notebooks', 'loose', nbs.filter(n => !used.has(n.id)).map(n => n.id)); return out
}
const heading = (t: string) => { const ls = t.split('\n').map(l => l.trim()).filter(l => l && !/^```/.test(l)), h = ls.find(l => /^#{1,4} /.test(l)) ?? ls[0]; return h?.replace(/^#{1,4} |^[-*•] (\[.\] )?|^\d+[.)] /, '').replace(/\*\*|`|\[\[|\]\]/g, '').slice(0, 44) }
/** One notebook in the middle, with everything related to it around it. */
export function noteMap(nb: Notebook, nbs: Notebook[], folders: Folder[], extra?: Map<string, string>): Branch[] {
  const rest = nbs.filter(n => n.id !== nb.id), title = nb.title.toLowerCase(), out: Branch[] = [], add = (b: Branch) => { if (b.leaves.length) out.push(b) }
  add({ id: 'link', label: 'Links to', kind: 'link', leaves: linkNames(nb).filter(l => l.toLowerCase() !== title).map(l => { const n = rest.find(q => q.title.toLowerCase() === l.toLowerCase()); return n ? leaf(n, 'link') : { id: 'link' + l, label: l, missing: true } }) })
  add({ id: 'back', label: 'Linked from', kind: 'back', leaves: rest.filter(n => linkNames(n).some(l => l.toLowerCase() === title)).map(n => leaf(n, 'back')) })
  for (const t of nb.tags) add({ id: 't' + t, label: t, kind: 'tag', leaves: rest.filter(n => n.tags.includes(t)).map(n => leaf(n, 't' + t)) })
  const shared = new Map([...topics(nbs, extra)].filter(([, ids]) => ids.includes(nb.id)).map(([w, ids]) => [w, ids.filter(i => i !== nb.id)]))
  for (const [w, ids] of pickTopics(shared, out.map(b => b.leaves.flatMap(l => l.nb ?? [])), 5)) add({ id: 'w' + w, label: cap(w), kind: 'topic', leaves: ids.map(i => leaf(rest.find(n => n.id === i)!, 'w' + w)) })
  const f = folders.find(q => q.id === nb.folderId); if (f) add({ id: 'f' + f.id, label: f.name, kind: 'folder', leaves: rest.filter(n => n.folderId === f.id).map(n => leaf(n, 'f')) })
  add({ id: 'pages', label: 'In this notebook', kind: 'page', leaves: nb.pages.flatMap((p, i) => { const h = nb.notes?.[p]?.trim() && heading(nb.notes[p]); return h ? [{ id: 'p' + p, label: nb.pages.length > 1 ? `${i + 1}. ${h}` : h, nb: nb.id, page: p }] : [] }).slice(0, 12) })
  return out
}

export interface Topic { id: string; label: string; kind: Branch['kind']; leaves: Leaf[]; /** how strongly it belongs with the topic in the middle */ tie?: number }
/** Every topic in the library: folders, tags, words notebooks share, and headings from typed notes. */
export function allTopics(nbs: Notebook[], folders: Folder[], extra?: Map<string, string>): Topic[] {
  const out: Topic[] = [], seen = new Map<string, Topic>(), put = (t: Topic) => { const k = t.label.toLowerCase(), o = seen.get(k); if (o) { for (const l of t.leaves) if (!o.leaves.some(q => q.nb === l.nb)) o.leaves.push(l) } else { seen.set(k, t); out.push(t) } }
  for (const b of libraryMap(nbs, folders, extra)) if (b.kind !== 'loose') put({ ...b, leaves: [...b.leaves] })
  for (const n of nbs) { let k = 0; for (const p of n.pages) { const h = n.notes?.[p]?.split('\n').find(l => /^#{1,3} /.test(l)); if (h && k++ < 6) { const label = heading(h); if (label) put({ id: 'p' + p, label, kind: 'page', leaves: [{ id: 'p' + p + n.id, label: n.title, nb: n.id, page: p }] }) } } }
  // a single shared word says nothing new next to a fuller topic that has the same notebooks
  const all = out.slice(); out.length = 0; out.push(...all.filter(t => t.kind !== 'topic' || !all.some(o => o !== t && o.kind !== 'topic' && words(o.label).has(t.label.toLowerCase()) && t.leaves.every(l => o.leaves.some(q => q.nb === l.nb)))))
  const used = new Set(out.flatMap(t => t.leaves.map(l => l.nb))); for (const n of nbs) if (!used.has(n.id)) put({ id: 'n' + n.id, label: n.title, kind: 'loose', leaves: [leaf(n, 'n')] }); return out
}
/** One topic in the middle and the topics that go with it around it, closest first. */
export function topicMap(all: Topic[], nbs: Notebook[], focus?: string, nb?: string): { mid: Topic; around: Topic[] } | null {
  if (!all.length) return null
  const by = new Map(nbs.map(n => [n.id, n])), title = new Map(nbs.map(n => [n.title.toLowerCase(), n.id])), links = new Map(nbs.map(n => [n.id, new Set(linkNames(n).map(l => title.get(l.toLowerCase())))])), ids = (t: Topic) => t.leaves.flatMap(l => l.nb && by.has(l.nb) ? [l.nb] : [])
  const tie = (a: Topic, b: Topic) => { const x = ids(a), y = ids(b); let s = 0; for (const i of x) for (const j of y) s += i === j ? 3 : links.get(i)!.has(j) || links.get(j)!.has(i) ? 2 : 0; const w = words(a.label); for (const q of words(b.label)) if (w.has(q)) s += 2; return s }
  const rank = { tag: 5, topic: 1, folder: 4.5, page: 0, loose: 0, link: 0, back: 0 }, mine = nb ? all.filter(t => ids(t).includes(nb)) : all, pool = mine.length ? mine : all
  const mid = all.find(t => t.id === focus) ?? pool.reduce((a, b) => b.leaves.length * 2 + rank[b.kind] > a.leaves.length * 2 + rank[a.kind] ? b : a)
  return { mid, around: all.filter(t => t !== mid).map(t => ({ ...t, tie: tie(mid, t) })).filter(t => t.tie > 0).sort((a, b) => b.tie - a.tie).slice(0, 10) }
}
