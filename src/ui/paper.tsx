import type { NoteDefaults, PageSize, Paper } from '../lib/types'
import { PAPERS, SIZES, TINTS } from '../editor/paper'
import { Icon } from '../theme/icons'
import { PaperThumb } from './art'
import { Tiles, Wedge } from './kit'
const Page = ({ w, h, children }: { w: number; h: number; children?: React.ReactNode }) => <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round"><rect x={32 - w / 2} y={32 - h / 2} width={w} height={h} rx="3" />{children}</svg>
/** Lines, colour and spacing of the paper. */
export function PaperPicker({ paper: p, set }: { paper: Paper; set: (p: Paper) => void }) {
  return <><div className="papers" role="radiogroup" aria-label="Paper style">{PAPERS.map(([id, n]) => <button key={id} role="radio" aria-checked={p.style === id} className={'paper' + (p.style === id ? ' on' : '')} onClick={() => set({ ...p, style: id })}><PaperThumb paper={{ ...p, style: id }} mm={['planner', 'cornell', 'month', 'dictionary'].includes(id) ? 150 : 74} /><span>{n}</span></button>)}</div>
    <div className="paper-opts"><div><h3>Paper colour</h3><div className="swatches">{TINTS.map(([c, n]) => <button key={c} className={'sw lg' + (c === p.tint ? ' on' : '')} style={{ background: c }} aria-label={n} title={n} onClick={() => set({ ...p, tint: c })} />)}</div></div>
      {p.style !== 'blank' && <div><h3>Line spacing</h3><Wedge label="Line spacing" value={p.grid} min={3} max={20} digits={1} set={grid => set({ ...p, grid })} unit={v => v.toFixed(1) + ' mm'} color="var(--accent)" zoom={1.4} /></div>}</div></>
}
export function OrientationPicker({ d, set }: { d: NoteDefaults; set: (p: Partial<NoteDefaults>) => void }) { return <Tiles value={d.orientation} set={orientation => set({ orientation })} items={[{ id: 'portrait', label: 'Portrait', art: <Page w={34} h={48} /> }, { id: 'landscape', label: 'Landscape', art: <Page w={48} h={34} /> }]} /> }
export function FormatPicker({ d, set }: { d: NoteDefaults; set: (p: Partial<NoteDefaults>) => void }) {
  const endless = d.mode !== 'paged', land = d.orientation === 'landscape'
  return <><Tiles value={endless ? 'endless' : 'page'} set={v => set({ mode: v === 'page' ? 'paged' : endless ? d.mode : 'scroll' })} items={[{ id: 'page', label: 'Pages', sub: 'Separate sheets', art: <Page w={32} h={44}><path d="M52 16v36a4 4 0 0 1-4 4H24" /></Page> }, { id: 'endless', label: 'Endless', sub: 'Never runs out', art: <Icon n="board" size={50} plain /> }]} />
    {endless ? <Tiles value={d.mode as 'scroll' | 'board'} set={mode => set({ mode })} className="sub" items={[{ id: 'scroll', label: 'Endless scroll', sub: 'Grows downwards', art: <Page w={34} h={56}><path d="M32 20v22M25 36l7 7 7-7" /></Page> }, { id: 'board', label: 'Whiteboard', sub: 'Grows every way', art: <Page w={54} h={54}><path d="M32 17v30M17 32h30M27 22l5-5 5 5M27 42l5 5 5-5M22 27l-5 5 5 5M42 27l5 5-5 5" /></Page> }]} />
      : <Tiles value={d.size} set={size => set({ size })} className="sub sizes" items={(Object.keys(SIZES) as PageSize[]).map(s => { const [w, h] = SIZES[s], z = 58 / 420; return { id: s, label: s, sub: `${w} × ${h} mm`, art: <Page w={(land ? h : w) * z} h={(land ? w : h) * z} /> } })} />}</>
}
export const describe = (d: NoteDefaults) => `${d.mode === 'paged' ? `${d.size} ${d.orientation}` : d.mode === 'scroll' ? 'Endless scroll' : 'Whiteboard'}, ${PAPERS.find(p => p[0] === d.paper.style)?.[1].toLowerCase()}`
