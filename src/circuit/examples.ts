import type { Item } from '../lib/types'
import { uid } from '../lib/util'
import { dragComp } from './parts'
type Row = [type: string, ax: number, ay: number, bx: number, by: number, p?: Record<string, number>]
/** Small working circuits to start from, written as the drags that would draw them. */
const LIST: [string, string, Row[]][] = [
  ['LED with resistor', 'led', [['battery', -160, 0, -160, 160], ['resistor', -160, 0, 40, 0, { r: 470 }], ['led', 40, 0, 40, 160], ['wire', 40, 160, -160, 160]]],
  ['Voltage divider', 'resistor', [['battery', -160, 0, -160, 200, { v: 12 }], ['wire', -160, 0, 20, 0], ['resistor', 20, 0, 20, 100, { r: 1000 }], ['resistor', 20, 100, 20, 200, { r: 2000 }], ['wire', 20, 200, -160, 200], ['wire', 20, 100, 140, 100], ['voltmeter', 140, 100, 140, 200], ['wire', 140, 200, 20, 200]]],
  ['RC charging', 'capacitor', [['battery', -200, 0, -200, 160], ['switch', -200, 0, -80, 0], ['resistor', -80, 0, 80, 0, { r: 10000 }], ['capacitor', 80, 0, 80, 160, { c: 1e-4 }], ['wire', 80, 160, -200, 160]]],
  ['RLC on AC', 'inductor', [['ac', -200, 0, -200, 160, { v: 12, f: 50 }], ['resistor', -200, 0, -80, 0, { r: 100 }], ['inductor', -80, 0, 80, 0, { l: 0.5 }], ['capacitor', 80, 0, 80, 160, { c: 1e-5 }], ['wire', 80, 160, -200, 160]]],
  ['Half-wave rectifier', 'diode', [['ac', -200, 0, -200, 160, { v: 12, f: 50 }], ['diode', -200, 0, -20, 0], ['wire', -20, 0, 100, 0], ['capacitor', -20, 0, -20, 160, { c: 4.7e-5 }], ['resistor', 100, 0, 100, 160, { r: 1000 }], ['wire', 100, 160, -20, 160], ['wire', -20, 160, -200, 160]]],
  ['Half adder', 'xor', [['input', -80, -10, -120, -10], ['input', -80, 60, -120, 60], ['wire', -80, -10, 0, -10], ['wire', -80, 60, -20, 60], ['wire', -20, 60, -20, 10], ['wire', -20, 10, 0, 10], ['wire', -20, 60, -20, 130], ['wire', -20, 130, 0, 130], ['wire', -40, -10, -40, 110], ['wire', -40, 110, 0, 110], ['xor', 0, 0, 80, 0], ['and', 0, 120, 80, 120], ['output', 80, 0, 140, 0], ['output', 80, 120, 140, 120]]],
]
export const EXAMPLES = LIST.map(([name, icon, rows]) => ({ name, icon, make: (): Item[] => rows.map(([t, ax, ay, bx, by, p], i) => { const id = uid() + i; if (t === 'wire') return { t: 'wire', id, a: { x: ax, y: ay }, b: { x: bx, y: by } } as Item; const c = dragComp(id, t, [ax, ay], [bx, by]); Object.assign(c.p, p); return c }) }))
