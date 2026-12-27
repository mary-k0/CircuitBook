import { setS, useSettings } from '../lib/store'
import { Icon } from '../theme/icons'
import { Btn, IconBtn, Toggle } from '../ui/kit'
import { clock, nextPomo, pausePomo, PHASE, resetPomo, setPhase, startPomo, usePomo, type Phase } from '../lib/pomo'
import { setSound, SOUNDS } from '../lib/ambient'
import { TaskList } from '../ui/tasks'
export const Tasks = () => <div className="page narrow"><header className="page-head"><h1>Tasks</h1></header><TaskList /></div>
export function Pomodoro() {
  const p = usePomo(), s = useSettings(), o = s.pomo, total = o[p.phase] * 60, set = (x: Partial<typeof o>) => setS({ pomo: { ...o, ...x } }), step = (k: 'focus' | 'short' | 'long' | 'rounds', d: number, lo: number, hi: number) => set({ [k]: Math.max(lo, Math.min(hi, o[k] + d)) })
  const snd = (id: string, v: { on: boolean; vol: number }) => { setSound(id, v.on ? v.vol : 0); usePomo.setState(q => ({ sounds: { ...q.sounds, [id]: v } })) }
  return <div className="page"><header className="page-head"><h1>Pomodoro</h1></header><div className="pomo"><section className="pomo-main"><div className="seg text">{(['focus', 'short', 'long'] as Phase[]).map(k => <button key={k} className={p.phase === k ? 'on' : ''} aria-pressed={p.phase === k} onClick={() => setPhase(k)}>{PHASE[k]}</button>)}</div>
    <div className="dial"><svg viewBox="0 0 240 240" aria-hidden><circle cx="120" cy="120" r="106" /><circle className="arc" cx="120" cy="120" r="106" pathLength="1" style={{ strokeDashoffset: 1 - p.left / total }} /></svg><div><output>{clock(p.left)}</output><span>Round {p.round} of {o.rounds}</span></div></div>
    <div className="row center"><IconBtn icon="reset" label="Reset" onClick={resetPomo} /><Btn kind="primary big" icon={p.running ? 'pause' : 'play'} onClick={() => p.running ? pausePomo() : startPomo()}>{p.running ? 'Pause' : p.started ? 'Carry on' : 'Start'}</Btn><IconBtn icon="skip" label="Skip to the next part" onClick={nextPomo} /></div>
    <Toggle label="Float the timer over the page" hint="Off keeps it in the top bar of your notebook" on={s.pomoFloat} set={pomoFloat => setS({ pomoFloat })} /></section>
    <section className="pomo-side"><h2>Lengths</h2>{([['focus', 'Focus', 5, 5, 120], ['short', 'Short break', 1, 1, 30], ['long', 'Long break', 5, 5, 60], ['rounds', 'Rounds before a long break', 1, 2, 8]] as const).map(([k, n, d, lo, hi]) => <div className="stepper" key={k}><span>{n}</span><button aria-label={'Less ' + n} onClick={() => step(k, -d, lo, hi)}>−</button><output>{o[k]}{k !== 'rounds' && ' min'}</output><button aria-label={'More ' + n} onClick={() => step(k, d, lo, hi)}>+</button></div>)}<Toggle label="Start the next part by itself" on={o.autoNext} set={autoNext => set({ autoNext })} /><Toggle label="Play a chime when time is up" on={o.chime} set={chime => set({ chime })} />
      <h2>Background sounds</h2>{SOUNDS.map(([id, n, ic]) => { const v = p.sounds[id] ?? { on: false, vol: 0.5 }; return <div className="sound" key={id}><Icon n={ic} size={24} /><Toggle label={n} on={v.on} set={on => snd(id, { ...v, on })} /><input type="range" aria-label={n + ' volume'} min={0.05} max={1} step={0.01} value={v.vol} style={{ ['--u' as any]: v.vol }} onChange={e => snd(id, { on: true, vol: +e.target.value })} /></div> })}</section></div></div>
}
