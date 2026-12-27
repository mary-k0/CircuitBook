import { useEffect, useRef, useState } from 'react'
import { go, newDraft, quickNote, toast, useStore } from '../lib/store'
import { importFile, IMPORTS } from '../lib/importer'
import { pickFile } from '../lib/util'
import { useBack } from '../lib/back'
import { Icon } from '../theme/icons'
export interface PlusItem { icon: string; name: string; hint: string; run: () => void }
/** The round plus in the corner. It opens upwards, and the first item sits right next to it. */
export function Plus({ items, label }: { items: PlusItem[]; label: string }) {
  const [open, setOpen] = useState(false), first = useRef<HTMLButtonElement>(null); useBack(open, () => setOpen(false)); useEffect(() => { if (open) first.current?.focus({ preventScroll: true }) }, [open])
  return <>{open && <div className="plus-scrim" onClick={() => setOpen(false)} />}<div className={'plus' + (open ? ' open' : '')} onKeyDown={e => e.key === 'Escape' && setOpen(false)}>{open && <div className="plus-menu" role="menu">{items.map((i, k) => <button key={i.name} ref={k ? undefined : first} role="menuitem" style={{ animationDelay: k * 35 + 'ms' }} onClick={() => { setOpen(false); i.run() }}><span className="tg-text">{i.name}<small>{i.hint}</small></span><span className="plus-ico"><Icon n={i.icon} size={26} /></span></button>)}</div>}
    <button className="plus-btn" aria-label={open ? 'Close' : label} aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="plus" size={30} plain /></button></div></>
}
export function PlusMenu({ folder }: { folder: string | null }) {
  const [busy, setBusy] = useState('')
  const upload = async () => { const f = await pickFile(IMPORTS); if (!f) return; setBusy(`Opening ${f.name}…`); try { const id = await importFile(f, folder); go({ s: 'note', id }) } catch (e) { const x = e as Error; toast(x.name === 'PasswordException' ? 'This PDF is locked with a password' : x.name === 'InvalidPDFException' ? 'That PDF could not be opened' : x.message) } finally { setBusy('') } }
  return <><Plus label="Create or upload" items={[{ icon: 'note', name: 'Quick note', hint: 'Starts right away', run: () => quickNote(folder) }, { icon: 'book', name: 'Notebook', hint: 'Choose a cover and paper', run: () => { useStore.setState({ draft: newDraft(folder) }); go({ s: 'new' }) } }, { icon: 'upload', name: 'Upload', hint: 'PDF or EPUB', run: upload }]} />{busy && <div className="busy-card plus-busy" role="status">{busy}</div>}</>
}
