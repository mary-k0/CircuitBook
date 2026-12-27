import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { setS, toast, useSettings, useStore } from '../lib/store'
import type { PenId, RulerSet, TextStyle } from '../lib/types'
import type { Editor } from './engine'
import { Btn, IconBtn, MixColor, Toggle, Wedge } from '../ui/kit'
import { Icon } from '../theme/icons'
import { DEF } from '../circuit/parts'
import { FONTS, PENS } from './render'
import { PenArt } from './PenArt'
import { TAPES, tapeURL } from './tape'
import { SHAPES } from './shapes'
import { RulerArt } from './Ruler'
import { RULERS, type RulerKind } from './rulers'
import { Parts, PartIcon, PASTELS, pickPart, WireIcon } from './Toolbar'

/** One thing on the line. It shows what is chosen now; tapping it swaps the line for all the choices. */
interface Sub { key: string; name: string; now: ReactNode; off?: boolean; body: (back: () => void) => ReactNode }
const isSub = (x: Sub | ReactNode): x is Sub => !!x && typeof x === 'object' && 'body' in x
export function Line({ items, label }: { items: (Sub | ReactNode)[]; label: string }) {
  const [open, setOpen] = useState(''), o = items.find((x): x is Sub => isSub(x) && x.key === open), back = () => setOpen('')
  if (o) return <div className="line" role="group" aria-label={o.name}><IconBtn icon="back" label="Back" onClick={back} />{o.body(back)}</div>
  return <div className="line" role="toolbar" aria-label={label}>{items.map((x, i) => isSub(x) ? <button key={x.key} className={'sub' + (x.off ? ' off' : '')} onClick={() => setOpen(x.key)}><span>{x.now}</span><small>{x.name}{x.off && ' off'}</small></button> : x ? <span key={i} className="line-bit">{x}</span> : null)}</div>
}
function Colours({ colors, value, set, done }: { colors: string[]; value: string; set: (c: string) => void; done?: () => void }) {
  const [mix, setMix] = useState(false); if (mix) return <MixColor value={value || '#1f2a44'} set={set} />
  return <div className="swatches">{colors.map(c => <button key={c} className={'sw' + (c === value ? ' on' : '')} style={{ background: c }} aria-label={'Colour ' + c} onClick={() => { set(c); done?.() }} />)}<button className={'sw sw-more' + (value && !colors.includes(value) ? ' on' : '')} aria-label="Mix a colour" title="Mix a colour" onClick={() => setMix(true)} /></div>
}
const Dot = ({ c }: { c: string }) => <i className="now-dot" style={{ background: c }} />
const Nib = ({ w, c }: { w: number; c: string }) => <i className="now-nib" style={{ height: Math.max(2, Math.min(20, w)), background: c }} />
const colour = (colors: string[], value: string, set: (c: string) => void): Sub => ({ key: 'colour', name: 'Colour', now: <Dot c={value} />, body: back => <Colours colors={colors} value={value} set={set} done={back} /> })
type Pick = readonly [id: string, name: string, art: ReactNode]
const Choice = ({ list, value, set, label, names }: { list: readonly Pick[]; value: string; set: (id: string) => void; label: string; names?: boolean }) => <div className="choice" role="radiogroup" aria-label={label}>{list.map(([id, n, art]) => <button key={id} role="radio" aria-checked={value === id} aria-label={n} title={n} className={(value === id ? 'on' : '') + (names ? ' named' : '')} onClick={() => set(id)}>{art}{names && <small>{n}</small>}</button>)}</div>

const MARKS = ['#ffe373', '#ffb3cf', '#a5dcf7', '#b9eba0', '#d9bcf5']
/** A small window that slides sideways to stay on the screen, whatever its width. */
export function StayOn({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { const el = ref.current!, put = () => { el.style.transform = ''; const r = el.getBoundingClientRect(), x = r.left < 8 ? 8 - r.left : r.right > innerWidth - 8 ? innerWidth - 8 - r.right : 0; if (x) el.style.transform = `translateX(${x}px)` }, o = new ResizeObserver(put); put(); o.observe(el); return () => o.disconnect() }, [])
  return <div ref={ref} className={className}>{children}</div>
}
/** Font, size, colour and the rest on one line. Used before typing, while typing, and on text that is already there. */
export function TextLine({ v, set, auto = '#1f2a44' }: { v: Partial<TextStyle>; set: (p: Partial<TextStyle>) => void; auto?: string }) {
  const s = useSettings(), font = v.font ?? 'clean', al = v.align ?? 'left', size = Math.round(v.size ?? 18), ink = v.color || auto, AL = { left: 'alignL', center: 'alignC', right: 'alignR' } as const
  const on = (k: 'b' | 'i' | 'u' | 's', icon: string, label: string) => <button key={k} className={'ib' + (v[k] ? ' on' : '')} aria-pressed={!!v[k]} aria-label={label} title={label} onClick={() => set({ [k]: !v[k] })}><Icon n={icon} size={22} plain /></button>
  return <Line label="Text style" items={[
    { key: 'font', name: 'Font', now: <b style={{ fontFamily: FONTS[font]?.[1] }}>{FONTS[font]?.[0]}</b>, body: back => <div className="fonts" role="radiogroup" aria-label="Font">{Object.entries(FONTS).map(([k, [n, f]]) => <button key={k} role="radio" aria-checked={font === k} className={font === k ? 'on' : ''} style={{ fontFamily: f }} onClick={() => { set({ font: k }); back() }}>{n}</button>)}</div> },
    <>{on('b', 'bold', 'Bold')}{on('i', 'italic', 'Italic')}{on('u', 'underline', 'Underline')}{on('s', 'strike', 'Strike through')}</>,
    { key: 'align', name: 'Align', now: <Icon n={AL[al]} size={22} plain />, body: back => <Choice label="Line up" names value={al} list={[['left', 'Left', <Icon n="alignL" size={22} plain />], ['center', 'Centre', <Icon n="alignC" size={22} plain />], ['right', 'Right', <Icon n="alignR" size={22} plain />]]} set={k => { set({ align: k as TextStyle['align'] }); back() }} /> },
    { key: 'size', name: 'Size', now: <b>{size}</b>, body: () => <Wedge label="Text size" value={size} min={8} max={90} digits={0} set={size => set({ size })} color={ink} zoom={0.4} /> },
    colour(s.palette, ink, color => set({ color })),
    { key: 'bg', name: 'Behind', now: <i className={'now-dot' + (v.bg ? '' : ' none')} style={{ background: v.bg || undefined }} />, body: back => <div className="swatches" role="radiogroup" aria-label="Colour behind the text">{['', ...MARKS].map(c => <button key={c} role="radio" aria-checked={(v.bg ?? '') === c} className={'sw mark' + ((v.bg ?? '') === c ? ' on' : '') + (c ? '' : ' none')} style={{ background: c || undefined }} aria-label={c ? 'Background ' + c : 'No background'} title={c ? 'Background' : 'No background'} onClick={() => { set({ bg: c }); back() }}>A</button>)}</div> },
  ]} />
}
const EraserArt = ({ k }: { k: string }) => <svg width="50" height="26" viewBox="0 0 64 34" fill="none" strokeLinecap="round">{k !== 'ink' && k !== 'tape' && <path d="M5 18H46" stroke="#ffd95c" strokeWidth="15" strokeLinecap="butt" />}{(k === 'tape' || k === 'smart') && <path d={k === 'smart' ? 'M34 18H59' : 'M5 18H59'} stroke="#e88fa6" strokeWidth="15" strokeLinecap="butt" strokeDasharray="5 1.500" />}{(k === 'ink' || k === 'smart') && <path d="M7 20c5-12 9-12 11-3s7 6 10-2 8-5 10 2 8 4 16-4" stroke="currentColor" strokeWidth="2.600" />}</svg>
const ERASE: Pick[] = [['smart', 'Top layer', <EraserArt k="smart" />], ['ink', 'Ink only', <EraserArt k="ink" />], ['highlighter', 'Highlighter', <EraserArt k="highlighter" />], ['tape', 'Tape only', <EraserArt k="tape" />]]
const DASH: Pick[] = ([['solid', 'Solid', ''], ['dashed', 'Dashed', '11 7'], ['dotted', 'Dotted', '0.1 7']] as const).map(([id, n, d]) => [id, n, <svg width="44" height="14" viewBox="0 0 52 14"><path d="M4 7H48" stroke="currentColor" strokeWidth="3.600" strokeLinecap={id === 'dashed' ? 'butt' : 'round'} strokeDasharray={d} /></svg>])
const TAPE_COLORS = ['#e88fa6', '#f2b07a', '#efd06a', '#a9cf8e', '#8ccbc9', '#92b6e8', '#b9a0e6', '#8a8f9e']
const OPEN = ['line', 'arrow', 'dblarrow', 'axes', 'axes3']
const ShapeArt = ({ k, fill }: { k: string; fill?: string }) => <svg width="32" height="28" viewBox="-3 -3 40 36"><path d={SHAPES[k][1](34, 30)} fill={fill && !OPEN.includes(k) ? fill + '33' : 'none'} stroke="currentColor" strokeWidth="2.400" strokeLinejoin="round" strokeLinecap="round" /></svg>
const SIZES: [number, string][] = [[0.6, 'Much smaller'], [0.8, 'Smaller'], [1.25, 'Bigger'], [1.6, 'Much bigger']]
const GROUPS = ['Sources', 'Parts', 'Meters', 'Logic', 'Ready-made', 'Diagrams']
function AllParts({ ed, close }: { ed: Editor; close: () => void }) {
  const [g, setG] = useState('Parts'), s = useSettings()
  return <div className="all-parts"><div className="row"><div className="tabs small" role="tablist">{GROUPS.filter(x => x !== 'Diagrams' || ed.onDiagram).map(x => <button key={x} role="tab" aria-selected={g === x} className={g === x ? 'on' : ''} onClick={() => setG(x)}>{x}</button>)}</div><Toggle label="Coloured" on={s.circuitColored} set={circuitColored => { setS({ circuitColored }); ed.redraw() }} /></div><Parts ed={ed} only={g} done={close} /></div>
}
/** The options of a tool, on a slim bar right by its button. It goes away when the page is touched. */
export function SubBar({ ed, which, close }: { ed: Editor; which: string; close: () => void }) {
  const s = useSettings(), clips = useStore(q => q.clips), hi = s.pen === 'highlighter' && ed.tool !== 'shapes', p = s.pens[s.pen], setPen = (o: Partial<typeof p>) => setS({ pens: { ...s.pens, [s.pen]: { ...p, ...o } } }), r = s.restyle, setR = (o: Partial<typeof r>) => setS({ restyle: { ...r, ...o } }), rl = s.ruler, setRl = (o: Partial<RulerSet>) => setS({ ruler: { ...rl, ...o } }), mm = (v: number) => `${Math.round(v)} mm`
  const body = (): ReactNode => {
    if (/^quick\d/.test(which)) { const i = +which.slice(5), key = hi ? 'hiColors' : 'quickColors', list = s[key]; return <div className="line"><Colours colors={hi ? PASTELS : s.palette} value={list[i]} set={v => setS({ [key]: list.map((c, k) => k === i ? v : c), ...(ed.tool === 'shapes' ? { shapeColor: v } : { pens: { ...s.pens, [s.pen]: { ...p, color: v } } }) })} /></div> }
    switch (which) {
      case 'pen': return <Line label="Pens" items={[<div className="line-pens" role="radiogroup" aria-label="Pens">{(Object.keys(PENS) as PenId[]).map(id => <button key={id} role="radio" aria-checked={s.pen === id} className={'pen-slot' + (s.pen === id ? ' on' : '')} aria-label={PENS[id].name} title={PENS[id].name} onClick={() => setS({ pen: id })}><PenArt pen={id} color={s.pens[id].color} /></button>)}</div>,
        colour(s.pen === 'highlighter' ? PASTELS : s.palette, p.color, color => setPen({ color })),
        { key: 'size', name: 'Size', now: <Nib w={p.width * (s.pen === 'highlighter' ? 0.55 : 1.2)} c={p.color} />, body: () => <Wedge label="Pen size" value={p.width} min={PENS[s.pen].min} max={PENS[s.pen].max} set={width => setPen({ width })} color={p.color} zoom={s.pen === 'highlighter' ? 0.55 : 1.2} /> },
        s.pen === 'liner' && { key: 'dash', name: 'Line', now: DASH.find(d => d[0] === (p.dash ?? 'solid'))![2], body: back => <Choice label="Line style" names list={DASH} value={p.dash ?? 'solid'} set={d => { setPen({ dash: d as typeof p.dash }); back() }} /> },
        s.pen === 'highlighter' && <Toggle label="Dog-ear" on={s.dogEar} set={dogEar => setS({ dogEar })} />]} />
      case 'eraser': return <Line label="Eraser" items={[{ key: 'kind', name: ERASE.find(e => e[0] === s.eraserKind)![1], now: <EraserArt k={s.eraserKind} />, body: back => <Choice label="What to erase" names list={ERASE} value={s.eraserKind} set={k => { setS({ eraserKind: k as typeof s.eraserKind }); back() }} /> },
        <div className="seg text" role="radiogroup" aria-label="How much to erase">{([[true, 'Whole line'], [false, 'Just that part']] as const).map(([v, n]) => <button key={n} role="radio" aria-checked={s.eraserWhole === v} className={s.eraserWhole === v ? 'on' : ''} onClick={() => setS({ eraserWhole: v })}>{n}</button>)}</div>,
        { key: 'size', name: 'Size', now: <b>{s.eraserWidth}</b>, body: () => <Wedge label="Eraser size" value={s.eraserWidth} min={8} max={90} digits={0} set={eraserWidth => setS({ eraserWidth })} color="var(--muted)" zoom={0.4} /> }]} />
      case 'tape': return <Line label="Study tape" items={[{ key: 'pat', name: 'Pattern', now: <i className="now-tape" style={{ backgroundImage: `url(${tapeURL(s.tapePattern, s.tapeColor)})` }} />, body: back => <Choice label="Tape patterns" list={Object.entries(TAPES).map(([k, [n]]) => [k, n, <i className="now-tape" style={{ backgroundImage: `url(${tapeURL(k, s.tapeColor)})` }} />] as const)} value={s.tapePattern} set={tapePattern => { setS({ tapePattern }); back() }} /> },
        colour(TAPE_COLORS, s.tapeColor, tapeColor => setS({ tapeColor })),
        { key: 'size', name: 'Width', now: <b>{s.tapeWidth}</b>, body: () => <Wedge label="Tape width" value={s.tapeWidth} min={10} max={80} digits={0} set={tapeWidth => setS({ tapeWidth })} color={s.tapeColor} zoom={0.4} /> },
        <Toggle label="Straight" on={s.tapeStraight} set={tapeStraight => setS({ tapeStraight })} />, <><IconBtn icon="eye" label="Show what's under every tape" onClick={() => ed.revealTapes(true)} /><IconBtn icon="eyeOff" label="Cover everything again" onClick={() => ed.revealTapes(false)} /></>]} />
      case 'shapes': return <Line label="Shapes" items={[{ key: 'shape', name: 'Shape', now: <ShapeArt k={s.shape} fill={s.shapeFill ? s.shapeColor : ''} />, body: back => <Choice label="Shapes" list={Object.keys(SHAPES).map(k => [k, SHAPES[k][0], <ShapeArt k={k} />] as const)} value={s.shape} set={shape => { setS({ shape }); back() }} /> },
        colour(s.palette, s.shapeColor, shapeColor => setS({ shapeColor })),
        { key: 'size', name: 'Thickness', now: <Nib w={s.shapeWidth * 1.4} c={s.shapeColor} />, body: () => <Wedge label="Line thickness" value={s.shapeWidth} min={1} max={14} set={shapeWidth => setS({ shapeWidth })} color={s.shapeColor} zoom={1.4} /> },
        <Toggle label="Fill" on={s.shapeFill} set={shapeFill => setS({ shapeFill })} />]} />
      case 'text': return <TextLine v={s.text} auto={ed.textInk('')} set={o => setS({ text: { ...s.text, ...o } })} />
      case 'restyle': return <Line label="Change handwriting" items={[<div className="seg text" role="radiogroup" aria-label="How to pick handwriting">{([['arrow', 'Arrow'], ['lasso', 'Lasso']] as const).map(([k, n]) => <button key={k} role="radio" aria-checked={r.by === k} className={r.by === k ? 'on' : ''} onClick={() => setR({ by: k })}><Icon n={k} size={20} plain />{n}</button>)}</div>,
        { key: 'colour', name: 'Colour', off: !r.useColor, now: <Dot c={r.color} />, body: () => <><Toggle label="Change" on={r.useColor} set={useColor => setR({ useColor })} /><Colours colors={s.palette} value={r.color} set={color => setR({ color, useColor: true })} /></> },
        { key: 'width', name: 'Thickness', off: !r.useWidth, now: <Nib w={r.width * 1.2} c="currentColor" />, body: () => <><Toggle label="Change" on={r.useWidth} set={useWidth => setR({ useWidth })} /><Wedge label="Pen thickness" value={r.width} min={0.5} max={14} set={width => setR({ width, useWidth: true })} zoom={1.2} /></> },
        { key: 'size', name: 'Size', off: !r.useScale, now: <b>{Math.round(r.scale * 100)}%</b>, body: () => <><Toggle label="Change" on={r.useScale} set={useScale => setR({ useScale })} /><Choice label="Size of the writing" list={SIZES.map(([k, n], i) => [String(k), n, <span style={{ fontSize: 13 + i * 6, fontWeight: 700 }}>A</span>] as const)} value={String(r.scale)} set={k => setR({ scale: +k, useScale: true })} /></> }]} />
      case 'circuit': return <Line label="Circuits" items={[<>{['wire', ...ed.recent].map(t => { const n = t === 'wire' ? 'Wire' : DEF[t].name; return <button key={t} className={'part slim' + (ed.pick === t ? ' on' : '')} aria-pressed={ed.pick === t} aria-label={n} title={n} onClick={() => pickPart(ed, t)}>{t === 'wire' ? <WireIcon size={46} /> : <PartIcon d={DEF[t]} colored={s.circuitColored} size={46} />}</button> })}</>,
        { key: 'parts', name: 'All parts', now: <Icon n="down" size={20} plain />, body: back => <AllParts ed={ed} close={back} /> }, !ed.sim && <Btn kind="primary" icon="wave" onClick={() => { if (ed.startSim(ed.cur)) close(); else toast('Draw some parts on the page first') }}>Simulate</Btn>]} />
      case 'ruler': return <Line label="Ruler" items={[{ key: 'kind', name: RULERS[rl.kind], now: <RulerArt kind={rl.kind} />, body: back => <Choice label="Rulers" names list={(Object.keys(RULERS) as RulerKind[]).map(k => [k, RULERS[k], <RulerArt kind={k} />] as const)} value={rl.kind} set={k => { setRl({ kind: k as RulerKind }); back() }} /> },
        ...(rl.kind === 'straight' ? [{ key: 'w', name: 'Width', now: <b>{mm(rl.width)}</b>, body: () => <Wedge label="Ruler width" value={rl.width} min={8} max={45} digits={0} set={width => setRl({ width })} unit={mm} color="var(--accent)" zoom={0.6} /> }, { key: 'l', name: 'Length', now: <b>{mm(rl.len)}</b>, body: () => <Wedge label="Ruler length" value={rl.len} min={80} max={400} digits={0} set={len => setRl({ len: Math.round(len / 10) * 10 })} unit={mm} color="var(--accent)" zoom={0.08} /> }] : [{ key: 's', name: rl.kind === 'circle' ? 'Diameter' : 'Size', now: <b>{mm(rl.size)}</b>, body: () => <Wedge label="Size" value={rl.size} min={30} max={260} digits={0} set={size => setRl({ size })} unit={mm} color="var(--accent)" zoom={0.12} /> }])]} />
      case 'clipboard': return <div className="line">{clips.length ? clips.map(c => <div key={c.id} className="clip"><button aria-label="Paste onto the page" onClick={() => { ed.insert(c.items); close() }}><img src={c.thumb} alt="" /></button><button className="mini" aria-label="Remove from clipboard" onClick={() => useStore.setState(q => ({ clips: q.clips.filter(x => x.id !== c.id) }))}><Icon n="close" size={14} plain /></button></div>) : <p className="hint">Select something with the lasso and tap Copy. It stays here to reuse.</p>}</div>
    }
    return null
  }
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, put = () => {
      const bar = document.querySelector('.floatbar:not(.ghost)') ?? document.querySelector('.toolbar'), a = which === 'clipboard' ? document.querySelector('.note-head [aria-label="Add to the page"]') : bar?.querySelector(`[data-tool="${which}"]`) ?? bar; if (!a || !bar) return
      const r = a.getBoundingClientRect(), b = which === 'clipboard' ? r : bar.getBoundingClientRect(), tall = b.height > b.width * 1.5, W = innerWidth, H = innerHeight; el.style.maxWidth = W - 16 - (tall ? b.width + 8 : 0) + 'px'
      const w = el.offsetWidth, h = el.offsetHeight, c = (v: number, hi: number) => Math.max(8, Math.min(v, hi - 8)), x = tall ? b.left < W / 2 ? b.right + 8 : b.left - 8 - w : c(r.left + r.width / 2 - w / 2, W - w), y = tall ? c(r.top + r.height / 2 - h / 2, H - h) : b.top < H / 2 ? b.bottom + 8 : b.top - 8 - h
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'
    }, o = new ResizeObserver(put), t = document.querySelector('.toolbar'); put(); o.observe(el); addEventListener('resize', put); t?.addEventListener('scroll', put); return () => { o.disconnect(); removeEventListener('resize', put); t?.removeEventListener('scroll', put) }
  }, [which])
  return <div className="subbar" ref={ref} key={which}>{body()}</div>
}
