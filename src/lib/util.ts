export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36)
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const MM = 96 / 25.4 // world units per millimetre
export const ago = (t: number) => {
  const d = (Date.now() - t) / 1000
  if (d < 60) return 'Just now'
  if (d < 3600) return `${Math.floor(d / 60)} min ago`
  if (d < 86400) return `${Math.floor(d / 3600)} h ago`
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
export function fmtUnit(v: number, unit: string, digits = 3): string {
  if (!isFinite(v)) return '– ' + unit
  const a = Math.abs(v)
  if (a < 1e-12) return '0 ' + unit
  const s: [number, string][] = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']]
  const [m, p] = s.find(([m]) => a >= m * 0.9995) ?? s[s.length - 1]
  return `${parseFloat((v / m).toPrecision(digits))} ${p}${unit}`
}
/** Reads "4.7k", "10µ", "0.1 uF", "1M" and similar. Returns NaN when it isn't a number. */
export function parseUnit(s: string): number {
  const m = s.trim().replace(',', '.').match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*([pnuµμmkKMG]?)/)
  if (!m) return NaN
  const k: Record<string, number> = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 }
  return parseFloat(m[1]) * (k[m[2]] ?? 1)
}
export function blobToDataURL(b: Blob): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(b) })
}
export function dataURLToBlob(u: string): Blob {
  const [h, d] = u.split(','); const bin = atob(d); const a = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i)
  return new Blob([a], { type: h.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream' })
}
export function pickFile(accept: string): Promise<File | null> {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'
    document.body.append(i)
    i.onchange = () => { res(i.files?.[0] ?? null); i.remove() }
    i.oncancel = () => { res(null); i.remove() }
    i.click()
  })
}
export function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1, 7), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}
export function mix(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1, 7), 16), y = parseInt(b.slice(1, 7), 16)
  const c = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t)
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)
}
export function lum(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16)
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255)
}
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
