import { useMemo, useState } from 'react'
import { ask, back, deleteFolder, deleteNotebook, duplicateNotebook, go, newDraft, patchNotebook, quickNote, setS, toast, useSettings, useStore } from '../lib/store'
import type { Folder, Notebook } from '../lib/types'
import { ago, uid } from '../lib/util'
import { Btn, Empty, Field, IconBtn, Sheet, Swatches } from '../ui/kit'
import { CoverView, FolderIcon } from '../ui/art'
import { FolderSuggest } from '../ui/folders'
import { EMBLEMS, Icon } from '../theme/icons'
const FCOL = ['#e0a93f', '#d9774a', '#c4506a', '#a86bc4', '#6b74d6', '#4a90c9', '#3f9a94', '#5f9a55', '#8a7a68', '#6d7482']
export const newNotebook = (folder: string | null) => { useStore.setState({ draft: newDraft(folder) }); go({ s: 'new' }) }
const fmt = (n: Notebook) => n.mode === 'paged' ? `${n.size} · ${n.pages.length} ${n.pages.length === 1 ? 'page' : 'pages'}` : n.mode === 'scroll' ? 'Endless scroll' : 'Whiteboard'

export function NotebookGrid({ list }: { list: Notebook[] }) {
  const [menu, setMenu] = useState<string | null>(null), view = useSettings().view, folders = useStore(s => s.folders)
  return <><div className={view === 'grid' ? 'nb-grid' : 'nb-list'}>{list.map(n => <div key={n.id} className="nb" onContextMenu={e => { e.preventDefault(); setMenu(n.id) }}>
    <button className="nb-open" onClick={() => go({ s: 'note', id: n.id })} aria-label={'Open ' + n.title}><CoverView cover={n.cover} title={view === 'grid' ? n.title : undefined} note={n} /></button>
    <div className="nb-meta"><button className="nb-title" onClick={() => go({ s: 'note', id: n.id })}>{n.title}</button><small>{fmt(n)} · {ago(n.updated)}{view === 'list' && n.folderId ? ' · ' + (folders.find(f => f.id === n.folderId)?.name ?? '') : ''}</small></div>
    <div className="nb-acts"><button className={'mini' + (n.favorite ? ' on' : '')} aria-label={n.favorite ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={n.favorite} onClick={() => patchNotebook(n.id, { favorite: !n.favorite }, false)}><StarI on={n.favorite} /></button><button className="mini" aria-label={'Options for ' + n.title} onClick={() => setMenu(n.id)}><Icon n="more" size={22} plain /></button></div></div>)}</div>
    {menu && <NotebookSheet id={menu} close={() => setMenu(null)} />}</>
}
const StarI = ({ on }: { on: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24"><path d="m12 3 2.700 5.800 6.300.7-4.700 4.300 1.300 6.200-5.600-3.200L6.400 20l1.300-6.200L3 9.500l6.300-.7Z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.700" strokeLinejoin="round" /></svg>

export function NotebookSheet({ id, close }: { id: string; close: () => void }) {
  const n = useStore(s => s.notebooks.find(q => q.id === id)), folders = useStore(s => s.folders), all = useStore(s => s.notebooks), [tab, setTab] = useState<'main' | 'move'>('main'), [tag, setTag] = useState(''), [nm, setNm] = useState<string | null>(null); if (!n) return null
  const tags = [...new Set(all.flatMap(q => q.tags))].filter(t => !n.tags.includes(t)), add = (t: string) => { t = t.trim().replace(/^#+/, ''); if (t && !n.tags.includes(t)) patchNotebook(id, { tags: [...n.tags, t] }, false); setTag('') }
  if (tab === 'move') return <Sheet title="Move to" close={close}><div className="folder-grid">{[{ id: null as string | null, name: 'Library', icon: 'book', color: '#8a7a68' }, ...folders].map(f => <button key={f.id ?? 'root'} className={'folder' + (n.folderId === f.id ? ' on' : '')} onClick={() => { patchNotebook(id, { folderId: f.id }, false); toast(`Moved to ${f.name}`); close() }}><FolderIcon f={f} /><span>{f.name}</span></button>)}</div></Sheet>
  return <Sheet title={n.title} close={close}><div className="sheet-split"><CoverView cover={n.cover} title={n.title} note={n} /><div className="col">
    <h4>Name</h4><label className="field"><input aria-label="Notebook name" value={nm ?? n.title} onFocus={() => setNm(n.title === 'Untitled notebook' ? '' : n.title)} onBlur={() => setNm(null)} onChange={e => { setNm(e.target.value); patchNotebook(id, { title: e.target.value.trim() || 'Untitled notebook' }, false) }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} /></label><FolderSuggest title={nm ?? n.title} tags={n.tags} value={n.folderId} self={n.id} set={folderId => patchNotebook(id, { folderId }, false)} />
    <h4>Tags</h4>{!!n.tags.length && <div className="chips">{n.tags.map(t => <button key={t} className="chip on" onClick={() => patchNotebook(id, { tags: n.tags.filter(q => q !== t) }, false)} aria-label={'Remove tag ' + t}>{t}<Icon n="close" size={14} plain /></button>)}</div>}
    <div className="row"><Field value={tag} set={setTag} placeholder="Add a tag" onEnter={() => add(tag)} /><Btn icon="plus" onClick={() => add(tag)}>Add</Btn></div>{!!tags.length && <div className="chips">{tags.map(t => <button key={t} className="chip" onClick={() => add(t)}>{t}</button>)}</div>}
    <div className="act-grid">
      <Act icon="palette" label="Change cover" run={() => { close(); go({ s: 'cover', id }) }} /><Act icon="folder" label="Move" run={() => setTab('move')} /><Act icon="copy" label="Duplicate" run={() => { duplicateNotebook(id); toast('Notebook duplicated'); close() }} />
      <Act icon="trash" label="Delete" run={() => ask({ title: `Delete “${n.title}”?`, body: 'All of its pages are deleted from this device. This can\'t be undone.', ok: 'Delete notebook', danger: true, run: () => { deleteNotebook(id); close(); if (useStore.getState().route.s === 'note') back() } })} /></div></div></div></Sheet>
}
export const Act = ({ icon, label, run, on }: { icon: string; label: string; run: () => void; on?: boolean }) => <button className={'act' + (on ? ' on' : '')} onClick={run}><Icon n={icon} size={26} /><span>{label}</span></button>

function FolderSheet({ folder, parent, close }: { folder?: Folder; parent: string | null; close: () => void }) {
  const [f, set] = useState<Folder>(folder ?? { id: uid(), name: 'New folder', icon: 'none', color: FCOL[0], parentId: parent, created: Date.now() })
  const save = () => { const v = { ...f, name: f.name.trim() || 'New folder' }; useStore.setState(s => ({ folders: folder ? s.folders.map(q => q.id === v.id ? v : q) : [...s.folders, v] })); close() }
  return <Sheet title={folder ? 'Edit folder' : 'New folder'} close={close} wide><div className="sheet-split"><div className="folder big"><FolderIcon f={f} /></div><div className="col"><h4>Name</h4><label className="field"><input value={f.name} aria-label="Folder name" onFocus={e => { if (e.target.value === 'New folder') set({ ...f, name: '' }) }} onBlur={() => { if (!f.name.trim()) set({ ...f, name: 'New folder' }) }} onChange={e => set({ ...f, name: e.target.value })} /></label>
    <h4>Colour</h4><Swatches colors={FCOL} value={f.color} set={color => set({ ...f, color })} /><h4>Icon</h4><div className="emblems">{Object.entries(EMBLEMS).map(([k, [name, E]]) => <button key={k} className={'emblem' + (f.icon === k ? ' on' : '')} title={name} aria-label={name} aria-pressed={f.icon === k} onClick={() => set({ ...f, icon: k })}><E size={26} weight="duotone" /></button>)}</div></div></div>
    <div className="row end">{folder && <Btn icon="trash" kind="danger-text" onClick={() => ask({ title: `Delete the folder “${folder.name}”?`, body: 'Notebooks inside it are kept and move up one level.', ok: 'Delete folder', danger: true, run: () => { deleteFolder(folder.id); close() } })}>Delete folder</Btn>}<Btn kind="primary" onClick={save}>{folder ? 'Save' : 'Create folder'}</Btn></div></Sheet>
}
export function Library({ folder }: { folder: string | null }) {
  const { folders, notebooks } = useStore(), view = useSettings().view, [q, setQ] = useState(''), [edit, setEdit] = useState<Folder | 'new' | null>(null), cur = folders.find(f => f.id === folder)
  const path = useMemo(() => { const p: Folder[] = []; let f = cur; while (f) { p.unshift(f); f = folders.find(x => x.id === f!.parentId) } return p }, [cur, folders])
  const s = q.trim().toLowerCase(), fs = folders.filter(f => s ? f.name.toLowerCase().includes(s) : f.parentId === folder), ns = notebooks.filter(n => s ? (n.title + ' ' + n.tags.join(' ') + ' ' + Object.values(n.notes ?? {}).join(' ')).toLowerCase().includes(s) : n.folderId === folder).sort((a, b) => b.updated - a.updated)
  return <div className="page"><header className="page-head">{cur && <IconBtn icon="back" label="Back" onClick={() => back()} />}<div className="grow"><h1>{cur?.name ?? 'Library'}</h1>{path.length > 1 && <nav className="crumbs">{path.slice(0, -1).map(f => <button key={f.id} onClick={() => go({ s: 'library', folder: f.id })}>{f.name}</button>)}</nav>}</div>
    <Field icon="search" value={q} set={setQ} placeholder="Search notebooks" /><div className="seg"><IconBtn icon="grid" label="Large icons" on={view === 'grid'} onClick={() => setS({ view: 'grid' })} /><IconBtn icon="list" label="List" on={view === 'list'} onClick={() => setS({ view: 'list' })} /></div></header>
    <div className="row cta"><Btn kind="primary" icon="plus" onClick={() => newNotebook(folder)}>New notebook</Btn><Btn icon="note" onClick={() => quickNote(folder)}>Quick note</Btn><Btn icon="folderPlus" onClick={() => setEdit('new')}>New folder</Btn></div>
    {!!fs.length && <div className={view === 'grid' ? 'folder-grid' : 'folder-list'}>{fs.map(f => { const c = notebooks.filter(n => n.folderId === f.id).length + folders.filter(x => x.parentId === f.id).length; return <div key={f.id} className="folder-wrap" onContextMenu={e => { e.preventDefault(); setEdit(f) }}><button className="folder" onClick={() => { setQ(''); go({ s: 'library', folder: f.id }) }}><FolderIcon f={f} /><span>{f.name}<small>{c} {c === 1 ? 'item' : 'items'}</small></span></button><button className="mini" aria-label={'Edit folder ' + f.name} onClick={() => setEdit(f)}><Icon n="edit" size={18} plain /></button></div> })}</div>}
    {ns.length ? <NotebookGrid list={ns} /> : !fs.length && (s ? <Empty icon="search" title={`Nothing matches “${q.trim()}”`} /> : <Empty icon="book" title={cur ? 'This folder is empty' : 'Your shelf is empty'}><p>Create a notebook to start writing.</p></Empty>)}
    {edit && <FolderSheet folder={edit === 'new' ? undefined : edit} parent={folder} close={() => setEdit(null)} />}</div>
}
export function Favorites() { const l = useStore(s => s.notebooks).filter(n => n.favorite); return <div className="page"><header className="page-head"><h1>Favourites</h1></header>{l.length ? <NotebookGrid list={l} /> : <Empty icon="favorites" title="No favourites yet"><p>Tap the star on a notebook to keep it here.</p></Empty>}</div> }
export function Tags({ tag }: { tag?: string }) {
  const ns = useStore(s => s.notebooks), m = new Map<string, number>(); ns.forEach(n => n.tags.forEach(t => m.set(t, (m.get(t) ?? 0) + 1))); const cur = tag && m.has(tag) ? tag : undefined
  return <div className="page"><header className="page-head"><h1>Tags</h1></header>{m.size ? <><div className="chips big">{[...m].sort().map(([t, c]) => <button key={t} className={'chip' + (t === cur ? ' on' : '')} aria-pressed={t === cur} onClick={() => useStore.setState({ route: { s: 'tags', tag: t === cur ? undefined : t } })}>{t}<small>{c}</small></button>)}</div><NotebookGrid list={cur ? ns.filter(n => n.tags.includes(cur)) : ns.filter(n => n.tags.length)} /></> : <Empty icon="tags" title="No tags yet"><p>Open a notebook's options to add one.</p></Empty>}</div>
}
