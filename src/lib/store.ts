import { create } from 'zustand'
import { useMemo } from 'react'
import { kvGet, kvSet, pageDel, pageGet, pagePut, pagesPut } from './db'
import type { ClipItem, NoteDefaults, Cover, Folder, MindMap, Notebook, Page, Settings, Task } from './types'
import { resolveTheme } from '../theme/themes'
import { uid } from './util'

export type Route =
  | { s: 'library'; folder: string | null } | { s: 'favorites' } | { s: 'tags'; tag?: string } | { s: 'tasks' } | { s: 'maps'; id?: string }
  | { s: 'simulator'; id?: string } | { s: 'pomodoro' } | { s: 'settings'; tab?: string } | { s: 'new' } | { s: 'cover'; id: string | null } | { s: 'note'; id: string; page?: string; map?: boolean }

export const DEFAULTS: Settings = {
  theme: 'forest', custom: { bg: '#eef0f8', surface: '#ffffff', accent: '#4a55b8', text: '#23253a', radius: 16, dark: false },
  dock: 'top', lastDock: 'top', floatAt: { x: 0.06, y: 0.84 }, toolOrder: ['pen', 'quick', 'eraser', 'lasso', 'hand', 'tape', 'shapes', 'text', 'restyle', 'circuit', 'ruler', 'laser', 'undo', 'redo'],
  def: { mode: 'paged', size: 'A4', orientation: 'portrait', paper: { style: 'ruled', grid: 8, tint: '#ffffff' } }, ruler: { kind: 'straight', width: 16, len: 200, size: 110 }, scribble: true, hiColors: ['#ffe373', '#ffb3cf', '#a5dcf7'],
  fullTools: ['pen', 'eraser', 'undo'], fingerDraw: false, spenClick: 'last', spenHold: 'eraser', holdToSnap: true,
  gestures: true, gest: { two: 'undo', three: 'redo', one: 'none' }, quick: true, quickColors: ['#1f2a44', '#c4314b', '#1b6fc2'],
  pens: {
    fountain: { color: '#1f2a44', width: 3 }, ballpoint: { color: '#1b4fa8', width: 2 }, technical: { color: '#1d1d1f', width: 1.5 }, pencil: { color: '#55565a', width: 2.5 },
    calligraphy: { color: '#7a2948', width: 6 }, brush: { color: '#2f6b4f', width: 8 }, liner: { color: '#1f2a44', width: 2.5, dash: 'solid' }, highlighter: { color: '#ffe373', width: 20 },
  },
  pen: 'fountain', palette: ['#1f2a44', '#1d1d1f', '#c4314b', '#e0762f', '#e6b022', '#2f7d4f', '#1b6fc2', '#6a3fb0', '#d0578f', '#7b5a3c', '#ffffff'],
  tapePattern: 'stripes', tapeColor: '#e88fa6', tapeWidth: 26, tapeStraight: true,
  shape: 'rect', shapeColor: '#1f2a44', shapeWidth: 2.5, shapeFill: false, eraserWidth: 22, eraserWhole: true, eraserKind: 'smart',
  text: { size: 18, color: '', font: 'clean' }, dogEar: false, restyle: { color: '#1b6fc2', useColor: true, width: 3, useWidth: true, scale: 1.25, useScale: false, by: 'arrow' },
  circuitColored: true, flowSpeed: 1, showFlow: true, labSide: 'bottom', labSize: 0.42, labHidden: false, labScopes: true,
  aiProvider: 'gemini', localModel: 'gemma-e2b', geminiKey: '', claudeKey: '', keepInk: false,
  pomo: { focus: 25, short: 5, long: 15, rounds: 4, autoNext: false, chime: true }, pomoFloat: false, book: false, view: 'grid', driveAuto: false, driveLast: 0, driveEmail: '',
}
export const blankCover = (): Cover => ({ kind: 'color', color: '#c2566b', color2: '#f6dfe3', ink: [], label: true })
export type Draft = Pick<Notebook, 'title' | 'cover' | 'mode' | 'size' | 'orientation' | 'paper'> & { folderId: string | null }
export const newDraft = (folderId: string | null, d: NoteDefaults = useStore?.getState().settings.def ?? DEFAULTS.def): Draft => ({ title: '', cover: blankCover(), mode: d.mode, size: d.size, orientation: d.orientation, paper: { ...d.paper }, folderId })
/** A note with your usual page style, opened straight away. Its first page is its cover. */
export async function quickNote(folderId: string | null) {
  const n = new Date().toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), id = await createNotebook({ ...newDraft(folderId), title: 'Note ' + n, cover: { ...blankCover(), kind: 'none' } }); go({ s: 'note', id })
}

export interface Confirm { title: string; body: string; ok: string; danger?: boolean; run: () => void }
interface S {
  ready: boolean; folders: Folder[]; notebooks: Notebook[]; tasks: Task[]; maps: MindMap[]; sims: Notebook[]; clips: ClipItem[]; settings: Settings
  route: Route; stack: Route[]; draft: Draft; toast: string | null; confirm: Confirm | null; changed: number
}
export const useStore = create<S>(() => ({
  ready: false, folders: [], notebooks: [], tasks: [], maps: [], sims: [], clips: [], settings: DEFAULTS, route: { s: 'library', folder: null }, stack: [], draft: newDraft(null, DEFAULTS.def), toast: null, confirm: null, changed: 0,
}))
const get = useStore.getState, set = useStore.setState
const KEYS = ['folders', 'notebooks', 'tasks', 'maps', 'sims', 'clips', 'settings'] as const

export async function loadAll() {
  const v = await Promise.all(KEYS.map(k => kvGet<any>(k)))
  const o: any = {}; KEYS.forEach((k, i) => { if (v[i]) o[k] = v[i] })
  const st = o.settings ?? {}
  const order = ((st.toolOrder ?? DEFAULTS.toolOrder) as string[]).filter(t => DEFAULTS.toolOrder.includes(t))
  DEFAULTS.toolOrder.forEach((t, i) => { if (!order.includes(t)) order.splice(i ? order.indexOf(DEFAULTS.toolOrder[i - 1]) + 1 : 0, 0, t) }) // new tools sit beside their usual neighbour
  o.settings = { ...DEFAULTS, ...st, pens: { ...DEFAULTS.pens, ...st.pens }, pomo: { ...DEFAULTS.pomo, ...st.pomo }, custom: { ...DEFAULTS.custom, ...st.custom }, gest: { ...DEFAULTS.gest, ...st.gest }, ruler: { ...DEFAULTS.ruler, ...st.ruler }, text: { ...DEFAULTS.text, ...st.text }, def: { ...DEFAULTS.def, ...st.def, paper: { ...DEFAULTS.def.paper, ...st.def?.paper } }, restyle: { ...DEFAULTS.restyle, ...st.restyle }, toolOrder: order }
  set({ ...o, ready: true })
}
let timer: any; const dirty = new Set<string>()
export async function flushMeta() { clearTimeout(timer); const d = [...dirty]; dirty.clear(); await Promise.all(d.map(k => kvSet(k, (get() as any)[k]))) }
useStore.subscribe((a, b) => {
  if (!b.ready) return
  for (const k of KEYS) if (a[k] !== b[k]) dirty.add(k)
  if (dirty.size) { clearTimeout(timer); timer = setTimeout(flushMeta, 300) }
})
addEventListener('visibilitychange', () => { if (document.hidden) flushMeta() })

export const setS = (p: Partial<Settings>) => set(s => ({ settings: { ...s.settings, ...p } }))
export const useSettings = () => useStore(s => s.settings)
export function useTheme() { const id = useStore(s => s.settings.theme), c = useStore(s => s.settings.custom); return useMemo(() => resolveTheme(id, c), [id, c]) }

const TOP = ['library', 'favorites', 'tags', 'tasks', 'maps', 'simulator', 'pomodoro', 'settings']
export function go(r: Route) {
  const cur = get().route
  set(s => ({ route: r, stack: TOP.includes(r.s) && TOP.includes(cur.s) && r.s !== cur.s ? [] : [...s.stack, cur].slice(-30) }))
}
export function back(): boolean {
  const st = get().stack
  if (!st.length) { if (get().route.s !== 'library' || (get().route as any).folder) { set({ route: { s: 'library', folder: null } }); return true } return false }
  set({ route: st[st.length - 1], stack: st.slice(0, -1) }); return true
}
let tt: any
export const toast = (m: string) => { set({ toast: m }); clearTimeout(tt); tt = setTimeout(() => set({ toast: null }), 3600) }
export const ask = (c: Confirm) => set({ confirm: c })

export const patchNotebook = (id: string, p: Partial<Notebook>, touch = true) =>
  set(s => ({ notebooks: s.notebooks.map(n => n.id === id ? { ...n, ...p, ...(touch ? { updated: Date.now() } : {}) } : n), changed: touch ? Date.now() : s.changed }))
export const blankPage = (notebookId: string): Page => ({ id: uid(), notebookId, items: [], note: '', summary: '' })
export async function createNotebook(d: Draft): Promise<string> {
  const id = uid(), p = blankPage(id); await pagePut(p); const now = Date.now()
  const nb: Notebook = { id, ...d, title: d.title.trim() || 'Untitled notebook', favorite: false, tags: [], pages: [p.id], created: now, updated: now }
  set(s => ({ notebooks: [nb, ...s.notebooks], changed: now })); await flushMeta(); return id
}
/** Adds a notebook whose pages already exist, such as an imported book. */
export async function addNotebook(d: Draft & { id: string }, pages: Page[]): Promise<string> {
  await pagesPut(pages); const now = Date.now(), nb: Notebook = { ...d, favorite: false, tags: [], pages: pages.map(p => p.id), created: now, updated: now }; set(s => ({ notebooks: [nb, ...s.notebooks], changed: now })); await flushMeta(); return d.id
}
export async function deleteNotebook(id: string) {
  const nb = get().notebooks.find(n => n.id === id); if (!nb) return
  set(s => ({ notebooks: s.notebooks.filter(n => n.id !== id), changed: Date.now() })); for (const p of nb.pages) await pageDel(p)
}
export async function duplicateNotebook(id: string) {
  const nb = get().notebooks.find(n => n.id === id); if (!nb) return
  const nid = uid(), pages: string[] = [], notes: Record<string, string> = {}
  for (const pid of nb.pages) { const p = await pageGet(pid); const np = { ...(p ?? blankPage(nid)), id: uid(), notebookId: nid }; await pagePut(np); pages.push(np.id); if (nb.notes?.[pid]) notes[np.id] = nb.notes[pid] }
  set(s => ({ notebooks: [{ ...nb, id: nid, title: nb.title + ' copy', pages, notes, created: Date.now(), updated: Date.now() }, ...s.notebooks] }))
}
export function deleteFolder(id: string) {
  set(s => { const parent = s.folders.find(f => f.id === id)?.parentId ?? null
    return { folders: s.folders.filter(f => f.id !== id).map(f => f.parentId === id ? { ...f, parentId: parent } : f), notebooks: s.notebooks.map(n => n.folderId === id ? { ...n, folderId: parent } : n) } })
}

/* Notes text: links look like [[Notebook]] or [[Notebook#2]], tasks look like "- [ ] text". */
export interface NoteTask { nb: Notebook; page: string; line: number; text: string; done: boolean }
export function noteTasks(nbs: Notebook[]): NoteTask[] {
  const out: NoteTask[] = []
  for (const nb of nbs) for (const [page, txt] of Object.entries(nb.notes ?? {})) txt.split('\n').forEach((l, line) => { const m = l.match(/^\s*[-*] \[( |x|X)\] (.+)/); if (m) out.push({ nb, page, line, text: m[2], done: m[1] !== ' ' }) })
  return out
}
export async function setNote(nbId: string, pageId: string, text: string) {
  const nb = get().notebooks.find(n => n.id === nbId); if (!nb) return
  patchNotebook(nbId, { notes: { ...nb.notes, [pageId]: text } })
}
export function flipTaskLine(text: string, line: number) {
  return text.split('\n').map((l, i) => i === line ? l.replace(/\[( |x|X)\]/, m => m === '[ ]' ? '[x]' : '[ ]') : l).join('\n')
}
