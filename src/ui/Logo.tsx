/* One sine wave on a 7 × 7 LED grid: lit dots 50 wide, unlit dots 18, spaced 56 apart on a 512 tile. The colours follow the theme.
   The Android icon in android/ is the same drawing in its original colours, because Android draws it outside the app. */
import type { Theme } from '../theme/themes'
import { mix } from '../lib/util'
const GRID = [88, 144, 200, 256, 312, 368, 424]
const LIT = new Set(['144,144', '200,144', '88,200', '256,200', '88,256', '256,256', '424,256', '256,312', '424,312', '312,368', '368,368'])
const SMALL = [[176, 96], [96, 176], [256, 176], [96, 256], [256, 256], [416, 256], [256, 336], [416, 336], [336, 416]] // the same wave on 5 × 5, for the browser tab
export const logoColors = (t: Theme) => ({ tile: mix(t.surface, t.text, t.dark ? 0.12 : 0.08), lit: t.accent, unlit: t.text })
export function Logo({ theme, size = 60 }: { theme: Theme; size?: number }) {
  const c = logoColors(theme)
  return <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden><rect width="512" height="512" rx="115" fill={c.tile} />{GRID.flatMap(y => GRID.map(x => { const on = LIT.has(`${x},${y}`); return <circle key={`${x},${y}`} cx={x} cy={y} r={on ? 25 : 9} fill={on ? c.lit : c.unlit} /> }))}</svg>
}
export function tabIcon(t: Theme) {
  const c = logoColors(t), el = document.querySelector<HTMLLinkElement>('link[rel=icon]')
  if (el) el.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="115" fill="${c.tile}"/><g fill="${c.lit}">${SMALL.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="36"/>`).join('')}</g></svg>`)
}
