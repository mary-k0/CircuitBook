import { useCallback, useEffect, useRef, useState } from 'react'
import { back, blankCover, patchNotebook, toast, useStore } from '../lib/store'
import type { Cover, PenId, Stroke } from '../lib/types'
import { blobPut } from '../lib/db'
import { fetchImage, native, openLink, shrink } from '../lib/native'
import { pickFile, uid } from '../lib/util'
import { Btn, Field, IconBtn, Swatches, Wedge } from '../ui/kit'
import { CH, CoverView, CW, POS, TITLES } from '../ui/art'
import type { Look } from '../ui/firstpage'
import { PENS, drawStroke } from '../editor/render'
import { TAPES } from '../editor/tape'
import { SCENE_IDS, sceneName } from '../theme/scenes'
import { Icon } from '../theme/icons'
import { PenArt } from '../editor/PenArt'
const COL = ['#c2566b', '#d9774a', '#e0a93f', '#6f9a58', '#3f8f8a', '#3f6fae', '#5b52a3', '#93548f', '#3a3440', '#8b6a4f', '#e8a7b5', '#f0cfa0', '#b9d3b0', '#a9cfe0', '#c9b9e6', '#f4efe6']
type Tab = 'regular' | 'scene' | 'museum' | 'pinterest' | 'mine' | 'draw' | 'title'
const TABS: [Tab, string, string][] = [['regular', 'Regular', 'book'], ['scene', 'Illustrated', 'sparkle'], ['museum', 'Museum art', 'image'], ['pinterest', 'Pinterest', 'pinterest'], ['mine', 'My pictures', 'upload'], ['draw', 'Draw', 'brush'], ['title', 'Title', 'text']]
interface Art { id: number; title: string; by: string; url: string }
const IDEAS = ['Flowers', 'Birds', 'Cats', 'Landscape', 'Sea', 'Stars', 'Hokusai', 'Monet', 'Pattern', 'Botanical']

export function CoverStudio({ id }: { id: string | null }) {
  const nb = useStore(s => s.notebooks.find(n => n.id === id)), draft = useStore(s => s.draft), [c, setC] = useState<Cover>(() => structuredClone(nb?.cover ?? draft.cover ?? blankCover())), [tab, setTab] = useState<Tab>('regular'), title = nb?.title ?? (draft.title || 'Untitled notebook')
  const [pen, setPen] = useState<PenId>('brush'), [col, setCol] = useState('#ffffff'), [w, setW] = useState(14), [busy, setBusy] = useState(false), up = useCallback((p: Partial<Cover>) => setC(q => ({ ...q, ...p })), [])
  const art = c.kind === 'image' || c.kind === 'scene', pos = c.pos ?? POS
  const save = () => { if (id) patchNotebook(id, { cover: c }); else useStore.setState(s => ({ draft: { ...s.draft, cover: c } })); back() }
  const usePic = useCallback(async (b: Blob, credit?: string) => { const s = await shrink(b, 1400), k = uid(); await blobPut(k, s.blob); up({ kind: 'image', blob: k, url: undefined, credit, pos: undefined }) }, [up])
  const useUrl = useCallback(async (url: string, credit?: string) => {
    setBusy(true); try { await usePic(await fetchImage(url), credit) } catch (e) { // some sites only allow showing the picture, not saving it
      const ok = !native && await new Promise<boolean>(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = url }); if (ok) up({ kind: 'image', url, blob: undefined, credit, pos: undefined }); else toast(native ? (e as Error).message : "That link didn't lead to a picture. Save the picture and add it instead.") } finally { setBusy(false) }
  }, [up, usePic])
  useEffect(() => { const f = (e: Event) => { const d = (e as CustomEvent).detail; if (d.blob) usePic(d.blob, 'Pinterest'); else if (d.url) useUrl(d.url, 'Pinterest') }; addEventListener('cb-share', f); return () => removeEventListener('cb-share', f) }, [usePic, useUrl])
  return <div className="maker"><header className="maker-head"><IconBtn icon="close" label="Cancel" onClick={() => back()} /><h1>Pick a cover</h1><Btn kind="primary" onClick={save}>Use this cover</Btn></header>
    <div className="maker-body cover-studio"><aside className="preview"><div className="cover-stage">{tab === 'draw' ? <DrawPad note={nb ?? draft} cover={c} title={title} pen={pen} color={col} width={w} add={s => setC(q => ({ ...q, ink: [...q.ink, s] }))} /> : art ? <Placer cover={c} title={title} set={pos => up({ pos })} /> : <CoverView cover={c} title={title} className="xl" note={nb ?? draft} />}{busy && <span className="busy">Getting the picture…</span>}</div>
      {art && tab !== 'draw' && <div className="placer-tools"><p>Drag the art to position it. Pinch to zoom.</p><div className="row"><label className="zoomer">Zoom<input type="range" min={1} max={4} step={0.01} value={pos.z} style={{ ['--u' as any]: (pos.z - 1) / 3 }} onChange={e => up({ pos: { ...pos, z: +e.target.value } })} /></label><Btn icon="recenter" onClick={() => up({ pos: undefined })}>Centre</Btn></div></div>}
      {c.kind === 'none' ? <p>The note's first page is its cover, and it updates as you write.</p> : null}{c.credit && c.kind === 'image' && <p className="credit">{c.credit}</p>}</aside>
      <div className="maker-form"><div className="tabs" role="tablist">{TABS.map(([k, n, i]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon n={i} size={24} /><span>{n}</span></button>)}</div>
        {tab === 'regular' && <><section><h2>Colour</h2><Swatches colors={COL} value={c.color} set={color => up(c.kind === 'pattern' ? { color } : { color, kind: 'color' })} /></section><section><h2>Design</h2><div className="cover-grid"><button className={'cover-opt' + (c.kind === 'none' ? ' on' : '')} onClick={() => up({ kind: 'none' })}><CoverView cover={{ ...c, kind: 'none', ink: [] }} note={nb ?? draft} /><span>No cover</span></button>{Object.entries(TAPES).map(([k, [n]]) => { const kind = k === 'solid' ? 'color' : 'pattern', on = k === 'solid' ? c.kind === 'color' : c.kind === 'pattern' && c.pattern === k; return <button key={k} className={'cover-opt' + (on ? ' on' : '')} onClick={() => up({ kind, pattern: k })}><CoverView cover={{ ...c, kind, pattern: k, ink: [] }} /><span>{k === 'solid' ? 'Plain' : n}</span></button> })}</div></section></>}
        {tab === 'title' && (c.kind === 'none' ? <p>This notebook has no cover, so there is no title on it. Pick a cover first.</p> : <><section><h2>Style</h2><div className="cover-grid title-grid"><button className={'cover-opt' + (!c.label ? ' on' : '')} aria-pressed={!c.label} onClick={() => up({ label: false })}><CoverView cover={{ ...c, label: false }} /><span>No title</span></button>{TITLES.map(([k, n]) => { const on = c.label && (c.title ?? 'label') === k; return <button key={k} className={'cover-opt' + (on ? ' on' : '')} aria-pressed={on} onClick={() => up({ label: true, title: k })}><CoverView cover={{ ...c, label: true, title: k }} title={title} /><span>{n}</span></button> })}</div></section>
          <section><h2>Title colour</h2><div className="row wrap"><button className={'chip' + (!c.titleColor ? ' on' : '')} aria-pressed={!c.titleColor} onClick={() => up({ titleColor: undefined })}>Automatic</button><Swatches colors={['#ffffff', '#fbf0d9', '#ffd84d', '#1d1d1f', '#1f2a44', '#7a2948', '#2f6b4f', '#c4314b']} value={c.titleColor ?? ''} set={titleColor => up({ titleColor })} /></div></section></>)}
        {tab === 'scene' && <section><div className="cover-grid">{SCENE_IDS.map(k => <button key={k} className={'cover-opt' + (c.kind === 'scene' && c.scene === k ? ' on' : '')} onClick={() => up({ kind: 'scene', scene: k, pos: undefined })}><CoverView cover={{ ...c, kind: 'scene', scene: k, ink: [], pos: undefined }} /><span>{sceneName(k)}</span></button>)}</div></section>}
        {tab === 'museum' && <Museum pick={(a) => useUrl(a.url, `${a.title}${a.by ? ', ' + a.by : ''}. Cleveland Museum of Art, CC0`)} cur={c.credit} />}
        {tab === 'pinterest' && <Pinterest useUrl={u => useUrl(u, 'Pinterest')} usePic={b => usePic(b, 'Pinterest')} />}
        {tab === 'mine' && <section><h2>Your own picture</h2><p>Any photo or drawing works. Drag it on the cover to choose the part that shows.</p><Btn icon="image" kind="primary" onClick={async () => { const f = await pickFile('image/*'); if (f) usePic(f).catch(() => toast('That picture could not be opened')) }}>Choose a picture</Btn></section>}
        {tab === 'draw' && <><section><h2>Pen</h2><div className="pen-row">{(['fountain', 'technical', 'pencil', 'calligraphy', 'brush', 'highlighter'] as PenId[]).map(p => <button key={p} className={'pen-slot' + (pen === p ? ' on' : '')} aria-label={PENS[p].name} aria-pressed={pen === p} onClick={() => setPen(p)}><PenArt pen={p} color={col} /></button>)}</div></section>
          <section><h2>Size</h2><Wedge label="Pen size" value={w} min={2} max={60} set={setW} color={col} zoom={0.6} /></section><section><h2>Colour</h2><Swatches colors={['#ffffff', '#1d1d1f', '#c4314b', '#e0762f', '#ffd84d', '#2f7d4f', '#1b6fc2', '#6a3fb0', '#f09cc0', '#7b5a3c']} value={col} set={setCol} /></section>
          <div className="row"><Btn icon="undo" disabled={!c.ink.length} onClick={() => up({ ink: c.ink.slice(0, -1) })}>Undo</Btn><Btn icon="trash" disabled={!c.ink.length} onClick={() => up({ ink: [] })}>Clear drawing</Btn></div></>}
      </div></div></div>
}
/** Drag, pinch or scroll the art around behind the cover's edges. */
function Placer({ cover, title, set }: { cover: Cover; title: string; set: (p: typeof POS) => void }) {
  const box = useRef<HTMLDivElement>(null), pts = useRef(new Map<number, [number, number]>()), now = useRef(cover.pos ?? POS); now.current = cover.pos ?? POS
  const put = (dx: number, dy: number, f: number, at?: [number, number]) => {
    const b = box.current!.getBoundingClientRect(), im = box.current!.querySelector<HTMLImageElement>('img.cover-fill'), ar = cover.kind === 'scene' ? 3 : im?.naturalWidth ? im.naturalWidth / im.naturalHeight : 0.75
    const w = Math.max(b.width, b.height * ar), h = Math.max(b.height, b.width / ar), p = now.current, z = Math.max(1, Math.min(4, p.z * f)), k = z / p.z, ax = at ? at[0] - b.left : b.width / 2, ay = at ? at[1] - b.top : b.height / 2
    // left and top edge of the art, kept under the same finger while zooming
    const L = ax - (ax + p.x * (w * p.z - b.width)) * k + dx, T = ay - (ay + p.y * (h * p.z - b.height)) * k + dy, rx = w * z - b.width, ry = h * z - b.height, c = (v: number) => Math.max(0, Math.min(1, v))
    now.current = { x: rx > 1 ? c(-L / rx) : p.x, y: ry > 1 ? c(-T / ry) : p.y, z }; set(now.current)
  }
  const putR = useRef(put); putR.current = put
  useEffect(() => { const el = box.current!, f = (e: WheelEvent) => { e.preventDefault(); putR.current(0, 0, Math.exp(-e.deltaY * 0.0015), [e.clientX, e.clientY]) }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f) }, [])
  const off = (e: React.PointerEvent) => { pts.current.delete(e.pointerId) }
  return <div className="placer" ref={box} role="application" aria-label="Position the art. Use the arrow keys to move it and plus or minus to zoom." tabIndex={0} onKeyDown={e => { const d = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (d) { e.preventDefault(); put(d[0], d[1], 1) } else if (e.key === '+' || e.key === '=') put(0, 0, 1.1); else if (e.key === '-') put(0, 0, 1 / 1.1) }}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, [e.clientX, e.clientY]) }} onPointerUp={off} onPointerCancel={off}
    onPointerMove={e => { const o = pts.current.get(e.pointerId); if (!o) return; const n: [number, number] = [e.clientX, e.clientY], q = [...pts.current].find(([k]) => k !== e.pointerId)?.[1]; pts.current.set(e.pointerId, n)
      if (q) put((n[0] - o[0]) / 2, (n[1] - o[1]) / 2, Math.hypot(n[0] - q[0], n[1] - q[1]) / (Math.hypot(o[0] - q[0], o[1] - q[1]) || 1), [(n[0] + q[0]) / 2, (n[1] + q[1]) / 2]); else put(n[0] - o[0], n[1] - o[1], 1) }}><CoverView cover={cover} title={title} className="xl" /></div>
}
function DrawPad({ note, cover, title, pen, color, width, add }: { note: Look; cover: Cover; title: string; pen: PenId; color: string; width: number; add: (s: Stroke) => void }) {
  const r = useRef<HTMLCanvasElement>(null), cur = useRef<Stroke | null>(null)
  const pt = (e: { clientX: number; clientY: number }) => { const b = r.current!.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * CW, (e.clientY - b.top) / b.height * CH] }
  const draw = () => { const c = r.current!, x = c.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(c.width / CW, c.height / CH); if (cur.current) drawStroke(x, cur.current, true, true) }
  useEffect(() => { const c = r.current!; c.width = c.clientWidth * devicePixelRatio; c.height = c.clientHeight * devicePixelRatio }, [])
  return <div className="drawpad"><CoverView cover={cover} title={title} className="xl" note={note} /><canvas ref={r} onPointerDown={e => { r.current!.setPointerCapture(e.pointerId); const p = pt(e); cur.current = { t: 'stroke', id: uid(), pen, color, width, pts: [p[0], p[1], e.pointerType === 'pen' ? e.pressure : 0.5] }; draw() }}
    onPointerMove={e => { const s = cur.current; if (!s) return; for (const q of e.nativeEvent.getCoalescedEvents?.() ?? [e]) { const p = pt(q); s.pts.push(p[0], p[1], e.pointerType === 'pen' ? q.pressure : 0.5) } draw() }} onPointerUp={() => { const s = cur.current; cur.current = null; if (s) { if (s.pts.length === 3) s.pts.push(s.pts[0] + 0.1, s.pts[1], s.pts[2]); add(s) } draw() }} onPointerCancel={() => { cur.current = null; draw() }} /></div>
}
function Museum({ pick, cur }: { pick: (a: Art) => void; cur?: string }) {
  const [q, setQ] = useState(''), [term, setTerm] = useState('Flowers'), [list, setList] = useState<Art[]>([]), [st, setSt] = useState<'load' | 'ok' | 'err'>('load'), [n, setN] = useState(0), [more, setMore] = useState(true)
  useEffect(() => { let live = true; setSt('load'); fetch(`https://openaccess-api.clevelandart.org/api/artworks/?q=${encodeURIComponent(term)}&cc0=1&has_image=1&limit=60&skip=${n * 60}&fields=id,title,creators,images,type`).then(r => r.json()).then(d => { if (!live) return; const got = (d.data as any[]).filter(a => a.images?.web?.url && /paint|print|draw|textile|manuscript|photo|book|portfolio/i.test(a.type ?? '')).map(a => ({ id: a.id, title: a.title, by: (a.creators?.[0]?.description ?? '').replace(/\s*\(.*/, ''), url: a.images.web.url })); setList(l => n ? [...l, ...got] : got); setMore(d.data.length === 60); setSt('ok') }).catch(() => live && setSt('err')); return () => { live = false } }, [term, n])
  const go = (t: string) => { if (!t.trim()) return; setN(0); setList([]); setTerm(t.trim()) }
  return <section><div className="row"><Field icon="search" value={q} set={setQ} placeholder="Search paintings, prints and drawings" onEnter={() => go(q)} /><Btn onClick={() => go(q)}>Search</Btn></div><div className="chips">{IDEAS.map(i => <button key={i} className={'chip' + (i === term ? ' on' : '')} onClick={() => { setQ(''); go(i) }}>{i}</button>)}</div>
    {st === 'err' ? <p>The gallery couldn't be reached. Check your connection and search again.</p> : <><div className="art-grid">{list.map(a => <button key={a.id} className={'art' + (cur?.startsWith(a.title) ? ' on' : '')} onClick={() => pick(a)}><img src={a.url} alt="" loading="lazy" /><span>{a.title}<small>{a.by}</small></span></button>)}</div>{st === 'load' ? <p>Loading art…</p> : !list.length ? <p>No art found for “{term}”. Try another word.</p> : more && <Btn onClick={() => setN(n + 1)}>Show more</Btn>}</>}
    <p className="credit">Free-to-use works from the Cleveland Museum of Art.</p></section>
}
function Pinterest({ useUrl, usePic }: { useUrl: (u: string) => void; usePic: (b: Blob) => void }) {
  const [q, setQ] = useState(''), [link, setLink] = useState(''), open = (t: string) => openLink(t ? `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(t)}` : 'https://www.pinterest.com/')
  const paste = async () => { try { for (const i of await navigator.clipboard.read()) { const t = i.types.find(x => x.startsWith('image/')); if (t) return usePic(await i.getType(t)); if (i.types.includes('text/plain')) { const s = await (await i.getType('text/plain')).text(); if (/^https:\/\//.test(s.trim())) return useUrl(s.trim()) } } toast('Copy a picture or a link first') } catch { toast('Pasting was blocked. Use the link box or choose a saved picture.') } }
  return <><section><h2>1. Find your art</h2><div className="row"><Field icon="search" value={q} set={setQ} placeholder="Vintage botanical, anime sky…" label="Search Pinterest" onEnter={() => open(q)} /><Btn kind="primary" icon="pinterest" onClick={() => open(q)}>Open Pinterest</Btn></div></section>
    <section><h2>2. Bring it back</h2><p>{native ? 'In Pinterest, tap Share on a pin and choose CircuitBook. You can also copy the pin\'s link and paste it here.' : 'Right-click the picture on Pinterest, copy it, and paste it here. In the Android app you can also share a pin straight to CircuitBook.'}</p><div className="row"><Btn icon="clipboard" onClick={paste}>Paste</Btn><Btn icon="image" onClick={async () => { const f = await pickFile('image/*'); if (f) usePic(f) }}>Choose saved picture</Btn></div>
      <div className="row"><Field icon="link" value={link} set={setLink} placeholder={native ? 'Pin link or picture link' : 'Picture link'} onEnter={() => useUrl(link.trim())} /><Btn disabled={!/^https:\/\//.test(link.trim())} onClick={() => useUrl(link.trim())}>Use link</Btn></div></section></>
}
