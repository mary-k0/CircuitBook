import { useEffect, useReducer, useRef, useState } from 'react'
import { ask, blankPage, flushMeta, toast, useSettings, useStore, useTheme, setS } from '../lib/store'
import { pageDel, pagePut } from '../lib/db'
import type { ClipItem, Item, Notebook } from '../lib/types'
import { ago, MM, uid } from '../lib/util'
import { Editor } from '../editor/engine'
import { Parts, PartIcon } from '../editor/Toolbar'
import { SelBar } from '../editor/NoteScreen'
import { Lab } from '../circuit/Lab'
import { DEF } from '../circuit/parts'
import { copyCircuitSVG } from '../circuit/svg'
import { EXAMPLES } from '../circuit/examples'
import { Btn, IconBtn, Sheet, Toggle } from '../ui/kit'
import { Icon } from '../theme/icons'
const NONAME = 'Untitled circuit'
/** Circuits live in their own list, stored the same way as a whiteboard notebook, so they never clutter the library. */
async function create(title = NONAME, items: Item[] = []) {
  const id = uid(), p = { ...blankPage(id), items }, now = Date.now(); await pagePut(p)
  const nb: Notebook = { id, folderId: null, title, cover: { kind: 'color', color: '#4a7fc9', color2: '#ffffff', ink: [], label: true }, favorite: false, tags: [], mode: 'board', size: 'A4', orientation: 'landscape', paper: { style: 'dots', grid: 20 / MM, tint: '#ffffff' }, pages: [p.id], created: now, updated: now }
  useStore.setState(s => ({ sims: [nb, ...s.sims], changed: now })); await flushMeta(); return id
}
const patch = (id: string, p: Partial<Notebook>) => useStore.setState(s => ({ sims: s.sims.map(n => n.id === id ? { ...n, ...p, updated: Date.now() } : n), changed: Date.now() }))
let last: string | null = null, making = false
/** The whole simulator. `insert` and `close` are given when it is opened on top of a note. */
export function Simulator({ insert, close }: { insert?: (items: Item[]) => void; close?: () => void }) {
  const sims = useStore(s => s.sims), [id, setId] = useState<string | null>(last), cur = sims.find(s => s.id === id) ?? [...sims].sort((a, b) => b.updated - a.updated)[0], [sheet, setSheet] = useState(false)
  useEffect(() => { if (!sims.length && !making) { making = true; create().finally(() => { making = false }) } }, [sims.length])
  const open = (x: string) => { last = x; setId(x); setSheet(false) }
  if (!cur) return null
  return <><Bench key={cur.id} nb={cur} all={() => setSheet(true)} insert={insert} close={close} />{sheet && <Sheet title="Circuits" close={() => setSheet(false)} wide><Btn kind="primary" icon="plus" onClick={async () => open(await create())}>New circuit</Btn>
    <div className="sim-list">{[...sims].sort((a, b) => b.updated - a.updated).map(s => <div key={s.id} className={'sim-row' + (s.id === cur.id ? ' on' : '')}><button onClick={() => open(s.id)}><b>{s.title}</b><small>{ago(s.updated)}</small></button><button className="mini" aria-label={'Delete ' + s.title} onClick={() => ask({ title: `Delete “${s.title}”?`, body: "This can't be undone.", ok: 'Delete circuit', danger: true, run: () => { useStore.setState(q => ({ sims: q.sims.filter(x => x.id !== s.id), changed: Date.now() })); s.pages.forEach(pageDel) } })}><Icon n="trash" size={20} plain /></button></div>)}</div>
    <h4>Start from an example</h4><div className="ex-grid">{EXAMPLES.map(e => <button key={e.name} className="tile" onClick={async () => open(await create(e.name, e.make()))}><span className="tile-art"><PartIcon d={DEF[e.icon]} colored size={72} /></span><span className="tile-label">{e.name}</span></button>)}</div></Sheet>}</>
}
function Bench({ nb, all, insert, close }: { nb: Notebook; all: () => void; insert?: (items: Item[]) => void; close?: () => void }) {
  const s = useSettings(), th = useTheme(), host = useRef<HTMLDivElement>(null), a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), [ed, setEd] = useState<Editor | null>(null), [, bump] = useReducer(n => n + 1, 0), bus = useRef(new Set<() => void>()).current, [name, setName] = useState<string | null>(null), edited = useRef<Item[] | null>(null)
  useEffect(() => {
    const e = new Editor(host.current!, a.current!, b.current!, nb); e.auto = true; e.pick = 'wire'; e.tool = 'circuit'
    const all = () => { bump(); bus.forEach(f => f()) }; e.onView = () => bus.forEach(f => f()); e.onDown = () => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }
    e.onChange = () => { const it = e.pages[0]?.items; if (e.ready && it) { if (edited.current && edited.current !== it) patch(nb.id, {}); edited.current = it } all() }
    e.onAction = x => { if (x === 'undo') e.undo(); else if (x === 'redo') e.redo(); else if (x === 'fit') e.fit(); else if (x === 'eraser' || x === 'lasso') e.setTool(e.tool === x ? 'circuit' : x); else if (x === 'last') e.setTool(e.prevTool) }
    const kd = (k: KeyboardEvent) => { if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) return; const m = k.ctrlKey || k.metaKey, c = k.key.toLowerCase(); if (m && c === 'z') { k.preventDefault(); k.shiftKey ? e.redo() : e.undo() } else if (m && c === 'y') { k.preventDefault(); e.redo() } else if (c === 'delete' || c === 'backspace') e.deleteSel(); else if (c === 'escape') e.setSel(0, []); else if (c === 'r' && !m) e.rotateSel() }
    const click = (window as any).__spenClick, dev = (window as any).ed; (window as any).__spenClick = () => { const c = useStore.getState().settings.spenClick; if (c !== 'none') e.onAction(c) }
    addEventListener('keydown', kd); setEd(e); if (import.meta.env.DEV) (window as any).ed = e
    return () => { removeEventListener('keydown', kd); if (click) (window as any).__spenClick = click; else delete (window as any).__spenClick; if (import.meta.env.DEV) (window as any).ed = dev; e.destroy(); setEd(null) }
  }, [nb.id])
  useEffect(() => { if (ed) { ed.nb = { ...ed.nb, paper: { ...ed.nb.paper, tint: th.dark ? '#22252d' : '#ffffff' } }; ed.desk = th.desk; ed.accent = th.accent; ed.redraw() } }, [ed, th])
  const parts = ed?.pages[0]?.items.some(i => i.t === 'comp'), tool = (t: 'lasso' | 'eraser', label: string) => <IconBtn icon={t} label={label} on={ed!.tool === t} onClick={() => ed!.setTool(ed!.tool === t ? 'circuit' : t)} />
  const copy = async () => { const items = ed!.pages[0].items; if (!items.length) return toast('Draw a circuit first'); const c = await ed!.shot(0, null, 220, { paper: false }), clip: ClipItem = { id: uid(), items: structuredClone(items), thumb: c.toDataURL('image/png') }; useStore.setState(q => ({ clips: [clip, ...q.clips].slice(0, 30) })); toast('Copied. Open a notebook and tap Clipboard to place it.') }
  return <div className="bench"><header className="note-head">{close && <IconBtn icon="back" label="Back to the note" onClick={close} />}<input className="map-name" aria-label="Circuit name" value={name ?? nb.title} onFocus={() => setName(nb.title === NONAME ? '' : nb.title)} onChange={e => setName(e.target.value)} onBlur={() => { if (name !== null) { const t = name.trim() || NONAME; if (t !== nb.title) patch(nb.id, { title: t }) } setName(null) }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} /><Btn icon="folder" onClick={all}>Circuits</Btn><span className="grow" />
    {ed && <>{tool('lasso', 'Select')}{tool('eraser', 'Eraser')}<IconBtn icon="undo" label="Undo" disabled={!ed.canUndo()} onClick={() => ed.undo()} /><IconBtn icon="redo" label="Redo" disabled={!ed.canRedo()} onClick={() => ed.redo()} /><IconBtn icon="recenter" label="Fit the circuit" onClick={() => ed.fit()} /><IconBtn icon="clipboard" label="Copy to use in a notebook" onClick={copy} /><Btn icon="image" onClick={async () => { if (await copyCircuitSVG(ed.pages[0].items, s.circuitColored)) toast(close ? 'Copied as an SVG picture. Go back and paste it.' : 'Copied as an SVG picture. Paste it in a notebook, or use its Clipboard.'); else toast('Draw a circuit first') }}>Copy SVG</Btn>{insert && <Btn kind="primary" icon="plus" onClick={() => { const it = ed.pages[0].items; if (it.length) insert(structuredClone(it)); else toast('Draw a circuit first') }}>Add to note</Btn>}</>}</header>
    <div className="bench-mid"><aside className="palette" aria-label="Parts">{ed && <><Parts ed={ed} /><Toggle label="Coloured symbols" on={s.circuitColored} set={circuitColored => { setS({ circuitColored }); ed.redraw() }} /></>}</aside>
      <div className={'stage lab-' + s.labSide}>{ed?.sim ? <Lab ed={ed} /> : <section className="lab idle">{parts ? <><p>The simulation is stopped.</p><Btn kind="primary" icon="play" onClick={() => { ed!.auto = true; ed!.startSim(0) }}>Run</Btn></> : <><p>Pick a part and drag on the grid to draw it. The circuit runs as you build.</p><Btn icon="folder" onClick={all}>Open an example</Btn></>}</section>}
        <div className="canvas-host" ref={host}><canvas ref={a} /><canvas ref={b} className={'live t-' + (ed?.tool ?? 'circuit')} />{ed?.ready && ed.tool === 'circuit' && !ed.sel && <p className="bench-tip">{ed.probing ? 'Tap a wire to read it' : ed.pick === 'wire' ? 'Drag to draw a wire' : `Drag to draw: ${DEF[ed.pick!].name.toLowerCase()}. Pin to pin makes a wire`}</p>}{ed && <SelBar ed={ed} bus={bus} setBusy={() => {}} openNotes={() => {}} />}</div></div></div></div>
}
