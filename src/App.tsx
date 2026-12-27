import { useEffect, useState } from 'react'
import { back, blankCover, go, newDraft, toast, useStore, useTheme } from './lib/store'
import { closeTop } from './lib/back'
import { themeVars } from './theme/themes'
import { Scene } from './theme/scenes'
import { NavIcon } from './theme/icons'
import { Logo, tabIcon } from './ui/Logo'
import { Overlays } from './ui/kit'
import { Favorites, Library, Tags } from './screens/Library'
import { NewNotebook } from './screens/NewNotebook'
import { CoverStudio } from './screens/CoverStudio'
import { MindMaps } from './screens/MindMaps'
import { Pomodoro, Tasks } from './screens/Others'
import { Settings } from './screens/Settings'
import { Simulator } from './screens/Simulator'
import { PomoPill } from './screens/PomoPill'
import { NoteScreen } from './editor/NoteScreen'
import { clock, usePomo } from './lib/pomo'
import { dataURLToBlob } from './lib/util'
const NAV: [any, string][] = [['library', 'Library'], ['favorites', 'Favourites'], ['tags', 'Tags'], ['tasks', 'Tasks'], ['maps', 'Mind maps'], ['simulator', 'Simulator'], ['pomodoro', 'Pomodoro']]
export function App() {
  const r = useStore(s => s.route), t = useTheme(), p = usePomo(), ready = useStore(s => s.ready), [online, setOnline] = useState(navigator.onLine)
  useEffect(() => { const b = document.body, v = themeVars(t); for (const k in v) b.style.setProperty(k, v[k]); b.dataset.font = t.font ?? ''; tabIcon(t) }, [t])
  useEffect(() => { const f = () => setOnline(navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f) } }, [])
  useEffect(() => { // called by the Android app
    const w = window as any; w.__back = () => { if (useStore.getState().confirm) { useStore.setState({ confirm: null }); return true } return closeTop() || back() }
    w.__shared = (d: { data?: string; text?: string }) => { const url = d.text?.match(/https:\/\/\S+/)?.[0], detail = d.data ? { blob: dataURLToBlob(d.data) } : url ? { url } : null; if (!detail) return toast('There was no picture in what you shared'); const s = useStore.getState().route.s; if (s !== 'cover' && !(s === 'note' && d.data)) { useStore.setState({ draft: { ...newDraft(null), cover: blankCover() } }); go({ s: 'new' }); go({ s: 'cover', id: null }) } setTimeout(() => dispatchEvent(new CustomEvent('cb-share', { detail })), 350) }
  }, [])
  if (!ready) return <div className="app" />
  const main = r.s === 'note' ? <NoteScreen key={r.id} id={r.id} page={r.page} map={r.map} /> : r.s === 'new' ? <NewNotebook /> : r.s === 'cover' ? <CoverStudio id={r.id} /> : null
  return <div className={'app' + (t.scene ? ' illustrated th-' + t.scene : '')}>{main ?? <div className="shell"><nav className="side" aria-label="Main"><button className="brand" aria-label="CircuitBook, go to your library" title="Library" onClick={() => go({ s: 'library', folder: null })}><Logo theme={t} /><b>CircuitBook</b></button>
    {NAV.map(([k, n]) => <button key={k} className={r.s === k ? 'on' : ''} aria-current={r.s === k ? 'page' : undefined} onClick={() => k === 'library' ? go({ s: k, folder: null }) : go({ s: k })}><NavIcon n={k} /><span>{n}{k === 'pomodoro' && p.started && <small>{clock(p.left)}</small>}</span></button>)}<span className="side-gap" />{!online && <p className="offline">Offline. Your notes are saved here.</p>}<button className={r.s === 'settings' ? 'on' : ''} aria-current={r.s === 'settings' ? 'page' : undefined} onClick={() => go({ s: 'settings' })}><NavIcon n="settings" /><span>Settings</span></button></nav>
    <main>{t.scene && r.s !== 'maps' && r.s !== 'simulator' && <div className="banner"><Scene id={t.scene} /></div>}
      {r.s === 'library' ? <Library key={r.folder ?? ''} folder={r.folder} /> : r.s === 'favorites' ? <Favorites /> : r.s === 'tags' ? <Tags tag={r.tag} /> : r.s === 'tasks' ? <Tasks /> : r.s === 'maps' ? <MindMaps id={r.id} /> : r.s === 'simulator' ? <Simulator /> : r.s === 'pomodoro' ? <Pomodoro /> : r.s === 'settings' ? <Settings tab={r.tab} /> : null}</main></div>}<PomoPill floating /><Overlays /></div>
}
