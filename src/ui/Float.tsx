import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useBack } from '../lib/back'
import { clamp } from '../lib/util'
import { Icon } from '../theme/icons'
import { IconBtn } from './kit'
const onTop = (n: ReactNode) => createPortal(n, document.querySelector('.app') ?? document.body)
/** A button that opens a small panel next to itself, on top of everything else. */
export function Menu({ icon, label, children, on }: { icon: string; label: string; on?: boolean; children: (close: () => void) => ReactNode }) {
  const [at, setAt] = useState<DOMRect | null>(null), box = useRef<HTMLSpanElement>(null), close = () => setAt(null); useBack(!!at, close)
  useEffect(() => { if (!at) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }; addEventListener('keydown', k, true); addEventListener('resize', close); return () => { removeEventListener('keydown', k, true); removeEventListener('resize', close) } }, [at])
  const up = !!at && at.top > innerHeight * 0.6
  return <span className="menu-at" ref={box}><IconBtn icon={icon} label={label} on={!!at || on} onClick={() => setAt(at ? null : box.current!.getBoundingClientRect())} />{at && onTop(<><div className="menu-scrim" onPointerDown={close} /><div className="menu" role="menu" aria-label={label} style={{ right: clamp(innerWidth - at.right, 8, Math.max(8, innerWidth - 300)), ...(up ? { bottom: innerHeight - at.top + 6, maxHeight: at.top - 16 } : { top: at.bottom + 6, maxHeight: innerHeight - at.bottom - 16 }) }}>{children(close)}</div></>)}</span>
}
export function MenuItem({ icon, children, onClick, on, disabled }: { icon: string; children: ReactNode; onClick: () => void; on?: boolean; disabled?: boolean }) {
  return <button className={'menu-item' + (on ? ' on' : '')} role={on == null ? 'menuitem' : 'menuitemcheckbox'} aria-checked={on} disabled={disabled} onClick={onClick}><Icon n={icon} size={24} /><span className="grow">{children}</span>{on && <Icon n="check" size={18} plain />}</button>
}
/** A window you can move, resize or open to the full screen. */
export function Win({ title, full, setFull, close, children, n = 0 }: { title: string; full: boolean; setFull: (v: boolean) => void; close: () => void; children: ReactNode; n?: number }) {
  const [r, setR] = useState(() => { const w = Math.min(560, innerWidth - 32), h = Math.min(360, innerHeight - 140); return { x: clamp(innerWidth - w - 24 - n * 36, 8, innerWidth), y: 74 + n * 48, w, h } }), from = useRef<{ x: number; y: number; r: typeof r } | null>(null)
  useBack(full, () => setFull(false)); useEffect(() => { const f = () => setR(q => { const w = Math.min(q.w, innerWidth - 16), h = Math.min(q.h, innerHeight - 16); return { w, h, x: clamp(q.x, 8, innerWidth - w - 8), y: clamp(q.y, 8, innerHeight - h - 8) } }); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const grab = (size: boolean) => ({
    onPointerDown: (e: React.PointerEvent) => { if (full || (e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, r } }, onPointerUp: () => { from.current = null }, onPointerCancel: () => { from.current = null },
    onPointerMove: (e: React.PointerEvent) => { const f = from.current; if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; setR(size ? { ...f.r, w: clamp(f.r.w + dx, 300, innerWidth - f.r.x - 8), h: clamp(f.r.h + dy, 200, innerHeight - f.r.y - 8) } : { ...f.r, x: clamp(f.r.x + dx, 8, innerWidth - f.r.w - 8), y: clamp(f.r.y + dy, 8, innerHeight - f.r.h - 8) }) },
  })
  return onTop(<section className={'win' + (full ? ' full' : '')} role="dialog" aria-label={title} style={full ? undefined : { left: r.x, top: r.y, width: r.w, height: r.h }}><header {...grab(false)}>{!full && <Icon n="grip" size={20} plain />}<h3>{title}</h3><IconBtn icon={full ? 'shrink' : 'expand'} label={full ? 'Back to a floating window' : 'Full screen'} onClick={() => setFull(!full)} /><IconBtn icon="close" label="Put it back in the lab" onClick={close} /></header><div className="win-body">{children}</div>{!full && <span className="win-size" title="Drag to resize" {...grab(true)} />}</section>)
}
