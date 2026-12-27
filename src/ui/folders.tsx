import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { suggestFolders } from '../lib/suggest'
import type { Folder } from '../lib/types'
import { FolderIcon } from './art'
import { Icon } from '../theme/icons'
/** Folder choice as chips. The ones that fit the name move to the front by themselves. */
export function FolderSuggest({ title, tags = [], value, set, self }: { title: string; tags?: string[]; value: string | null; set: (id: string | null) => void; self?: string }) {
  const folders = useStore(s => s.folders), nbs = useStore(s => s.notebooks), [all, setAll] = useState(false), fit = useMemo(() => suggestFolders(title, tags, folders, nbs, self), [title, tags, folders, nbs, self]); if (!folders.length) return null
  const rest = folders.filter(f => !fit.includes(f)), cur = rest.find(f => f.id === value), first = cur ? [cur, ...rest.filter(f => f !== cur)] : rest, shown = all ? first : first.slice(0, Math.max(cur ? 1 : 0, 4 - fit.length))
  const chip = (f: Folder, good: boolean) => <button key={f.id} className={'chip fold' + (value === f.id ? ' on' : '')} aria-pressed={value === f.id} onClick={() => set(value === f.id ? null : f.id)}><FolderIcon f={f} />{f.name}{good && <Icon n="sparkle" size={15} plain />}</button>
  return <div className="fold-pick"><h3>{fit.length ? 'Suggested folder' : 'Folder'}</h3><div className="chips">{fit.map(f => chip(f, true))}{shown.map(f => chip(f, false))}{!all && shown.length < first.length && <button className="chip" onClick={() => setAll(true)}>All folders</button>}</div></div>
}
