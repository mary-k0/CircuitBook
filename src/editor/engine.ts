import { inLoop, inside, isInk, restyled } from './loop'
import type { Comp, Item, Notebook, Page, Paper, Probe, Pt, Settings, Shape, Stroke, Tape, TextItem, Wire, WireEnd } from '../lib/types'
import { pageDel, pageGet, pagePut } from '../lib/db'
import { blankPage, patchNotebook, useStore } from '../lib/store'
import { clamp, fmtUnit, lum, MM, uid, contrast } from '../lib/util'
import { DEF, dragComp, is3, pinPos, route, span } from '../circuit/parts'
import { Sim, timing } from '../circuit/solver'
import { bounds, compMap, drawBook, preloadBook, drawComp, drawItems, drawJunctions, drawShape, drawEar, drawStroke, drawTape, earOf, fitText, FONTS, textFont, preload, setOnImage, union, type Box } from './render'
import { drawPaper, SIZES, type Rect } from './paper'
import { onPage } from './across'
import { pdfCanvas, renderPdf } from './pdf'
import { along, edges, nearEdge, onEdge, type Edge, type Ruler } from './rulers'
import { crossedOut, isScribble } from './scribble'
import { LINEAR, recognise, shapePath, snapPoints } from './shapes'

export type Tool = 'pen' | 'eraser' | 'lasso' | 'tape' | 'shapes' | 'circuit' | 'laser' | 'text' | 'hand' | 'restyle'
export interface Frame { cx: number; cy: number; w: number; h: number; rot: number }
type Tf = { k: 'move'; dx: number; dy: number } | { k: 'scale'; ox: number; oy: number; s: number } | { k: 'rot'; cx: number; cy: number; a: number } | { k: 'box'; f: Frame } | { k: 'vert'; i: number; p: Pt }
interface Drag { mode: 'draw' | 'erase' | 'lasso' | 'tape' | 'shape' | 'laser' | 'wire' | 'part' | 'tf' | 'pan' | 'tap' | 'probe' | 'restyle'; page: number; sx: number; sy: number; t: number; moved: boolean; h?: string; f0?: Frame; from?: WireEnd; edge?: Edge; olds?: Map<number, Item[]>; last?: Pt; picked?: Map<number, Set<string>>; over?: boolean; scr?: Pt; join?: Pt }
export interface Reading { v: number; i: number; v3?: number[]; i3?: number[] }
const SOURCES = ['battery', 'dc', 'ac', 'three', 'delta', 'clock']
interface Edit { pid: string; a: Item[]; b: Item[]; more?: Edit[] } // more: other pages changed in the same step
const GAP = 30
const PULL = 0.8 // how far the page follows a pull past its end
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const segDist = (p: Pt, a: Pt, b: Pt): number => { const d = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2; const u = d ? clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / d, 0, 1) : 0; return Math.hypot(p[0] - a[0] - u * (b[0] - a[0]), p[1] - a[1] - u * (b[1] - a[1])) }
/** Lines close to level, upright or 45° settle onto it. */
const straighten = (a: Pt, b: Pt): Pt => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), g = Math.round(t / (Math.PI / 4)) * Math.PI / 4, l = dist(a, b); return Math.abs(t - g) < 0.05 ? [a[0] + Math.cos(g) * l, a[1] + Math.sin(g) * l] : b }
const grid10 = (p: Pt): WireEnd => ({ x: Math.round(p[0] / 10) * 10, y: Math.round(p[1] / 10) * 10 })
const rotP = (p: Pt, cx: number, cy: number, deg: number): Pt => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x = p[0] - cx, y = p[1] - cy; return [cx + x * c - y * s, cy + x * s + y * c] }
export const isBoxed = (i: Item): i is Shape | Extract<Item, { t: 'image' | 'text' }> => i.t === 'shape' || i.t === 'image' || i.t === 'text'

/** A quarter turn that keeps the pins on the grid. */
const turn = (c: Comp): Comp => { const n = { ...c, rot: (c.rot + 90) % 360 }, [x, y] = pinPos(n, 0); return { ...n, x: n.x + Math.round(x / 10) * 10 - x, y: n.y + Math.round(y / 10) * 10 - y } }
export function applyTf(i: Item, t: Tf): Item {
  const mp = (f: (p: Pt) => Pt, st: number, pts: number[]) => { const o = pts.slice(); for (let k = 0; k < o.length; k += st) { const q = f([o[k], o[k + 1]]); o[k] = q[0]; o[k + 1] = q[1] } return o }
  const pt = (p: Pt): Pt => t.k === 'move' ? [p[0] + t.dx, p[1] + t.dy] : t.k === 'scale' ? [t.ox + (p[0] - t.ox) * t.s, t.oy + (p[1] - t.oy) * t.s] : t.k === 'rot' ? rotP(p, t.cx, t.cy, t.a) : p
  const s = t.k === 'scale' ? t.s : 1
  if (i.t === 'stroke') return { ...i, pts: mp(pt, 3, i.pts), width: i.width * s }
  if (i.t === 'tape') return { ...i, pts: mp(pt, 2, i.pts), width: i.width * s }
  if (i.t === 'comp') { const [x, y] = pt([i.x, i.y]); return { ...i, x, y, rot: t.k === 'rot' ? (i.rot + Math.round(t.a / 90) * 90 + 360) % 360 : i.rot } }
  if (i.t === 'wire') { const a = pt([i.a.x, i.a.y]), b = pt([i.b.x, i.b.y]); return { ...i, a: { ...i.a, x: a[0], y: a[1] }, b: { ...i.b, x: b[0], y: b[1] } } }
  if (t.k === 'box') return { ...i, x: t.f.cx - t.f.w / 2, y: t.f.cy - t.f.h / 2, w: t.f.w, h: t.f.h, rot: t.f.rot, ...(i.t === 'text' ? { size: Math.max(6, i.size * (t.f.h / i.h)) } : {}) } as Item
  if (t.k === 'vert' && i.t === 'shape' && i.pts) {
    const abs: Pt[] = []; for (let k = 0; k < i.pts.length; k += 2) abs.push(rotP([i.x + i.pts[k] * i.w, i.y + i.pts[k + 1] * i.h], i.x + i.w / 2, i.y + i.h / 2, i.rot)); abs[t.i] = t.p; return fromPts(i, abs)
  }
  const c = pt([i.x + i.w / 2, i.y + i.h / 2]), w = i.w * s, h = i.h * s
  return { ...i, x: c[0] - w / 2, y: c[1] - h / 2, w, h, rot: i.rot + (t.k === 'rot' ? t.a : 0), ...(i.t === 'text' ? { size: i.size * s } : {}) } as Item
}
export function fromPts(s: Shape, abs: Pt[]): Shape { const xs = abs.map(p => p[0]), ys = abs.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(1, Math.max(...xs) - x), h = Math.max(1, Math.max(...ys) - y); return { ...s, x, y, w, h, rot: 0, pts: abs.flatMap(p => [(p[0] - x) / w, (p[1] - y) / h]) } }
/** Wire ends attached to a part follow it. */
export function syncWires(items: Item[]): Item[] {
  const cm = compMap(items); const fix = (e: WireEnd): WireEnd => { if (!e.c) return e; const c = cm.get(e.c); if (!c) return { x: e.x, y: e.y }; const p = pinPos(c, e.pin!); return p[0] === e.x && p[1] === e.y ? e : { ...e, x: p[0], y: p[1] } }
  return items.map(i => { if (i.t !== 'wire') return i; const a = fix(i.a), b = fix(i.b); return a === i.a && b === i.b ? i : { ...i, a, b } })
}
export function cloneItems(items: Item[], dx = 0, dy = 0): Item[] {
  const m = new Map(items.map(i => [i.id, uid() + Math.random().toString(36).slice(2, 5)]))
  return items.map(i => { const j = { ...applyTf(i, { k: 'move', dx, dy }), id: m.get(i.id)! }; if (j.t === 'wire') { const f = (e: WireEnd): WireEnd => e.c && m.has(e.c) ? { ...e, c: m.get(e.c) } : { x: e.x, y: e.y }; return { ...j, a: f(j.a), b: f(j.b) } } return j })
}

export class Editor {
  pages: Page[] = []; rects: Rect[] = []; cam = { x: 0, y: 0, z: 1 }; W = 1; H = 1; dpr = 1
  tool: Tool = 'pen'; prevTool: Tool = 'eraser'; pick: string | null = 'resistor'
  sel: { page: number; ids: Set<string> } | null = null
  ruler: Ruler | null = null
  sim: Sim | null = null; simPage = 0; simDt = 0.01; simRate = 1; running = true; measured: string | null = null
  /** Keeps the whole page simulating while it's being drawn. Used by the Simulator screen. */
  auto = false; recent = ['resistor', 'battery', 'capacitor', 'led', 'ground']
  simLog: { t: number; v: number; i: number; v3?: number[]; i3?: number[]; s?: Reading[] }[] = [] // s: every source, in the order of sources()
  /** Lines switched on or off on the oscilloscope. Without an entry, the measured part shows and the other sources don't. */
  traces = new Map<string, boolean>()
  sources(): Comp[] { return this.sim?.comps.filter(c => SOURCES.includes(c.type)) ?? [] }
  /** A wire started by tapping a node. The next tap finishes it. */
  wiring: { page: number; from: WireEnd } | null = null
  /** Tapping a wire places a probe while this is on. */
  probing = false; /** Volts and amps per division on the oscilloscope. 0 picks it automatically. */ scale = { v: 0, i: 0 }; shift = { v: 0, i: 0 }
  pull = 0; pullHold = 0; private spring = false; private glide: { a: number; b: number; t: number } | null = null; private velT = 0; cur = 0; ready = false; desk = '#ddd'; accent = '#3c6b39'; insets = { t: 0, b: 0, l: 0, r: 0 }
  onChange = () => {}; onPull = (_p: number, _done: boolean) => {}; onDown = () => {}; onEditText = (_p: number, _i: TextItem) => {}; onAction = (_a: string) => {}; onDiagram: ((k: 'phasor' | 'locus' | 'learn') => void) | null = null; onView = () => {}
  private sc!: CanvasRenderingContext2D; private lc!: CanvasRenderingContext2D; private dirty = true; private liveDirty = true; private raf = 0
  private drag: Drag | null = null; private stroke: Stroke | null = null; private tape: Tape | null = null; private shape: Shape | null = null; private part: Comp | null = null; private loop: Pt[] = []; private laser: { p: Pt; t: number; up?: boolean }[] = []
  private wireTo: WireEnd | null = null; private tf: Tf | null = null; private hold: any; private snapped = false; private penId = -1; private touches = new Map<number, Pt>(); private pinch: { d: number; m: Pt } | null = null; private vel: Pt = [0, 0]; private tapT = 0; private touchMoved = false
  private undos: Edit[] = []; private redos: Edit[] = []; private saveT: any; private unsaved = new Set<string>(); private tempTool: Tool | null = null
  private flow = 0; private lastFrame = 0; private wheelT: any; private acc = 0; space = false; private ro: ResizeObserver; dead = false
  constructor(public host: HTMLElement, private stat: HTMLCanvasElement, private live: HTMLCanvasElement, public nb: Notebook) {
    this.sc = stat.getContext('2d')!; this.lc = live.getContext('2d', { desynchronized: true })!
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host)
    live.addEventListener('pointerdown', this.down); live.addEventListener('pointermove', this.move); live.addEventListener('pointerup', this.up); live.addEventListener('pointercancel', this.cancel)
    live.addEventListener('wheel', this.wheel, { passive: false }); live.addEventListener('contextmenu', this.noMenu); live.addEventListener('touchstart', this.noMenu, { passive: false })
    addEventListener('visibilitychange', this.vis); this.noImage = setOnImage(() => { this.dirty = true; this.liveDirty = true })
    this.load()
  }
  private noImage: () => void
  /* Finger taps: how many fingers went down together, and whether they stayed put. */
  private gst = { n: 0, moved: false, from: new Map<number, Pt>(), cam: { x: 0, y: 0, z: 1 } }; private lastTap = { n: 0, t: 0, p: [0, 0] as Pt }
  private fingerTap(p: Pt): boolean {
    const g = this.gst, now = performance.now(); if (g.moved || now - this.tapT > 380) { this.lastTap.n = 0; return false }
    const act = this.s.gestures ? { 1: this.s.gest.one, 2: this.s.gest.two, 3: this.s.gest.three }[g.n] ?? 'none' : 'none', twice = this.lastTap.n === g.n && now - this.lastTap.t < 480 && dist(p, this.lastTap.p) < 90
    if (g.n > 1) { this.cam = { ...g.cam }; this.vel = [0, 0]; this.redraw(); this.onView() } // a tap isn't a zoom
    this.lastTap = { n: twice ? 0 : g.n, t: now, p }; if (!twice || act === 'none') return false; this.onAction(act); return true
  }
  private noMenu = (e: Event) => { e.preventDefault() }
  private vis = () => { if (document.hidden) this.flush() }
  destroy() { this.dead = true; this.noImage(); this.flush(); this.ro.disconnect(); cancelAnimationFrame(this.raf); removeEventListener('visibilitychange', this.vis); clearTimeout(this.hold); clearTimeout(this.wheelT) }
  get s(): Settings { return useStore.getState().settings }
  paper(i: number): Paper { return this.pages[i]?.paper ?? this.nb.paper }
  private darkAt(i: number) { return lum(this.paper(i).tint) < 0.25 }
  get dark() { return this.darkAt(this.cur) }
  /** Changes the page style of one page, or of the whole notebook. */
  setPaper(p: Paper, i: number | 'all') { if (i === 'all') { this.nb = { ...this.nb, paper: p }; patchNotebook(this.nb.id, { paper: p }); this.pages.forEach((q, k) => { if (q.paper) { this.pages[k] = { ...q, paper: undefined }; this.touch(k) } }) } else { this.pages[i] = { ...this.pages[i], paper: p }; this.touch(i) } this.redraw(); this.onChange() }
  get board() { return this.nb.mode === 'board' }
  private async load() {
    const ps = await Promise.all(this.nb.pages.map(id => pageGet(id))); if (this.dead) return
    this.pages = ps.map((p, i) => p ?? { ...blankPage(this.nb.id), id: this.nb.pages[i] }); this.layout(); this.resize(); this.fit(); this.ready = true; this.onChange(); Promise.all(Object.keys(FONTS).map(font => document.fonts.load(textFont({ size: 18, font })))).then(() => this.redraw(), () => {}); if (this.auto) this.startSim(0); this.raf = requestAnimationFrame(this.frame)
  }
  layout() {
    const [a, b] = this.nb.mode === 'scroll' ? SIZES.A4 : SIZES[this.nb.size]; const [w, h] = (this.nb.orientation === 'portrait' ? [a, b] : [b, a]).map(v => v * MM); let y = 0; this.wiring = null; this.two = this.wantTwo()
    if (this.two) { let row = 0; this.rects = this.pages.map((p, i) => { const [pw, ph] = p.dim ?? [w, h]; if (i % 2 === 0) { y += i ? row + GAP : 0; row = ph } else row = Math.max(row, ph); return { x: i % 2 ? 0 : -pw, y, w: pw, h: ph } }); return }
    this.rects = this.pages.map(p => { const [pw, ph] = p.dim ?? [w, this.nb.mode === 'scroll' ? p.height ?? 2400 : h]; const r = { x: -pw / 2, y, w: pw, h: ph }; y += ph + GAP; return r })
  }
  /** Two pages side by side, like an open book, while the screen is wider than it is tall. */
  two = false; private fz = 0; private fitted = { x: 0, y: 0, z: 0 }
  private wantTwo() { return this.nb.mode === 'paged' && this.s.book && this.W > this.H }
  private row(i: number): Rect[] { return this.two ? this.rects.slice(i - i % 2, i - i % 2 + 2) : this.rects.slice(i, i + 1) }
  setBook() { if (!this.ready || this.wantTwo() === this.two) return; this.layout(); this.fit(this.cur); this.onChange() }
  private focusSim = false
  /** Opening the lab shrinks the page area, so bring the whole circuit back into view. */
  private showSim() { const m = this.sim!, cm = compMap(m.comps), b = union(m.comps.map(i => bounds(i, cm))), o = this.off(this.simPage); this.focusSim = false; this.cam.z = clamp(Math.min(this.cam.z, this.W / (b.w + 90), this.H / (b.h + 90)), 0.15, 8); this.cam.x = o[0] + b.x + b.w / 2 - this.W / 2 / this.cam.z; this.cam.y = o[1] + b.y + b.h / 2 - this.H / 2 / this.cam.z; this.onView() }
  resize() { const r = this.host.getBoundingClientRect(); if (!r.width) return; const oldW = this.W, oldH = this.H; this.W = r.width; this.H = r.height; if (this.ready && this.wantTwo() !== this.two) { const at = this.cur; this.layout(); this.fit(at) } else if (this.ready && oldW && (oldW !== this.W || (this.two && oldH !== this.H)) && !this.board && Math.abs(this.cam.z - this.fz) < 0.01) { const y = this.cam.y; if (this.two) this.fit(this.cur); else { this.fit(); this.cam.y = y } } this.dpr = Math.min(3, devicePixelRatio || 1); for (const c of [this.stat, this.live]) { c.width = Math.round(r.width * this.dpr); c.height = Math.round(r.height * this.dpr) } if (this.focusSim && this.sim) this.showSim(); else if (this.ready && this.auto && (oldW !== this.W || oldH !== this.H) && this.cam.x === this.fitted.x && this.cam.y === this.fitted.y && this.cam.z === this.fitted.z) this.fit(); this.clampCam(); this.redraw() }
  redraw() { this.dirty = this.liveDirty = true }
  private fitZ(W: number, page = 0) { const w = (W - this.insets.l - this.insets.r - 48) / ((this.two ? 2 * Math.max(...this.row(page).map(r => r.w)) : this.row(page).reduce((a, r) => a + r.w, 0)) || 1); return clamp(this.two ? Math.min(w, (this.H - 44) / Math.max(...this.row(page).map(r => r.h))) : w, 0.25, 1.5) }
  fit(page = 0) {
    if (this.board) { this.cam = { x: -this.W / 2, y: -this.H / 2, z: 1 }; const it = this.pages[0]?.items ?? []; if (it.length) { const b = union(it.map(i => bounds(i, compMap(it)))); this.cam = { z: clamp(Math.min(this.W / (b.w + 200), this.H / (b.h + 200)), 0.2, 1), x: 0, y: 0 }; this.cam.x = b.x + b.w / 2 - this.W / 2 / this.cam.z; this.cam.y = b.y + b.h / 2 - this.H / 2 / this.cam.z } }
    else { const r = this.rects[page]; if (!r) return; const vw = this.W - this.insets.l - this.insets.r, z = this.fitZ(this.W, page); this.fz = z; this.cam = { z, x: (this.two ? 0 : r.x + r.w / 2) - (this.insets.l + vw / 2) / z, y: r.y - (this.insets.t + 20) / z }; if (page) this.cur = page }
    this.clampCam(); this.fitted = { ...this.cam }; this.redraw(); this.onView()
  }
  goPage(i: number) { const r = this.rects[i]; if (!r) return; this.cam.y = r.y - (this.insets.t + 20) / this.cam.z; if (this.two) this.cam.x = r.x + r.w / 2 - this.W / 2 / this.cam.z; this.clampCam(); this.cur = i; this.redraw(); this.onView(); this.onChange() }
  private maxY() { const r = this.row(this.rects.length - 1); return Math.max(this.minY(), Math.max(...r.map(q => q.y + q.h)) + (this.insets.b + 90 - this.H) / this.cam.z) }
  private minY() { return -(this.insets.t + 20) / this.cam.z }
  private clampCam(): number { // returns how far past the bottom we tried to go, in screen px
    // An endless page gets longer before its end comes into view.
    if (this.ready && this.nb.mode === 'scroll' && this.cam.y > 0 && this.cam.y + this.H / this.cam.z > this.rects[0].h - 600) this.extend(Math.max(1200, Math.round(this.H / this.cam.z)))
    if (this.board || !this.rects.length) return 0; const { cam } = this, vw = (this.W - this.insets.l - this.insets.r) / z(cam), w = Math.max(...this.rects.map(r => r.w)) * (this.two ? 2 : 1), L = this.insets.l / cam.z
    function z(c: { z: number }) { return c.z }
    cam.x = w + 40 < vw ? -vw / 2 - L : clamp(cam.x, -w / 2 - 40 / cam.z - L, w / 2 + 40 / cam.z - vw - L)
    const over = (cam.y - this.maxY()) * cam.z; cam.y = clamp(cam.y, this.minY(), this.maxY())
    const mid = cam.y + this.H / 2 / cam.z, c = this.rects.findIndex(r => mid < r.y + r.h + GAP), n = c < 0 ? this.rects.length - 1 : c; if (this.two ? n >> 1 !== this.cur >> 1 : n !== this.cur) { this.cur = n; this.onChange() }
    return over
  }
  zoomAt(sx: number, sy: number, f: number) { const z = clamp(this.cam.z * f, 0.15, 8); this.cam.x += sx / this.cam.z - sx / z; this.cam.y += sy / this.cam.z - sy / z; this.cam.z = z; this.clampCam(); this.redraw(); this.onView() }
  toWorld(sx: number, sy: number): Pt { return [sx / this.cam.z + this.cam.x, sy / this.cam.z + this.cam.y] }
  off(i: number): Pt { return this.board ? [0, 0] : [this.rects[i].x, this.rects[i].y] }
  toScreen(i: number, p: Pt): Pt { const o = this.off(i); return [(p[0] + o[0] - this.cam.x) * this.cam.z, (p[1] + o[1] - this.cam.y) * this.cam.z] }
  private ev(e: { clientX: number; clientY: number }): Pt { const r = this.live.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  private pageAt(w: Pt): number { if (this.board) return 0; let b = 0, d = Infinity; this.rects.forEach((r, i) => { let q = w[1] < r.y ? r.y - w[1] : w[1] > r.y + r.h ? w[1] - r.y - r.h : 0; if (this.two) q += (w[0] < r.x ? r.x - w[0] : w[0] > r.x + r.w ? w[0] - r.x - r.w : 0) / 1e3; if (q < d) { d = q; b = i } }); return b }
  private loc(i: number, s: Pt): Pt { const w = this.toWorld(...s), o = this.off(i); return [w[0] - o[0], w[1] - o[1]] }

  /* ---- edits, undo, saving ---- */
  items(i = this.sel?.page ?? this.cur) { return this.pages[i]?.items ?? [] }
  commit(page: number, items: Item[], before = this.pages[page].items) { items = syncWires(items); this.undos.push({ pid: this.pages[page].id, a: before, b: items }); if (this.undos.length > 200) this.undos.shift(); this.redos = []; this.put(page, items) }
  /** Changes several pages as one step. */
  commitAll(ch: { page: number; items: Item[]; before?: Item[] }[]) {
    const e = ch.map(({ page, items, before }): Edit => ({ pid: this.pages[page].id, a: before ?? this.pages[page].items, b: syncWires(items) })); if (!e.length) return; this.undos.push({ ...e[0], more: e.slice(1) }); if (this.undos.length > 200) this.undos.shift(); this.redos = []; ch.forEach((c, k) => this.put(c.page, e[k].b))
  }
  /** Adds a line to its page, and carries it on to every other page it crosses. */
  private addLine(pg: number, k: Stroke | Tape) {
    const o = this.off(pg), on = this.board ? [] : this.rects.flatMap((r, i) => { const parts = onPage(k, [o[0] - r.x, o[1] - r.y], r.w, r.h); return parts.length ? [{ i, parts }] : [] })
    if (!on.some(q => q.i !== pg)) return this.commit(pg, [...this.items(pg), k])
    this.commitAll(on.map(({ i, parts }) => ({ page: i, items: [...this.items(i), ...parts.map((pts, n) => ({ ...k, id: i === pg && !n ? k.id : uid() + i + n, pts, ...(i === pg ? {} : { ear: undefined }) }))] })))
  }
  /** Dropping a selection on another page moves it there. */
  private carry(t: Tf): boolean {
    const sel = this.sel, f = this.curFrame(); if (!sel || !f || t.k !== 'move' || this.board || this.rects.length < 2) return false; const o = this.off(sel.page), at: Pt = [f.cx + o[0], f.cy + o[1]], to = this.pageAt(at), r = this.rects[to]; if (to === sel.page || at[0] < r.x || at[0] > r.x + r.w || at[1] < r.y || at[1] > r.y + r.h) return false
    const its = this.withWires(), ids = new Set(its.map(i => i.id)), g = its.some(i => i.t === 'comp') ? 10 : 0.01, n = (v: number) => Math.round(v / g) * g, tf: Tf = { k: 'move', dx: n(t.dx + o[0] - r.x), dy: n(t.dy + o[1] - r.y) }; this.tf = null; if (this.simPage === sel.page && this.sim && its.some(i => i.t === 'comp')) this.stopSim()
    this.commitAll([{ page: sel.page, items: this.items(sel.page).filter(i => !ids.has(i.id)) }, { page: to, items: [...this.items(to), ...its.map(i => applyTf(i, tf))] }]); this.cur = to; this.setSel(to, [...sel.ids]); return true
  }
  private put(page: number, items: Item[]) { this.pages[page] = { ...this.pages[page], items }; this.touch(page); if (this.sim && this.simPage === page) this.refreshSim(); else if (this.auto && !this.sim) this.startSim(page); this.redraw(); this.onChange() }
  touch(page: number) { this.unsaved.add(this.pages[page].id); clearTimeout(this.saveT); this.saveT = setTimeout(() => this.flush(), 600) }
  async flush() { clearTimeout(this.saveT); if (!this.unsaved.size) return; const ids = [...this.unsaved]; this.unsaved.clear(); patchNotebook(this.nb.id, {}); await Promise.all(ids.map(id => { const p = this.pages.find(q => q.id === id); return p && pagePut(p) })) }
  patchPage(i: number, p: Partial<Page>) { this.pages[i] = { ...this.pages[i], ...p }; this.touch(i); this.onChange() }
  canUndo() { return this.undos.length > 0 } canRedo() { return this.redos.length > 0 }
  undo() { this.step(this.undos, this.redos, 'a') } redo() { this.step(this.redos, this.undos, 'b') }
  private step(from: typeof this.undos, to: typeof this.undos, k: 'a' | 'b'): void { const u = from.pop(); if (!u) return; to.push(u); const i = this.pages.findIndex(p => p.id === u.pid); if (i < 0) return this.step(from, to, k); this.sel = null; this.wiring = null; this.put(i, u[k]); for (const m of u.more ?? []) { const j = this.pages.findIndex(p => p.id === m.pid); if (j >= 0) this.put(j, m[k]) } }
  addPage(at = this.pages.length, p: Page = { ...blankPage(this.nb.id), paper: this.pages[at - 1]?.paper }) { this.pages.splice(at, 0, p); this.syncPages(); this.unsaved.add(p.id); this.flush(); this.layout(); this.redraw(); this.onChange() }
  private syncPages() { this.nb = { ...this.nb, pages: this.pages.map(p => p.id) }; patchNotebook(this.nb.id, { pages: this.nb.pages }) }
  deletePage(i: number) { if (this.pages.length < 2) { this.commit(0, []); return } const [p] = this.pages.splice(i, 1); this.sel = null; this.stopSim(); this.unsaved.delete(p.id); pageDel(p.id); this.syncPages(); this.layout(); this.clampCam(); this.redraw(); this.onChange() }
  extend(by = 1200) { const p = this.pages[0]; this.patchPage(0, { height: (p.height ?? 2400) + by }); this.layout(); this.redraw() }

  /* ---- selection ---- */
  selected(): Item[] { return this.sel ? this.items(this.sel.page).filter(i => this.sel!.ids.has(i.id)) : [] }
  setSel(page: number, ids: string[]) { this.wiring = null; this.sel = ids.length ? { page, ids: new Set(ids) } : null; this.redraw(); this.onChange() }
  frame0(): Frame | null { const s = this.selected(); if (!s.length) return null; if (s.length === 1 && isBoxed(s[0])) { const i = s[0]; return { cx: i.x + i.w / 2, cy: i.y + i.h / 2, w: i.w, h: i.h, rot: i.rot } } const cm = compMap(this.items(this.sel!.page)); const b = union(s.map(i => bounds(i, cm))); return { cx: b.x + b.w / 2, cy: b.y + b.h / 2, w: b.w, h: b.h, rot: 0 } }
  private curFrame(): Frame | null { const f = this.frame0(); const t = this.tf; if (!f || !t) return f; if (t.k === 'move') return { ...f, cx: f.cx + t.dx, cy: f.cy + t.dy }; if (t.k === 'scale') return { ...f, cx: t.ox + (f.cx - t.ox) * t.s, cy: t.oy + (f.cy - t.oy) * t.s, w: f.w * t.s, h: f.h * t.s }; if (t.k === 'rot') return { ...f, rot: f.rot + t.a }; if (t.k === 'box') return t.f; return null }
  private handles(f: Frame): Record<string, Pt> {
    const s = this.selected(), one = s.length === 1 ? s[0] : null, pad = 8 / this.cam.z, o: Record<string, Pt> = {}
    if (one?.t === 'shape' && one.pts) for (let k = 0; k < one.pts.length; k += 2) o['v' + k / 2] = rotP([one.x + one.pts[k] * one.w, one.y + one.pts[k + 1] * one.h], one.x + one.w / 2, one.y + one.h / 2, one.rot)
    if (one?.t === 'shape' && LINEAR.includes(one.kind)) return o
    if (s.some(i => i.t === 'comp' || i.t === 'wire')) return o
    const w = f.w / 2 + pad, h = f.h / 2 + pad, P = (x: number, y: number) => rotP([f.cx + x, f.cy + y], f.cx, f.cy, f.rot)
    Object.assign(o, { nw: P(-w, -h), ne: P(w, -h), se: P(w, h), sw: P(-w, h), rot: P(0, -h - 28 / this.cam.z) }); if (one && isBoxed(one) && one.t !== 'text') Object.assign(o, { n: P(0, -h), s: P(0, h), e: P(w, 0), w: P(-w, 0) }); return o
  }
  selBox(): Box | null { const f = this.curFrame(); if (!f || !this.sel) return null; const a = f.rot * Math.PI / 180, w = Math.abs(f.w * Math.cos(a)) + Math.abs(f.h * Math.sin(a)), h = Math.abs(f.w * Math.sin(a)) + Math.abs(f.h * Math.cos(a)), p = this.toScreen(this.sel.page, [f.cx - w / 2, f.cy - h / 2]); return { x: p[0], y: p[1], w: w * this.cam.z, h: h * this.cam.z } }
  deleteSel() { if (!this.sel) return; const { page, ids } = this.sel; this.sel = null; this.commit(page, this.items(page).filter(i => !ids.has(i.id))) }
  duplicateSel() { if (!this.sel) return; const p = this.sel.page, c = cloneItems(this.withWires(), 30, 30); this.commit(p, [...this.items(p), ...c]); this.setSel(p, c.map(i => i.id)) }
  withWires(): Item[] { const s = this.selected(), ids = new Set(s.map(i => i.id)); return [...s, ...this.items(this.sel!.page).filter(i => i.t === 'wire' && !ids.has(i.id) && i.a.c && i.b.c && ids.has(i.a.c) && ids.has(i.b.c))] }
  mapSel(f: (i: Item) => Item) { if (!this.sel) return; const { page, ids } = this.sel; this.commit(page, this.items(page).map(i => ids.has(i.id) ? f(i) : i)) }
  rotateSel() { const f = this.frame0(); if (f) this.mapSel(i => i.t === 'comp' && this.sel!.ids.size === 1 ? turn(i) : applyTf(i, { k: 'rot', cx: Math.round(f.cx / 10) * 10, cy: Math.round(f.cy / 10) * 10, a: 90 })) }
  insert(items: Item[], center = true) { const p = this.cur; let its = cloneItems(items); if (center) { const c = this.loc(p, [this.W / 2, this.H / 2]); if (this.two) c[0] = this.rects[p].w / 2; const b = union(its.map(i => bounds(i, compMap(its)))), g = its.some(i => i.t === 'comp') ? 10 : 0.01; its = its.map(i => applyTf(i, { k: 'move', dx: Math.round((c[0] - b.x - b.w / 2) / g) * g, dy: Math.round((c[1] - b.y - b.h / 2) / g) * g })) } this.commit(p, [...this.items(p), ...its]); this.setTool('lasso'); this.setSel(p, its.map(i => i.id)) }
  setTool(t: Tool) { if (t !== this.tool) { this.prevTool = this.tool; this.tool = t } this.sel = null; this.wiring = null; this.redraw(); this.onChange() }
  revealTapes(on: boolean) { const p = this.cur; this.commit(p, this.items(p).map(i => i.t === 'tape' && i.revealed !== on ? { ...i, revealed: on } : i)) }

  /* ---- hit tests, in page coordinates ---- */
  hit(page: number, p: Pt, r = 8 / this.cam.z): Item | null {
    const its = this.items(page), cm = compMap(its), order = [...its].sort((a, b) => +(a.t === 'tape') - +(b.t === 'tape')); let img: Item | null = null
    for (let k = order.length - 1; k >= 0; k--) { const i = order[k], b = bounds(i, cm); if (p[0] < b.x - r || p[0] > b.x + b.w + r || p[1] < b.y - r || p[1] > b.y + b.h + r) continue; if (i.t === 'image') { img ??= i; continue } if (this.touchItem(i, p, r, cm)) return i } return img
  }
  private touchItem(i: Item, p: Pt, r: number, cm: Map<string, Comp>): boolean {
    if (i.t === 'stroke' || i.t === 'tape') { const st = i.t === 'stroke' ? 3 : 2, R = r + i.width / 2; if (i.pts.length <= st) return dist(p, [i.pts[0], i.pts[1]]) < R; for (let k = st; k < i.pts.length; k += st) if (segDist(p, [i.pts[k - st], i.pts[k - st + 1]], [i.pts[k], i.pts[k + 1]]) < R) return true; return false }
    if (i.t === 'wire') { const q = route(i, cm); for (let k = 1; k < q.length; k++) if (segDist(p, q[k - 1], q[k]) < r) return true; return false }
    if (i.t === 'shape' && i.pts && LINEAR.includes(i.kind)) { const a = (k: number) => rotP([i.x + i.pts![k] * i.w, i.y + i.pts![k + 1] * i.h], i.x + i.w / 2, i.y + i.h / 2, i.rot); return segDist(p, a(0), a(2)) < r + i.width }
    return true
  }
  pinAt(page: number, p: Pt, r = 16 / this.cam.z): WireEnd | null { let b: WireEnd | null = null, d = r; for (const c of this.items(page)) if (c.t === 'comp') DEF[c.type].pins.forEach((_, k) => { const q = pinPos(c, k), e = dist(p, q); if (e < d) { d = e; b = { x: q[0], y: q[1], c: c.id, pin: k } } }); return b }
  private wireEnd(page: number, p: Pt): WireEnd {
    const pin = this.pinAt(page, p, 20 / this.cam.z); if (pin) return pin; const its = this.items(page), cm = compMap(its); let best: WireEnd | null = null, d = 12 / this.cam.z
    for (const w of its) if (w.t === 'wire') { const q = route(w, cm); for (let k = 1; k < q.length; k++) { const a = q[k - 1], b = q[k], e = segDist(p, a, b); if (e < d) { d = e; const L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, u = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L || 1), 0, 1); best = { x: a[0] + u * (b[0] - a[0]), y: a[1] + u * (b[1] - a[1]) } } } }
    return best ?? { x: Math.round(p[0] / 10) * 10, y: Math.round(p[1] / 10) * 10 }
  }

  /* ---- pointers ---- */
  private down = (e: PointerEvent) => {
    if (!this.ready) return; this.live.setPointerCapture(e.pointerId); this.onDown(); const s = this.ev(e); this.vel = [0, 0]; this.glide = null
    if (e.pointerType === 'touch') {
      if (this.penId >= 0) return; this.touches.set(e.pointerId, s)
      if (this.touches.size === 1) { this.tapT = performance.now(); this.touchMoved = false; this.gst = { n: 1, moved: false, from: new Map(), cam: { ...this.cam } } }
      this.gst.n = Math.max(this.gst.n, this.touches.size); this.gst.from.set(e.pointerId, s)
      if (this.touches.size >= 2 || !this.s.fingerDraw) { if (this.drag) this.abort(); if (this.touches.size === 2) { const [a, b] = [...this.touches.values()]; this.pinch = { d: dist(a, b), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] } } return }
    } else { if (this.touches.size) { this.touches.clear(); this.pinch = null; this.endPull() } if (e.pointerType === 'mouse' && (e.button === 1 || this.space)) { this.drag = { mode: 'pan', page: 0, sx: s[0], sy: s[1], t: 0, moved: false }; return } }
    if (this.drag) return
    this.penId = e.pointerId
    if (e.pointerType === 'pen' && (e.buttons & 34 || (window as any).__spenHeld)) { const a = e.buttons & 32 ? 'eraser' : this.s.spenHold; const m: Record<string, Tool> = { eraser: 'eraser', lasso: 'lasso', tape: 'tape', laser: 'laser' }; if (m[a]) { this.tempTool = this.tool; this.tool = m[a] } else if (a !== 'none') { this.onAction(a); this.penId = -1; return } }
    else if (e.pointerType === 'mouse' && e.button === 2) { this.penId = -1; return }
    this.begin(s, e.pointerType === 'mouse' || e.pointerType === 'touch' ? 0.5 : e.pressure)
  }
  private begin(s: Pt, pr: number) {
    const page = this.sel ? this.pageAt(this.toWorld(...s)) : this.pageAt(this.toWorld(...s)), p = this.loc(page, s), st = this.s, d: Drag = { mode: 'tap', page, sx: s[0], sy: s[1], t: performance.now(), moved: false, last: p }; this.drag = d; if (!this.board) this.cur = page
    if (this.tool === 'hand' && !this.probing) { d.mode = 'pan'; if (this.sel) { this.sel = null; this.redraw(); this.onChange() } return } // the pen acts as a finger
    if (this.sim && this.simPage === page) { const pr = this.probeNear(page, p); if (pr || this.probing) { d.mode = 'probe'; d.h = pr?.id; return } }
    if (this.sel && this.tool === 'circuit' && this.pinAt(page, p, 13 / this.cam.z)) { this.sel = null; this.redraw(); this.onChange() } // a pin starts a wire, even on a selected part
    if (this.sel) { // handles and the selected area win over every tool
      const q = this.loc(this.sel.page, s), f = this.frame0()
      if (f) { const hs = this.handles(f); for (const [k, v] of Object.entries(hs)) if (dist(q, v) < 20 / this.cam.z) { Object.assign(d, { mode: 'tf', h: k, f0: f, page: this.sel.page, last: q }); return }
        const l = rotP(q, f.cx, f.cy, -f.rot), pad = 10 / this.cam.z; if (Math.abs(l[0] - f.cx) < f.w / 2 + pad && Math.abs(l[1] - f.cy) < f.h / 2 + pad) { Object.assign(d, { mode: 'tf', h: 'move', f0: f, page: this.sel.page, last: q }); return } }
      this.sel = null; this.redraw(); this.onChange()
    }
    if (this.sim && this.tool !== 'circuit') { const c = this.hit(page, p); if (c?.t === 'comp') return } // tap a part to measure it
    switch (this.tool) {
      case 'pen': { d.mode = 'draw'; d.edge = this.rulerEdge(page, p) ?? undefined; if (st.pen === 'liner' && d.edge?.k === 'arc') d.edge = undefined; const q = d.edge ? onEdge(d.edge, p) : p; this.stroke = { t: 'stroke', id: uid(), pen: st.pen, ...(st.pen === 'liner' ? { dash: st.pens.liner.dash ?? 'solid' } : {}), ...(st.pen === 'highlighter' && st.dogEar && this.printed(page) ? { ear: true } : {}), color: this.ink(st.pens[st.pen].color), width: st.pens[st.pen].width, pts: [q[0], q[1], pr || 0.5] }; this.snapped = false; this.armHold(s); break }
      case 'eraser': d.mode = 'erase'; d.olds = new Map([[page, this.items(page)]]); d.over = false; this.eraseAt(page, p, p); break
      case 'lasso': d.mode = 'lasso'; this.loop = [p]; break
      case 'restyle': d.mode = 'restyle'; if (st.restyle.by === 'lasso') { this.loop = [p]; break } d.olds = new Map(); d.picked = new Map(); this.restyleAt(page, p, p); break
      case 'tape': d.mode = 'tape'; this.tape = { t: 'tape', id: uid(), pts: [p[0], p[1]], width: st.tapeWidth, pattern: st.tapePattern, color: st.tapeColor, revealed: false }; break
      case 'shapes': d.mode = 'shape'; break
      case 'laser': d.mode = 'laser'; this.laser.push({ p: this.toWorld(...s), t: performance.now() }); break
      case 'circuit': { // press a pin or empty paper to draw, press a part to move it
        if (this.wiring?.page === page) { d.mode = 'wire'; d.from = this.wiring.from; this.wireTo = this.wireEnd(page, p); break } // carry on with the wire that was tapped
        const pin = this.pinAt(page, p), h = pin ? null : this.hit(page, p); if (h?.t === 'comp') { this.setSel(page, [h.id]); Object.assign(d, { mode: 'tf', h: 'move', f0: this.frame0() }); break }
        if (this.pick === 'wire' || (pin && !this.pick)) { d.mode = 'wire'; d.from = this.wireEnd(page, p); this.wireTo = null } else if (this.pick) { d.mode = 'part'; d.from = pin ?? grid10(p); this.part = null } break }
    }
    this.liveDirty = true
  }
  /** Imported PDF and book pages, where a highlight can fold the corner. */
  printed(i: number) { return !!(this.pages[i]?.pdf || this.pages[i]?.book) }
  private rulerEdge(page: number, p: Pt): Edge | null { const r = this.ruler; if (!r) return null; const o = this.off(page); return nearEdge(edges({ ...r, x: r.x - o[0], y: r.y - o[1] }, this.s.ruler), p, 18 / this.cam.z) }
  /** Ink that would vanish on dark paper is written in a light colour instead. */
  private ink(c: string) { return this.dark && !this.pages[this.cur]?.pdf && contrast(c, this.paper(this.cur).tint) < 2.4 ? '#eef1fa' : c }
  /** Text with no colour of its own is dark on light paper and light on dark. */
  textInk(c: string, pg = this.cur) { const dark = this.darkAt(pg) && !this.pages[pg]?.pdf; return c ? this.ink(c) : dark ? '#f2f4fa' : '#1f2a44' }
  /** Restyles the selected text. */
  styleSel(p: Partial<TextItem>) { this.mapSel(i => i.t === 'text' ? fitText({ ...i, ...p }) : i) }
  private armHold(s: Pt) { clearTimeout(this.hold); if (!this.s.holdToSnap || this.s.pen === 'highlighter' || this.s.pen === 'liner') return; this.hold = setTimeout(() => { const k = this.stroke; if (!k || this.snapped || this.drag?.edge) return; const r = recognise(k.pts); if (!r) return; this.snapped = true; let pr = 0, n = 0; for (let i = 2; i < k.pts.length; i += 3) { pr += k.pts[i]; n++ } this.stroke = { ...k, still: true, pts: snapPoints(r).flatMap(q => [q[0], q[1], pr / n]) }; navigator.vibrate?.(12); this.liveDirty = true }, 520); void s }
  private move = (e: PointerEvent) => {
    const s = this.ev(e)
    if (e.pointerType === 'touch' && this.touches.has(e.pointerId)) { if (this.penId >= 0 && this.penId !== e.pointerId) return; this.touchMove(e, s); if (!this.drag) return }
    const d = this.drag; if (!d && this.wiring && e.pointerType !== 'touch') { this.wireTo = this.wireEnd(this.wiring.page, this.loc(this.wiring.page, s)); this.liveDirty = true } if (!d || (d.mode !== 'pan' && e.pointerId !== this.penId)) return
    if (Math.hypot(s[0] - d.sx, s[1] - d.sy) > 5) d.moved = true
    if (d.mode === 'pan') { const l = d.scr ?? [d.sx, d.sy]; d.scr = s; this.panBy(s[0] - l[0], s[1] - l[1]); return }
    const evs = e.getCoalescedEvents?.() ?? []; for (const c of evs.length ? evs : [e]) this.moveTo(this.ev(c), e.pointerType === 'pen' ? c.pressure : 0.5); this.liveDirty = true
  }
  private moveTo(s: Pt, pr: number) {
    const d = this.drag!, p = this.loc(d.page, s), l = d.last!
    switch (d.mode) {
      case 'draw': { if (this.snapped) return; const k = this.stroke!.pts, q = d.edge ? onEdge(d.edge, p) : p, n = k.length; if (this.stroke!.pen === 'liner') { this.stroke!.pts = [k[0], k[1], 0.5, ...(d.edge ? q : straighten([k[0], k[1]], q)), 0.5]; break } if (d.edge?.k === 'arc') { for (const w of along(d.edge, [k[n - 3], k[n - 2]], q)) k.push(w[0], w[1], pr || 0.5); break } const m = Math.hypot(q[0] - k[n - 3], q[1] - k[n - 2]) * this.cam.z; if (m < 0.8) return; k.push(q[0], q[1], pr || 0.5); if (dist(s, [d.sx, d.sy]) > 0 && m > 1.6) this.armHold(s); break }
      case 'erase': { const to = this.pageAt(this.toWorld(...s)); if (to !== d.page) { d.page = to; const q = this.loc(to, s); if (!d.olds!.has(to)) d.olds!.set(to, this.items(to)); this.eraseAt(to, q, q); d.last = q; break } this.eraseAt(d.page, l, p); d.last = p; break }
      case 'lasso': this.loop.push(p); break
      case 'restyle': { if (!d.picked) { this.loop.push(p); break } const to = this.pageAt(this.toWorld(...s)), q = this.loc(to, s); this.restyleAt(to, to === d.page ? l : q, q); d.page = to; d.last = q; break }
      case 'tape': { const t = this.tape!; if (this.s.tapeStraight) { let q = p; const a = Math.atan2(p[1] - t.pts[1], p[0] - t.pts[0]), L = Math.hypot(p[0] - t.pts[0], p[1] - t.pts[1]), g = Math.round(a / (Math.PI / 4)) * Math.PI / 4; if (Math.abs(a - g) < 0.09) q = [t.pts[0] + Math.cos(g) * L, t.pts[1] + Math.sin(g) * L]; t.pts = [t.pts[0], t.pts[1], q[0], q[1]] } else if (dist(p, [t.pts[t.pts.length - 2], t.pts[t.pts.length - 1]]) > 5) t.pts.push(p[0], p[1]); this.tape = { ...t }; break }
      case 'shape': { const st = this.s, x0 = this.loc(d.page, [d.sx, d.sy]); let [x, y] = p; if (LINEAR.includes(st.shape)) { if (Math.abs(x - x0[0]) < 7 / this.cam.z) x = x0[0]; if (Math.abs(y - x0[1]) < 7 / this.cam.z) y = x0[1]; this.shape = fromPts({ t: 'shape', id: uid(), kind: st.shape, x: 0, y: 0, w: 1, h: 1, rot: 0, color: this.ink(st.shapeColor), width: st.shapeWidth, fill: st.shapeFill }, [x0, [x, y]]) } else { let w = Math.abs(x - x0[0]), h = Math.abs(y - x0[1]); if (Math.abs(w - h) < Math.max(w, h) * 0.08) w = h = Math.max(w, h); this.shape = { t: 'shape', id: uid(), kind: st.shape, x: x < x0[0] ? x0[0] - w : x0[0], y: y < x0[1] ? x0[1] - h : x0[1], w: Math.max(2, w), h: Math.max(2, h), rot: 0, color: this.ink(st.shapeColor), width: st.shapeWidth, fill: st.shapeFill } } break }
      case 'laser': this.laser.push({ p: this.toWorld(...s), t: performance.now() }); break
      case 'wire': this.wireTo = this.wireEnd(d.page, p); break
      case 'probe': { if (d.h && d.moved) { const q = this.probeSpot(d.page, p); if (q) this.setProbes(d.page, this.probes(d.page).map(o => o.id === d.h ? { ...o, x: q[0], y: q[1] } : o)) } break }
      case 'part': { const f = d.from!, to = f.c && d.moved ? this.pinAt(d.page, p) : null; if (to && (to.c !== f.c || to.pin !== f.pin)) { this.wireTo = to; this.part = null; break } this.wireTo = null // from one pin to another is always a wire
        const b = this.pinAt(d.page, p) ?? grid10(p); this.part = d.moved ? dragComp(this.part?.id ?? uid(), this.pick!, [f.x, f.y], [b.x, b.y], !!f.c) : null; break }
      case 'tf': if (d.moved) this.dragTf(d, p); break
    }
  }
  /** Parts dropped close enough click together, pin to pin, without a wire. */
  private joinPins(pg: number, dx: number, dy: number) {
    let b: { dx: number; dy: number; at: Pt } | null = null, m = 16 / this.cam.z; const ids = this.sel!.ids, all = this.items(pg).filter((i): i is Comp => i.t === 'comp'), still = all.filter(c => !ids.has(c.id)).flatMap(c => DEF[c.type].pins.map((_, k) => pinPos(c, k)))
    for (const c of all) if (ids.has(c.id)) DEF[c.type].pins.forEach((_, k) => { const p = pinPos(c, k); for (const q of still) { const e = Math.hypot(p[0] + dx - q[0], p[1] + dy - q[1]); if (e < m) { m = e; b = { dx: q[0] - p[0], dy: q[1] - p[1], at: q } } } }); return b as { dx: number; dy: number; at: Pt } | null
  }
  private dragTf(d: Drag, p: Pt) {
    const f = d.f0!, l = d.last!, h = d.h!, grid = this.selected().some(i => i.t === 'comp') ? 10 : 0
    if (h === 'move') { let dx = p[0] - l[0], dy = p[1] - l[1]; if (grid) { dx = Math.round(dx / 10) * 10; dy = Math.round(dy / 10) * 10; const j = this.joinPins(d.page, dx, dy); d.join = j?.at; if (j) { dx = j.dx; dy = j.dy } } this.tf = { k: 'move', dx, dy } }
    else if (h === 'rot') { let a = Math.atan2(p[1] - f.cy, p[0] - f.cx) * 180 / Math.PI + 90 - f.rot; const t = Math.round((f.rot + a) / 45) * 45; if (Math.abs(f.rot + a - t) < 4) a = t - f.rot; this.tf = { k: 'rot', cx: f.cx, cy: f.cy, a } }
    else if (h[0] === 'v') this.tf = { k: 'vert', i: +h.slice(1), p }
    else {
      const one = this.selected().length === 1 && isBoxed(this.selected()[0]) ? this.selected()[0] : null, q = rotP(p, f.cx, f.cy, -f.rot), pad = 8 / this.cam.z, sx = h.includes('e') ? 1 : h.includes('w') ? -1 : 0, sy = h.includes('s') ? 1 : h.includes('n') ? -1 : 0, ox = f.cx - sx * f.w / 2, oy = f.cy - sy * f.h / 2
      let w = sx ? Math.max(8, (q[0] - ox) * sx - pad) : f.w, hh = sy ? Math.max(8, (q[1] - oy) * sy - pad) : f.h
      if (sx && sy && (!one || one.t !== 'shape')) { const s = Math.max(w / f.w, hh / f.h, 0.05); w = f.w * s; hh = f.h * s }
      if (one) { const c = rotP([ox + sx * w / 2, oy + sy * hh / 2], f.cx, f.cy, f.rot); this.tf = { k: 'box', f: { cx: c[0], cy: c[1], w, h: hh, rot: f.rot } } } else this.tf = { k: 'scale', ox, oy, s: w / f.w }
    }
    this.dirty = true; this.onView()
  }
  private up = (e: PointerEvent) => {
    if (this.touches.has(e.pointerId)) { this.touches.delete(e.pointerId); this.pinch = null; if (!this.touches.size) this.endPull()
      if (e.pointerId !== this.penId) { if (!this.touches.size) { const p = this.ev(e), done = this.gst.n > 0 && this.fingerTap(p); if (!done && this.gst.n === 1 && !this.touchMoved && performance.now() - this.tapT < 300) { if (this.tapAt(p, true)) this.lastTap.n = 0 } } return } }
    const d = this.drag; if (!d) { this.penId = -1; return } if (d.mode !== 'pan' && e.pointerId !== this.penId) return
    clearTimeout(this.hold); this.drag = null; this.penId = -1; const s = this.ev(e), quick = !d.moved && (performance.now() - d.t < 320 || (this.tool === 'circuit' && (d.mode === 'wire' || d.mode === 'part'))), pg = d.page
    const hold = this.shape, k = this.stroke; this.stroke = null
    if (d.mode === 'pan') { this.endPull(); if (performance.now() - this.velT > 70) this.vel = [0, 0]; if (quick && this.tool === 'hand') { this.vel = [0, 0]; this.tapAt(s, true) } this.restore(); return }
    if (quick && d.mode !== 'restyle' && d.mode !== 'erase' && d.mode !== 'probe' && d.mode !== 'laser' && this.tapAt(s, false, d)) { this.shape = this.tape = this.part = null; this.loop = []; this.tf = null; this.restore(); this.redraw(); return }
    switch (d.mode) {
      case 'draw': if (k) { if (this.s.scribble && !this.snapped && !d.edge && k.pen !== 'highlighter' && k.pen !== 'liner' && isScribble(k.pts)) { const gone = crossedOut(k.pts, this.items(pg)); if (gone.size) { this.commit(pg, this.items(pg).filter(i => !gone.has(i.id))); break } } if (k.pts.length === 3) k.pts.push(k.pts[0] + 0.1, k.pts[1], k.pts[2]); k.pts = k.pts.map((v, i) => i % 3 === 2 ? +v.toFixed(3) : +v.toFixed(2)); this.addLine(pg, k); this.grow(pg, k) } break
      case 'erase': this.commitAll([...d.olds!].filter(([i, old]) => old !== this.items(i)).map(([i, old]) => ({ page: i, items: this.items(i), before: old }))); break
      case 'lasso': this.endLasso(pg); break
      case 'restyle': if (d.picked) { this.commitAll([...d.olds!].map(([i, old]) => ({ page: i, items: this.items(i), before: old }))); break } { const its = this.items(pg), on = inLoop(its.filter(isInk), this.loop); if (on.length) this.commit(pg, restyled(its, new Set(on.map(i => i.id)), { ...this.s.restyle, color: this.ink(this.s.restyle.color) })) } break
      case 'tape': if (this.tape && this.tape.pts.length > 2) this.addLine(pg, this.tape); break
      case 'shape': if (hold && d.moved) { this.commit(pg, [...this.items(pg), hold]); this.setSel(pg, [hold.id]) } break
      case 'laser': this.laser.push({ p: this.toWorld(...s), t: performance.now(), up: true }); break
      case 'wire': if (d.moved && d.from) { const b = this.wireEnd(pg, this.loc(pg, s)); if (Math.hypot(b.x - d.from.x, b.y - d.from.y) > 6) this.commit(pg, [...this.items(pg), { t: 'wire', id: uid(), a: d.from, b }]) } this.wiring = null; break
      case 'probe': { const at = this.loc(pg, s); if (d.h) { if (!d.moved) this.measure(d.h) } else { const q = this.probeSpot(pg, at); if (q) { const o = { id: uid(), x: q[0], y: q[1] }; this.setProbes(pg, [...this.probes(pg), o]); this.measure(o.id); this.probing = false; this.onChange() } } break }
      case 'part': if (this.wireTo && d.from) this.commit(pg, [...this.items(pg), { t: 'wire', id: uid(), a: d.from, b: this.wireTo }]); else if (this.part) this.commit(pg, [...this.items(pg), this.part]); break
      case 'tf': if (this.tf && !this.carry(this.tf)) { const t = this.tf; this.tf = null; const sel = this.sel; this.mapSel(i => i.t === 'wire' && (i.a.c || i.b.c) && t.k === 'move' ? applyTf(i, t) : applyTf(i, t)); this.sel = sel; this.onChange() } break
    }
    this.shape = this.tape = this.wireTo = this.part = null; this.loop = []; this.tf = null; this.restore(); this.redraw(); this.onView()
  }
  private restore() { if (this.tempTool) { this.tool = this.tempTool; this.tempTool = null } }
  private abort() { const d = this.drag; clearTimeout(this.hold); if (d?.mode === 'erase' || d?.mode === 'restyle') d.olds?.forEach((old, i) => { if (old !== this.items(i)) this.put(i, old) }); this.drag = null; this.penId = -1; this.stroke = this.shape = this.tape = this.wireTo = this.part = null; this.loop = []; this.tf = null; this.restore(); this.redraw() }
  private cancel = (e: PointerEvent) => { this.touches.delete(e.pointerId); if (!this.touches.size) { this.pinch = null; this.endPull() } if (e.pointerId === this.penId) this.abort() }
  private grow(pg: number, k: Stroke) { if (this.nb.mode !== 'scroll') return; const b = bounds(k), h = this.rects[pg].h; if (b.y + b.h > h - 500) this.extend() }
  /** A quick tap. Returns true if it did something, so the pen doesn't also leave a dot. */
  private tapAt(s: Pt, finger: boolean, d?: Drag): boolean {
    const pg = this.pageAt(this.toWorld(...s)), p = this.loc(pg, s), h = this.hit(pg, p)
    if (h?.t === 'tape' && this.tool !== 'lasso') { this.commit(pg, this.items(pg).map(i => i.id === h.id ? { ...h, revealed: !h.revealed } : i)); return true }
    if (this.tool === 'circuit' && this.tapNode(pg, p)) return true
    if (h?.t === 'comp' && (this.sim || this.tool === 'circuit')) { if ((h.type === 'switch' || h.type === 'input') && (this.sim || this.sel?.ids.has(h.id))) this.setParam(pg, h.id, 'on', h.p.on ? 0 : 1); if (this.sim) this.measure(h.id); this.setSel(pg, [h.id]); return true }
    if (finger && this.tool !== 'text' && this.tool !== 'circuit') { if (this.tool === 'lasso' && h) { this.setSel(pg, [h.id]); return true } if (this.sel) { this.sel = null; this.redraw(); this.onChange() } return false }
    if (this.tool === 'text') { if (h?.t === 'text') { this.onEditText(pg, h); return true } const st = this.s, t: TextItem = { t: 'text', id: uid(), x: p[0], y: p[1] - 12, w: Math.min(360, this.board ? 360 : Math.max(120, this.rects[pg].w - p[0] - 30)), h: 24, rot: 0, text: '', ...st.text, color: this.textInk(st.text.color, pg) }; this.onEditText(pg, t); return true }
    if (this.tool === 'lasso') { if (h) { if (h.t === 'text' && d?.h === 'move') this.onEditText(pg, h); this.setSel(pg, [h.id]) } return true }
    if (this.tool === 'circuit') { if (h?.t === 'wire') { this.setSel(pg, [h.id]); return true } return true }
    return d?.mode === 'tf'
  }
  /** Tap a node to start a wire, then tap where it should go. Empty paper makes a corner and the wire carries on from there. */
  private tapNode(pg: number, p: Pt): boolean {
    const pin = this.pinAt(pg, p, 18 / this.cam.z), w = this.wiring?.page === pg ? this.wiring : null
    if (!w) { if (!pin) return false; this.sel = null; this.wiring = { page: pg, from: pin }; this.wireTo = null; this.redraw(); this.onChange(); return true }
    const h = pin ? null : this.hit(pg, p, 12 / this.cam.z), b = this.wireEnd(pg, p); if (Math.hypot(b.x - w.from.x, b.y - w.from.y) < 7) { this.stopWire(); return true }
    if (h?.t === 'comp') { this.stopWire(); return false } const wire: Wire = { t: 'wire', id: uid(), a: w.from, b }
    this.commit(pg, [...this.items(pg), wire]); this.wiring = pin || h?.t === 'wire' ? null : { page: pg, from: b }; this.wireTo = null; this.redraw(); this.onChange(); return true
  }
  stopWire() { this.wiring = null; this.wireTo = null; this.redraw(); this.onChange() }
  /** The arrow of the handwriting tool: every stroke its tip touches changes straight away. */
  private restyleAt(pg: number, a: Pt, b: Pt) {
    const d = this.drag!, r = this.s.restyle; if (!r.useColor && !r.useWidth && !r.useScale) return
    const its = d.olds!.get(pg) ?? this.items(pg), got = new Set(d.picked!.get(pg)), n0 = got.size, R = 7 / this.cam.z, cm = new Map<string, Comp>(), n = Math.max(1, Math.ceil(dist(a, b) / R)) // looks at the page as it was, so writing that shrinks away is still found
    for (const i of its) { if (!isInk(i) || got.has(i.id)) continue; const q = bounds(i); if (Math.max(a[0], b[0]) < q.x - R || Math.min(a[0], b[0]) > q.x + q.w + R || Math.max(a[1], b[1]) < q.y - R || Math.min(a[1], b[1]) > q.y + q.h + R) continue; for (let k = 0; k <= n; k++) if (this.touchItem(i, [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], R, cm)) { got.add(i.id); break } }
    if (got.size === n0) return; d.olds!.set(pg, its); d.picked!.set(pg, got); this.pages[pg] = { ...this.pages[pg], items: restyled(its, got, { ...r, color: this.ink(r.color) }) }; this.dirty = true
  }
  private endLasso(pg: number) {
    const L = this.loop; if (L.length < 4) return; const its = this.items(pg), cm = compMap(its), hit = its.filter(i => {
      if (i.t === 'stroke' || i.t === 'tape') { const st = i.t === 'stroke' ? 3 : 2; let n = 0, m = 0; for (let k = 0; k < i.pts.length; k += st) { m++; if (inside([i.pts[k], i.pts[k + 1]], L)) n++ } return n > m * 0.55 }
      if (i.t === 'wire') { const r = route(i, cm); return r.every(q => inside(q, L)) || inside([(r[0][0] + r[r.length - 1][0]) / 2, (r[0][1] + r[r.length - 1][1]) / 2], L) } const b = bounds(i); return inside([b.x + b.w / 2, b.y + b.h / 2], L)
    }); this.setSel(pg, hit.map(i => i.id))
  }
  private eraseAt(pg: number, a: Pt, b: Pt) {
    const r = this.s.eraserWidth / 2 / this.cam.z, whole = this.s.eraserWhole, kind = this.s.eraserKind, its = this.items(pg), cm = compMap(its); let ch = false; const out: Item[] = []; const steps = Math.max(1, Math.ceil(dist(a, b) / (r * 0.7)))
    const near = (i: Item, R = r) => { const bb = bounds(i, cm); if (Math.max(a[0], b[0]) < bb.x - R || Math.min(a[0], b[0]) > bb.x + bb.w + R || Math.max(a[1], b[1]) < bb.y - R || Math.min(a[1], b[1]) > bb.y + bb.h + R) return false; for (let k = 0; k <= steps; k++) if (this.touchItem(i, [a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps], R, cm)) return true; return false }
    // Highlighter and tape lie on top of the ink. Once a stroke of the eraser meets them, it takes only those until the pen is lifted.
    const d = this.drag, top = (i: Item) => i.t === 'tape' || (i.t === 'stroke' && i.pen === 'highlighter'); if (kind === 'smart' && d && !d.over && its.some(i => top(i) && near(i, r * 0.15))) d.over = true
    // ink still covered by highlighter or tape stays until that is gone
    const tops = kind === 'smart' && !d?.over ? its.filter(i => top(i) && near(i)) : []
    const mine = (i: Item) => kind === 'smart' ? top(i) === !!d?.over : kind === 'tape' ? i.t === 'tape' : kind === 'highlighter' ? i.t === 'stroke' && i.pen === 'highlighter' : !top(i)
    for (const i of its) {
      if (i.t === 'image' || i.t === 'text' || !mine(i) || !near(i)) { out.push(i); continue }
      if (i.t === 'shape' && !i.pts) { const c = this.sc; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = i.width + r * 2; const pt = rotP(b, i.x + i.w / 2, i.y + i.h / 2, -i.rot); const on = c.isPointInStroke(new Path2D(shapePath(i.kind, i.w, i.h)), pt[0] - i.x, pt[1] - i.y); c.restore(); if (!on) { out.push(i); continue } }
      if (whole || i.t !== 'stroke') { ch = true; continue }
      const R = r + i.width / 3; let run: number[] = [], cut = false; const push = () => { if (run.length >= 6) out.push({ ...i, id: uid() + out.length, pts: run }); run = [] }
      const dense: number[] = []; for (let k = 0; k < i.pts.length; k += 3) { if (k) { const D = Math.hypot(i.pts[k] - i.pts[k - 3], i.pts[k + 1] - i.pts[k - 2]), n = Math.min(500, Math.floor(D / (r * 0.6))); for (let q = 1; q <= n; q++) { const u = q / (n + 1); for (let z = 0; z < 3; z++) dense.push(i.pts[k - 3 + z] + (i.pts[k + z] - i.pts[k - 3 + z]) * u) } } dense.push(i.pts[k], i.pts[k + 1], i.pts[k + 2]) }
      for (let k = 0; k < dense.length; k += 3) if (segDist([dense[k], dense[k + 1]], a, b) < R && !tops.some(t => this.touchItem(t, [dense[k], dense[k + 1]], 0, cm))) { cut = true; push() } else run.push(dense[k], dense[k + 1], dense[k + 2])
      if (cut) { push(); ch = true } else out.push(i)
    }
    if (ch) { this.pages[pg] = { ...this.pages[pg], items: out }; this.dirty = true }
  }

  /* ---- finger scrolling, pinch, pull for a new page ---- */
  private touchMove(e: PointerEvent, s: Pt) {
    const old = this.touches.get(e.pointerId)!, g0 = this.gst.from.get(e.pointerId); if (g0 && dist(g0, s) > 16) this.gst.moved = true; if (this.touches.size === 1 && this.s.fingerDraw && this.drag) return
    if (dist(old, s) > 0 && (this.touchMoved || dist(old, s) > 6 || performance.now() - this.tapT > 120)) this.touchMoved = true; if (!this.touchMoved) return
    this.touches.set(e.pointerId, s)
    if (this.touches.size === 2) { const [a, b] = [...this.touches.values()], m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = dist(a, b); if (this.pinch) { this.cam.x -= (m[0] - this.pinch.m[0]) / this.cam.z; this.cam.y -= (m[1] - this.pinch.m[1]) / this.cam.z; this.zoomAt(m[0], m[1], d / this.pinch.d) } this.pinch = { d, m }; return }
    if (this.touches.size > 2) return
    this.panBy(s[0] - old[0], s[1] - old[1])
  }
  private panBy(dx: number, dy: number) {
    this.vel = [dx, dy]; this.velT = performance.now()
    if (this.pull > 0 && !this.spring) { this.setPull(this.pull - dy) ; return }
    this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; const over = this.clampCam(); if (over > 0) this.setPull(over); this.redraw(); this.onView()
  }
  private setPull(v: number) { if (this.board) return; this.spring = false; this.pull = clamp(v, 0, 260); if (this.pull > 70) { if (!this.pullHold) this.pullHold = performance.now() } else this.pullHold = 0; this.redraw(); this.onPull(this.pull > 0 ? 0.001 : 0, false) }
  private endPull() { if (this.pull) { this.spring = true; this.pullHold = 0; this.onPull(0, false); this.redraw() } }
  private finishPull() { this.cam.y += this.pull * PULL / this.cam.z; this.pull = 0; this.pullHold = 0; this.spring = false; this.vel = [0, 0]; navigator.vibrate?.(18); if (this.nb.mode === 'scroll') this.extend(); else { this.addPage(); const r = this.rects[this.rects.length - 1]; this.glide = { a: this.cam.y, b: Math.min(this.maxY(), r.y - (this.insets.t + 20) / this.cam.z), t: performance.now() } } this.touches.clear(); this.onPull(0, true) }
  private wheel = (e: WheelEvent) => {
    e.preventDefault(); if (this.glide) return; const s = this.ev(e); if (e.ctrlKey || e.metaKey) return this.zoomAt(s[0], s[1], Math.exp(-e.deltaY * 0.0022))
    this.cam.x += (e.shiftKey ? e.deltaY : e.deltaX) / this.cam.z; if (!e.shiftKey) this.cam.y += e.deltaY / this.cam.z; const over = this.clampCam()
    if (over > 1) { this.setPull(Math.min(200, this.pull + Math.min(40, over * 0.4))); clearTimeout(this.wheelT); this.wheelT = setTimeout(() => this.endPull(), 420) } else if (e.deltaY < 0) this.endPull()
    this.redraw(); this.onView()
  }

  /* ---- circuits ---- */
  setParam(pg: number, id: string, k: string, v: number) { this.commit(pg, this.items(pg).map(i => i.id === id && i.t === 'comp' ? { ...i, p: { ...i.p, [k]: v } } : i)) }
  private tuned: Item[] | null = null
  /** Live edits while a slider moves. `tuneEnd` turns the whole drag into one undo step. */
  tuneEnd() { const b = this.tuned; this.tuned = null; if (b) { this.undos.push({ pid: this.pages[this.simPage].id, a: b, b: this.items(this.simPage) }); this.redos = []; this.onChange() } }
  tuneParam(id: string, k: string, v: number) { const pg = this.simPage; this.tuned ??= this.items(pg); this.pages[pg] = { ...this.pages[pg], items: this.items(pg).map(i => i.id === id && i.t === 'comp' ? { ...i, p: { ...i.p, [k]: v } } : i) }; this.touch(pg); this.refreshSim(); this.redraw(); this.onChange() }
  startSim(page: number, ids?: string[]) {
    const its = this.items(page), comps = its.filter((i): i is Comp => i.t === 'comp'), wires = its.filter((i): i is Wire => i.t === 'wire'); if (!comps.length) return false
    if (!this.sim && !this.auto) this.focusSim = true
    const all = new Sim(comps, wires), want = new Set((ids?.length ? ids : comps.map(c => c.id)).map(i => all.group.get(i)).filter(v => v != null)), cs = comps.filter(c => want.has(all.group.get(c.id)!)); if (!cs.length) return false
    this.simIds = new Set([...cs.map(c => c.id), ...wires.filter(w => want.has(all.group.get(w.id)!)).map(w => w.id)]); this.simPage = page; this.sim = new Sim(cs, wires.filter(w => this.simIds.has(w.id))); this.retime(); this.simLog = []; this.acc = 0; this.running = true; this.simN = its.length
    this.findProbes(); this.leads = cs.filter(c => DEF[c.type].pins.length === 2 && c.type !== 'not').flatMap(c => { const a = pinPos(c, 0), b = pinPos(c, 1), u = 24 / span(c) / 2, at = (k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], sg = ['battery', 'dc', 'ac'].includes(c.type) ? -1 : 1; return [{ id: c.id, sg, i: 0, pts: [a, at(0.5 - u)] }, { id: c.id, sg, i: 0, pts: [at(0.5 + u), b] }] })
    if (!this.measured || !(cs.some(c => c.id === this.measured) || this.probed.has(this.measured))) this.measured = (cs.find(c => is3(c.type)) ?? cs.find(c => ids?.includes(c.id) && c.type !== 'ground') ?? cs.find(c => ['resistor', 'lamp', 'capacitor', 'output'].includes(c.type)) ?? cs[0]).id
    this.redraw(); this.onChange(); return true
  }
  /* Probes: points on a wire that show their own reading. */
  private probed = new Map<string, NonNullable<ReturnType<Sim['probe']>>>(); private probeText = new Map<string, string>(); private probeT = 0
  probes(pg = this.simPage): Probe[] { return this.pages[pg]?.probes ?? [] }
  setProbes(pg: number, probes: Probe[]) { this.patchPage(pg, { probes }); this.findProbes(); this.liveDirty = true; this.onChange() }
  removeProbe(id: string) { this.setProbes(this.simPage, this.probes().filter(p => p.id !== id)); if (this.measured === id) this.measure(this.sim!.comps.find(c => c.type !== 'ground')?.id ?? '') }
  measure(id: string) { if (id !== this.measured) for (const k of [...this.traces.keys()]) if (k.split(':')[0] === id) this.traces.delete(k); this.measured = id; this.simLog = []; this.shift = { v: 0, i: 0 }; this.onChange() }
  private findProbes() { this.probed.clear(); if (this.sim) for (const p of this.probes()) { const f = this.sim.probe(p.x, p.y); if (f) this.probed.set(p.id, f) } }
  private probeNear(pg: number, p: Pt) { return this.probes(pg).find(o => { const q = this.probed.get(o.id)?.at ?? [o.x, o.y]; return dist(p, q as Pt) < 13 / this.cam.z || (Math.abs(p[0] - q[0] - 52 / this.cam.z) < 60 / this.cam.z && Math.abs(p[1] - q[1] + 32 / this.cam.z) < 17 / this.cam.z) }) }
  private probeSpot(_pg: number, p: Pt): Pt | null { return this.sim?.probe(p[0], p[1], 26 / this.cam.z)?.at ?? null }
  /** Voltage and current of a part or a probe. */
  read(id: string): Reading { const m = this.sim!; if (is3(m.comps.find(c => c.id === id)?.type ?? '')) { const v3 = [0, 1, 2].map(k => m.v(id, k)), i3 = [0, 1, 2].map(k => m.i(id, k)); return { v: v3[0], i: i3[0], v3, i3 } } return this.probed.get(id)?.read() ?? { v: this.sim!.v(id), i: this.sim!.i(id) } }
  private drawProbes(c: CanvasRenderingContext2D, now: number) {
    const z = this.cam.z, fresh = now - this.probeT > 140; if (fresh) this.probeT = now
    this.probes().forEach((o, n) => {
      const f = this.probed.get(o.id), q = f?.at ?? [o.x, o.y]; if (fresh || !this.probeText.has(o.id)) { const r = f?.read(); this.probeText.set(o.id, r ? `${fmtUnit(r.v, 'V')}  ${fmtUnit(Math.abs(r.i), 'A')}` : 'Not on a wire') }
      const on = this.measured === o.id, t = `${n + 1}  ${this.probeText.get(o.id)}`; c.save(); c.translate(q[0], q[1]); c.scale(1 / z, 1 / z); c.font = '650 12.5px "JetBrains Mono Variable", monospace'; const w = c.measureText(t).width + 18
      c.strokeStyle = '#0f6b6b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(8, -20); c.stroke(); c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke()
      c.beginPath(); c.roundRect(-6, -46, w, 26, 8); c.fillStyle = on ? '#0f6b6b' : '#ffffff'; c.fill(); c.stroke(); c.fillStyle = on ? '#fff' : '#0c4a4a'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(t, 3, -32.5); c.restore()
    })
  }
  private simIds = new Set<string>(); private simSig = ''; private simN = 0; private leads: { id: string; sg: number; i: number; pts: Pt[] }[] = []
  private retime() { const t = timing(this.sim!.comps); this.simDt = t.dt; this.simRate = t.rate; this.simSig = this.sig(this.sim!.comps, this.sim!.wires) }
  private sig(c: Comp[], w: Wire[]) { return c.map(i => [i.id, i.x, i.y, i.rot, i.len].join()).join('|') + w.map(i => [i.id, i.a.x, i.a.y, i.b.x, i.b.y].join()).join('|') }
  private refreshSim() { const its = this.items(this.simPage), cs = its.filter((i): i is Comp => i.t === 'comp'), ws = its.filter((i): i is Wire => i.t === 'wire'); const mine = cs.filter(c => this.simIds.has(c.id)), mw = ws.filter(w => this.simIds.has(w.id)); if (!mine.length && !(this.auto && cs.length)) return this.stopSim(); if (this.sig(mine, mw) === this.simSig && its.length === this.simN) { const old = this.simRate; this.sim!.update(mine); this.retime(); if (old !== this.simRate) this.simLog = [] } else { const run = this.running; this.startSim(this.simPage, this.auto ? undefined : mine.map(c => c.id)); this.running = run } }
  stopSim() { this.sim = null; this.probing = false; this.probed.clear(); this.focusSim = false; this.simIds.clear(); this.redraw(); this.onChange() }
  private tick(dt: number) {
    const m = this.sim; if (!m || !this.running) return; const sp = this.s.flowSpeed; this.acc += dt * this.simRate * sp; let n = 0; const src = this.sources(); while (this.acc >= this.simDt && n < 600) { m.step(this.simDt); this.acc -= this.simDt; n++; if (this.measured) this.simLog.push({ t: m.t, ...this.read(this.measured), s: src.map(c => this.read(c.id)) }) } if (n >= 600) this.acc = 0
    const win = this.simRate * 4, cut = this.simLog.findIndex(q => q.t >= m.t - win * 1.05); if (cut > 400) this.simLog.splice(0, cut); this.flow += dt; for (const l of this.leads) l.i = m.i(l.id) * l.sg; const all = [...m.segs, ...this.leads], mx = Math.max(1e-9, ...all.map(s => Math.abs(s.i))); for (const s of all) this.phase.set(s, (this.phase.get(s) ?? 0) + Math.sign(s.i) * Math.sqrt(Math.abs(s.i) / mx) * 70 * sp * dt)
    this.liveDirty = true; if (m.comps.some(c => ['lamp', 'led', 'output', 'clock', 'voltmeter', 'ammeter'].includes(c.type)) && this.flow > 0.05) { this.flow = 0; this.dirty = true }
  }
  private phase = new WeakMap<object, number>()

  /* ---- drawing ---- */
  private frame = (now: number) => {
    if (this.dead) return; const dt = Math.min(0.05, (now - this.lastFrame) / 1000); this.lastFrame = now
    if (this.pullHold) { const p = clamp((now - this.pullHold) / 650, 0, 1); if (p >= 1) this.finishPull(); else this.onPull(Math.max(0.01, p), false) }
    if (this.spring) { this.pull *= Math.exp(-dt * 16); if (this.pull < 0.6) { this.pull = 0; this.spring = false } this.redraw(); this.onView() }
    if (this.glide) { const g = this.glide, u = clamp((now - g.t) / 460, 0, 1), k = 1 - (1 - u) ** 3; this.cam.y = g.a + (g.b - g.a) * k; if (u >= 1) this.glide = null; this.clampCam(); this.redraw(); this.onView() }
    if (!this.touches.size && !this.drag && !this.board && Math.abs(this.vel[1]) + Math.abs(this.vel[0]) > 0.6) { this.cam.y -= this.vel[1] / this.cam.z; this.cam.x -= this.vel[0] / this.cam.z; this.vel = [this.vel[0] * 0.94, this.vel[1] * 0.94]; if (this.clampCam() > 0) this.vel = [0, 0]; this.redraw(); this.onView() }
    this.tick(dt); if (this.dirty) { this.dirty = false; this.drawStatic() } if (this.liveDirty || this.laser.length) { this.liveDirty = false; this.drawLive(now) } this.raf = requestAnimationFrame(this.frame)
  }
  private view(c: CanvasRenderingContext2D) { const k = this.cam.z * this.dpr; c.setTransform(k, 0, 0, k, -this.cam.x * k, -(this.cam.y * this.cam.z + this.pull * PULL) * this.dpr) }
  private drawStatic() {
    const c = this.sc, { cam } = this; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = this.desk; c.fillRect(0, 0, this.stat.width, this.stat.height); this.view(c)
    const V: Rect = { x: cam.x, y: cam.y + this.pull * PULL / cam.z, w: this.W / cam.z, h: this.H / cam.z }, skip = this.tf && this.sel ? new Set(this.sel.ids) : undefined
    this.pages.forEach((p, i) => {
      const r = this.rects[i]; if (this.board) { drawPaper(c, V, null, this.paper(i), cam.z) } else {
        if (r.y > V.y + V.h || r.y + r.h < V.y) return; c.save(); c.shadowColor = 'rgba(20,16,30,.22)'; c.shadowBlur = 14 * this.dpr; c.shadowOffsetY = 3 * this.dpr; c.fillStyle = this.paper(i).tint; c.fillRect(r.x, r.y, r.w, r.h); c.restore()
        const x = Math.max(V.x, r.x), y = Math.max(V.y, r.y), v = { x, y, w: Math.min(V.x + V.w, r.x + r.w) - x, h: Math.min(V.y + V.h, r.y + r.h) - y }; if (v.w <= 0 || v.h <= 0) return
        if (p.pdf) { c.fillStyle = '#fff'; c.fillRect(r.x, r.y, r.w, r.h); const im = pdfCanvas(p.pdf.blob, p.pdf.page, r.w * cam.z * this.dpr); if (im) c.drawImage(im, r.x, r.y, r.w, r.h) } else drawPaper(c, v, r, this.paper(i), cam.z)
      }
      const o = this.off(i); c.save(); if (!this.board) { c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip() } c.translate(o[0], o[1]); if (p.book) drawBook(c, p.book, this.darkAt(i)); const cm = compMap(p.items), vx = V.x - o[0], vy = V.y - o[1], pad = 60
      const sim = this.sim && this.simPage === i ? this.sim : null
      drawItems(c, p.items, { dark: this.darkAt(i) && !p.pdf, colored: this.s.circuitColored, sim, skip: this.sel?.page === i ? skip : undefined }, k => { const b = bounds(k, cm); return b.x < vx + V.w + pad && b.x + b.w > vx - pad && b.y < vy + V.h + pad && b.y + b.h > vy - pad })
      if (sim) drawJunctions(c, sim, this.darkAt(i) ? '#eef2fb' : '#3a4668'); const ear = earOf(p.items); const lh = this.two && i % 2 === 0; if (ear && !this.board) drawEar(c, lh ? 0 : r.w, 0, Math.min(64, r.w * 0.09), ear, this.desk, lh); c.restore()
    })
    if (this.two) this.pages.forEach((p, i) => { // things lying across the fold show on both pages
      const j = i ^ 1, a = this.rects[i], b = this.rects[j]; if (!b || a.y > V.y + V.h || a.y + a.h < V.y) return; const cm = compMap(p.items), over = (k: Item) => { if (k.t === 'stroke' || k.t === 'tape') return false; const q = bounds(k, cm); return j > i ? q.x + q.w > a.w : q.x < 0 }; if (!p.items.some(over)) return
      c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); c.translate(a.x, a.y); drawItems(c, p.items, { dark: this.darkAt(j), colored: this.s.circuitColored, sim: this.sim && this.simPage === i ? this.sim : null, skip: this.sel?.page === i ? skip : undefined }, over); c.restore()
    })
    if (this.two) for (let i = 1; i < this.rects.length; i += 2) { const r = this.rects[i], h = Math.max(r.h, this.rects[i - 1].h); if (r.y > V.y + V.h || r.y + h < V.y) continue; const g = c.createLinearGradient(-26, 0, 26, 0); g.addColorStop(0, 'rgba(20,16,30,0)'); g.addColorStop(0.5, 'rgba(20,16,30,.2)'); g.addColorStop(1, 'rgba(20,16,30,0)'); c.fillStyle = g; c.fillRect(-26, r.y, 52, h) } // the fold
    if (this.pull > 1 && this.nb.mode === 'paged') this.drawNext(c, V)
  }
  /** The next sheet, sliding up from below while the page is pulled past its end. */
  private drawNext(c: CanvasRenderingContext2D, V: Rect) {
    const n = this.pages.length - 1, l = this.rects[n], pp = this.paper(n), [a, b] = SIZES[this.nb.size], [w, h] = (this.nb.orientation === 'portrait' ? [a, b] : [b, a]).map(v => v * MM), side = this.two && n % 2 === 0, r = { x: side ? 0 : this.two ? -w : -w / 2, y: side ? l.y : Math.max(...this.row(n).map(q => q.y + q.h)) + GAP, w, h }, on = clamp(this.pull / 70, 0, 1), y = Math.max(V.y, r.y), v = { x: Math.max(V.x, r.x), y, w: 0, h: Math.min(V.y + V.h, r.y + r.h) - y }; v.w = Math.min(V.x + V.w, r.x + r.w) - v.x; if (v.h <= 0 || v.w <= 0) return
    c.save(); c.globalAlpha = 0.3 + 0.5 * on; c.shadowColor = 'rgba(20,16,30,.22)'; c.shadowBlur = 14 * this.dpr; c.fillStyle = pp.tint; c.fillRect(r.x, r.y, r.w, r.h); c.shadowColor = 'transparent'; drawPaper(c, v, r, pp, this.cam.z); c.globalAlpha = on; c.strokeStyle = this.accent; c.lineWidth = 2 / this.cam.z; c.setLineDash([9 / this.cam.z, 6 / this.cam.z]); c.strokeRect(r.x, r.y, r.w, r.h); c.restore()
  }
  private pins(c: CanvasRenderingContext2D, k: Comp) { DEF[k.type].pins.forEach((_, n) => { const q = pinPos(k, n); c.beginPath(); c.arc(q[0], q[1], 4, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = this.accent; c.stroke() }) }
  private drawLive(now: number) {
    const c = this.lc, z = this.cam.z; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.live.width, this.live.height); this.view(c); const at = (pg: number, f: () => void) => { const o = this.off(pg); c.save(); c.translate(o[0], o[1]); f(); c.restore() }, d = this.drag
    if (d) at(d.page, () => {
      if (this.stroke) drawStroke(c, this.stroke, true, !this.snapped); if (this.part) { drawComp(c, this.part, this.s.circuitColored, this.dark ? '#eef2fb' : '#23262f'); this.pins(c, this.part) } if (this.shape) drawShape(c, this.shape); if (this.tape && this.tape.pts.length > 2) drawTape(c, this.tape)
      if (this.loop.length > 1) { c.beginPath(); this.loop.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.setLineDash([7 / z, 5 / z]); c.lineWidth = 1.8 / z; c.strokeStyle = this.accent; c.stroke(); c.setLineDash([]) }
      if (d.mode === 'restyle' && d.picked && d.last) { c.save(); c.translate(...d.last); c.scale(1 / z, 1 / z); c.fillStyle = '#fff'; c.strokeStyle = '#23253a'; c.lineWidth = 2; c.lineJoin = 'round'; const a = new Path2D('M0 0V23L6 17.500 10.500 27 15 25 10.500 15.500H18Z'); c.fill(a); c.stroke(a); c.restore() }
      if (d.mode === 'erase' && d.last) { c.beginPath(); c.arc(...d.last, this.s.eraserWidth / 2 / z, 0, 7); c.fillStyle = 'rgba(128,128,140,.2)'; c.fill(); c.lineWidth = 1.2 / z; c.strokeStyle = 'rgba(90,90,110,.8)'; c.stroke() }
      if (d.join) { c.beginPath(); c.arc(d.join[0], d.join[1], 10 / z, 0, 7); c.lineWidth = 2.6 / z; c.strokeStyle = this.accent; c.stroke() }
      if ((d.mode === 'wire' || d.mode === 'part') && d.from && this.wireTo) { const r = route({ t: 'wire', id: '', a: d.from, b: this.wireTo }, compMap(this.items(d.page))); c.beginPath(); r.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = 2.4; c.strokeStyle = this.accent; c.stroke(); if (this.wireTo.c) { c.beginPath(); c.arc(this.wireTo.x, this.wireTo.y, 9 / z, 0, 7); c.stroke() } }
    })
    if (this.wiring && !d) at(this.wiring.page, () => { const f = this.wiring!.from, t = this.wireTo; c.strokeStyle = this.accent; c.fillStyle = this.accent; c.lineWidth = 2.4; if (t) { const r = route({ t: 'wire', id: '', a: f, b: t }, compMap(this.items(this.wiring!.page))); c.beginPath(); r.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]); if (t.c) { c.beginPath(); c.arc(t.x, t.y, 9 / z, 0, 7); c.stroke() } } c.beginPath(); c.arc(f.x, f.y, 11 / z, 0, 7); c.globalAlpha = 0.3; c.fill(); c.globalAlpha = 1; c.stroke() })
    if (this.tool === 'circuit') this.pages.forEach((p, i) => { const r = this.rects[i]; if (!this.board && (r.y > this.cam.y + this.H / z || r.y + r.h < this.cam.y)) return; at(i, () => { for (const k of p.items) if (k.t === 'comp') this.pins(c, k) }) })
    if (this.sim && this.s.showFlow) at(this.simPage, () => { for (const s of [...this.sim!.segs, ...this.leads]) { if (Math.abs(s.i) < 1e-7) continue; let L = 0; const ln = [0]; for (let k = 1; k < s.pts.length; k++) { L += dist(s.pts[k], s.pts[k - 1]); ln.push(L) } const ph = this.phase.get(s) ?? 0; c.fillStyle = '#ffb000'; c.strokeStyle = '#6b4200'; c.lineWidth = 0.8; for (let q = ((ph % 22) + 22) % 22; q < L; q += 22) { let k = 1; while (k < ln.length - 1 && ln[k] < q) k++; const u = (q - ln[k - 1]) / (ln[k] - ln[k - 1] || 1), a = s.pts[k - 1], b = s.pts[k]; c.beginPath(); c.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 3.2, 0, 7); c.fill(); c.stroke() } } })
    if (this.sim) at(this.simPage, () => this.drawProbes(c, now))
    if (this.sel) at(this.sel.page, () => {
      const f = this.curFrame(); if (this.tf) { const t = this.tf, its = this.selected().map(i => applyTf(i, t)), all = syncWires([...this.items(this.sel!.page).filter(i => !this.sel!.ids.has(i.id)), ...its]); const mv = new Set(its.map(i => i.id)); drawItems(c, all, { dark: this.dark, colored: this.s.circuitColored, sim: null }, i => mv.has(i.id) || (i.t === 'wire' && !!((i.a.c && mv.has(i.a.c)) || (i.b.c && mv.has(i.b.c))))) }
      if (!f) return; const lin = this.selected().length === 1 && this.selected()[0].t === 'shape' && LINEAR.includes((this.selected()[0] as Shape).kind)
      c.strokeStyle = this.accent; c.lineWidth = 1.5 / z; if (!lin) { c.save(); c.translate(f.cx, f.cy); c.rotate(f.rot * Math.PI / 180); const p = 8 / z; c.setLineDash([6 / z, 4 / z]); c.strokeRect(-f.w / 2 - p, -f.h / 2 - p, f.w + 2 * p, f.h + 2 * p); c.restore() }
      if (!this.tf) for (const [k, q] of Object.entries(this.handles(f))) { c.beginPath(); c.arc(q[0], q[1], (k === 'rot' ? 8 : k[0] === 'v' ? 7 : 6) / z, 0, 7); c.fillStyle = k === 'rot' || k[0] === 'v' ? this.accent : '#fff'; c.fill(); c.lineWidth = 2 / z; c.strokeStyle = k === 'rot' || k[0] === 'v' ? '#fff' : this.accent; c.stroke() }
    })
    if (this.laser.length) { this.laser = this.laser.filter(q => now - q.t < 1100); c.lineCap = 'round'; for (let k = 1; k < this.laser.length; k++) { const a = this.laser[k - 1], b = this.laser[k]; if (a.up) continue; const o = 1 - (now - b.t) / 1100; for (const [w, col] of [[11, `rgba(255,40,60,${0.25 * o})`], [4, `rgba(255,50,70,${o})`], [1.6, `rgba(255,235,235,${o})`]] as [number, string][]) { c.beginPath(); c.moveTo(...a.p); c.lineTo(...b.p); c.lineWidth = w / z; c.strokeStyle = col; c.stroke() } } this.liveDirty = true }
  }
  /** A picture of part of a page, for export, thumbnails and AI. */
  async shot(page: number, box: Box | null, maxSide = 1600, o: { paper?: boolean; items?: Item[]; hideTape?: boolean } = {}): Promise<HTMLCanvasElement> {
    const p = this.pages[page], its = o.items ?? p.items, r = this.rects[page], long = this.nb.mode === 'scroll'; await preload(its); if (!o.items) await preloadBook(p.book); const b = box ?? (this.board ? (its.length ? pad(union(its.map(i => bounds(i, compMap(its)))), 40) : { x: 0, y: 0, w: 800, h: 600 }) : { x: 0, y: 0, w: r.w, h: long ? Math.min(r.h, Math.max(r.w * 1.414, ...its.map(i => { const q = bounds(i, compMap(its)); return q.y + q.h + 80 }))) : r.h })
    function pad(q: Box, n: number): Box { return { x: q.x - n, y: q.y - n, w: q.w + 2 * n, h: q.h + 2 * n } }
    const fit = maxSide / Math.max(b.w, b.h), k = Math.min(3, long && !box ? Math.max(fit, Math.min(maxSide * 0.6 / b.w, 6000 / b.h)) : fit), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(b.w * k)); cv.height = Math.max(1, Math.round(b.h * k)); const c = cv.getContext('2d')!; c.setTransform(k, 0, 0, k, -b.x * k, -b.y * k)
    if (p.pdf && !o.items) { const im = await renderPdf(p.pdf.blob, p.pdf.page, Math.min(2400, r.w * k)); c.drawImage(im, 0, 0, r.w, r.h) } else if (o.paper === false) { c.fillStyle = this.paper(page).tint; c.fillRect(b.x, b.y, b.w, b.h) } else drawPaper(c, b, this.board ? null : { x: 0, y: 0, w: r.w, h: r.h }, this.paper(page), k)
    if (p.book && !o.items) drawBook(c, p.book, this.darkAt(page))
    drawItems(c, its, { dark: this.darkAt(page) && !p.pdf, colored: this.s.circuitColored, hideTape: o.hideTape }); const ear = o.items || box || this.board ? null : earOf(its); if (ear) drawEar(c, r.w, 0, Math.min(64, r.w * 0.09), ear, this.desk); return cv
  }
}
