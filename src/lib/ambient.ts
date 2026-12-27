/* Focus sounds made on the device, so they work offline. */
export const SOUNDS: [string, string, string][] = [['cafe', 'Café', 'coffee'], ['rain', 'Soft rain', 'rain'], ['pink', 'Pink noise', 'waves'], ['white', 'White noise', 'wind'], ['brown', 'Brown noise', 'speaker']]
let ctx: AudioContext | null = null; const on = new Map<string, { g: GainNode; stop: () => void }>()
const ac = () => { ctx ??= new AudioContext(); ctx.resume(); return ctx }
function noise(kind: 'white' | 'pink' | 'brown', sec = 6): AudioBuffer {
  const c = ac(), n = c.sampleRate * sec, b = c.createBuffer(2, n, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let p = [0, 0, 0, 0, 0, 0, 0], br = 0
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'white') d[i] = w * 0.35; else if (kind === 'brown') { br = (br + 0.02 * w) / 1.02; d[i] = br * 3.2 } else { p[0] = 0.99886 * p[0] + w * 0.0555179; p[1] = 0.99332 * p[1] + w * 0.0750759; p[2] = 0.969 * p[2] + w * 0.153852; p[3] = 0.8665 * p[3] + w * 0.3104856; p[4] = 0.55 * p[4] + w * 0.5329522; p[5] = -0.7616 * p[5] - w * 0.016898; d[i] = (p[0] + p[1] + p[2] + p[3] + p[4] + p[5] + p[6] + w * 0.5362) * 0.11; p[6] = w * 0.115926 } }
    const f = Math.floor(c.sampleRate * 0.05); for (let i = 0; i < f; i++) { const u = i / f; d[i] = d[i] * u + d[n - f + i] * (1 - u) } } // blend the loop point
  return b
}
export function setSound(id: string, vol: number) {
  const cur = on.get(id); if (vol <= 0) { if (cur) { cur.g.gain.setTargetAtTime(0, ac().currentTime, 0.15); setTimeout(cur.stop, 700); on.delete(id) } return }
  const c = ac(); if (cur) { cur.g.gain.setTargetAtTime(vol * vol, c.currentTime, 0.08); return }
  const g = c.createGain(); g.gain.value = 0; g.connect(c.destination); g.gain.setTargetAtTime(vol * vol, c.currentTime, 0.3); const stops: (() => void)[] = []
  const loop = (k: 'white' | 'pink' | 'brown', gain: number, ...f: BiquadFilterNode[]) => { const s = c.createBufferSource(); s.buffer = noise(k); s.loop = true; const q = c.createGain(); q.gain.value = gain; let a: AudioNode = s; for (const x of f) { a.connect(x); a = x } a.connect(q); q.connect(g); s.start(); stops.push(() => s.stop()); return q }
  const flt = (t: BiquadFilterType, fr: number, q = 0.7) => { const f = c.createBiquadFilter(); f.type = t; f.frequency.value = fr; f.Q.value = q; return f }
  if (id === 'white' || id === 'pink' || id === 'brown') loop(id, 0.8)
  else if (id === 'rain') {
    loop('pink', 0.55, flt('highpass', 500), flt('lowpass', 7500)); loop('brown', 0.25)
    const t = setInterval(() => { for (let i = 0; i < 5; i++) { const w = c.currentTime + Math.random() * 0.25, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(1800 + Math.random() * 3500, w); o.frequency.exponentialRampToValueAtTime(700, w + 0.03); e.gain.setValueAtTime(0.012 + Math.random() * 0.03, w); e.gain.exponentialRampToValueAtTime(0.0001, w + 0.04); o.connect(e).connect(g); o.start(w); o.stop(w + 0.05) } }, 250); stops.push(() => clearInterval(t))
  } else {
    loop('brown', 0.35); const vs = [[320, 0.5], [620, 0.4], [1100, 0.22]].map(([f, a]) => loop('pink', a, flt('bandpass', f, 2.2)))
    const t = setInterval(() => { vs.forEach(v => v.gain.setTargetAtTime(0.1 + Math.random() * 0.5, c.currentTime, 0.12)); if (Math.random() < 0.09) { const w = c.currentTime + Math.random() * 0.2, f = 2400 + Math.random() * 2200; for (const m of [1, 2.76]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0.035 / m, w); e.gain.exponentialRampToValueAtTime(0.0001, w + 0.35); o.connect(e).connect(g); o.start(w); o.stop(w + 0.4) } } }, 190); stops.push(() => clearInterval(t))
  }
  on.set(id, { g, stop: () => { stops.forEach(s => { try { s() } catch { /* already stopped */ } }); g.disconnect() } })
}
export function chime() { const c = ac(); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { const w = c.currentTime + i * 0.17, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(0.22, w + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, w + 1.3); o.connect(g).connect(c.destination); o.start(w); o.stop(w + 1.4) }) }
