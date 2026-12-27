import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { go, toast, useStore } from '../lib/store'
import { pagesAll } from '../lib/db'
import { allTopics, noteMap, topicMap, type Branch, type Leaf, type Topic } from '../lib/related'
import { clamp } from '../lib/util'
import { Btn, Empty, IconBtn } from '../ui/kit'
import { Icon } from '../theme/icons'
const COL = ['#c4506a', '#d9774a', '#4a7fc9', '#5f9a55', '#7d63cf', '#3f9a94', '#d9a326', '#8a7a68']
export const KIND: Record<Branch['kind'], [string, string]> = { link: ['Links to', 'link'], back: ['Linked from', 'link'], tag: ['Tag', 'tags'], folder: ['Folder', 'folder'], topic: ['Shared topic', 'sparkle'], page: ['Pages', 'pages'], loose: ['Notebooks', 'library'] }
/** Text typed onto pages and AI summaries count too, so read them once when a map opens. */
function useTexts() {
  const [t, set] = useState<Map<string, string>>(); useEffect(() => { let live = true; pagesAll().then(ps => { if (!live) return; const m = new Map<string, string>(); for (const p of ps) { const s = p.items.flatMap(i => i.t === 'text' ? [i.text] : []).join('\n') + '\n' + (p.summary ? (JSON.parse(p.summary).takeaways ?? []).join('\n') : ''); if (s.trim()) m.set(p.notebookId, (m.get(p.notebookId) ?? '') + '\n' + s) } set(m) }).catch(() => {}); return () => { live = false } }, []); return t
}
function useMap(id: string): Branch[] {
  const nbs = useStore(s => s.notebooks), folders = useStore(s => s.folders), texts = useTexts(), nb = nbs.find(n => n.id === id)
  return useMemo(() => nb ? noteMap(nb, nbs, folders, texts) : [], [nb, nbs, folders, texts])
}
export const openLeaf = (l: Leaf, map = false) => l.nb ? go({ s: 'note', id: l.nb, page: l.page, map }) : toast(`There's no notebook called “${l.label}” yet`)

export function MindMaps({ id }: { id?: string }) {
  const nbs = useStore(s => s.notebooks), folders = useStore(s => s.folders), texts = useTexts(), nb = nbs.find(n => n.id === id), [web, setWeb] = useState(false), [focus, setFocus] = useState<string>(), all = useMemo(() => allTopics(nbs, folders, texts), [nbs, folders, texts]), map = useMemo(() => topicMap(all, nbs, focus, nb?.id), [all, nbs, focus, nb?.id])
  useEffect(() => setFocus(undefined), [id])
  return <div className="map-screen"><header className="note-head">{nb && <IconBtn icon="back" label="Back to the notebook" onClick={() => go({ s: 'note', id: nb.id, map: true })} />}<h1>{nb ? nb.title : 'Mind maps'}</h1><span className="grow" /><div className="seg text"><button className={web ? '' : 'on'} aria-pressed={!web} onClick={() => setWeb(false)}>Mind map</button><button className={web ? 'on' : ''} aria-pressed={web} onClick={() => setWeb(true)}>Notebook graph</button></div></header>
    {!nbs.length || !map ? <Empty icon="maps" title="No notebooks to map yet"><p>Your map draws itself from your notebooks.</p></Empty> : web ? <Web topics={all.filter(t => t.kind !== 'loose')} cur={nb?.id} pick={t => { setFocus(t); setWeb(false) }} /> : <>
      {all.length > 1 && <div className="topic-strip" role="listbox" aria-label="Topic in the middle">{all.map(t => <button key={t.id} role="option" aria-selected={t.id === map.mid.id} className={'chip' + (t.id === map.mid.id ? ' on' : '')} onClick={() => setFocus(t.id)}>{t.label}</button>)}</div>}
      <TopicMap key={map.mid.id} mid={map.mid} around={map.around} cur={nb?.id} pick={setFocus} /></>}</div>
}
const cut = (t: string, n = 26) => t.length > n ? t.slice(0, n - 1) + '…' : t, SHOW = 3
interface Card { t: Topic; x: number; y: number; w: number; h: number; c: string }
/** On an upright screen the cards go in rows above and below the middle instead. */
function placeTall(around: Topic[], mh: number): Card[] {
  const out: Card[] = [], y = [mh / 2 + 80, mh / 2 + 80]; for (let i = 0; i < around.length; i += 2) { const k = (i / 2) % 2, pair = around.slice(i, i + 2), hs = pair.map(t => cardSize(t)), H = Math.max(...hs.map(s => s.h)); pair.forEach((t, j) => out.push({ t, ...hs[j], x: pair.length < 2 ? 0 : (j ? 1 : -1) * (hs[j].w / 2 + 24), y: (k ? 1 : -1) * (y[k] + (H - (H - hs[j].h)) / 2), c: COL[(i + j) % COL.length] })); y[k] += H + 34 } return out
}
const cardSize = (t: Topic, big = false) => { const k = Math.min(SHOW, t.leaves.length), more = t.leaves.length > SHOW, lw = cut(t.label).length * (big ? 11.5 : 9.4) + (big ? 78 : 56), cw = Math.max(0, ...t.leaves.slice(0, SHOW).map(l => cut(l.label, 24).length * 7.6 + 62)); return { w: clamp(Math.max(lw, cw), big ? 220 : 170, 330), h: (big ? 58 : 48) + k * 36 + (more ? 22 : 0) + 8 } }
/** Related topics sit in two columns beside the topic in the middle, so cards never overlap. */
function place(around: Topic[]): Card[] {
  const col: [Topic[], Topic[]] = [[], []]; around.forEach((t, i) => col[i % 2].push(t)); const out: Card[] = []
  col.forEach((l, k) => { const hs = l.map(t => cardSize(t)), gap = l.length < 3 ? 110 : 34, H = hs.reduce((a, b) => a + b.h, 0) + gap * (l.length - 1); let y = -H / 2; l.forEach((t, i) => { const { w, h } = hs[i], cy = y + h / 2, bend = l.length > 2 ? Math.abs(cy) / (H / 2) * 70 : 0; out.push({ t, w, h, x: (k ? -1 : 1) * (430 - bend), y: cy, c: COL[around.indexOf(t) % COL.length] }); y += h + gap }) }); return out
}
function TopicCard({ t, w, h, c, big, cur, moved, pick }: { t: Topic; w: number; h: number; c: string; big?: boolean; cur?: string; moved: () => boolean; pick?: () => void }) {
  const y0 = -h / 2, hy = y0 + (big ? 31 : 26), more = t.leaves.length - SHOW
  return <><g className={'topic' + (big ? ' mid' : '')} role={pick ? 'button' : undefined} tabIndex={pick ? 0 : undefined} aria-label={pick ? `Put ${t.label} in the middle` : undefined} onClick={() => { if (!moved()) pick?.() }} onKeyDown={e => { if (e.key === 'Enter') pick?.() }}><rect x={-w / 2} y={y0} width={w} height={h} rx={big ? 30 : 16} stroke={c} /><circle cx={-w / 2 + 24} cy={hy} r={big ? 8 : 6.5} fill={c} /><text x={-w / 2 + (big ? 42 : 38)} y={hy} dy=".35em"><title>{t.label}</title>{cut(t.label)}</text></g>
    {t.leaves.slice(0, SHOW).map((l, i) => <g key={l.id} className={'nb-chip' + (l.nb === cur ? ' cur' : '')} transform={`translate(${-w / 2 + 14} ${y0 + (big ? 56 : 47) + i * 36})`} role="button" tabIndex={0} aria-label={'Open ' + l.label} onClick={() => { if (!moved()) openLeaf(l, true) }} onKeyDown={e => { if (e.key === 'Enter') openLeaf(l, true) }}><rect className="hit" x="-4" y="-3" width={w - 20} height="36" /><rect width={Math.min(w - 28, cut(l.label, 24).length * 7.6 + 40)} height="30" rx="9" /><g transform="translate(8 6)"><Icon n="book" size={18} plain /></g><text x="32" y="15" dy=".35em">{cut(l.label, 24)}</text></g>)}
    {more > 0 && <text className="more" x={-w / 2 + 18} y={h / 2 - 14}>and {more} more</text>}</>
}
function TopicMap({ mid, around, cur, pick }: { mid: Topic; around: Topic[]; cur?: string; pick: (id: string) => void }) {
  const pan = usePan(), m = cardSize(mid, true), sz = pan.size(), tall = sz.w < sz.h * 0.85, cards = useMemo(() => tall ? placeTall(around, m.h) : place(around), [around, tall, m.h])
  const fit = () => { const x0 = Math.min(-m.w / 2, ...cards.map(c => c.x - c.w / 2)), x1 = Math.max(m.w / 2, ...cards.map(c => c.x + c.w / 2)), H = 2 * Math.max(m.h / 2, ...cards.map(c => Math.abs(c.y) + c.h / 2)), s = pan.size(); pan.setV({ x: (x0 + x1) / 2, y: 0, z: clamp(Math.min(s.w / (x1 - x0 + 70), s.h / (H + 130)), 0.35, 1.25) }) }
  useEffect(fit, [cards])
  return <div className="map-stage"><svg ref={pan.ref} viewBox={pan.vb} {...pan.on}>
    {cards.map(c => { if (tall) { const s = Math.sign(c.y), ax = clamp(c.x * 0.4, -m.w / 3, m.w / 3), a = s * (m.h / 2 - 20), b = c.y - s * c.h / 2, q = (a + b) / 2; return <path key={c.t.id} className="tie" d={`M${ax} ${a}C${ax} ${q} ${c.x} ${q} ${c.x} ${b}`} stroke={c.c} /> } const s = Math.sign(c.x), a = s * (m.w / 2 - 26), b = c.x - s * c.w / 2, ay = clamp(c.y * 0.12, -m.h / 4, m.h / 4), q = (a + b) / 2; return <path key={c.t.id} className="tie" d={`M${a} ${ay}C${q} ${ay} ${q} ${c.y} ${b} ${c.y}`} stroke={c.c} /> })}
    <TopicCard t={mid} {...m} c="var(--accent)" big cur={cur} moved={pan.moved} />{cards.map(c => <g key={c.t.id} transform={`translate(${c.x} ${c.y})`}><TopicCard t={c.t} w={c.w} h={c.h} c={c.c} cur={cur} moved={pan.moved} pick={() => pick(c.t.id)} /></g>)}
  </svg><Zoom pan={pan} fit={fit} />{!around.length && <p className="map-hint">Nothing related yet. Topics connect by themselves when notebooks share a tag, a folder, words in typed notes or a [[link]].</p>}</div>
}
function Zoom({ pan, fit }: { pan: ReturnType<typeof usePan>; fit: () => void }) { const z = (k: number) => pan.setV(v => ({ ...v, z: clamp(v.z * k, 0.25, 3) })); return <div className="map-zoom"><button aria-label="Zoom out" title="Zoom out" onClick={() => z(1 / 1.25)}>−</button><output>{Math.round(pan.v.z * 100)}%</output><button aria-label="Zoom in" title="Zoom in" onClick={() => z(1.25)}>+</button><IconBtn icon="recenter" label="Fit the map" onClick={fit} /></div> }
/** This notebook and the ones joined to it, small enough for the side panel. */
function MiniGraph({ id, title, map }: { id: string; title: string; map: Branch[] }) {
  const near = new Map<string, { l: Leaf; n: number }>(); let ties = 0; for (const b of map) for (const l of b.leaves) if (l.nb && l.nb !== id) { ties++; const o = near.get(l.nb); if (o) o.n++; else near.set(l.nb, { l, n: 1 }) }
  const list = [...near.values()].sort((a, b) => b.n - a.n).slice(0, 7), at = list.map((_, i) => { const a = -Math.PI / 2 + (i + (list.length === 2 ? 0.5 : 0)) * 2 * Math.PI / list.length; return { x: 170 + Math.cos(a) * 112, y: 118 + Math.sin(a) * 78 } })
  return <figure className="mini-graph"><svg viewBox="0 0 340 236">{list.map(({ n }, i) => <line key={i} x1="170" y1="118" x2={at[i].x} y2={at[i].y} className="edge" style={{ strokeWidth: Math.min(4, 1.2 + n * 0.7) }} />)}
    {list.map(({ l }, i) => <g key={l.nb} className="gnode near" transform={`translate(${at[i].x} ${at[i].y})`} role="button" tabIndex={0} aria-label={'Open ' + l.label} onClick={() => openLeaf(l, true)} onKeyDown={e => { if (e.key === 'Enter') openLeaf(l, true) }}><circle r="24" className="hit" /><circle r="11" /><text y="26" textAnchor="middle">{cut(l.label, 17)}</text></g>)}<g className="gnode nb" transform="translate(170 118)"><circle r="18" /><text y="34" textAnchor="middle">{cut(title, 20)}</text></g></svg><figcaption>{near.size + 1} {near.size ? 'notebooks' : 'notebook'} · {ties} {ties === 1 ? 'link' : 'links'}</figcaption></figure>
}
/** The same map as a compact outline beside an open note. */
export function MapPanel({ id, here }: { id: string; here: (page: string) => void }) {
  const map = useMap(id), nb = useStore(s => s.notebooks.find(n => n.id === id)); if (!nb) return null
  return <><MiniGraph id={id} title={nb.title} map={map} /><div className="mm">{map.map((b, i) => <div className="mm-branch" key={b.id} style={{ ['--c' as any]: COL[i % COL.length] }}><div className="mm-label"><Icon n={KIND[b.kind][1]} size={18} plain /><b>{b.label}</b>{['tag', 'folder', 'topic'].includes(b.kind) && <small>{KIND[b.kind][0]}</small>}</div>{b.leaves.map(l => <button key={l.id} className={'mm-leaf' + (l.missing ? ' missing' : '')} onClick={() => l.page && l.nb === id ? here(l.page) : openLeaf(l, true)}><span>{l.label}</span>{l.missing ? <small>not created yet</small> : l.nb !== id && <Icon n="next" size={16} plain />}</button>)}</div>)}</div>
    {!map.some(b => b.kind !== 'page') && <p className="hint">Nothing related yet. Notebooks connect by themselves when they share a tag, a folder or words in typed notes, or when you write [[Notebook name]] in Notes.</p>}
    <Btn icon="maps" onClick={() => go({ s: 'maps', id })}>Open the big map</Btn></>
}
function usePan() {
  const [v, setV] = useState({ x: 0, y: 0, z: 1 }), ref = useRef<SVGSVGElement>(null), p = useRef(new Map<number, [number, number]>()), far = useRef(0), [, f] = useReducer(n => n + 1, 0); useEffect(() => { const r = new ResizeObserver(f); r.observe(ref.current!); return () => r.disconnect() }, [])
  useEffect(() => { const el = ref.current!, w = (e: WheelEvent) => { e.preventDefault(); setV(q => e.ctrlKey ? { ...q, z: clamp(q.z * Math.exp(-e.deltaY * 0.002), 0.25, 3) } : { ...q, x: q.x + e.deltaX / q.z, y: q.y + e.deltaY / q.z }) }; el.addEventListener('wheel', w, { passive: false }); return () => el.removeEventListener('wheel', w) }, [])
  const size = () => ({ w: ref.current?.clientWidth || 900, h: ref.current?.clientHeight || 600 }), { w: W, h: H } = size(), vb = `${v.x - W / 2 / v.z} ${v.y - H / 2 / v.z} ${W / v.z} ${H / v.z}`, end = (e: React.PointerEvent) => { p.current.delete(e.pointerId) }
  return { ref, v, setV, vb, size, moved: () => far.current > 8, on: { onPointerDown: (e: React.PointerEvent) => { if (!p.current.size) far.current = 0; p.current.set(e.pointerId, [e.clientX, e.clientY]) }, onPointerUp: end, onPointerCancel: end, onPointerLeave: end, onPointerMove: (e: React.PointerEvent) => { const o = p.current.get(e.pointerId); if (!o) return; const all = [...p.current.entries()], n: [number, number] = [e.clientX, e.clientY]; far.current += Math.hypot(n[0] - o[0], n[1] - o[1])
    if (all.length > 1) { const q = all.find(([k]) => k !== e.pointerId)![1], d0 = Math.hypot(o[0] - q[0], o[1] - q[1]), d1 = Math.hypot(n[0] - q[0], n[1] - q[1]); setV(k => ({ ...k, z: clamp(k.z * d1 / (d0 || 1), 0.25, 3) })) } else setV(k => ({ ...k, x: k.x - (n[0] - o[0]) / k.z, y: k.y - (n[1] - o[1]) / k.z })); p.current.set(e.pointerId, n) } } }
}
interface GN { id: string; label: string; kind: 'nb' | 'tag'; x: number; y: number; vx: number; vy: number; deg: number }
/** Every notebook at once, joined by links and the topics they share. */
function Web({ topics, cur, pick }: { topics: Topic[]; cur?: string; pick: (id: string) => void }) {
  const nbs = useStore(s => s.notebooks), pan = usePan(), [, tick] = useReducer(n => n + 1, 0), drag = useRef<GN | null>(null), moved = useRef(false), size = (n: GN) => n.kind === 'nb' ? 22 + Math.min(12, n.deg * 2) : 10
  const g = useMemo(() => { const N = new Map<string, GN>(), E: [string, string][] = [], add = (id: string, label: string, kind: GN['kind']) => { if (!N.has(id)) { const a = N.size * 2.4, r = 70 + N.size * 16; N.set(id, { id, label, kind, x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, deg: 0 }) } }, all = nbs.map(n => [n, noteMap(n, nbs, [])] as const); nbs.forEach(n => add(n.id, n.title, 'nb')); all.forEach(([n, m]) => m.filter(b => b.kind === 'link').forEach(b => b.leaves.forEach(l => { if (l.nb) E.push([n.id, l.nb]) }))); topics.forEach(t => { add('t:' + t.id, t.label, 'tag'); t.leaves.forEach(l => { if (l.nb && N.has(l.nb)) E.push([l.nb, 't:' + t.id]) }) }); E.forEach(([a, b]) => { N.get(a)!.deg++; N.get(b)!.deg++ }); return { n: [...N.values()], e: E, N } }, [nbs, topics])
  const fit = () => { const xs = g.n.map(n => n.x), ys = g.n.map(n => n.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = pan.size(); pan.setV({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: clamp(Math.min(s.w / (x1 - x0 + 220), s.h / (y1 - y0 + 190)), 0.35, 1.5) }) }
  const heat = useRef(1); useEffect(() => {
    const sim = (h: number) => { for (const a of g.n) { for (const b of g.n) if (a !== b) { const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 40; a.vx += dx / d2 * 420 * h; a.vy += dy / d2 * 420 * h } a.vx -= a.x * 0.006 * h; a.vy -= a.y * 0.009 * h } for (const [p, q] of g.e) { const a = g.N.get(p)!, b = g.N.get(q)!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 110) * 0.012 * h; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f } for (const a of g.n) { if (a !== drag.current) { a.x += clamp(a.vx, -14, 14); a.y += clamp(a.vy, -14, 14) } a.vx *= 0.8; a.vy *= 0.8 } }
    for (let i = 0; i < 260; i++) sim(Math.pow(0.985, i)); heat.current = 0; fit(); tick(); let id = 0; const step = () => { id = requestAnimationFrame(step); if (heat.current < 0.01 && !drag.current) return; heat.current *= 0.985; sim(heat.current); tick() }; step(); return () => cancelAnimationFrame(id) }, [g])
  const fs = (n: GN) => clamp((n.kind === 'nb' ? 14.5 : 13) / pan.v.z, 12, 24), open = (n: GN) => n.kind === 'nb' ? go({ s: 'note', id: n.id, map: true }) : pick(n.id.slice(2)), tn = topics.length
  return <div className="map-stage"><svg ref={pan.ref} viewBox={pan.vb} {...pan.on}>{g.e.map(([a, b], i) => { const p = g.N.get(a)!, q = g.N.get(b)!; return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="edge" /> })}
    {g.n.map(n => <g key={n.id} className={'gnode ' + n.kind + (n.id === cur ? ' cur' : '')} transform={`translate(${n.x} ${n.y})`} role="button" tabIndex={0} aria-label={(n.kind === 'nb' ? 'Open ' : 'Map of ') + n.label} onKeyDown={e => { if (e.key === 'Enter') open(n) }} onPointerDown={e => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = n; moved.current = false }} onPointerMove={e => { if (drag.current !== n) return; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) moved.current = true; if (!moved.current) return; n.x += e.movementX / pan.v.z; n.y += e.movementY / pan.v.z; heat.current = Math.max(heat.current, 0.3) }} onPointerUp={() => { drag.current = null; if (!moved.current) open(n) }}><circle r={size(n)} /><text y={size(n) + 4 + fs(n)} style={{ fontSize: fs(n) }} textAnchor="middle">{cut(n.label)}</text></g>)}</svg><Zoom pan={pan} fit={fit} /><p className="map-count">{nbs.length} {nbs.length === 1 ? 'notebook' : 'notebooks'} · {tn} {tn === 1 ? 'topic' : 'topics'}</p></div>
}
