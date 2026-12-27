import { create } from 'zustand'
import { chime } from './ambient'
import { toast, useStore } from './store'
export type Phase = 'focus' | 'short' | 'long'
export const PHASE: Record<Phase, string> = { focus: 'Focus', short: 'Short break', long: 'Long break' }
interface P { phase: Phase; running: boolean; end: number; left: number; round: number; started: boolean; sounds: Record<string, { on: boolean; vol: number }> }
const dur = (p: Phase) => useStore.getState().settings.pomo[p] * 60
export const usePomo = create<P>(() => ({ phase: 'focus', running: false, end: 0, left: 1500, round: 1, started: false, sounds: {} }))
const set = usePomo.setState, get = usePomo.getState
export const startPomo = () => { const s = get(), left = s.started ? s.left : dur(s.phase); set({ running: true, started: true, left, end: Date.now() + left * 1000 }) }
export const pausePomo = () => set(s => ({ running: false, left: Math.max(0, (s.end - Date.now()) / 1000) }))
export const setPhase = (phase: Phase) => set({ phase, running: false, started: false, left: dur(phase) })
export const resetPomo = () => set(s => ({ running: false, started: false, left: dur(s.phase) }))
export function nextPomo() { const s = get(), n = useStore.getState().settings.pomo.rounds; if (s.phase === 'focus') setPhase(s.round >= n ? 'long' : 'short'); else { set({ round: s.phase === 'long' ? 1 : s.round + 1 }); setPhase('focus') } }
setInterval(() => { const s = get(); if (!s.running) { if (!s.started && s.left !== dur(s.phase)) set({ left: dur(s.phase) }); return } const left = Math.max(0, (s.end - Date.now()) / 1000); if (left > 0) { if (Math.ceil(left) !== Math.ceil(s.left)) set({ left }); return } const o = useStore.getState().settings.pomo; if (o.chime) chime(); toast(s.phase === 'focus' ? 'Focus time is up. Take a break.' : 'Break is over. Ready to focus?'); nextPomo(); if (o.autoNext) startPomo() }, 250)
export const clock = (s: number) => { const t = Math.ceil(s); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
