import { useRef, useState, type ReactNode } from 'react'
import type { Dock } from '../lib/types'
import { Icon } from '../theme/icons'
export type Spot = Dock | 'float'
/** Which edge a drag would snap to, or 'float' in the middle. */
export function spotAt(x: number, y: number, box: { left: number; top: number; right: number; bottom: number }): Spot {
  const d: [Dock, number][] = [['top', y - box.top], ['bottom', box.bottom - y], ['left', x - box.left], ['right', box.right - x]]; const [n, v] = d.reduce((a, b) => b[1] < a[1] ? b : a); return v < 58 ? n : 'float'
}
/** Six dots. Drag to move the toolbar, tap to switch between the small floating bar and the whole toolbar. */
export function Grip({ spot, drop, tap, area, moving }: { spot: Spot; drop: (s: Spot, x: number, y: number) => void; tap: () => void; area: () => DOMRect; moving: (p: { x: number; y: number; to: Spot } | null) => void }) {
  const d = useRef<{ x: number; y: number; m: boolean; tapped?: boolean } | null>(null), [on, setOn] = useState(false), label = spot === 'float' ? 'Drag to move. Tap for the whole toolbar' : 'Drag to move. Tap for the small floating bar'
  const end = (e: React.PointerEvent, ok: boolean) => { const q = d.current; d.current = null; setOn(false); moving(null); if (!q || !ok) return; if (q.m) drop(spotAt(e.clientX, e.clientY, area()), e.clientX, e.clientY); else tap() }
  return <button className={'grip' + (on ? ' on' : '')} aria-label={label} title={label} onClick={e => { if (e.detail === 0) tap() }} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); d.current = { x: e.clientX, y: e.clientY, m: false } }} onPointerMove={e => { const q = d.current; if (!q) return; if (!q.m && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 7) return; q.m = true; setOn(true); moving({ x: e.clientX, y: e.clientY, to: spotAt(e.clientX, e.clientY, area()) }) }} onPointerUp={e => end(e, true)} onPointerCancel={e => end(e, false)}><Icon n="grip" size={24} plain /></button>
}
/** Shows where the toolbar will land while it is being dragged. */
export const DropHint = ({ at, box, children }: { at: { x: number; y: number; to: Spot }; box: DOMRect; children?: ReactNode }) => <>{at.to !== 'float' && <div className="drop-zone" style={{ left: at.to === 'right' ? box.right - 62 : box.left, top: at.to === 'bottom' ? box.bottom - 60 : box.top, width: at.to === 'left' || at.to === 'right' ? 62 : box.width, height: at.to === 'top' || at.to === 'bottom' ? 60 : box.height }} />}{children}</>
