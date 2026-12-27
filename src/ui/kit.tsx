import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon } from '../theme/icons'
import { useStore } from '../lib/store'
import { clamp } from '../lib/util'
import { useBack } from '../lib/back'

export function Toggle({ on, set, label, hint }: { on: boolean; set: (v: boolean) => void; label: string; hint?: string }) {
  return <button className={'toggle' + (on ? ' on' : '')} role="switch" aria-checked={on} onClick={() => set(!on)}><span className="tg-text">{label}{hint && <small>{hint}</small>}</span><span className="track"><span className="knob" /></span></button>
}
export function Check({ on, set, label, hint }: { on: boolean; set: (v: boolean) => void; label: string; hint?: string }) {
  return <button className={'check' + (on ? ' on' : '')} role="checkbox" aria-checked={on} onClick={() => set(!on)}><span className="box"><svg viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.500 4.500L19 7.500" /></svg></span><span className="tg-text">{label}{hint && <small>{hint}</small>}</span></button>
}
export function Btn({ icon, children, kind = '', onClick, disabled, title }: { icon?: string; children?: ReactNode; kind?: string; onClick?: () => void; disabled?: boolean; title?: string }) {
  return <button className={'btn ' + kind} onClick={onClick} disabled={disabled} title={title} aria-label={title}>{icon && <Icon n={icon} size={20} plain />}{children && <span>{children}</span>}</button>
}
export function IconBtn({ icon, label, on, onClick, disabled, size = 24, children, tool }: { tool?: string; icon?: string; label: string; on?: boolean; onClick?: () => void; disabled?: boolean; size?: number; children?: ReactNode }) {
  return <button data-tool={tool} className={'ib' + (on ? ' on' : '')} aria-label={label} title={label} aria-pressed={on} onClick={onClick} disabled={disabled}>{children ?? <Icon n={icon!} size={size} />}</button>
}
/** Side-by-side choices with a picture each. Used everywhere a menu would otherwise be. */
export function Tiles<T extends string>({ value, set, items, className = '' }: { value: T; set: (v: T) => void; items: { id: T; label: string; art: ReactNode; sub?: string }[]; className?: string }) {
  return <div className={'tiles ' + className} role="radiogroup">{items.map(i => <button key={i.id} role="radio" aria-checked={value === i.id} className={'tile' + (value === i.id ? ' on' : '')} onClick={() => set(i.id)}><span className="tile-art">{i.art}</span><span className="tile-label">{i.label}{i.sub && <small>{i.sub}</small>}</span></button>)}</div>
}
const COLORS = ['#1d1d1f', '#55565a', '#8c8f98', '#c7cad1', '#ffffff', '#c4314b', '#e0565b', '#f0908f', '#f7c4c9', '#7a2948', '#e0762f', '#f2a154', '#f9cfa0', '#7b5a3c', '#b88a5b', '#e6b022', '#ffd84d', '#fff0a6', '#2f7d4f', '#6fae5c', '#b5d99c', '#1f6f78', '#4fb3b8', '#b2e2e0', '#1f2a44', '#1b6fc2', '#6aaeea', '#c1defa', '#4b2f8f', '#8a63d2', '#cbb5f0', '#d0578f', '#f09cc0']
export function ColorPicker({ value, set }: { value: string; set: (c: string) => void }) {
  const [h, s, v] = toHsv(value); const [hue, setHue] = useState(h); const sv = useRef<HTMLDivElement>(null), hr = useRef<HTMLDivElement>(null); const hu = s < 0.02 || v < 0.02 ? hue : h
  const track = (el: HTMLElement, e: React.PointerEvent, f: (x: number, y: number) => void) => { const r = el.getBoundingClientRect(), m = (q: { clientX: number; clientY: number }) => f(clamp((q.clientX - r.left) / r.width, 0, 1), clamp((q.clientY - r.top) / r.height, 0, 1)); m(e); el.setPointerCapture(e.pointerId); el.onpointermove = m; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null } }
  return <div className="cpick"><div className="sv" ref={sv} style={{ background: `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),hsl(${hu} 100% 50%)` }} onPointerDown={e => track(sv.current!, e, (x, y) => set(fromHsv(hu, x, 1 - y)))}><i style={{ left: s * 100 + '%', top: (1 - v) * 100 + '%', background: value }} /></div>
    <div className="hue" ref={hr} onPointerDown={e => track(hr.current!, e, x => { const H = x * 359; setHue(H); set(fromHsv(H, s < 0.02 ? 0.7 : s, v < 0.02 ? 0.7 : v)) })}><i style={{ left: hu / 3.6 + '%' }} /></div>
    <div className="sw-grid">{COLORS.map(c => <button key={c} className={'sw' + (c === value ? ' on' : '')} style={{ background: c }} aria-label={c} onClick={() => set(c)} />)}</div></div>
}
function toHsv(hex: string): [number, number, number] { const n = parseInt(hex.slice(1, 7), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), d = M - Math.min(r, g, b); const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M] }
function fromHsv(h: number, s: number, v: number) { const f = (n: number) => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0') }; return '#' + f(5) + f(3) + f(1) }
/** Any colour on one line: hue, strength and brightness. */
export function MixColor({ value, set }: { value: string; set: (c: string) => void }) {
  const [h, s, v] = toHsv(value), [hue, setHue] = useState(h), hu = s < 0.02 || v < 0.02 ? hue : h, bar = (name: string, u: number, bg: string, f: (u: number) => void) => <label key={name}><input type="range" className="mix" aria-label={name} min={0} max={1} step={0.005} value={u} style={{ background: bg }} onChange={e => f(+e.target.value)} /><small>{name}</small></label>
  return <div className="mixer"><i className="now-dot" style={{ background: value }} />{bar('Hue', hu / 359, 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)', u => { setHue(u * 359); set(fromHsv(u * 359, s < 0.02 ? 0.7 : s, v < 0.02 ? 0.7 : v)) })}{bar('Strength', s, `linear-gradient(to right,${fromHsv(hu, 0, v)},${fromHsv(hu, 1, v)})`, u => set(fromHsv(hu, u, v)))}{bar('Brightness', v, `linear-gradient(to right,#000,${fromHsv(hu, s, 1)})`, u => set(fromHsv(hu, s, u)))}</div>
}
export function Swatches({ colors, value, set, more = true }: { colors: string[]; value: string; set: (c: string) => void; more?: boolean }) {
  const [open, setOpen] = useState(false)
  return <><div className="swatches">{colors.map(c => <button key={c} className={'sw' + (c === value ? ' on' : '')} style={{ background: c }} aria-label={'Colour ' + c} onClick={() => set(c)} />)}
    {more && <button className={'sw sw-more' + (open || (value && !colors.includes(value)) ? ' on' : '')} aria-label="More colours" aria-expanded={open} onClick={() => setOpen(!open)} />}</div>{open && <ColorPicker value={value || '#ffffff'} set={set} />}</>
}
/** Size control: a wedge that grows, with a nib the real size of the line riding along it. */
export function Wedge({ value, min, max, set, color = 'currentColor', label, zoom = 1, unit, width = 210, digits = 1 }: { value: number; min: number; max: number; set: (v: number) => void; color?: string; label: string; zoom?: number; unit?: (v: number) => string; width?: number; digits?: number }) {
  const ref = useRef<HTMLDivElement>(null), u = Math.sqrt(clamp((value - min) / (max - min), 0, 1)), put = (x: number) => set(+(min + (max - min) * clamp(x, 0, 1) ** 2).toFixed(digits))
  const down = (e: React.PointerEvent) => { const el = ref.current!, r = el.getBoundingClientRect(), f = (q: { clientX: number }) => put((q.clientX - r.left - 20) / (r.width - 40)); f(e); el.setPointerCapture(e.pointerId); el.onpointermove = f; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null } }
  const nib = clamp(value * zoom, 3, 30)
  return <div className="wedge" style={{ width }}><div className="wedge-track" ref={ref} role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} onPointerDown={down} onKeyDown={e => { const d = { ArrowRight: 0.04, ArrowUp: 0.04, ArrowLeft: -0.04, ArrowDown: -0.04 }[e.key]; if (d) { e.preventDefault(); put(u + d) } }}>
    <svg viewBox="0 0 200 40" preserveAspectRatio="none"><path d="M4 21.500L190 9A11 11 0 0 1 190 31L4 22.500Z" /></svg><span className="nib" style={{ left: `calc(20px + ${u} * (100% - 40px))` }}><i style={{ width: nib, height: nib, background: color }} /></span></div><output>{unit ? unit(value) : value}</output></div>
}
export function Sheet({ title, close, children, wide }: { title: string; close: () => void; children: ReactNode; wide?: boolean }) {
  useBack(true, close)
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [close])
  return <div className="scrim" onPointerDown={e => e.target === e.currentTarget && close()}><div className={'sheet' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><IconBtn icon="close" label="Close" onClick={close} /></header><div className="sheet-body">{children}</div></div></div>
}
export function Overlays() {
  const c = useStore(s => s.confirm), t = useStore(s => s.toast), done = () => useStore.setState({ confirm: null })
  return <>{c && <div className="scrim top"><div className="sheet small" role="alertdialog" aria-modal="true" aria-label={c.title}><div className="sheet-body"><h2>{c.title}</h2><p>{c.body}</p><div className="row end"><Btn onClick={done}>Cancel</Btn><Btn kind={c.danger ? 'danger' : 'primary'} onClick={() => { done(); c.run() }}>{c.ok}</Btn></div></div></div></div>}<div className="toasts" role="status">{t && <div className="toast">{t}</div>}</div></>
}
export function Field({ value, set, placeholder, icon, onEnter, type = 'text', autoFocus, label }: { value: string; set: (v: string) => void; placeholder?: string; icon?: string; onEnter?: () => void; type?: string; autoFocus?: boolean; label?: string }) {
  return <label className="field">{icon && <Icon n={icon} size={19} plain />}<input type={type} value={value} autoFocus={autoFocus} aria-label={label ?? placeholder} placeholder={placeholder} autoComplete="off" onChange={e => set(e.target.value)} onKeyDown={e => e.key === 'Enter' && onEnter?.()} /></label>
}
export const Empty = ({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) => <div className="empty"><Icon n={icon} size={44} /><h3>{title}</h3>{children}</div>
export const css = (o: Record<string, string | number>) => o as CSSProperties
