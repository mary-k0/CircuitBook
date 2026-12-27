import { contrast, mix } from '../lib/util'
import type { CustomTheme } from '../lib/types'
export type Weight = 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
export interface Theme {
  id: string; name: string; dark: boolean; bg: string; surface: string; text: string; accent: string
  radius: number; icons: Weight; scene?: string; badge?: string; font?: 'pixel'; desk: string
}
export const THEMES: Theme[] = [
  { id: 'forest', name: 'Enchanted forest', dark: false, bg: '#e9eedb', surface: '#f8faef', text: '#22301f', accent: '#3c6b39', radius: 16, icons: 'duotone', scene: 'forest', badge: 'leaf', desk: '#d3dcc0' },
  { id: 'catcafe', name: 'Cat café', dark: false, bg: '#f4e6d6', surface: '#fffaf2', text: '#3d2719', accent: '#9c4d28', radius: 20, icons: 'duotone', scene: 'catcafe', badge: 'paw', desk: '#e6d2bb' },
  { id: 'space', name: 'Space explorer', dark: true, bg: '#11132b', surface: '#1b1e40', text: '#edeefc', accent: '#9db0ff', radius: 14, icons: 'light', scene: 'space', badge: 'orbit', desk: '#0b0d20' },
  { id: 'reef', name: 'Ocean reef', dark: false, bg: '#dcf0f0', surface: '#f5fcfb', text: '#0f3440', accent: '#0b6f7c', radius: 24, icons: 'duotone', scene: 'reef', badge: 'bubble', desk: '#c1e0e1' },
  { id: 'sakura', name: 'Sakura garden', dark: false, bg: '#faebee', surface: '#fffafa', text: '#432430', accent: '#ad3860', radius: 18, icons: 'light', scene: 'sakura', badge: 'petal', desk: '#efd6db' },
  { id: 'arcade', name: 'Pixel arcade', dark: true, bg: '#191426', surface: '#251d38', text: '#f3eefc', accent: '#62e08f', radius: 0, icons: 'bold', scene: 'arcade', badge: 'pixel', font: 'pixel', desk: '#100c1a' },
  { id: 'apothecary', name: 'Moonlit apothecary', dark: true, bg: '#211b2b', surface: '#2e2639', text: '#f5ecdc', accent: '#dfae55', radius: 10, icons: 'duotone', scene: 'apothecary', badge: 'moon', desk: '#17121f' },
  { id: 'aurora', name: 'Aurora camp', dark: true, bg: '#0f1f2b', surface: '#18303f', text: '#e9f6f5', accent: '#7fe3c0', radius: 16, icons: 'light', scene: 'aurora', badge: 'star', desk: '#0a161f' },
  { id: 'desert', name: 'Desert bloom', dark: false, bg: '#fae5cf', surface: '#fffaf2', text: '#43251c', accent: '#2b7057', radius: 22, icons: 'fill', scene: 'desert', badge: 'sun', desk: '#edd1b2' },
  { id: 'lemon', name: 'Lemon grove', dark: false, bg: '#fcf3c4', surface: '#fffef5', text: '#26331a', accent: '#1f5fa3', radius: 14, icons: 'duotone', scene: 'lemon', badge: 'lemon', desk: '#ece0a4' },
  { id: 'castle', name: 'Storybook castle', dark: false, bg: '#e0eaf5', surface: '#fafcff', text: '#24304a', accent: '#ad3343', radius: 12, icons: 'duotone', scene: 'castle', badge: 'crown', desk: '#c8d6e7' },
  { id: 'rainy', name: 'Rainy city', dark: true, bg: '#1c2631', surface: '#273442', text: '#eef1f2', accent: '#ffb95e', radius: 8, icons: 'regular', scene: 'rainy', badge: 'drop', desk: '#141c25' },
  { id: 'cozy', name: 'Cozy pastel stationery', dark: false, bg: '#f5edf3', surface: '#fffcfe', text: '#3b2b3a', accent: '#9a4a78', radius: 18, icons: 'duotone', desk: '#e6d9e4' },
  { id: 'matcha', name: 'Matcha botanical', dark: false, bg: '#edf1e4', surface: '#fbfcf6', text: '#2a3322', accent: '#50702f', radius: 14, icons: 'regular', desk: '#d9e0ca' },
  { id: 'kawaii', name: 'Kawaii studio', dark: false, bg: '#f1ecfd', surface: '#ffffff', text: '#352a55', accent: '#7a45c9', radius: 26, icons: 'fill', desk: '#ded4f6' },
  { id: 'midnight', name: 'Midnight stardust', dark: true, bg: '#0f1526', surface: '#19213a', text: '#e8edfb', accent: '#8dbbff', radius: 14, icons: 'light', desk: '#090d1a' },
  { id: 'light', name: 'Plain light', dark: false, bg: '#f4f5f7', surface: '#ffffff', text: '#1c1e23', accent: '#2c5bd4', radius: 10, icons: 'regular', desk: '#e2e4e9' },
  { id: 'dark', name: 'Plain dark', dark: true, bg: '#151618', surface: '#212327', text: '#ececee', accent: '#86acff', radius: 10, icons: 'regular', desk: '#0c0d0e' },
  { id: 'sepia', name: 'Sepia reader', dark: false, bg: '#efe3cb', surface: '#faf3e3', text: '#40301c', accent: '#85501f', radius: 8, icons: 'regular', desk: '#ddcfb2' },
]
export function resolveTheme(id: string, c: CustomTheme): Theme {
  if (id === 'custom') return { id, name: 'My theme', dark: c.dark, bg: c.bg, surface: c.surface, text: c.text, accent: c.accent, radius: c.radius, icons: 'regular', desk: mix(c.bg, '#000000', c.dark ? 0.35 : 0.08) }
  return THEMES.find(t => t.id === id) ?? THEMES[0]
}
export const onAccent = (t: Theme) => contrast(t.accent, '#ffffff') >= 4.5 ? '#ffffff' : contrast(t.accent, '#14121a') > contrast(t.accent, '#ffffff') ? '#14121a' : '#ffffff'
export function themeVars(t: Theme): Record<string, string> {
  return {
    '--bg': t.bg, '--surface': t.surface, '--desk': t.desk, '--text': t.text, '--muted': mix(t.text, t.surface, 0.24),
    '--line': mix(t.surface, t.text, t.dark ? 0.2 : 0.15), '--accent': t.accent, '--on-accent': onAccent(t),
    '--soft': mix(t.surface, t.accent, t.dark ? 0.22 : 0.13), '--hover': mix(t.surface, t.text, 0.06),
    '--r': t.radius + 'px', '--r-s': Math.round(t.radius * 0.6) + 'px', '--shadow': t.dark ? '0 6px 24px rgba(0,0,0,.45)' : `0 6px 22px ${mix(t.text, '#000000', 0.2)}22`,
    'color-scheme': t.dark ? 'dark' : 'light',
  }
}
