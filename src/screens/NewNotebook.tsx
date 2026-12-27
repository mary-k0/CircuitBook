import { useRef, useState } from 'react'
import { back, createNotebook, go, useStore, type Draft } from '../lib/store'
import { Btn, IconBtn, Tiles } from '../ui/kit'
import { FormatPicker, OrientationPicker, PaperPicker } from '../ui/paper'
import { FolderSuggest } from '../ui/folders'
import { CoverView, PaperThumb } from '../ui/art'
import { SIZES } from '../editor/paper'
import { Icon } from '../theme/icons'
export function NewNotebook() {
  const d = useStore(s => s.draft), set = (p: Partial<Draft>) => useStore.setState(s => ({ draft: { ...s.draft, ...p } })), [busy, setBusy] = useState(false), [typing, setTyping] = useState(false)
  const last = useRef<Draft['cover']['kind']>(d.cover.kind === 'none' ? 'color' : d.cover.kind), none = d.cover.kind === 'none'; if (!none) last.current = d.cover.kind
  const land = d.orientation === 'landscape', name = d.title || 'Untitled notebook'; const [a, b] = SIZES[d.mode === 'scroll' ? 'A4' : d.size], pw = d.mode === 'board' ? 300 : land ? b : a, ph = d.mode === 'board' ? 210 : d.mode === 'scroll' ? pw * 1.5 : land ? a : b, k = Math.min(290 / pw, 330 / ph)
  const make = async () => { setBusy(true); const id = await createNotebook(d); useStore.setState(s => ({ stack: s.stack.slice(0, -1), route: { s: 'note', id } })) }
  return <div className="maker"><header className="maker-head"><IconBtn icon="back" label="Back" onClick={() => back()} /><h1>New notebook</h1><Btn kind="primary" onClick={make} disabled={busy}>Create notebook</Btn></header>
    <div className="maker-body"><aside className="preview"><div className="preview-stage"><div className="pv-page"><PaperThumb paper={d.paper} w={Math.round(pw * k)} h={Math.round(ph * k)} mm={pw} whole={d.mode !== 'board'} /></div>{!none && <div className="pv-cover"><CoverView cover={d.cover} title={name} note={d} /></div>}</div><p>{d.mode === 'paged' ? `${d.size} ${land ? 'landscape' : 'portrait'}, ${a} × ${b} mm` : d.mode === 'scroll' ? 'One long page that keeps growing downwards' : 'A board that goes on in every direction'}</p></aside>
      <div className="maker-form">
        <section><h2>Name</h2><label className="field title-field"><input aria-label="Notebook name" value={typing ? d.title : name} onFocus={() => setTyping(true)} onBlur={() => { setTyping(false); set({ title: d.title.trim() }) }} onChange={e => set({ title: e.target.value })} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} /></label><FolderSuggest title={d.title} value={d.folderId} set={folderId => set({ folderId })} /></section>
        <section><h2>Cover</h2><Tiles value={none ? 'none' : 'cover'} set={v => set({ cover: { ...d.cover, kind: v === 'none' ? 'none' : last.current } })} items={[{ id: 'cover', label: 'With a cover', art: <Icon n="book" size={46} plain /> }, { id: 'none', label: 'No cover', sub: 'Shows the first page', art: <Icon n="note" size={46} plain /> }]} />{!none && <button className="cover-pick" onClick={() => go({ s: 'cover', id: null })}><CoverView cover={d.cover} note={d} /><span><b>Pick a cover</b><small>Art, Pinterest, your own pictures, or draw one</small></span><Icon n="next" size={22} plain /></button>}</section>
        <section><h2>Orientation</h2><OrientationPicker d={d} set={set} /></section>
        <section><h2>Format</h2><FormatPicker d={d} set={set} /></section>
        <section><h2>Paper</h2><PaperPicker paper={d.paper} set={paper => set({ paper })} /></section>
      </div></div></div>
}
