import { useRef, useState } from 'react'
import { clock, nextPomo, pausePomo, PHASE, resetPomo, startPomo, usePomo } from '../lib/pomo'
import { setS, useSettings } from '../lib/store'
import { IconBtn, Toggle } from '../ui/kit'
import { Icon } from '../theme/icons'
/** The small timer. Sits in a top bar, or floats over any screen. */
export function PomoPill({ floating }: { floating?: boolean }) {
  const p = usePomo(), float = useSettings().pomoFloat, [open, setOpen] = useState(false), [pos, setPos] = useState({ x: innerWidth - 170, y: innerHeight - 90 }), d = useRef<{ x: number; y: number; m: boolean } | null>(null)
  if (!p.started || float !== !!floating) return null
  return <div className={'pomo-pill' + (floating ? ' floating' : '')} style={floating ? { left: Math.min(Math.max(6, pos.x), innerWidth - 140), top: Math.min(Math.max(6, pos.y), innerHeight - 56) } : undefined}>
    <button className="pill" aria-label={`${PHASE[p.phase]}, ${clock(p.left)} left`} aria-expanded={open} onPointerDown={e => { if (floating) { e.currentTarget.setPointerCapture(e.pointerId); d.current = { x: e.clientX - pos.x, y: e.clientY - pos.y, m: false } } }} onPointerMove={e => { const q = d.current; if (q) { const x = e.clientX - q.x, y = e.clientY - q.y; if (q.m || Math.hypot(x - pos.x, y - pos.y) > 5) { q.m = true; setPos({ x, y }) } } }} onPointerUp={() => { const m = d.current?.m; setTimeout(() => { d.current = null }); if (!m) return }} onClick={() => { if (!d.current?.m) setOpen(!open) }}><Icon n={p.running ? (p.phase === 'focus' ? 'pomodoro' : 'coffee') : 'pause'} size={18} plain /><span>{clock(p.left)}</span></button>
    {open && <div className={'pop' + (floating && pos.y > innerHeight / 2 ? ' above' : '')}><b>{PHASE[p.phase]}</b><div className="row"><IconBtn icon={p.running ? 'pause' : 'play'} label={p.running ? 'Pause' : 'Start'} onClick={() => p.running ? pausePomo() : startPomo()} /><IconBtn icon="skip" label="Skip to the next part" onClick={() => { nextPomo(); startPomo() }} /><IconBtn icon="stop" label="Stop the timer" onClick={() => { resetPomo(); setOpen(false) }} /></div><Toggle label="Float over the page" on={float} set={pomoFloat => { setOpen(false); setS({ pomoFloat }) }} /></div>}</div>
}
