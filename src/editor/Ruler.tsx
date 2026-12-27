import { useEffect, useReducer, useRef } from 'react'
import type { Editor } from './engine'
import { setS, useSettings } from '../lib/store'
import type { Pt, RulerSet } from '../lib/types'
import { MM } from '../lib/util'
import { Tiles, Wedge } from '../ui/kit'
import { Icon } from '../theme/icons'
import { corners, extent, radius, RULERS, type RulerKind } from './rulers'
const poly = (c: Pt[]) => 'M' + c.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'
/** The guide's outline and markings, drawn with 0,0 in the middle. `k` is pixels per world unit. */
function drawing(s: RulerSet, k: number): { body: string; grab: string; ticks: string; text: { x: number; y: number; t: string }[] } {
  const c = corners(s).map(p => [p[0] * k, p[1] * k] as Pt), mm = MM * k, step = mm < 2.2 ? 5 : 1, text: { x: number; y: number; t: string }[] = [], t: string[] = []; let grab = ''
  if (s.kind === 'straight') {
    const [x0, y0] = c[0], H = c[2][1] - y0, tall = Math.min(14, H * 0.3), inset = Math.min(12, H * 0.22); for (let i = 0; i <= s.len; i += step) { const h = tall * (i % 10 === 0 ? 1 : i % 5 === 0 ? 0.7 : 0.42), x = x0 + i * mm; t.push(`M${x} ${y0}v${h}M${x} ${-y0}v${-h}`); if (i % 10 === 0 && i > 0 && i < s.len && H > 34 && (mm > 1.6 || i % 50 === 0)) text.push({ x, y: y0 + tall + 11, t: String(i / 10) }) }
    grab = poly([[x0, y0 + inset], [-x0, y0 + inset], [-x0, -y0 - inset], [x0, -y0 - inset]])
  } else if (c.length) {
    const [A, B, C] = c, L = B[0] - C[0], n = Math.floor(L / mm); for (let i = 0; i <= n; i += step) { const h = i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5; if (L - i * mm < 26) break; t.push(`M${C[0] + i * mm} ${C[1]}v${-h}`); if (i % 10 === 0 && i > 0 && (mm > 1.6 || i % 50 === 0) && L - i * mm > 60) text.push({ x: C[0] + i * mm, y: C[1] - 17, t: String(i / 10) }) }
    const V = C[1] - A[1], m = Math.floor(V / mm); for (let i = step; i <= m; i += step) { const h = i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5; if (V - i * mm < 26) break; t.push(`M${C[0]} ${C[1] - i * mm}h${h}`) }
    grab = poly(c.map(p => [p[0] * 0.84, p[1] * 0.84] as Pt)); text.push(...(s.kind === 'set45' ? [{ x: A[0] + 15, y: A[1] + 48, t: '45°' }, { x: B[0] - 58, y: B[1] - 12, t: '45°' }] : [{ x: A[0] + 18, y: A[1] + 40, t: '60°' }, { x: B[0] - 74, y: B[1] - 12, t: '30°' }]))
  } else {
    const R = radius(s) * k, full = s.kind === 'circle', every = R < 120 ? 5 : 1; for (let a = 0; a <= (full ? 359 : 180); a += every) { const r = -a * Math.PI / 180, h = a % 10 === 0 ? 13 : a % 5 === 0 ? 9 : 5, x = Math.cos(r), y = Math.sin(r); t.push(`M${x * R} ${y * R}L${x * (R - h)} ${y * (R - h)}`); if (a % (R < 150 ? 30 : 10) === 0 && (full || (a > 0 && a < 180))) text.push({ x: x * (R - 25), y: y * (R - 25) + 4, t: String(a) }) }
    const g = R - 14; grab = full ? `M${-g} 0A${g} ${g} 0 1 1 ${g} 0A${g} ${g} 0 1 1 ${-g} 0Z` : `M${-g} -12A${g} ${g} 0 0 1 ${g} -12Z`; if (!full) t.push(`M0 0v-14M-9 0h18`)
    return { body: full ? `M${-R} 0A${R} ${R} 0 1 1 ${R} 0A${R} ${R} 0 1 1 ${-R} 0Z` : `M${-R} 0A${R} ${R} 0 0 1 ${R} 0Z`, grab, ticks: t.join(''), text }
  }
  return { body: poly(c), grab, ticks: t.join(''), text }
}
export function RulerView({ ed, bus, close, options }: { ed: Editor; bus: Set<() => void>; close: () => void; options: () => void }) {
  const s = useSettings().ruler, [, f] = useReducer(n => n + 1, 0), pts = useRef(new Map<number, Pt>()), turning = useRef(false), raw = useRef(0), r = ed.ruler
  useEffect(() => { bus.add(f); return () => { bus.delete(f) } }, [bus]); if (!r) return null
  const z = ed.cam.z, x = (r.x - ed.cam.x) * z, y = (r.y - ed.cam.y) * z, d = drawing(s, z), e0 = extent(s), W = e0[0] * z + 4, H = e0[1] * z + 4
  const at = (e: React.PointerEvent): Pt => { const b = ed.host.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }, snap = (a: number) => { a = ((a % 360) + 360) % 360; if (a > 180) a -= 360; const q = Math.round(a / 15) * 15; return Math.abs(a - q) < 1.6 ? q : a }, again = () => { f(); ed.redraw() }
  const move = (e: React.PointerEvent) => { const p = pts.current, o = p.get(e.pointerId); if (!o) return; const q = at(e); if (p.size === 1) { r.x += (q[0] - o[0]) / z; r.y += (q[1] - o[1]) / z } else { const other = [...p.entries()].find(([k]) => k !== e.pointerId)![1], t = Math.atan2(q[1] - other[1], q[0] - other[0]) - Math.atan2(o[1] - other[1], o[0] - other[0]); raw.current += t * 180 / Math.PI; r.a = snap(raw.current); r.x += (q[0] - o[0]) / 2 / z; r.y += (q[1] - o[1]) / 2 / z } p.set(e.pointerId, q); again() }
  const off = (e: React.PointerEvent) => { pts.current.delete(e.pointerId) }, deg = Math.round(((-r.a % 360) + 360) % 180 * 10) / 10, flip = Math.abs(r.a) > 90 ? 180 : 0, podY = s.kind === 'protractor' ? -radius(s) * z * 0.38 : 0
  return <div className="guide" style={{ transform: `translate(${x}px,${y}px) rotate(${r.a}deg)` }}>
    <svg width={W * 2} height={H * 2} viewBox={`${-W} ${-H} ${W * 2} ${H * 2}`} style={{ left: -W, top: -H }}><path className="g-body" d={d.body} /><path className="g-ticks" d={d.ticks} />{d.text.map((t, i) => <text key={i} x={t.x} y={t.y} textAnchor="middle">{t.t}</text>)}
      <path className="g-grab" d={d.grab} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); raw.current = r.a; pts.current.set(e.pointerId, at(e)) }} onPointerMove={move} onPointerUp={off} onPointerCancel={off} /></svg>
    <div className="g-pod" style={{ transform: `translate(-50%,-50%) translateY(${podY}px) rotate(${flip}deg)` }}>{s.kind !== 'circle' && <button aria-label="Turn it" title="Drag to turn" className="g-turn" onPointerDown={e => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); turning.current = true; const q = at(e); raw.current = r.a - Math.atan2(q[1] - y, q[0] - x) * 180 / Math.PI }} onPointerMove={e => { if (turning.current) { const q = at(e), D = Math.hypot(q[1] - y, q[0] - x); if (D > 12) r.a = snap(raw.current + Math.atan2(q[1] - y, q[0] - x) * 180 / Math.PI); again() } }} onPointerUp={() => { turning.current = false }}><Icon n="reset" size={17} plain /></button>}
      <span>{s.kind === 'circle' ? `${Math.round(s.size)} mm` : `${deg}°`}</span><button aria-label="Ruler type and size" title="Type and size" onClick={options}><Icon n="ruler" size={17} plain /></button><button aria-label="Put it away" title="Put it away" onClick={close}><Icon n="close" size={16} plain /></button></div></div>
}
export function RulerArt({ kind }: { kind: RulerKind }) {
  const s: RulerSet = { kind, width: 26, len: 110, size: 78 }, k = 0.17 * 1.0, d = drawing({ ...s, size: kind === 'circle' ? 70 : kind === 'protractor' ? 104 : 68 }, k), tri = kind.startsWith('set'), dy = kind === 'protractor' ? 17 : tri ? 7 : 0, dx = tri ? 7 : 0
  return <svg width="84" height="52" viewBox={`${-42 + dx} ${-26 - dy} 84 52`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d={d.body} fill="currentColor" fillOpacity=".12" />{kind === 'straight' ? <path d="M-28-8v5M-18-8v5M-8-8v5M2-8v5M12-8v5M22-8v5" strokeWidth="1.600" /> : kind === 'protractor' ? <path d="M0 0v-8M0-33v6M-24-24l4 4M24-24l-4 4" strokeWidth="1.600" /> : kind === 'circle' ? <circle r="2" fill="currentColor" /> : <path d={poly(corners({ ...s, kind }).map(p => [p[0] * k * 0.42, p[1] * k * 0.42] as Pt))} strokeWidth="1.600" />}</svg>
}
export function RulerTray() {
  const s = useSettings().ruler, set = (p: Partial<RulerSet>) => setS({ ruler: { ...s, ...p } }), mm = (v: number) => `${Math.round(v)} mm`
  return <div className="tray"><Tiles value={s.kind} set={kind => set({ kind })} className="rulers" items={(Object.keys(RULERS) as RulerKind[]).map(id => ({ id, label: RULERS[id], art: <RulerArt kind={id} /> }))} />
    <div className="tray-cols">{s.kind === 'straight' ? <><div><h4>Width</h4><Wedge label="Ruler width" value={s.width} min={8} max={45} digits={0} set={width => set({ width })} unit={mm} color="var(--accent)" zoom={0.6} /></div><div><h4>Length</h4><Wedge label="Ruler length" value={s.len} min={80} max={400} digits={0} set={len => set({ len: Math.round(len / 10) * 10 })} unit={mm} color="var(--accent)" zoom={0.08} /></div></> : <div><h4>{s.kind === 'circle' ? 'Diameter' : 'Size'}</h4><Wedge label="Size" value={s.size} min={30} max={260} digits={0} set={size => set({ size })} unit={mm} color="var(--accent)" zoom={0.12} /></div>}</div>
    <p className="hint">Drag it with a finger, or turn it with two. Draw close to an edge and the line follows it.</p></div>
}
