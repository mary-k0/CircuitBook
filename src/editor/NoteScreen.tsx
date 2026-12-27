import { useEffect, useReducer, useRef, useState } from 'react'
import { Editor, cloneItems } from './engine'
import { ask, back, go, patchNotebook, setS, toast, useSettings, useStore, useTheme } from '../lib/store'
import type { ClipItem, Img, Item, Page, TextItem } from '../lib/types'
import { blobPut } from '../lib/db'
import { immersive, native, saveFile, shrink } from '../lib/native'
import { buildCircuit, NoKey, readCircuit, readHandwriting } from '../lib/ai'
import { useBack } from '../lib/back'
import { MM, pickFile, uid } from '../lib/util'
import { Btn, IconBtn, Sheet, Swatches, Toggle, Wedge } from '../ui/kit'
import { NotebookSheet } from '../screens/Library'
import { PomoPill } from '../screens/PomoPill'
import { PaperPicker } from '../ui/paper'
import { copyCircuitSVG, svgImage } from '../circuit/svg'
import { Simulator } from '../screens/Simulator'
import { Diagrams, type DiagramKind } from '../screens/Diagrams'
import { DropHint, Grip, type Spot } from './Bar'
import { RulerView } from './Ruler'
import { HAS_TRAY, textLines, Toolbar, toolOf, TOOLS } from './Toolbar'
import { Lab } from '../circuit/Lab'
import { Drawer, png64 } from './Drawer'
import { Icon } from '../theme/icons'
import { bounds, compMap, earOf, fitText, textFamily, union } from './render'
import { StayOn, SubBar, TextLine } from './SubBar'
import { Busy } from '../ui/Busy'
import { Menu, MenuItem } from '../ui/Float'
import { SIZES } from './paper'
import { openPdf } from './pdf'
type Bus = Set<() => void>
const useBus = (b: Bus) => { const [, f] = useReducer(n => n + 1, 0); useEffect(() => { b.add(f); return () => { b.delete(f) } }, [b]) }

export function NoteScreen({ id, page, map }: { id: string; page?: string; map?: boolean }) {
  const nb = useStore(s => s.notebooks.find(n => n.id === id)), s = useSettings(), th = useTheme(), [, bump] = useReducer(n => n + 1, 0), host = useRef<HTMLDivElement>(null), a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), [ed, setEd] = useState<Editor | null>(null), bus = useRef<Bus>(new Set()).current
  const [tray, setTray] = useState<string | null>(null), [drawer, setDrawer] = useState<string | null>(map ? 'map' : null), [full, setFull] = useState(false), [sheet, setSheet] = useState<'pages' | 'style' | 'nb' | null>(null), [fullBar, setFullBar] = useState<Spot>('float'), [moving, setMoving] = useState<{ x: number; y: number; to: Spot } | null>(null), [bench, setBench] = useState(false), root = useRef<HTMLDivElement>(null), benchR = useRef(false); benchR.current = bench; const [txt, setTxt] = useState<{ page: number; item: TextItem } | null>(null), [busy, setBusy] = useState(''), pull = useRef<HTMLDivElement>(null)
  const [diag, setDiag] = useState<{ k: DiagramKind; items: Item[] } | null>(null), diagR = useRef(false); diagR.current = !!diag
  const trayR = useRef(tray); trayR.current = tray
  const lastTab = useRef('notes'); if (drawer) lastTab.current = drawer // the side panel reopens on the tab you left
  useBack(!!drawer, () => setDrawer(null)); useBack(full, () => { setFull(false); setTray(null) }); useBack(!!tray, () => setTray(null)); useBack(bench, () => setBench(false))
  useEffect(() => {
    if (!nb) return; const e = new Editor(host.current!, a.current!, b.current!, nb); let first = true
    e.onChange = () => { if (first && e.ready) { first = false; const i = page ? e.pages.findIndex(p => p.id === page) : -1; if (i > 0) e.goPage(i) } bump(); bus.forEach(f => f()) }; e.onView = () => bus.forEach(f => f()); e.onEditText = (page, item) => setTxt({ page, item }); e.onDown = () => { if (trayR.current) setTray(null); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }
    e.onPull = (p, done) => { const el = pull.current; if (!el) return; el.style.setProperty('--p', String(p)); el.dataset.on = p > 0 ? '1' : ''; if (done) el.dataset.on = '' }; e.onAction = x => spenR.current(x); e.onDiagram = k => { const s = e.selected(); setTray(null); setDiag({ k, items: s.some(i => i.t === 'comp') ? e.withWires() : e.items(e.cur) }) }; setEd(e); if (import.meta.env.DEV) (window as any).ed = e
    return () => { e.destroy(); setEd(null) }
  }, [id])
  useEffect(() => { if (ed) { ed.desk = th.desk; ed.accent = th.accent; ed.redraw() } }, [ed, th])
  useEffect(() => { ed?.setBook() }, [ed, s.book])
  useEffect(() => { immersive(full); return () => immersive(false) }, [full])
  const addSvg = async (t: string) => { const im = await svgImage(t); if (im) ed?.insert([im]); else toast('That picture could not be opened') }
  const addPic = async (f: Blob) => { if (!ed) return; if (f.type === 'image/svg+xml') return addSvg(await f.text()); try { const { blob, w, h } = await shrink(f), k = uid(); await blobPut(k, blob); const mx = ed.board ? 500 : ed.rects[ed.cur].w * 0.6, z = Math.min(1, mx / w, 700 / h); ed.insert([{ t: 'image', id: uid(), x: 0, y: 0, w: w * z, h: h * z, rot: 0, blob: k } as Img]) } catch { toast('That picture could not be opened') } }
  useEffect(() => { const f = (e: Event) => { const d = (e as CustomEvent).detail; if (d.blob) addPic(d.blob) }; addEventListener('cb-share', f); return () => removeEventListener('cb-share', f) })
  const addPdf = async () => {
    const f = await pickFile('application/pdf,.pdf'); if (!f || !ed) return; setBusy('Opening the PDF…')
    try { const k = uid(), d = await openPdf(k, f), W = (ed.nb.mode === 'paged' ? (ed.nb.orientation === 'portrait' ? SIZES[ed.nb.size][0] : SIZES[ed.nb.size][1]) : 210) * MM; await blobPut(k, f); const ps: Page[] = []
      for (let i = 1; i <= d.numPages; i++) { const v = (await d.getPage(i)).getViewport({ scale: 1 }); ps.push({ id: uid() + i, notebookId: id, items: [], note: '', summary: '', pdf: { blob: k, page: i }, dim: [W, W * v.height / v.width] }) }
      if (ed.nb.mode === 'paged') { const at = ed.cur + 1; ps.forEach((p, i) => ed.addPage(at + i, p)); ed.goPage(at); toast(`${ps.length} ${ps.length === 1 ? 'page' : 'pages'} added`) }
      else { const { renderPdf } = await import('./pdf'), its: Item[] = []; let y = 0; for (const p of ps) { const c = await renderPdf(k, p.pdf!.page, 1400), im = uid(); await blobPut(im, await new Promise<Blob>(r => c.toBlob(x => r(x!), 'image/jpeg', 0.88))); const [w, h] = p.dim!; its.push({ t: 'image', id: uid(), x: 0, y, w: w * 0.8, h: h * 0.8, rot: 0, blob: im }); y += h * 0.8 + 24 } ed.insert(its) }
    } catch (e) { toast((e as Error).name === 'PasswordException' ? 'This PDF is locked with a password' : 'That PDF could not be opened') } finally { setBusy('') }
  }
  const pos: Spot = full ? fullBar : s.dock
  const act = (x: string) => {
    if (!ed) return; const t = toolOf(x)
    if (t) { const same = ed.tool === t; if (same && t === 'hand') { ed.setTool(ed.prevTool); setTray(null); return } if (!same) ed.setTool(t); setTray(HAS_TRAY.includes(x) && tray !== x ? x : null); return }
    switch (x) {
      case 'undo': ed.undo(); break; case 'redo': ed.redo(); break; case 'last': ed.setTool(ed.prevTool); setTray(null); break; case 'ai': setDrawer('ai'); break; case 'clipboard': setTray(tray === x ? null : x); break
      case 'fit': ed.fit(ed.cur); break; case 'full': setFull(!full); setFullBar('float'); setTray(null); setDrawer(null); break
      case 'ruler': { if (ed.ruler && tray !== 'ruler') setTray('ruler'); else if (ed.ruler) { ed.ruler = null; setTray(null) } else { const c = ed.toWorld(ed.W / 2, ed.H * 0.74); ed.ruler = { x: c[0], y: c[1], a: 0 }; setTray('ruler') } bump(); bus.forEach(f => f()); break }
      case 'image': pickFile('image/*').then(f => f && addPic(f)); break; case 'pdf': addPdf(); break
    }
  }
  const actR = useRef(act); actR.current = act
  const spen = (x: string) => { if (toolOf(x) && ed?.tool === x) { ed.setTool(ed.prevTool); setTray(null) } else { act(x); if (toolOf(x)) setTray(null) } }
  const spenR = useRef(spen); spenR.current = spen
  useEffect(() => {
    ;(window as any).__spenClick = () => { const c = useStore.getState().settings.spenClick; if (c !== 'none') spenR.current(c) }
    const typing = () => benchR.current || diagR.current || /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')
    const kd = (e: KeyboardEvent) => { if (!ed || typing()) return; const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (m && k === 'z') { e.preventDefault(); e.shiftKey ? ed.redo() : ed.undo() } else if (m && k === 'y') { e.preventDefault(); ed.redo() } else if (k === 'delete' || k === 'backspace') ed.deleteSel(); else if (m && k === 'd') { e.preventDefault(); ed.duplicateSel() } else if (k === 'escape') { setTray(null); ed.setSel(0, []) } else if (e.key === ' ') { ed.space = true; e.preventDefault() } }
    const ku = (e: KeyboardEvent) => { if (e.key === ' ' && ed) ed.space = false }
    const paste = (e: ClipboardEvent) => { if (typing()) return; const f = [...e.clipboardData?.files ?? []].find(q => q.type.startsWith('image/')); if (f) return addPic(f); const t = e.clipboardData?.getData('text/plain').trim() ?? ''; if (/^(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(t)) addSvg(t) }
    addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('paste', paste); return () => { delete (window as any).__spenClick; removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('paste', paste) }
  }, [ed])
  if (!nb) return <div className="page"><p>This notebook no longer exists.</p><Btn onClick={() => back()}>Go back</Btn></div>
  const pg = ed?.pages[ed.cur], dock = pos, area = () => { const r = root.current!.getBoundingClientRect(); return new DOMRect(r.left, r.top + (full ? 0 : 47), r.width, r.height - (full ? 0 : 47)) }
  const place = (to: Spot) => { setTray(null); if (full) setFullBar(to); else setS({ dock: to }); if (to !== 'float') setS({ lastDock: to }) }, exit = () => { setFull(false); setTray(null) }
  const grip = <Grip spot={pos} area={area} moving={setMoving} tap={() => place(pos === 'float' ? s.lastDock : 'float')} drop={(to, x, y) => { if (to === 'float') setS({ floatAt: { x: x / innerWidth, y: y / innerHeight } }); place(to) }} />, bar = ed && pos !== 'float' && <Toolbar ed={ed} tray={tray} setTray={setTray} act={act} grip={grip} exit={full ? exit : undefined} />
  const exportPng = async () => { if (!ed) return; const c = await ed.shot(ed.cur, null, 2800); c.toBlob(x => x && saveFile(`${nb.title} page ${ed.cur + 1}.png`, x).then(ok => ok && native && toast('Page saved')), 'image/png') }
  return <div ref={root} className={`note dock-${dock}${full ? ' full' : ''}`}>
    {!full && <header className="note-head"><IconBtn icon="back" label="Back to the library" onClick={() => back()} /><button className="nb-name" onClick={() => setSheet('nb')}>{nb.title}</button>
      {nb.mode === 'paged' && ed?.ready && <button className="pagecount" onClick={() => setSheet('pages')}><Icon n={pg?.bookmarked ? 'bookmark' : 'pages'} size={20} plain />Page {ed.cur + 1} of {ed.pages.length}</button>}{nb.mode !== 'paged' && ed?.ready && <button className="pagecount" onClick={() => setSheet('style')}><Icon n="pages" size={20} plain />Page style</button>}<span className="grow" /><PomoPill />
      {ed && nb.mode !== 'paged' && <IconBtn icon="recenter" label="Back to the start" onClick={() => ed.fit()} />}<IconBtn icon="full" label="Full page" onClick={() => act('full')} /><IconBtn icon="drawer" label="Notes, to-do and AI" on={!!drawer} onClick={() => setDrawer(drawer ? null : lastTab.current)} />
      <Menu icon="plus" label="Add to the page" on={tray === 'clipboard'}>{shut => <><MenuItem icon="image" onClick={() => { shut(); act('image') }}>Picture</MenuItem><MenuItem icon="pdf" onClick={() => { shut(); act('pdf') }}>PDF</MenuItem><MenuItem icon="clipboard" onClick={() => { shut(); act('clipboard') }}>Clipboard</MenuItem></>}</Menu>
      <Menu icon="dots" label="More">{shut => <><MenuItem icon="download" onClick={() => { shut(); exportPng() }}>Save page as a picture</MenuItem>{nb.mode === 'paged' && pg && <MenuItem icon="bookmark" on={!!pg.bookmarked} onClick={() => { shut(); ed!.patchPage(ed!.cur, { bookmarked: !pg.bookmarked }) }}>Bookmark this page</MenuItem>}<MenuItem icon="simulator" onClick={() => { shut(); setBench(true) }}>Open the simulator</MenuItem>{nb.mode === 'paged' && <MenuItem icon="bookview" on={s.book} disabled={innerWidth <= innerHeight} onClick={() => { shut(); setS({ book: !s.book }) }}>Two pages, like a book{innerWidth <= innerHeight && <small>Turn the tablet sideways to use it</small>}</MenuItem>}</>}</Menu></header>}
    {dock === 'top' && bar}
    <div className="note-mid">{dock === 'left' && bar}
      <div className={'stage lab-' + s.labSide}>{ed?.sim && <Lab ed={ed} />}<div className="canvas-host" ref={host}><canvas ref={a} /><canvas ref={b} className={'live t-' + (ed?.tool === 'restyle' ? s.restyle.by : ed?.tool ?? 'pen')} />
        <div className="pull" ref={pull}><svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="19" /><circle className="arc" cx="23" cy="23" r="19" pathLength="1" /><path d="M23 15v16M15 23h16" /></svg><span>{nb.mode === 'scroll' ? 'Hold for more space' : 'Hold to add a page'}</span></div>
        {ed && <RulerView ed={ed} bus={bus} close={() => { ed.ruler = null; setTray(null); bus.forEach(f => f()) }} options={() => setTray(tray === 'ruler' ? null : 'ruler')} />}{ed && !txt && <SelBar ed={ed} bus={bus} setBusy={setBusy} openAi={() => setDrawer('ai')} openNotes={() => setDrawer('notes')} />}{ed && txt && <TextEdit ed={ed} bus={bus} t={txt} done={() => setTxt(null)} />}
        {tray && ed && !moving && <SubBar key={tray} ed={ed} which={tray} close={() => setTray(null)} />}
        {pos === 'float' && ed && <Floating ed={ed} act={act} tray={tray} grip={grip} moving={moving} exit={full ? exit : undefined} />}
        {moving && <DropHint at={moving} box={area()}>{pos !== 'float' && <div className="floatbar ghost" style={{ left: moving.x - 22, top: moving.y - 29 }}><Icon n="grip" size={24} plain /><Icon n="pen" size={24} plain /><Icon n="eraser" size={24} plain /></div>}</DropHint>}
        {busy && <Busy text={busy} className="busy-card" />}{full && !s.pomoFloat && <div className="full-pomo"><PomoPill /></div>}</div></div>
      {dock === 'right' && bar}{drawer && ed?.ready && !full && <Drawer ed={ed} tab={drawer} setTab={setDrawer} close={() => setDrawer(null)} />}</div>
    {dock === 'bottom' && bar}
    {sheet === 'nb' && <NotebookSheet id={id} close={() => setSheet(null)} />}{(sheet === 'pages' || sheet === 'style') && ed && <PagesSheet ed={ed} first={sheet} close={() => setSheet(null)} />}{diag && <Diagrams items={diag.items} first={diag.k} close={() => setDiag(null)} insert={its => { setDiag(null); ed?.insert(its) }} />}{bench && <div className="sim-over" role="dialog" aria-modal="true" aria-label="Simulator"><Simulator close={() => setBench(false)} insert={its => { setBench(false); ed?.insert(its) }} /></div>}</div>
}
function Floating({ ed, act, tray, exit, grip, moving }: { ed: Editor; act: (a: string) => void; tray: string | null; exit?: () => void; grip: React.ReactNode; moving: { x: number; y: number } | null }) {
  const s = useSettings(), w = 52 * (s.fullTools.length + (exit ? 1 : 0)) + 60, px = moving?.x ?? s.floatAt.x * innerWidth, py = moving?.y ?? s.floatAt.y * innerHeight, x = Math.max(8, Math.min(px - 22, innerWidth - w - 8)), y = Math.max(8, Math.min(py - 29, innerHeight - 66))
  return <div className="floatbar" style={{ left: x, top: y }}>{grip}
    {s.fullTools.map(t => <IconBtn key={t} tool={t} icon={TOOLS[t][1]} label={TOOLS[t][0]} on={ed.tool === t || (t === 'ruler' && !!ed.ruler) || tray === t} onClick={() => act(t)} />)}{exit && <IconBtn icon="exitFull" label="Leave full page" onClick={exit} />}</div>
}
export function SelBar({ ed, bus, setBusy, openAi, openNotes }: { ed: Editor; bus: Bus; setBusy: (s: string) => void; openAi?: () => void; openNotes: () => void }) {
  useBus(bus); const s = useSettings(), [col, setCol] = useState(false), [sty, setSty] = useState(false), b = ed.selBox(), its = ed.selected(); const keep = ed.sel ? [...ed.sel.ids].join() : ''; useEffect(() => { setCol(false); setSty(false) }, [keep]); if (!b || !its.length || !ed.sel) return null
  const comps = its.some(i => i.t === 'comp'), ink = its.some(i => i.t === 'stroke' || i.t === 'shape' || i.t === 'image'), page = ed.sel.page, one = its.length === 1 ? its[0] : null, words = its.filter((i): i is TextItem => i.t === 'text'), marks = ed.printed(page) ? its.filter(i => i.t === 'stroke' && i.pen === 'highlighter') : [], eared = marks.length > 0 && marks.every(i => i.t === 'stroke' && i.ear)
  const box = () => { const cm = compMap(ed.items(page)), q = union(its.map(i => bounds(i, cm))); return { x: q.x - 24, y: q.y - 24, w: q.w + 48, h: q.h + 48 } }
  const pic = async () => png64(await ed.shot(page, box(), 1500, { paper: false, items: its }))
  const run = async (m: string, f: () => Promise<void>) => { setBusy(m); try { await f() } catch (e) { if (e instanceof NoKey) ask({ title: 'Set up AI first', body: e.message, ok: 'Open Settings', run: () => go({ s: 'settings', tab: 'ai' }) }); else toast((e as Error).message) } finally { setBusy('') } }
  const toNotes = () => run('Reading your handwriting…', async () => { const t = (await readHandwriting(await pic())).trim(), pid = ed.pages[page].id, nb = useStore.getState().notebooks.find(n => n.id === ed.nb.id)!, old = nb.notes?.[pid] ?? ''; patchNotebook(nb.id, { notes: { ...nb.notes, [pid]: old ? old.trimEnd() + '\n\n' + t : t } }); openNotes() })
  const circuit = () => run('Reading your circuit…', async () => { const q = box(), made = buildCircuit(await readCircuit(await pic()), q); if (!made.length) { toast('No circuit was recognised. Try circling just the circuit.'); return } const gone = new Set(s.keepInk ? [] : its.filter(i => i.t === 'stroke' || i.t === 'shape').map(i => i.id)), put = s.keepInk ? cloneItems(made, 0, q.h + 60) : made; ed.commit(page, [...ed.items(page).filter(i => !gone.has(i.id)), ...put]); ed.setSel(page, []); ed.startSim(page, put.map(i => i.id)); toast('Check the values, then change anything that was misread') })
  const copy = async () => { const items = ed.withWires(), c = await ed.shot(page, box(), 220, { paper: false, items }), clip: ClipItem = { id: uid(), items: structuredClone(items), thumb: c.toDataURL('image/png') }; useStore.setState(q => ({ clips: [clip, ...q.clips].slice(0, 30) })); toast('Copied. Tap the plus, then Clipboard, to use it again.') }, svg = async () => { if (await copyCircuitSVG(ed.withWires(), s.circuitColored)) toast('Copied as an SVG picture. Paste it, or tap the plus, then Clipboard.') }
  const recolor = (c: string) => ed.mapSel(i => 'color' in i ? { ...i, color: c } as Item : i), W = ed.W, below = b.y < 120, top = below ? Math.min(ed.H - 70, b.y + b.h + 20) : b.y - 104
  return <div className="selbar" style={{ left: Math.max(8, Math.min(b.x + b.w / 2, W - 8)), top, ['--shift' as any]: `${-Math.max(0, Math.min(1, (b.x + b.w / 2) / W)) * 100}%` }}>
    {comps && !ed.sim && <Btn kind="primary" icon="wave" onClick={() => ed.startSim(page, its.map(i => i.id))}>Simulate</Btn>}{ink && !comps && <><Btn icon="circuit" onClick={circuit}>Recognise circuit</Btn><Btn icon="note" onClick={toNotes}>To notes</Btn></>}
    {openAi && <IconBtn icon="sparkle" label="Ask AI" onClick={openAi} />}<IconBtn icon="rotate" label="Rotate a quarter turn" onClick={() => ed.rotateSel()} />{words.length > 0 && <IconBtn icon="textstyle" label="Text style" on={sty} onClick={() => { setSty(!sty); setCol(false) }} />}{marks.length > 0 && <IconBtn icon="dogear" label={eared ? 'Unfold the page corner' : 'Dog-ear this highlight'} on={eared} onClick={() => ed.mapSel(i => i.t === 'stroke' && i.pen === 'highlighter' ? { ...i, ear: !eared } : i)} />}{its.some(i => 'color' in i) && words.length < its.length && <IconBtn icon="palette" label="Change colour" on={col} onClick={() => setCol(!col)} />}<IconBtn icon="copy" label="Duplicate" onClick={() => ed.duplicateSel()} /><IconBtn icon="clipboard" label="Copy" onClick={copy} />{comps && ed.onDiagram && <IconBtn icon="phasor" label="Phasor and locus diagrams" onClick={() => ed.onDiagram!('phasor')} />}{comps && <IconBtn icon="image" label="Copy as an SVG picture" onClick={svg} />}<IconBtn icon="trash" label="Delete" onClick={() => ed.deleteSel()} />
    {sty && words.length > 0 && <StayOn className={'pop styles' + (below ? '' : ' down')}><TextLine v={words[0]} set={p => { ed.styleSel(p); setS({ text: { ...s.text, ...p } }) }} /></StayOn>}
    {col && <div className={'pop' + (below ? '' : ' down')}><Swatches colors={s.palette} value={one && 'color' in one ? one.color : ''} set={recolor} more={false} />{one?.t === 'shape' && <Toggle label="Fill with colour" on={one.fill} set={fill => ed.mapSel(i => ({ ...i, fill }) as Item)} />}</div>}</div>
}
function TextEdit({ ed, bus, t, done }: { ed: Editor; bus: Bus; t: { page: number; item: TextItem }; done: () => void }) {
  useBus(bus); const old = ed.items(t.page).some(i => i.id === t.item.id), [it, set] = useState(t.item), ta = useRef<HTMLTextAreaElement>(null), last = useRef(it); last.current = it; const s = useSettings()
  useEffect(() => { const e = ta.current!; e.focus(); e.setSelectionRange(e.value.length, e.value.length); if (old) { const pg = ed.pages[t.page]; ed.pages[t.page] = { ...pg, items: pg.items.map(i => i.id === it.id ? { ...it, text: '' } : i) }; ed.redraw() } const orig = t.item
    return () => { const v = last.current, cur = ed.items(t.page), base = old ? cur.map(i => i.id === v.id ? orig : i) : cur, f = fitText(v); if (ed.dead) return
      const next = v.text.trim() ? old ? base.map(i => i.id === v.id ? f : i) : [...base, f] : base.filter(i => i.id !== v.id); if (old || v.text.trim()) ed.commit(t.page, next, base); else ed.redraw() } }, [])
  useEffect(() => { const e = ta.current!; e.style.height = '0'; e.style.height = e.scrollHeight + 'px' }); useEffect(() => { const o = ed.onDown; ed.onDown = () => { o(); done() }; return () => { ed.onDown = o } }, [ed])
  const p = ed.toScreen(t.page, [it.x, it.y]), z = ed.cam.z
  return <><textarea ref={ta} className="text-edit" aria-label="Text" value={it.text} onChange={e => set({ ...it, text: e.target.value })} style={{ left: p[0], top: p[1], width: it.w * z, fontSize: it.size * z, color: it.color, fontFamily: textFamily(it), fontWeight: it.b ? 800 : 500, fontStyle: it.i ? 'italic' : undefined, textAlign: it.align, textDecoration: textLines(it), background: it.bg || undefined }} /><div className="text-bar"><TextLine v={it} set={p => { set({ ...it, ...p }); setS({ text: { ...s.text, ...p } }) }} /><Btn kind="primary" onClick={done}>Done</Btn></div></>
}
function PagesSheet({ ed, first, close }: { ed: Editor; first: 'pages' | 'style'; close: () => void }) {
  const book = useSettings().book
  const [v, again] = useReducer(n => n + 1, 0), [only, setOnly] = useState(false), [ears, setEars] = useState(false), folded = ed.pages.some(p => earOf(p.items)), [tab, setTab] = useState(first), [all, setAll] = useState(false), marked = ed.pages.some(p => p.bookmarked), paged = ed.nb.mode === 'paged', pdf = !!ed.pages[ed.cur]?.pdf
  return <Sheet title={paged ? 'Pages' : 'Page style'} close={close} wide>{paged && <div className="tabs small page-menu" role="tablist">{([['pages', 'All pages', 'pages'], ['style', 'Page style', 'page']] as const).map(([k, n, i]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon n={i} size={20} /><span>{n}</span></button>)}</div>}
    {tab === 'style' ? <div className="style-pane">{paged && <div className="seg text" role="radiogroup" aria-label="Which pages to change"><button role="radio" aria-checked={!all} className={all ? '' : 'on'} onClick={() => setAll(false)}>Page {ed.cur + 1} only</button><button role="radio" aria-checked={all} className={all ? 'on' : ''} onClick={() => setAll(true)}>Whole notebook</button></div>}{pdf && !all && <p className="hint">This page is an imported PDF, so its own background stays.</p>}
      <PaperPicker paper={paged && !all ? ed.paper(ed.cur) : ed.nb.paper} set={p => { ed.setPaper(p, paged && !all ? ed.cur : 'all'); again() }} /></div>
    : <><div className="row wrap"><Btn icon="plus" kind="primary" onClick={() => { ed.addPage(ed.cur + 1); ed.goPage(ed.cur + 1); again() }}>Add page after this one</Btn>{marked && <Toggle label="Bookmarked only" on={only} set={setOnly} />}{folded && <Toggle label="Dog-eared only" on={ears} set={setEars} />}</div><Toggle label="Show two pages, like a book" hint="When the tablet is held sideways" on={book} set={v => setS({ book: v })} /><div className="page-grid">{ed.pages.map((p, i) => (!only || p.bookmarked) && (!ears || !folded || earOf(p.items)) && <div key={p.id} className={'pg' + (i === ed.cur ? ' on' : '')}><button aria-label={`Go to page ${i + 1}`} onClick={() => { ed.goPage(i); close() }}><Thumb ed={ed} i={i} v={v} /></button><div><span>{p.bookmarked && <Icon n="bookmark" size={16} plain />}{earOf(p.items) && <Icon n="dogear" size={16} plain />}{i + 1}</span><button className="mini" aria-label={`Delete page ${i + 1}`} disabled={ed.pages.length < 2} onClick={() => ask({ title: `Delete page ${i + 1}?`, body: 'Everything on this page is deleted. This can\'t be undone.', ok: 'Delete page', danger: true, run: () => { ed.deletePage(i); again() } })}><Icon n="trash" size={18} plain /></button></div></div>)}</div></>}</Sheet>
}
function Thumb({ ed, i, v }: { ed: Editor; i: number; v: number }) { const [u, setU] = useState(''); useEffect(() => { let l = true; ed.shot(i, null, 280).then(c => l && setU(c.toDataURL())).catch(() => {}); return () => { l = false } }, [i, v]); const r = ed.rects[i]; return <span className="thumb" style={{ aspectRatio: r ? `${r.w}/${r.h}` : '3/4' }}>{u && <img src={u} alt="" />}</span> }
