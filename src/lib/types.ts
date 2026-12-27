export type Pt = [number, number]
export type PenId = 'fountain' | 'ballpoint' | 'technical' | 'pencil' | 'calligraphy' | 'brush' | 'liner' | 'highlighter'
export type Dash = 'solid' | 'dashed' | 'dotted'

export interface Stroke { t: 'stroke'; id: string; pen: PenId; color: string; width: number; pts: number[]; still?: boolean; dash?: Dash } // x,y,pressure triples; `still` is a tidied-up shape, drawn exactly as given
export interface Tape { t: 'tape'; id: string; pts: number[]; width: number; pattern: string; color: string; revealed: boolean }
export interface Shape {
  t: 'shape'; id: string; kind: string; x: number; y: number; w: number; h: number; rot: number
  color: string; width: number; fill: boolean; pts?: number[] // normalised 0..1 corners for line/arrow/poly
}
export interface Img { t: 'image'; id: string; x: number; y: number; w: number; h: number; rot: number; blob: string }
export interface TextItem { t: 'text'; id: string; x: number; y: number; w: number; h: number; rot: number; text: string; size: number; color: string }
export interface Comp { t: 'comp'; id: string; type: string; x: number; y: number; rot: number; p: Record<string, number>; len?: number } // len: how far the pins are from the middle
export interface WireEnd { x: number; y: number; c?: string; pin?: number }
export interface Wire { t: 'wire'; id: string; a: WireEnd; b: WireEnd }
export type Item = Stroke | Tape | Shape | Img | TextItem | Comp | Wire

export type PageMode = 'paged' | 'scroll' | 'board'
export type PageSize = 'A3' | 'A4' | 'A5' | 'A6' | 'B5' | 'B6' | 'B7'
export type Orientation = 'portrait' | 'landscape'
export interface Paper { style: string; grid: number; tint: string }

/** A point on a wire whose voltage and current are being read. */
export interface Probe { id: string; x: number; y: number }
export interface Page {
  id: string; notebookId: string; items: Item[]; height?: number
  note: string; summary: string; bookmarked?: boolean
  pdf?: { blob: string; page: number }
  paper?: Paper // its own style, when it differs from the rest of the notebook
  probes?: Probe[]
  dim?: [number, number] // own sheet size in world units, for imported PDF pages
}
export interface Cover {
  kind: 'color' | 'pattern' | 'scene' | 'image' | 'none' // none: the first page is the cover
  color: string; color2: string
  pattern?: string; scene?: string
  blob?: string; url?: string; credit?: string
  pos?: { x: number; y: number; z: number } // which part of the art shows: 0..1 across and down, and zoom
  ink: Stroke[]
  label: boolean
}
export interface Notebook {
  id: string; folderId: string | null; title: string; cover: Cover; favorite: boolean; tags: string[]
  mode: PageMode; size: PageSize; orientation: Orientation; paper: Paper
  pages: string[]; created: number; updated: number
  notes?: Record<string, string> // page id -> note text, so links, tasks and the note map work without loading pages
}
export interface Folder { id: string; name: string; icon: string; color: string; parentId: string | null; created: number }
export interface Task { id: string; text: string; done: boolean; created: number }
/** Hand-made maps from the first version. No longer shown, but kept so nothing is lost. */
export interface MindNode { id: string; parent: string | null; text: string; color: string; icon?: string; x: number; y: number }
export interface MindMap { id: string; title: string; nodes: MindNode[]; updated: number }
export interface ClipItem { id: string; items: Item[]; thumb: string }

export type Dock = 'top' | 'bottom' | 'left' | 'right'
export interface CustomTheme { bg: string; surface: string; accent: string; text: string; radius: number; dark: boolean }
export interface PenSetting { color: string; width: number; dash?: Dash }
export interface RulerSet { kind: 'straight' | 'set45' | 'set60' | 'protractor' | 'circle'; width: number; len: number; size: number } // millimetres
export interface NoteDefaults { mode: PageMode; size: PageSize; orientation: Orientation; paper: Paper }
export interface Settings {
  theme: string; custom: CustomTheme
  dock: Dock | 'float'; lastDock: Dock; floatAt: { x: number; y: number }; fullTools: string[]; toolOrder: string[]
  def: NoteDefaults; ruler: RulerSet; scribble: boolean; hiColors: string[]
  fingerDraw: boolean; spenClick: string; spenHold: string; holdToSnap: boolean
  gestures: boolean; gest: { two: string; three: string; one: string }
  quick: boolean; quickColors: string[]
  pens: Record<PenId, PenSetting>; pen: PenId; palette: string[]
  tapePattern: string; tapeColor: string; tapeWidth: number; tapeStraight: boolean
  shape: string; shapeColor: string; shapeWidth: number; shapeFill: boolean
  eraserWidth: number; eraserWhole: boolean; eraserKind: 'smart' | 'ink' | 'highlighter' | 'tape'
  circuitColored: boolean; flowSpeed: number; showFlow: boolean; labSide: 'top' | 'bottom'
  aiProvider: 'gemini' | 'claude'; geminiKey: string; claudeKey: string; keepInk: boolean
  pomo: { focus: number; short: number; long: number; rounds: number; autoNext: boolean; chime: boolean }
  pomoFloat: boolean
  view: 'grid' | 'list'
  driveAuto: boolean; driveLast: number; driveEmail: string
}
