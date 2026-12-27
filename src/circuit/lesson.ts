/* Step-by-step lessons that build a diagram from the numbers of one particular circuit. */
import { fmtUnit } from '../lib/util'
import { add, deg, degText, L3, mag, mul, polar, scale, sub, type Locus, type LView, type Net, type Ph, type Vary, type View } from './phasor'
import type { Cx } from './solver'
export interface Step { title: string; text: string[]; math?: string[]; show?: string[]; chain?: string[]; /** The chain is drawn by hand, arrow by arrow. */ join?: boolean; guess?: Ph; arc?: { from: number; to: number; text: string }; locus?: { zero?: boolean; inf?: boolean; at?: boolean; circle?: boolean; curve?: boolean; walk?: boolean; /** The path itself is drawn by hand. */ trace?: boolean } }
const V = (z: Cx) => fmtUnit(mag(z), 'V'), A = (z: Cx) => fmtUnit(mag(z), 'A'), O = (v: number) => fmtUnit(v, 'Ω'), W = (f: number) => 2 * Math.PI * f
const react = (n: Net) => n.parts.filter(p => p.type !== 'R').map(p => p.type === 'L' ? `X${p.sub} = 2πf · ${p.sub} = ${O(W(n.f) * p.value)}` : `X${p.sub} = 1 ÷ (2πf · ${p.sub}) = ${O(1 / (W(n.f) * p.value))}`)
const ohms = (n: Net, p: Net['parts'][0]) => p.type === 'R' ? p.value : p.type === 'L' ? W(n.f) * p.value : 1 / (W(n.f) * p.value)
const angle = (d: number) => { d = ((d + 540) % 360) - 180; return Math.abs(d) < 0.05 ? 0 : d }
/** Turns everything so the reference phasor points to the right, and writes the steps for it. */
export function phasorLesson(n0: Net): { steps: Step[]; all: Ph[] } {
  if (n0.three) return threeLesson(n0)
  const series = n0.kind === 'series', ref = series ? n0.is : n0.vs, t = polar(1, -deg(ref)), n: Net = { ...n0, vs: mul(n0.vs, t), is: mul(n0.is, t), parts: n0.parts.map(p => ({ ...p, v: mul(p.v, t), i: mul(p.i, t) })) }
  const vs: Ph = { id: 'vs', s: 'V', sub: 'S', unit: 'V', z: n.vs }, is: Ph = { id: 'is', s: 'I', sub: '', unit: 'A', z: n.is }, all: Ph[] = [vs, is], steps: Step[] = [], seen: string[] = [], phi = angle(deg(n.is) - deg(n.vs)), rx = react(n)
  steps.push({ title: 'What a phasor is', text: ['A phasor is an arrow that stands for a sine wave. Its length is the size of the wave, and its angle is how far ahead or behind the wave runs.', `Every wave in this circuit has the same frequency, ${fmtUnit(n.f, 'Hz')}, so all the arrows can share one drawing. Anticlockwise means ahead, or leading.`] })
  if (rx.length) steps.push({ title: 'Find the reactances', text: ['Coils and capacitors resist alternating current by an amount that depends on the frequency. Work these out first.'], math: [`2πf = ${fmtUnit(W(n.f), 'rad/s')}`, ...rx] })
  if (series) {
    const X = n.parts.reduce((s, p) => s + (p.type === 'L' ? 1 : p.type === 'C' ? -1 : 0) * ohms(n, p), 0), R = n.parts.reduce((s, p) => s + (p.type === 'R' ? p.value : 0), 0)
    steps.push({ title: 'Start with the current', text: ['The parts are in series, so the same current runs through all of them. That makes the current the reference. Draw it first, straight to the right.'], math: [`Z = √(R² + X²) = √(${+R.toPrecision(3)}² + ${+Math.abs(X).toPrecision(3)}²) = ${O(Math.hypot(R, X))}`, `I = VS ÷ Z = ${V(n.vs)} ÷ ${O(Math.hypot(R, X))} = ${A(n.is)}`], show: [], guess: is }); seen.push('is')
    const chain: string[] = []
    for (const p of n.parts) { const q: Ph = { id: 'v' + p.id, s: 'V', sub: p.sub, unit: 'V', z: p.v }; all.push(q)
      steps.push({ title: `Add the voltage across ${p.sub}`, text: [p.type === 'R' ? 'In a resistor, voltage and current rise and fall together. The arrow points the same way as the current.' : p.type === 'L' ? 'In a coil, the voltage runs a quarter turn ahead of the current. Its arrow points 90° anticlockwise from the current.' : 'In a capacitor, the voltage runs a quarter turn behind the current. Its arrow points 90° clockwise from the current.'], math: [`V${p.sub} = I · ${p.type === 'R' ? '' : 'X'}${p.sub} = ${A(n.is)} × ${O(ohms(n, p))} = ${V(p.v)}`], show: [...seen], guess: q }); seen.push(q.id); chain.push(q.id) }
    if (chain.length > 1) { steps.push({ title: 'Join them head to tail', text: ['Slide each voltage so it starts where the last one ends. Keep its length and direction. This is how phasors are added.'], show: [...seen], chain, join: true }); steps.push({ title: 'Close the triangle', text: ['The source voltage runs from the very start to the very end of that path. It must equal all the part voltages added together.'], math: [`VS = ${n.parts.map(p => 'V' + p.sub).join(' + ')} (as arrows)`], show: ['is', ...chain], chain, guess: vs }) }
  } else {
    steps.push({ title: 'Start with the voltage', text: [n.kind === 'parallel' ? 'The parts are in parallel, so they all have the same voltage across them. That makes the source voltage the reference. Draw it first, straight to the right.' : 'This circuit mixes series and parallel, so the source voltage is the easiest reference. Draw it first, straight to the right.'], math: [`VS = ${V(n.vs)}`], show: [], guess: vs }); seen.push('vs')
    if (n.kind === 'parallel') { const chain: string[] = []; for (const p of n.parts) { const q: Ph = { id: 'i' + p.id, s: 'I', sub: p.sub, unit: 'A', z: p.i }; all.push(q); steps.push({ title: `Add the current through ${p.sub}`, text: [p.type === 'R' ? 'A resistor\'s current keeps in step with its voltage, so the arrow points the same way.' : p.type === 'L' ? 'A coil\'s current lags its voltage by a quarter turn, so the arrow points 90° clockwise.' : 'A capacitor\'s current leads its voltage by a quarter turn, so the arrow points 90° anticlockwise.'], math: [`I${p.sub} = VS ÷ ${p.type === 'R' ? '' : 'X'}${p.sub} = ${V(n.vs)} ÷ ${O(ohms(n, p))} = ${A(p.i)}`], show: [...seen], guess: q }); seen.push(q.id); chain.push(q.id) }
      if (chain.length > 1) steps.push({ title: 'Add the currents', text: ['The branch currents join at the source. Put them head to tail; the source current runs from the start to the end.'], math: [`I = ${n.parts.map(p => 'I' + p.sub).join(' + ')} (as arrows)`], show: [...seen], chain, guess: is }) }
    else { steps.push({ title: 'Add the source current', text: ['Combine the impedances step by step, series ones by adding and parallel ones by product over sum. Then divide the source voltage by the total.'], math: [`Z = ${O(mag(n.vs) / mag(n.is))} at ${degText(-phi)}`, `I = VS ÷ Z = ${A(n.is)} at ${degText(phi)}`], show: [...seen], guess: is }); seen.push('is')
      for (const p of n.parts) { const i: Ph = { id: 'i' + p.id, s: 'I', sub: p.sub, unit: 'A', z: p.i }, v: Ph = { id: 'v' + p.id, s: 'V', sub: p.sub, unit: 'V', z: p.v }; all.push(i, v); steps.push({ title: `Add ${p.sub}`, text: [`Solving the circuit gives ${A(p.i)} through ${p.sub} at ${degText(deg(p.i))}. ` + (p.type === 'R' ? 'Its voltage points the same way as that current.' : p.type === 'L' ? 'Its voltage points 90° anticlockwise from that current.' : 'Its voltage points 90° clockwise from that current.')], math: [`V${p.sub} = I${p.sub} · ${p.type === 'R' ? '' : 'X'}${p.sub} = ${A(p.i)} × ${O(ohms(n, p))} = ${V(p.v)}`], show: [...seen, i.id], guess: v }); seen.push(i.id, v.id) } }
  }
  steps.push({ title: 'Read the angle', text: [Math.abs(phi) < 0.5 ? 'The source current and voltage point the same way. The circuit acts like a plain resistor.' : `The source current ${phi < 0 ? 'lags' : 'leads'} the source voltage by ${degText(Math.abs(phi))}, so the circuit is mostly ${phi < 0 ? 'inductive' : 'capacitive'}.`, 'The cosine of that angle is the power factor: the share of the current that does real work.'], math: [`cos ${degText(Math.abs(phi))} = ${Math.cos(phi * Math.PI / 180).toFixed(3)}`, `P = VS · I · cos φ = ${fmtUnit(mag(n.vs) * mag(n.is) * Math.cos(phi * Math.PI / 180), 'W')}`], show: ['vs', 'is'], arc: { from: angle(deg(n.vs)), to: angle(deg(n.vs)) + phi, text: 'φ' } })
  return { steps, all }
}
function deltaLesson(n: Net): { steps: Step[]; all: Ph[] } {
  const { v, i, star } = n.three!, P = (id: string, s: string, sb: string, unit: 'V' | 'A', z: Cx, color: string): Ph => ({ id, s, sub: sb, unit, z, color }), nm = ['12', '23', '31'], vp = v.map((z, j) => P('v' + j, 'V', nm[j], 'V', z, L3[j])), ip = i.map((z, j) => P('i' + j, 'I', String(j + 1), 'A', z, L3[j])), v1 = P('s0', 'V', '1', 'V', star[0], '#6a3fb0'), vs = vp.map(p => p.id)
  const d = i.map((z, j) => angle(deg(z) - deg(star[j]))), say = (x: number) => Math.abs(x) < 0.5 ? 'in step with' : `${degText(Math.abs(x))} ${x < 0 ? 'behind' : 'ahead of'}`
  return { all: [...vp, v1, ...ip], steps: [
    { title: 'A triangle of voltages', text: ['A delta source joins its three windings in a ring, so each one sits between two lines. There is no neutral.', 'The three voltages are equal and a third of a turn apart, which is 120°. Anticlockwise means ahead.'] },
    { title: 'Start with V12', text: ['Use the voltage between lines 1 and 2 as the reference and draw it straight to the right.'], math: [`V12 = ${V(v[0])} at 0°`], show: [], guess: vp[0] },
    { title: 'Add V23', text: ['The next voltage has the same length but runs 120° behind, so turn clockwise.'], math: [`V23 = ${V(v[1])} at −120°`], show: ['v0'], guess: vp[1] },
    { title: 'Add V31', text: ['Another 120° behind is the same as 120° ahead of V12.'], math: [`V31 = ${V(v[2])} at 120°`], show: ['v0', 'v1'], guess: vp[2] },
    { title: 'Close the triangle', text: ['Join the three head to tail and you end up where you started. That is why no current runs round the ring on its own.'], math: ['V12 + V23 + V31 = 0 V'], chain: vs },
    { title: 'Voltage of one line', text: ['Line currents are easiest to compare with the voltage of a single line, measured from the middle of the triangle.', 'It is √3 times shorter than V12 and 30° behind it.'], math: [`V1 = V12 ÷ √3 = ${V(star[0])} at ${degText(deg(star[0]))}`], show: vs, guess: v1 },
    ...ip.map((q, j): Step => ({ title: `Add I${j + 1}`, text: [`The load on line ${j + 1} draws a current ${say(d[j])} V${j + 1}.${j ? ` V${j + 1} sits at ${degText(deg(star[j]))}.` : ''}`], math: [`I${j + 1} = ${A(i[j])} at ${degText(deg(i[j]))}`], show: [...vs, 's0', ...ip.slice(0, j).map(p => p.id)], guess: q })),
    { title: 'Check the currents', text: ['With no neutral, whatever leaves on one line must come back on the others. Joined head to tail, the three currents always close.'], math: ['I1 + I2 + I3 = 0 A'], show: vs, chain: ['i0', 'i1', 'i2'] }] }
}
function threeLesson(n: Net): { steps: Step[]; all: Ph[] } {
  if (n.three!.delta) return deltaLesson(n)
  const v = n.three!.v, i = n.three!.i, P = (id: string, s: string, sb: string, unit: 'V' | 'A', z: Cx, color: string): Ph => ({ id, s, sub: sb, unit, z, color }), vp = v.map((z, j) => P('v' + j, 'V', String(j + 1), 'V', z, L3[j])), ip = i.map((z, j) => P('i' + j, 'I', String(j + 1), 'A', z, L3[j])), v12 = P('v12', 'V', '12', 'V', sub(v[0], v[1]), '#6a3fb0'), neg = P('neg', '−V', '2', 'V', scale(v[1], -1), L3[1]), iN = P('in', 'I', 'N', 'A', i.reduce(add), '#555b66'), vs = vp.map(p => p.id), bal = mag(iN.z) < 0.01 * Math.max(...i.map(mag))
  const d = i.map((z, j) => angle(deg(z) - deg(v[j]))), say = (x: number) => Math.abs(x) < 0.5 ? 'in step with' : `${degText(Math.abs(x))} ${x < 0 ? 'behind' : 'ahead of'}`
  return { all: [...vp, v12, neg, ...ip, iN], steps: [
    { title: 'Three waves, one drawing', text: ['A three-phase source makes three equal voltages, each a third of a turn behind the one before. A third of a turn is 120°.', 'Each voltage is an arrow. Anticlockwise means ahead.'] },
    { title: 'Start with V1', text: ['Use line 1 as the reference and draw it straight to the right.'], math: [`V1 = ${V(v[0])} at 0°`], show: [], guess: vp[0] },
    { title: 'Add V2', text: ['Line 2 has the same length but runs 120° behind, so turn clockwise.'], math: [`V2 = ${V(v[1])} at −120°`], show: ['v0'], guess: vp[1] },
    { title: 'Add V3', text: ['Line 3 runs another 120° behind line 2. That is the same as 120° ahead of line 1.'], math: [`V3 = ${V(v[2])} at 120°`], show: ['v0', 'v1'], guess: vp[2] },
    { title: 'Voltage between two lines', text: ['The voltage between line 1 and line 2 is V1 minus V2. Subtracting means turning V2 round and joining it to the tip of V1.', 'The answer is √3 times longer than V1 and 30° ahead of it.'], math: [`V12 = √3 × ${V(v[0])} = ${V(v12.z)} at ${degText(deg(v12.z))}`], show: vs, chain: ['v0', 'neg'], guess: v12 },
    ...ip.map((q, j): Step => ({ title: `Add I${j + 1}`, text: [`The load on line ${j + 1} draws a current ${say(d[j])} V${j + 1}.`], math: [`I${j + 1} = ${A(i[j])} at ${degText(deg(i[j]))}`], show: [...vs, ...ip.slice(0, j).map(p => p.id)], guess: q })),
    { title: 'Check the neutral', text: [bal ? 'Join the three currents head to tail and you end up back where you started. A balanced load needs no neutral current.' : 'Join the three currents head to tail. They don\'t close, because the load is uneven. The gap is the current that returns through the neutral.'], math: [`IN = I1 + I2 + I3 = ${bal ? '0 A' : A(iN.z)}`], show: bal ? vs : [...vs, 'in'], chain: ['i0', 'i1', 'i2'] }] }
}
const ends: Record<string, [string, string]> = { r: ['a plain wire', 'a gap'], l: ['a plain wire', 'a gap'], c: ['a gap', 'a plain wire'] }
export function locusLesson(n: Net, v: Vary, l: Locus): Step[] {
  const g = (z: Cx, sub: string): Ph => ({ id: 'g', s: 'I', sub, unit: 'A', z }), at = (z: Cx) => mag(z) < 1e-6 * mag(l.pts[l.now].z) || mag(z) < 1e-9 ? 'I ≈ 0' : `I = ${A(z)} at ${degText(deg(z))}`, e = ends[v.k], now = l.pts[l.now], z = l.pts[l.now].z
  const what = (hi: boolean) => v.k === 'f' ? `As the frequency ${hi ? 'climbs' : 'falls to zero'}, coils turn into ${hi ? 'gaps' : 'plain wires'} and capacitors into ${hi ? 'plain wires' : 'gaps'}.` : `When ${v.sym} is ${hi ? 'huge' : 'zero'}, it behaves like ${e[hi ? 1 : 0]}. Solve what is left of the circuit.`
  return [
    { title: 'What a locus is', text: [`Draw the current as an arrow, then change ${v.sym} and watch the tip move. The path the tip follows is the locus.`, 'One drawing then shows how the circuit behaves for every value at once.'], locus: { zero: false, inf: false, curve: false } },
    { title: 'Set up the axes', text: ['Draw the source voltage straight to the right. It never changes, so every current is measured from it.', 'Below the axis the current lags. Above it, the current leads.'], math: [`V = ${V(n.vs)} at 0°`], locus: { zero: false, inf: false, curve: false } },
    { title: `One end: ${v.sym} → 0`, text: [what(false), 'Mark where the tip of the current lands.'], math: [at(l.zero)], guess: g(l.zero, ''), locus: { inf: false, curve: false } },
    { title: `Other end: ${v.sym} → ∞`, text: [what(true)], math: [at(l.inf)], guess: g(l.inf, ''), locus: { curve: false } },
    { title: 'A point in between', text: [`Now use the value in your circuit, ${v.sym} = ${fmtUnit(v.now, v.unit)}.`], math: [`Z = ${O(mag(n.vs) / mag(z))}`, `I = ${V(n.vs)} ÷ Z = ${A(z)} at ${degText(deg(z))}`], guess: g(now.z, ''), locus: { curve: false } },
    l.circle ? { title: 'Draw the circle', text: ['When one part of a circuit like this changes, the tip follows a circle. Three points are enough to fix it, and you have three.', 'Set your compass on the centre and draw the arc between the two ends, through the middle point.'], math: [`Centre: ${fmtUnit(l.circle.c[0], 'A')} across, ${fmtUnit(l.circle.c[1], 'A')} up`, `Diameter: ${fmtUnit(l.circle.r * 2, 'A')}`], locus: { circle: true, at: true, trace: true } }
      : { title: l.line ? 'Draw the line' : 'Join the points', text: [l.line ? 'The tip moves along a straight line here, so join the points with a ruler.' : 'This path isn\'t a single circle, so work out a few more values the same way and join them with a smooth curve.'], locus: { at: true, trace: true } },
    { title: 'Read it', text: ['The arrow from the corner to any point on the path is the current for that value. Its length is the size and its angle is the phase.', `Move the slider to change ${v.sym} and watch the arrow.`], locus: { at: true, walk: true } }]
}
/** Makes sense of one pen stroke that should be an arrow starting at `from`. A short dab counts as a point. */
export function readLine(pts: Cx[], from: Cx, chained = false): { tip: Cx; dot: boolean } | { text: string } {
  const D = (a: Cx, b: Cx) => Math.hypot(a[0] - b[0], a[1] - b[1]), last = pts[pts.length - 1], xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  if (Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < 15) return { tip: last, dot: true }
  if (Math.min(D(pts[0], from), D(last, from)) > 44) return { text: chained ? 'Start at the tip of the arrow before it.' : 'Start your line at the corner, where the two axes cross.' }
  const p = D(pts[0], from) <= D(last, from) ? pts : [...pts].reverse(); let k = 0; p.forEach((q, i) => { if (D(q, p[0]) > D(p[k], p[0])) k = i }) // an arrowhead drawn in the same stroke comes after the tip
  const tip = p[k], L = D(p[0], tip) || 1, off = Math.max(...p.slice(0, k + 1).map(q => Math.abs((q[0] - p[0][0]) * (tip[1] - p[0][1]) - (q[1] - p[0][1]) * (tip[0] - p[0][0])) / L))
  return off > 0.13 * L + 7 ? { text: 'That line bends too much to read. Try one straight stroke.' } : { tip, dot: false }
}
/** Whether a freehand stroke follows a path closely enough, and covers most of it. */
export function followsPath(ink: Cx[], path: Cx[]): { ok: boolean; text: string } {
  const D = (a: Cx, b: Cx) => Math.hypot(a[0] - b[0], a[1] - b[1]), dense: Cx[] = []; ink.forEach((p, i) => { if (i) { const q = ink[i - 1], n = Math.min(60, Math.floor(D(p, q) / 8)); for (let k = 1; k <= n; k++) dense.push([q[0] + (p[0] - q[0]) * k / (n + 1), q[1] + (p[1] - q[1]) * k / (n + 1)]) } dense.push(p) })
  const near = (p: Cx, l: Cx[]) => Math.min(...l.map(q => D(p, q))), on = dense.filter(p => near(p, path) < 24).length / dense.length, seen = path.filter(p => near(p, dense) < 30).length / path.length
  return on < 0.8 ? { ok: false, text: 'Your path wanders off. Keep it through all three points.' } : seen < 0.75 ? { ok: false, text: 'Good so far. Carry on until you reach both ends.' } : { ok: true, text: 'That\'s the path.' }
}
/** How close an arrow drawn by hand is to the right one. */
export function judge(got: Cx, want: Cx, unit: number): { ok: boolean; text: string } {
  const m = mag(want), g = mag(got); if (m < unit * 0.25) return g < unit * 0.45 ? { ok: true, text: 'Right, it is at the corner.' } : { ok: false, text: 'This one is almost zero, so it belongs at the corner.' }
  const da = angle(deg(got) - deg(want)), k = g / m, off = Math.abs(g - m) > Math.max(0.12 * m, unit * 0.3); if (Math.abs(da) <= 9 && !off) return { ok: true, text: 'That\'s right.' }
  return { ok: false, text: [Math.abs(da) > 9 ? Math.abs(da) > 150 ? 'It points the opposite way.' : `Turn it ${da > 0 ? 'clockwise' : 'anticlockwise'}.` : 'The direction is right.', off ? `Make it ${k < 1 ? 'longer' : 'shorter'}.` : Math.abs(da) > 9 ? 'The length is right.' : ''].filter(Boolean).join(' ') }
}
export type { LView, View }
