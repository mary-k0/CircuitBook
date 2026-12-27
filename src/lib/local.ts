/* AI that runs on the tablet itself, in the Android app. The model is downloaded once; nothing is sent anywhere after that. */
import { call, native } from './native'
export type LocalId = 'gemma-e2b' | 'gemma-e4b'
/** Pinned to one published version, and checked against `sha` after the download. */
const file = (repo: string, commit: string, name: string) => `https://huggingface.co/litert-community/${repo}/resolve/${commit}/${name}`
export const MODELS: Record<LocalId, { name: string; hint: string; size: number; ram: number; url: string; sha: string }> = {
  'gemma-e2b': { name: 'Gemma 4 small', hint: 'Faster. Best for most tablets', size: 2481831936, ram: 7, url: file('gemma-4-E2B-it-litert-lm', 'c6a1202a829ddd234650c1adaebfa7215c935c8b', 'gemma-4-E2B-it.litertlm'), sha: '3bbd6af6e175fec302cf1a0ebbbf13a0dd15a446215e20abec980042d9f27415' },
  'gemma-e4b': { name: 'Gemma 4 large', hint: 'More careful, but slower', size: 3486040064, ram: 10.5, url: file('gemma-4-E4B-it-litert-lm', 'b36a48015f01c40eb6f973fc4dd3b7e67d1f734e', 'gemma-4-E4B-it.litertlm'), sha: '5fe10535721076d52470ace26f54952b1648fbbaf5e56f707e5432a74dc5bd1d' },
}
export interface LocalState { possible: boolean; ram: number; free: number; state: 'none' | 'waiting' | 'downloading' | 'checking' | 'ready' | 'failed'; done?: number; why?: string }
export const localState = (id: LocalId) => call<LocalState>('aiStatus', { model: id })
export const getModel = (id: LocalId) => call('aiDownload', { model: id, url: MODELS[id].url, size: MODELS[id].size, sha: MODELS[id].sha })
export const removeModel = (id: LocalId) => call('aiRemove', { model: id })
export const stopLocal = () => { if (native) call('aiStop').catch(() => {}) }
export const gb = (n: number) => (n / 1e9).toFixed(1) + ' GB'
/** How well a model suits a tablet. Android reports a little less memory than the box says, so an 8 GB tablet shows about 7.4. */
export function fit(id: LocalId, ram: number): 'good' | 'slow' | 'no' { const g = ram / 1e9, need = MODELS[id].ram; return g >= need ? 'good' : g >= need * 0.72 ? 'slow' : 'no' }
/** The tablet's model holds about 4,000 tokens, picture and answer included, so very long prompts lose their middle. */
export const trim = (p: string, max = 8500) => p.length <= max ? p : p.slice(0, max * 0.6) + '\n…\n' + p.slice(-max * 0.4)
const hear = new Set<(t: string) => void>(); (globalThis as any).__aiText = (t: string) => hear.forEach(f => f(t))
/** Follows the answer while it is being written. */
export const onWriting = (f: (t: string) => void) => { hear.add(f); return () => { hear.delete(f) } }
/** A page picture small enough for the tablet's model, on white. */
async function small(png: string) {
  const b = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), k = Math.min(1, 1100 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k))
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL('image/jpeg', 0.88).split(',')[1]
}
export async function askLocal(id: LocalId, prompt: string, png?: string, schema?: object): Promise<string> {
  hear.forEach(f => f('')); const p = trim(prompt) + (schema ? '\n\nAnswer with JSON only, in exactly this shape:\n' + JSON.stringify(schema) : '')
  return call<string>('aiAsk', { model: id, prompt: p, picture: png ? await small(png) : '', schema: schema ? JSON.stringify(schema) : '' })
}
/** Small models sometimes wrap JSON in words or code marks. */
export const onlyJson = (t: string) => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); return a >= 0 && b > a ? t.slice(a, b + 1) : t }
