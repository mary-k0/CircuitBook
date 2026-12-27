import type { Item, Wire } from './types'
import { DEF, newComp, pinPos } from '../circuit/parts'
import { useStore } from './store'
import { parseUnit, uid } from './util'
import { askLocal, localState, onlyJson } from './local'
import { native } from './native'
/** The chosen AI isn't set up yet: a missing key, or no model on the tablet. */
export class NoKey extends Error { constructor(m = 'Add an API key in Settings to use this.') { super(m) } }
type Schema = Record<string, unknown>
const GEMINI = 'gemini-helium', CLAUDE = 'claude-opus-5-6'
export const aiName = () => useStore.getState().settings.aiProvider === 'claude' ? 'Claude' : useStore.getState().settings.aiProvider === 'local' ? 'The AI on this tablet' : 'Gemini'
/** One request with an optional picture (PNG, base64) and optional JSON schema. */
export async function askAI(prompt: string, png?: string, schema?: Schema): Promise<string> {
  const s = useStore.getState().settings
  if (s.aiProvider === 'local') {
    if (!native) throw new NoKey('AI on the tablet only works in the Android app. Choose Gemini or Claude in Settings to use it here.')
    if ((await localState(s.localModel)).state !== 'ready') throw new NoKey('Download an AI model in Settings first.')
    return askLocal(s.localModel, prompt, png, schema)
  }
  if (!navigator.onLine) throw new Error("You're offline. This needs an internet connection.")
  if (s.aiProvider === 'gemini') {
    if (!s.geminiKey) throw new NoKey()
    // The optional Api-Revision header is left out on purpose: Google blocks it for requests made from inside an app.
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.geminiKey }, body: JSON.stringify({ model: GEMINI, store: false, input: [...(png ? [{ type: 'image', data: png, mime_type: 'image/png' }] : []), { type: 'text', text: prompt }], ...(schema ? { response_format: { type: 'text', mime_type: 'application/json', schema } } : {}) }) })
    const j = await r.json().catch(() => null); if (!r.ok) throw new Error(friendly(r.status, j?.error?.message ?? j?.[0]?.error?.message))
    const t = (j?.steps ?? []).filter((q: any) => q.type === 'model_output').flatMap((q: any) => q.content ?? []).filter((q: any) => q.type === 'text').map((q: any) => q.text).join(''); if (!t) throw new Error('Gemini sent back an empty answer. Try again.'); return t
  }
  if (!s.claudeKey) throw new NoKey()
  const { default: Anthropic } = await import('@anthropic-ai/sdk'); const client = new Anthropic({ apiKey: s.claudeKey, dangerouslyAllowBrowser: true }) // the key is the user's own and stays on this device
  try {
    const r = await client.beta.messages.create({
      model: CLAUDE, max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'medium', ...(schema ? { format: { type: 'json_schema' as const, schema } } : {}) },
      messages: [{ role: 'user', content: [...(png ? [{ type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/png' as const, data: png } }] : []), { type: 'text' as const, text: prompt }] }],
    })
    if (r.stop_reason === 'refusal') throw new Error('Claude declined this request.'); if (r.stop_reason === 'max_tokens') throw new Error('The answer was too long. Try a smaller selection.')
    if ((r.stop_reason as string) === 'schema_enforcement_failed') throw new Error("The answer wasn't in a usable format. Try again.")
    const t = r.content.map(b => b.type === 'text' ? b.text : '').join(''); if (!t) throw new Error('Claude sent back an empty answer. Try again.'); return t
  } catch (e) { if (e instanceof Anthropic.APIConnectionError) throw new Error("Couldn't reach Claude. Check your connection."); if (e instanceof Anthropic.APIError) throw new Error(friendly(e.status ?? 0, e.message)); throw e }
}
const friendly = (st: number, m?: string) => st === 401 || st === 403 || /api key/i.test(m ?? '') ? `${aiName()} rejected the API key. Check it in Settings.` : st === 429 ? `${aiName()}'s usage limit was reached. Wait a little and try again.` : st >= 500 ? `${aiName()} is having trouble right now. Try again shortly.` : m || `Something went wrong (error ${st}).`
const json = async <T,>(p: string, png: string | undefined, s: Schema): Promise<T> => { const t = await askAI(p, png, s); try { return JSON.parse(useStore.getState().settings.aiProvider === 'local' ? onlyJson(t) : t) } catch { throw new Error("The answer wasn't in a usable format. Try again.") } }
const obj = (properties: Record<string, unknown>): Schema => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false }), arr = (items: unknown) => ({ type: 'array', items }), str = { type: 'string' }, num = { type: 'number' }

export const readHandwriting = (png: string) => askAI('Transcribe the handwriting in this notebook page to Markdown. Keep the headings, lists and layout order. Write equations as plain text with Unicode symbols. Turn handwritten checkboxes into "- [ ] " or "- [x] " lines. Do not add hashtags, comments or anything that is not on the page. Answer with the Markdown only.', png)
export interface Summary { takeaways: string[]; flashcards: { question: string; answer: string }[]; tasks: string[] }
export const summarise = (png: string, note: string) => json<Summary>(`Summarise this notebook page for a student who is revising. Give 3 to 6 short takeaways, up to 6 flashcards that test understanding, and any to-dos that the page itself mentions (an empty list if none). Use only what the page says.${note ? '\n\nTyped notes on the same page:\n' + note : ''}`, png, obj({ takeaways: arr(str), flashcards: arr(obj({ question: str, answer: str })), tasks: arr(str) }))
export const askPage = (q: string, png: string, note: string, past: { q: string; a: string }[]) => askAI(`You are a patient tutor looking at the student's open notebook page (the picture). Answer the question clearly and briefly. If the page has a mistake that matters to the question, point it out. Use plain text with simple Markdown.${note ? '\n\nTyped notes on this page:\n' + note : ''}${past.length ? '\n\nEarlier in this chat:\n' + past.map(p => `Student: ${p.q}\nYou: ${p.a}`).join('\n') : ''}\n\nStudent's question: ${q}`, png)

export const followPage = (png: string, note: string, last: string) => askAI(`You are a patient tutor watching a student write this notebook page (the picture). They have just paused. In one to three short sentences, say the one most useful thing: a mistake worth fixing now, a missing step, or a question that checks understanding. If it all looks right, say so briefly. Mention only what is on the page. Use plain text with simple Markdown.${note ? '\n\nTyped notes on this page:\n' + note : ''}${last ? '\n\nYou last said this, so do not repeat it:\n' + last : ''}`, png)

const TYPES = ['battery', 'dc', 'ac', 'ground', 'resistor', 'capacitor', 'inductor', 'diode', 'led', 'lamp', 'switch', 'voltmeter', 'ammeter', 'input', 'clock', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor', 'output']
export interface Sketch { components: { type: string; x: number; y: number; rotation: number; value: string; frequency: string; closed: boolean }[]; connections: { from: number; from_pin: number; to: number; to_pin: number }[] }
export const readCircuit = (png: string) => json<Sketch>(`This picture is a hand-drawn electronic circuit. List every component and every connection.
Components: x and y are the centre in the picture, from 0 (left/top) to 1000 (right/bottom). "value" is the handwritten main value with its unit, such as "9V", "4.7k", "10uF" or "0.1H", or "" if none is written. "frequency" is for AC sources and clocks, such as "50Hz", otherwise "". "closed" says whether a switch is closed or an input is high, otherwise true.
Pins at rotation 0: two-terminal parts have pin 0 at the left end and pin 1 at the right end. For battery, dc and ac, pin 0 is the plus side. For diode and led, pin 0 is the anode. ground has only pin 0. Gates with two inputs have pin 0 (upper input) and pin 1 (lower input) on the left and pin 2 (output) on the right. not has pin 0 (input) and pin 1 (output). input and clock have only pin 0, their output. output has only pin 0. "rotation" turns the part clockwise by 0, 90, 180 or 270 degrees, so choose the one that puts each pin where the drawing has it.
Connections: "from" and "to" are positions in the components list, starting at 0. If a wire joins several parts, give enough connections to link them all.`, png, obj({ components: arr(obj({ type: { type: 'string', enum: TYPES }, x: num, y: num, rotation: { type: 'integer', enum: [0, 90, 180, 270] }, value: str, frequency: str, closed: { type: 'boolean' } })), connections: arr(obj({ from: { type: 'integer' }, from_pin: { type: 'integer' }, to: { type: 'integer' }, to_pin: { type: 'integer' } })) }))
/** Turns the AI's reading into real parts and wires, spread out enough not to overlap. */
export function buildCircuit(sk: Sketch, box: { x: number; y: number; w: number; h: number }): Item[] {
  const cs = sk.components.filter(c => DEF[c.type]); if (!cs.length) return []; const idx = new Map(sk.components.map((c, i) => [i, cs.indexOf(c)]))
  const P = cs.map(c => [c.x / 1000 * box.w, c.y / 1000 * box.h]); let k = 1; for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { const dx = Math.abs(P[i][0] - P[j][0]), dy = Math.abs(P[i][1] - P[j][1]), need = Math.min(110 / Math.max(dx, 1), 80 / Math.max(dy, 1)); if (need > k) k = Math.min(need, 5) }
  const g = (v: number) => Math.round(v / 10) * 10, out: Item[] = [], comps = cs.map((c, i) => {
    const o = newComp(uid() + i, c.type, g(box.x + P[i][0] * k), g(box.y + P[i][1] * k), [0, 90, 180, 270].includes(c.rotation) ? c.rotation : 0), d = DEF[c.type], v = parseUnit(c.value ?? ''), f = parseUnit(c.frequency ?? ''), set = (key: string, val: number) => { const p = d.params.find(q => q.k === key); if (p && isFinite(val)) o.p[key] = Math.max(p.min, Math.min(p.max, val)) }
    if (d.value && d.value !== 'f') set(d.value, v); set('f', isFinite(f) ? f : c.type === 'clock' ? v : NaN); if (c.type === 'switch' || c.type === 'input') o.p.on = c.closed ? 1 : 0; out.push(o); return o
  })
  sk.connections.forEach((w, i) => { const a = comps[idx.get(w.from) ?? -1], b = comps[idx.get(w.to) ?? -1]; if (!a || !b || a === b && w.from_pin === w.to_pin) return; const A = DEF[a.type].pins.length, B = DEF[b.type].pins.length; if (!(w.from_pin >= 0 && w.from_pin < A && w.to_pin >= 0 && w.to_pin < B)) return; const p = pinPos(a, w.from_pin), q = pinPos(b, w.to_pin); out.push({ t: 'wire', id: uid() + 'w' + i, a: { x: p[0], y: p[1], c: a.id, pin: w.from_pin }, b: { x: q[0], y: q[1], c: b.id, pin: w.to_pin } } as Wire) })
  return out
}
