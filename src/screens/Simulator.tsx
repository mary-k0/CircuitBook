import { useEffect, useReducer, useRef, useState } from 'react'
import { ask, back, blankPage, flushMeta, go, toast, useSettings, useStore, useTheme, setS } from '../lib/store'
import { pageDel, pageGet, pagePut } from '../lib/db'
import type { ClipItem, Diagram, Item, Notebook } from '../lib/types'
import { ago, MM, uid } from '../lib/util'
import { useBack } from '../lib/back'
import { Editor } from '../editor/engine'
import { Parts, PartIcon, pickPart, READY, ThreeArt, WireIcon } from '../editor/Toolbar'
import { SelBar } from '../editor/NoteScreen'
import { Lab } from '../circuit/Lab'
import { Diagrams, type DiagramKind } from './Diagrams'
import { DEF, dragComp } from '../circuit/parts'
import { circuitSVG, copyCircuitSVG } from '../circuit/svg'
import { diagramSVG, newDiagram } from '../circuit/saved'
import { EXAMPLES } from '../circuit/examples'
import { Btn, Empty, IconBtn, Sheet, Toggle } from '../ui/kit'
import { Menu, MenuItem } from '../ui/Float'
import { Plus } from '../ui/Plus'
import { Icon } from '../theme/icons'
const NONAME = 'Untitled circuit'
/** Circuits live in their own list, stored the same way as a whiteboard notebook, so they never clutter the library. */
async function create(title = NONAME, items: Item[] = [], diagram?: Diagram) {
  const id = uid(), p = { ...blankPage(id), items }, now = Date.now(); if (!diagram) await pagePut(p)
  const nb: Notebook = { id, folderId: null, title, cover: { kind: 'color', color: '#4a7fc9', color2: '#ffffff', ink: [], label: true }, favorite: false, tags: [], mode: 'board', size: 'A4', orientation: 'landscape', paper: { style: 'dots', grid: 20 / MM, tint: '#ffffff' }, pages: diagram ? [] : [p.id], ...(diagram ? { diagram } : {}), created: now, updated: now }
  useStore.setState(s => ({ sims: [nb, ...s.sims], changed: now })); await flushMeta(); return id
}
const patch = (id: string, p: Partial<Notebook>) => useStore.setState(s => ({ sims: s.sims.map(n => n.id === id ? { ...n, ...p, updated: Date.now() } : n), changed: Date.now() }))
const source = (t: 'dc' | 'ac' | 'three' | 'delta'): Item[] => [t === 'dc' || t === 'ac' ? dragComp(uid(), t, [0, -40], [0, 40]) : dragComp(uid(), t, [-40, 0], [40, 0])]
/** The whole simulator. `insert` and `close` are given when it is opened on top of a note. */
export function Simulator({ insert, close }: { insert?: (items: Item[]) => void; close?: () => void }) {
  const route = useStore(s => s.route), [local, setLocal] = useState<string | null>(null), id = close ? local : route.s === 'simulator' ? route.id : null, cur = useStore(s => s.sims.find(n => n.id === id))
  const open = (x: string) => close ? setLocal(x) : go({ s: 'simulator', id: x }), leave = () => close ? setLocal(null) : back(); useBack(!!close && !!local, () => setLocal(null))
  if (!cur) return <Home open={open} close={close} />
  if (cur.diagram) return <Diagrams key={cur.id} saved={cur} keep={p => patch(cur.id, p)} first={cur.diagram.k} close={leave} insert={insert} />
  return <Bench key={cur.id} nb={cur} leave={leave} insert={insert} overNote={!!close} />
}
/** Everything made so far, newest first, with the plus for something new. */
function Home({ open, close }: { open: (id: string) => void; close?: () => void }) {
  const sims = useStore(s => s.sims), [sheet, setSheet] = useState<'one' | 'three' | 'diagram' | null>(null), make = async (title: string, items: Item[] = [], d?: Diagram) => { setSheet(null); open(await create(title, items, d)) }
  const del = (s: Notebook) => ask({ title: `Delete “${s.title}”?`, body: "This can't be undone.", ok: s.diagram ? 'Delete diagram' : 'Delete circuit', danger: true, run: () => { useStore.setState(q => ({ sims: q.sims.filter(x => x.id !== s.id), changed: Date.now() })); s.pages.forEach(pageDel) } })
  const three = new Set(READY.map(r => r[0])), tile = (n: string, art: React.ReactNode, run: () => void) => <button key={n} className="tile" onClick={run}><span className="tile-art">{art}</span><span className="tile-label">{n}</span></button>, part = (t: string) => <PartIcon d={DEF[t]} colored size={72} />
  return <div className="bench sim-home"><header className="note-head"><IconBtn icon="back" label={close ? 'Back to the note' : 'Back to the library'} onClick={() => close ? close() : back()} /><h1>Simulator</h1></header>
    <div className="sim-scroll">{sims.length ? <div className="sim-grid">{[...sims].sort((a, b) => b.updated - a.updated).map(s => <div key={s.id} className="sim-card"><button onClick={() => open(s.id)}><Preview s={s} /><b>{s.title}</b><small>{s.diagram ? s.diagram.k === 'phasor' ? 'Phasor diagram' : 'Locus diagram' : 'Circuit'}, {ago(s.updated).replace(/^Just/, 'just')}</small></button><button className="mini" aria-label={'Delete ' + s.title} onClick={() => del(s)}><Icon n="trash" size={20} plain /></button></div>)}</div> : <Empty icon="simulator" title="No circuits yet"><p>Tap the plus to draw one or start from an example.</p></Empty>}</div>
    <Plus label="New circuit or diagram" items={[{ icon: 'wave', name: 'DC or AC circuit', hint: 'Empty, or from an example', run: () => setSheet('one') }, { icon: 'three', name: 'Three-phase circuit', hint: 'Y and delta', run: () => setSheet('three') }, { icon: 'phasor', name: 'Diagram', hint: 'Phasor or locus, from your numbers', run: () => setSheet('diagram') }]} />
    {sheet === 'one' && <Sheet title="New DC or AC circuit" close={() => setSheet(null)} wide><div className="ex-grid">{tile('Empty', <Icon n="plus" size={34} plain />, () => make(NONAME))}{tile('DC source', part('dc'), () => make(NONAME, source('dc')))}{tile('AC source', part('ac'), () => make(NONAME, source('ac')))}</div><h4 className="gap-top">Examples</h4><div className="ex-grid">{EXAMPLES.filter(e => !three.has(e.name)).map(e => tile(e.name, part(e.icon), () => make(e.name, e.make())))}</div></Sheet>}
    {sheet === 'three' && <Sheet title="New three-phase circuit" close={() => setSheet(null)} wide><h4>Source and load</h4><div className="ex-grid">{READY.map(([n, a, b, neutral]) => tile(n, <ThreeArt src={a} load={b} neutral={neutral} size={112} />, () => make(n, EXAMPLES.find(e => e.name === n)!.make())))}</div><h4 className="gap-top">Just the source</h4><div className="ex-grid">{tile('Y source', part('three'), () => make(NONAME, source('three')))}{tile('Delta source', part('delta'), () => make(NONAME, source('delta')))}</div></Sheet>}
    {sheet === 'diagram' && <Sheet title="New diagram" close={() => setSheet(null)}><p>Draw it from arrows or points you already have, or type R, L and C and let it work the diagram out.</p><div className="ex-grid">{tile('Phasor diagram', <Icon n="phasor" size={44} plain />, () => make('Untitled phasor diagram', [], newDiagram('phasor')))}{tile('Locus diagram', <Icon n="locus" size={44} plain />, () => make('Untitled locus diagram', [], newDiagram('locus')))}</div></Sheet>}</div>
}
function Preview({ s }: { s: Notebook }) {
  const [svg, set] = useState(''); useEffect(() => { let on = true; if (s.diagram) set(diagramSVG(s.diagram) ?? ''); else pageGet(s.pages[0]).then(p => { if (on) set(p ? circuitSVG(p.items)?.svg ?? '' : '') }); return () => { on = false } }, [s.updated])
  return <span className="sim-pic">{svg ? <img src={'data:image/svg+xml,' + encodeURIComponent(svg)} alt="" /> : <span>Empty</span>}</span>
}
/** Always in reach. Everything else is one tap away under All parts. */
const BAR = ['wire', 'resistor', 'capacitor', 'inductor', 'ground', 'dc', 'ac']
function Bench({ nb, leave, insert, overNote }: { nb: Notebook; leave: () => void; insert?: (items: Item[]) => void; overNote: boolean }) {
  const s = useSettings(), th = useTheme(), host = useRef<HTMLDivElement>(null), a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), [ed, setEd] = useState<Editor | null>(null), [, bump] = useReducer(n => n + 1, 0), bus = useRef(new Set<() => void>()).current, [name, setName] = useState<string | null>(null), edited = useRef<Item[] | null>(null), [more, setMore] = useState(false), [diag, setDiag] = useState<{ k: DiagramKind; items: Item[] } | null>(null), busy = useRef(false); busy.current = !!diag
  useBack(more, () => setMore(false))
  useEffect(() => {
    const e = new Editor(host.current!, a.current!, b.current!, nb); e.auto = true; e.pick = 'wire'; e.tool = 'circuit'; e.onDiagram = k => setDiag({ k, items: e.pages[0].items })
    const all = () => { bump(); bus.forEach(f => f()) }; e.onView = () => bus.forEach(f => f()); e.onDown = () => { setMore(false); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }
    e.onChange = () => { const it = e.pages[0]?.items; if (e.ready && it) { if (edited.current && edited.current !== it) patch(nb.id, {}); edited.current = it } all() }
    e.onAction = x => { if (x === 'undo') e.undo(); else if (x === 'redo') e.redo(); else if (x === 'fit') e.fit(); else if (x === 'eraser' || x === 'lasso') e.setTool(e.tool === x ? 'circuit' : x); else if (x === 'last') e.setTool(e.prevTool) }
    const kd = (k: KeyboardEvent) => { if (busy.current || /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) return; const m = k.ctrlKey || k.metaKey, c = k.key.toLowerCase(); if (m && c === 'z') { k.preventDefault(); k.shiftKey ? e.redo() : e.undo() } else if (m && c === 'y') { k.preventDefault(); e.redo() } else if (c === 'delete' || c === 'backspace') e.deleteSel(); else if (c === 'escape') e.setSel(0, []); else if (c === 'r' && !m) e.rotateSel() }
    const click = (window as any).__spenClick, dev = (window as any).ed; (window as any).__spenClick = () => { const c = useStore.getState().settings.spenClick; if (c !== 'none') e.onAction(c) }
    addEventListener('keydown', kd); setEd(e); if (import.meta.env.DEV) (window as any).ed = e
    return () => { removeEventListener('keydown', kd); if (click) (window as any).__spenClick = click; else delete (window as any).__spenClick; if (import.meta.env.DEV) (window as any).ed = dev; e.destroy(); setEd(null) }
  }, [nb.id])
  useEffect(() => { if (ed) { ed.nb = { ...ed.nb, paper: { ...ed.nb.paper, tint: th.dark ? '#22252d' : '#ffffff' } }; ed.desk = th.desk; ed.accent = th.accent; ed.redraw() } }, [ed, th])
  const its = ed?.pages[0]?.items ?? [], tool = (t: 'lasso' | 'eraser', label: string) => <IconBtn icon={t} label={label} on={ed!.tool === t} onClick={() => { setMore(false); ed!.setTool(ed!.tool === t ? 'circuit' : t) }} />, pic = overNote ? 'Copied as a picture. Go back and paste it, or tap the plus, then Clipboard.' : 'Copied as a picture. In a notebook, tap the plus, then Clipboard.'
  const copy = async () => { if (!its.length) return toast('Draw a circuit first'); const c = await ed!.shot(0, null, 220, { paper: false }), clip: ClipItem = { id: uid(), items: structuredClone(its), thumb: c.toDataURL('image/png') }; useStore.setState(q => ({ clips: [clip, ...q.clips].slice(0, 30) })); toast('Copied. In a notebook, tap the plus, then Clipboard.') }
  const clear = () => { const e = ed!; e.setSel(0, []); e.setProbes(0, []); e.commit(0, []); e.setTool('circuit'); toast('Cleared. Undo brings the circuit back.') }, extra = ed?.pick && !BAR.includes(ed.pick) ? [ed.pick] : []
  return <div className="bench"><header className="note-head"><IconBtn icon="back" label="Back to your circuits" onClick={leave} /><input className="map-name" aria-label="Circuit name" value={name ?? nb.title} onFocus={() => setName(nb.title === NONAME ? '' : nb.title)} onChange={e => setName(e.target.value)} onBlur={() => { if (name !== null) { const t = name.trim() || NONAME; if (t !== nb.title) patch(nb.id, { title: t }) } setName(null) }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} /><span className="grow" />
    {ed && <><IconBtn icon="undo" label="Undo" disabled={!ed.canUndo()} onClick={() => ed.undo()} /><IconBtn icon="redo" label="Redo" disabled={!ed.canRedo()} onClick={() => ed.redo()} /><Btn icon="broom" disabled={!its.length} onClick={clear}>Clear all</Btn><IconBtn icon="phasor" label="Phasor and locus diagrams" onClick={() => ed.onDiagram!('phasor')} />
      <Menu icon="dots" label="More">{shut => <><MenuItem icon="recenter" onClick={() => { shut(); ed.fit() }}>Fit the circuit</MenuItem><MenuItem icon="clipboard" onClick={() => { shut(); copy() }}>Copy the circuit</MenuItem><MenuItem icon="image" onClick={async () => { shut(); toast(await copyCircuitSVG(its, s.circuitColored) ? pic : 'Draw a circuit first') }}>Copy as SVG</MenuItem><MenuItem icon="wave" onClick={() => { shut(); setS({ labHidden: !s.labHidden }) }}>{s.labHidden ? 'Show the circuit lab' : 'Hide the circuit lab'}</MenuItem><div className="menu-pad"><Toggle label="Coloured symbols" on={s.circuitColored} set={circuitColored => { setS({ circuitColored }); ed.redraw() }} /></div></>}</Menu>
      {insert && <Btn kind="primary" icon="plus" onClick={() => { if (its.length) insert(structuredClone(its)); else toast('Draw a circuit first') }}>Add to note</Btn>}</>}</header>
    <div className="sim-bar" role="toolbar" aria-label="Parts">{ed && <><div className="sim-parts">{[...BAR, ...extra].map(t => { const on = ed.tool === 'circuit' && ed.pick === t; return <button key={t} className={'part' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { setMore(false); pickPart(ed, t) }}>{t === 'wire' ? <WireIcon size={48} /> : <PartIcon d={DEF[t]} colored={s.circuitColored} size={48} />}<span>{t === 'wire' ? 'Wire' : DEF[t].name}</span></button> })}</div><Btn kind={more ? 'primary' : ''} icon={more ? 'up' : 'down'} onClick={() => setMore(!more)}>All parts</Btn><span className="grow" />{tool('lasso', 'Select')}{tool('eraser', 'Eraser')}</>}{ed && more && <div className="more-parts"><Parts ed={ed} skip={BAR} done={() => setMore(false)} /></div>}</div>
    <div className={'stage lab-' + s.labSide}>{ed?.sim && <Lab ed={ed} />}
      <div className="canvas-host" ref={host}><canvas ref={a} /><canvas ref={b} className={'live t-' + (ed?.tool ?? 'circuit')} />{ed?.ready && !more && ed.tool === 'circuit' && !ed.sel && <p className="bench-tip">{ed.probing ? 'Tap a wire to read it' : ed.wiring ? 'Tap where the wire goes. Tap its start again to stop' : ed.pick === 'wire' ? its.length ? 'Tap a node to start a wire' : 'Pick a part, then drag on the grid to draw it' : `Drag to draw: ${DEF[ed.pick!].name.toLowerCase()}. Tap a node to start a wire`}</p>}{ed && <SelBar ed={ed} bus={bus} setBusy={() => {}} openNotes={() => {}} />}</div></div>{diag && <Diagrams items={diag.items} first={diag.k} close={() => setDiag(null)} insert={insert} />}</div>
}
