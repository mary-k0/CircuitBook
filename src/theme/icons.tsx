import type { ComponentType, CSSProperties } from 'react'
import * as P from './phosphor'
import { useTheme } from '../lib/store'
import { BADGES, NAV_ART } from './navart'

function TapeRoll({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="104" cy="104" r="72" /><circle cx="104" cy="104" r="30" />
    <path d="M104 176h128l-12 12 12 12-12 12H104c-40 0-72-40-72-108" /><path d="M136 176v36M176 176v36" />
  </svg>
}
/** A pointer throwing a beam at a glowing dot. */
function LaserBeam({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"><path d="m36 188 60-60 32 32-60 60a14 14 0 0 1-20 0l-12-12a14 14 0 0 1 0-20Z" /><path d="m73 179 6-6" /><path d="m126 130 34-34" strokeDasharray="2 23" /><circle cx="188" cy="68" r="15" fill="currentColor" /><path d="M188 28v-8M188 116v-8M148 68h-8M236 68h-8M216 40l6-6M160 40l-6-6M216 96l6 6" /></svg>
}
/** An oscilloscope probe with its hook on a wire. */
function ProbeTip({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"><path d="M24 212h208" /><circle cx="76" cy="212" r="14" fill="currentColor" /><path d="m80 192 26-42" /><path d="m92 138 34 24 60-80-40-28Z" /><path d="M168 66c14-28 34-38 60-38" /></svg>
}
/** Arrows of different length and angle from one point. */
function PhasorArt({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"><path d="M44 160h176M192 132l28 28-28 28" /><path d="M44 160 124 44M86 56l38-12 4 40" /><path d="m44 160 82 58M92 222l34-4-8-34" /></svg>
}
/** A half circle with an arrow to a point on it. */
function LocusArt({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"><path d="M32 28v200M32 192h196" /><path d="M32 192a88 88 0 0 1 176 0" /><path d="m32 192 124-72" /><circle cx="168" cy="114" r="14" fill="currentColor" /></svg>
}
/** A page with its corner folded down. */
/** A letter in a dashed bubble: change handwriting that's already there. */
function InkStyle({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="128" cy="128" r="100" strokeDasharray="34 28.800" /><path d="M88 172 128 82l40 90M102 142h52" /></svg>
}
function DogEar({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"><path d="M140 32H56v192h144V92" /><path d="M140 32v60h60Z" fill="currentColor" /><path d="M88 136h80M88 176h56" /></svg>
}
/** Three waves, one after the other. */
function ThreeWaves({ size = 24 }: { size?: number | string }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"><path d="M28 128c20-84 56-84 80 0s60 84 80 0" /><path d="M76 128c20-84 56-84 80 0s54 84 72 14" opacity=".7" /><path d="M28 142c16 62 46 62 66-14s60-84 80 0 34 76 54 48" opacity=".45" /></svg>
}
export const ICONS: Record<string, ComponentType<any>> = {
  library: P.Books, favorites: P.Star, tags: P.Tag, tasks: P.ListChecks, maps: P.TreeStructure, simulator: P.Waveform, pomodoro: P.Timer, settings: P.Gear,
  folder: P.Folder, folderPlus: P.FolderPlus, plus: P.Plus, search: P.MagnifyingGlass, grid: P.SquaresFour, list: P.List, edit: P.PencilSimple,
  pen: P.Pen, eraser: P.Eraser, lasso: P.Lasso, tape: TapeRoll, inkstyle: InkStyle, arrow: P.Cursor, shapes: P.Shapes, ruler: P.Ruler, circuit: P.Circuitry, laser: LaserBeam, probe: ProbeTip,
  clipboard: P.ClipboardText, image: P.Image, pdf: P.FilePdf, text: P.TextT, undo: P.ArrowUUpLeft, redo: P.ArrowUUpRight, full: P.CornersOut, exitFull: P.CornersIn,
  back: P.CaretLeft, next: P.CaretRight, close: P.X, trash: P.Trash, copy: P.Copy, palette: P.Palette, sparkle: P.Sparkle, wave: P.Waveform,
  play: P.Play, pause: P.Pause, stop: P.Stop, skip: P.SkipForward, reset: P.ArrowsClockwise, exportIt: P.Export, download: P.DownloadSimple, upload: P.UploadSimple,
  drive: P.GoogleDriveLogo, pinterest: P.PinterestLogo, hand: P.Hand, eye: P.Eye, eyeOff: P.EyeSlash, bookmark: P.BookmarkSimple, pages: P.Rows,
  page: P.FrameCorners, scroll: P.Scroll, board: P.Infinity, grip: P.DotsSixVertical, more: P.DotsThree, drawer: P.SidebarSimple, link: P.LinkSimple,
  highlighter: P.Highlighter, robot: P.Robot, note: P.Note, stylus: P.PenNib, float: P.PushPin, recenter: P.Crosshair, rotate: P.DeviceRotate,
  dockTop: P.SquareHalfBottom, check: P.Check, coffee: P.Coffee, rain: P.CloudRain, wind: P.Wind, waves: P.Waves, speaker: P.SpeakerHigh, save: P.FloppyDisk, bolt: P.Lightning, brush: P.PaintBrush, book: P.Notebook, straight: P.LineSegment, share: P.ShareNetwork, bookview: P.BookOpen, teach: P.ChalkboardTeacher, phasor: PhasorArt, three: ThreeWaves, dogear: DogEar, dots: P.DotsThreeVertical, expand: P.ArrowsOutSimple, shrink: P.ArrowsInSimple, popout: P.PictureInPicture, broom: P.Broom, bold: P.TextB, italic: P.TextItalic, underline: P.TextUnderline, strike: P.TextStrikethrough, alignL: P.TextAlignLeft, alignC: P.TextAlignCenter, alignR: P.TextAlignRight, textstyle: P.TextAa, down: P.CaretDown, up: P.CaretUp, locus: LocusArt,
}
export function Icon({ n, size = 22, style, plain }: { n: string; size?: number; style?: CSSProperties; plain?: boolean }) {
  const t = useTheme(); const C = ICONS[n] ?? P.Note
  if (plain || !t.badge) return <C size={size} weight={t.icons} style={style} aria-hidden />
  return <span className="badged" style={{ width: size, height: size, ...style }} aria-hidden>
    <svg className="badge" viewBox="0 0 32 32" fill="currentColor">{BADGES[t.badge]}</svg><C size={size} weight={t.icons} />
  </span>
}
export function NavIcon({ n, size = 32, set }: { n: string; size?: number; set?: string }) {
  const t = useTheme(); const art = NAV_ART[set ?? t.scene ?? '']?.[n]
  if (!art) { const C = ICONS[n]; return <C size={size * 0.82} weight={t.icons} aria-hidden /> }
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>{art}</svg>
}
/** Emblems for folders, picked to match what's inside. */
export const EMBLEMS: Record<string, [string, ComponentType<any>]> = {
  none: ['Plain', P.Folder], circuit: ['Circuits', P.Circuitry], bolt: ['Electricity', P.Lightning], cpu: ['Processors', P.Cpu], atom: ['Physics', P.Atom], flask: ['Chemistry', P.Flask], calc: ['Maths', P.Calculator],
  code: ['Programming', P.Code], robot: ['Robotics', P.Robot], wrench: ['Workshop', P.Wrench], hammer: ['Building', P.Hammer], wave: ['Signals', P.Waveform], chart: ['Statistics', P.ChartLine], dna: ['Biology', P.Dna],
  brain: ['Psychology', P.Brain], plant: ['Plants', P.Plant], bug: ['Insects', P.Bug], globe: ['Geography', P.Globe], translate: ['Languages', P.Translate], scales: ['Law', P.Scales], book: ['Reading', P.Book],
  grad: ['University', P.GraduationCap], student: ['Exams', P.Student], music: ['Music', P.MusicNotes], camera: ['Photography', P.Camera], brush: ['Art', P.PaintBrush], palette: ['Design', P.Palette], game: ['Games', P.GameController],
  heart: ['Personal', P.Heart], star: ['Important', P.Star], house: ['Home', P.House], brief: ['Work', P.Briefcase], plane: ['Travel', P.Airplane], compass: ['Plans', P.Compass], bulb: ['Ideas', P.Lightbulb],
  trophy: ['Goals', P.Trophy], gym: ['Fitness', P.Barbell], coffee: ['Café', P.Coffee], cookie: ['Recipes', P.Cookie], cat: ['Cats', P.Cat], paw: ['Pets', P.PawPrint], leaf: ['Nature', P.Leaf], flower: ['Garden', P.Flower],
  mountain: ['Outdoors', P.Mountains], sun: ['Summer', P.Sun], moon: ['Night', P.Moon], planet: ['Astronomy', P.Planet], rocket: ['Projects', P.Rocket],
}
