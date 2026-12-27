import { memo, useEffect, useRef, useState } from 'react'
import type { Cover, Folder, Paper, Stroke } from '../lib/types'
import { blobURL } from '../lib/db'
import { Scene } from '../theme/scenes'
import { EMBLEMS } from '../theme/icons'
import { drawStroke } from '../editor/render'
import { drawPaper } from '../editor/paper'
import { FirstPage, type Look } from './firstpage'
import { tapeURL } from '../editor/tape'
import { contrast, lum, mix, MM } from '../lib/util'
export const CW = 600, CH = 800 // cover drawing space
export function Ink({ strokes }: { strokes: Stroke[] }) {
  const r = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const c = r.current!, x = c.getContext('2d')!, w = Math.max(60, c.clientWidth) * Math.min(3, devicePixelRatio); c.width = w; c.height = w * CH / CW; x.scale(w / CW, w / CW); strokes.forEach(s => drawStroke(x, s)) }, [strokes])
  return <canvas ref={r} className="cover-ink" />
}
export const POS = { x: 0.5, y: 0.5, z: 1 }
/** Art keeps filling the cover; `pos` picks which part of it shows. */
const place = (c: Cover) => { const p = c.pos ?? POS; return { objectPosition: `${p.x * 100}% ${p.y * 100}%`, transformOrigin: `${p.x * 100}% ${p.y * 100}%`, transform: `scale(${p.z})` } }
/** Scenes are drawn 3 wide by 1 high, so on a 3:4 cover they are four covers wide. */
const placeScene = (c: Cover) => { const p = c.pos ?? POS; return { width: 400 * p.z + '%', height: 100 * p.z + '%', left: -p.x * (4 * p.z - 1) * 100 + '%', top: -p.y * (p.z - 1) * 100 + '%' } }
/** Ways to set the title on a cover. */
export const TITLES: [string, string][] = [['label', 'Label'], ['big', 'Big letters'], ['classic', 'Classic'], ['band', 'Band'], ['foot', 'Bottom strip'], ['frame', 'Frame'], ['side', 'Sideways'], ['ribbon', 'Ribbon'], ['script', 'Handwritten']]
const BOXED = ['label', 'band', 'foot', 'ribbon']
function titleLook(c: Cover): { color: string; textShadow?: string; background?: string } {
  const k = c.title ?? 'label', deep = mix(c.color, '#20141c', 0.55), ink = contrast('#fffdf8', deep) > 4.5 ? deep : '#33262c', own = c.titleColor
  if (BOXED.includes(k)) { if (k === 'label') return { color: own ?? ink, ...(own && contrast(own, '#fffdf8') < 3 ? { background: '#2a2026' } : {}) }; const bg = own && lum(own) < 0.3 ? '#fffdf8' : ink; return { color: own ?? '#ffffff', background: bg } }
  const art = c.kind === 'image' || c.kind === 'scene' || c.kind === 'pattern', color = own ?? (art || contrast('#ffffff', c.color) > 3 ? '#ffffff' : ink); return { color, ...(art ? { textShadow: lum(color) > 0.4 ? '0 0 3px #000b,0 1px 8px #000a' : '0 0 3px #fffd,0 0 8px #fffc' } : {}) }
}
export const CoverView = memo(function CoverView({ cover: c, title, className = '', note }: { cover: Cover; title?: string; className?: string; note?: Look }) {
  const [src, setSrc] = useState<string | null>(c.url ?? null); useEffect(() => { let live = true; if (c.blob) blobURL(c.blob).then(u => live && setSrc(u ?? c.url ?? null)); else setSrc(c.url ?? null); return () => { live = false } }, [c.blob, c.url])
  if (c.kind === 'none') return <div className={'cover plain ' + className}>{note ? <FirstPage n={note} /> : <><i /><i /><i /><i /></>}{!!c.ink.length && <Ink strokes={c.ink} />}</div>
  const pat = c.kind === 'pattern' ? { backgroundImage: `url(${tapeURL(c.pattern!, c.color)})`, backgroundSize: '26%' } : undefined
  return <div className={'cover ' + className} style={{ background: c.color, ...pat }}>
    {c.kind === 'scene' && <span className="cover-scene" style={placeScene(c)}><Scene id={c.scene!} className="cover-fill" /></span>}{c.kind === 'image' && src && <img className="cover-fill" src={src} style={place(c)} alt="" draggable={false} />}
    {!!c.ink.length && <Ink strokes={c.ink} />}<i className="spine" />
    {c.label && title != null && <span className={'cover-label t-' + (c.title ?? 'label')} style={titleLook(c)}><span>{title}</span></span>}</div>
})
export function FolderIcon({ f }: { f: Pick<Folder, 'icon' | 'color'> }) {
  const E = EMBLEMS[f.icon]?.[1], dk = mix(f.color, '#1c1220', 0.28), lt = mix(f.color, '#ffffff', 0.28), ink = lum(lt) > 0.35 ? mix(f.color, '#140c18', 0.72) : '#ffffff'
  return <span className="folder-icon"><svg viewBox="0 0 120 96" aria-hidden><path d="M8 16a8 8 0 0 1 8-8h26c4 0 6 2 8 4l6 7h48a8 8 0 0 1 8 8v52a9 9 0 0 1-9 9H17a9 9 0 0 1-9-9Z" fill={dk} /><path d="M18 26h84v30H18Z" fill="#fff" opacity=".85" /><path d="M5 40a7 7 0 0 1 7-8h96a7 7 0 0 1 7 8l-5 41a9 9 0 0 1-9 8H19a9 9 0 0 1-9-8Z" fill={lt} /></svg>{E && f.icon !== 'none' && <E size="38%" weight="duotone" color={ink} />}</span>
}
export function PaperThumb({ paper, w = 92, h = 116, mm = 74, whole = true }: { paper: Paper; w?: number; h?: number; mm?: number; whole?: boolean }) {
  const r = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const c = r.current!, k = Math.min(3, devicePixelRatio || 1); c.width = w * k; c.height = h * k; const x = c.getContext('2d')!, z = w / (mm * MM); x.scale(k * z, k * z); const R = { x: 0, y: 0, w: w / z, h: h / z }; drawPaper(x, R, whole ? R : null, paper, z) }, [paper.style, paper.grid, paper.tint, w, h, mm, whole])
  return <canvas ref={r} style={{ width: w, height: h }} className="paper-thumb" />
}
