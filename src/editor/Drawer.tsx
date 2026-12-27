import { useEffect, useRef, useState } from 'react'
import type { Editor } from './engine'
import { flipTaskLine, go, setNote, toast, useStore, useSettings } from '../lib/store'
import { Busy } from '../ui/Busy'
import { aiName, askPage, followPage, NoKey, readHandwriting, summarise, type Summary } from '../lib/ai'
import { saveFile } from '../lib/native'
import { Btn, IconBtn, Toggle } from '../ui/kit'
import { MapPanel } from '../screens/MindMaps'
import { TaskList } from '../ui/tasks'
import { Markdown } from '../ui/markdown'
import { Icon } from '../theme/icons'
import type { Task } from '../lib/types'
import { uid } from '../lib/util'
export const png64 = (c: HTMLCanvasElement) => c.toDataURL('image/png').split(',')[1]
export function openLinkTarget(name: string) { const [t, p] = name.split('#'), nb = useStore.getState().notebooks.find(n => n.title.toLowerCase() === t.trim().toLowerCase()); if (!nb) return toast(`There's no notebook called “${t.trim()}”`); go({ s: 'note', id: nb.id, page: p ? nb.pages[+p - 1] : undefined }) }
export function Drawer({ ed, tab, setTab, close }: { ed: Editor; tab: string; setTab: (t: string) => void; close: () => void }) {
  const nbs = useStore(s => s.notebooks), nb = nbs.find(n => n.id === ed.nb.id)!, page = ed.pages[ed.cur], note = nb.notes?.[page?.id] ?? '', [edit, setEdit] = useState(!note), [busy, setBusy] = useState(''), [err, setErr] = useState<{ m: string; key: boolean; retry: () => void } | null>(null), [q, setQ] = useState(''), [chat, setChat] = useState<{ q: string; a: string }[]>([]), [flipd, setFlip] = useState<Set<number>>(new Set()), ta = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { setEdit(!(nb.notes?.[page?.id] ?? '')); setErr(null); setFlip(new Set()) }, [page?.id])
  const local = useSettings().aiProvider === 'local'
  const [follow, setFollow] = useState(false), [live, setLive] = useState(''), seen = useRef<unknown>(null), sent = useRef(0), items = page?.items; useEffect(() => { setLive('') }, [page?.id])
  // Follow along: once you've paused, send the page, at most every 20 seconds and only if it changed.
  useEffect(() => {
    if (!follow || tab !== 'ai' || busy || !items?.length || seen.current === items) return
    const t = setTimeout(async () => {
      if (document.hidden) return; const id = page.id; seen.current = items; sent.current = Date.now(); setBusy('Looking at your page…'); setErr(null)
      try { const a = await followPage(png64(await ed.shot(ed.cur, null, 1600, { hideTape: true })), note, live); if (ed.pages[ed.cur]?.id === id) setLive(a) } catch (e) { setFollow(false); setErr({ m: (e as Error).message, key: e instanceof NoKey, retry: () => { seen.current = null; setErr(null); setFollow(true) } }) } finally { setBusy('') }
    }, Math.max(6000, sent.current + 20000 - Date.now())); return () => clearTimeout(t)
  }, [follow, tab, busy, items])
  if (!page) return null
  const save = (t: string) => setNote(nb.id, page.id, t), sum: Summary | null = page.summary ? JSON.parse(page.summary) : null, i = ed.cur, pid = page.id
  const run = async (what: string, f: () => Promise<void>) => { setBusy(what); setErr(null); try { await f() } catch (e) { if ((e as Error).message !== 'Stopped') setErr({ m: (e as Error).message, key: e instanceof NoKey, retry: () => run(what, f) }) } finally { setBusy('') } }
  const pic = async () => png64(await ed.shot(i, null, 1600, { hideTape: true })), append = (t: string) => { const n = useStore.getState().notebooks.find(x => x.id === nb.id)?.notes?.[pid] ?? ''; setNote(nb.id, pid, n ? n.trimEnd() + '\n\n' + t : t) }
  const errBox = err && <div className="err" role="alert"><p>{err.m}</p>{err.key ? <Btn onClick={() => go({ s: 'settings', tab: 'ai' })}>Open Settings</Btn> : <Btn icon="reset" onClick={err.retry}>Try again</Btn>}</div>
  const share = async () => { const c = await ed.shot(i, null, 1800), b = await new Promise<Blob>(r => c.toBlob(x => r(x!), 'image/png')), txt = `Page ${i + 1} of my notebook “${nb.title}”.${note ? '\n\nMy typed notes:\n' + note : ''}`; try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b, 'text/plain': new Blob([txt], { type: 'text/plain' }) })]); toast('Copied. Paste it into Claude.') } catch { if (await saveFile(`${nb.title} page ${i + 1}.png`, b)) toast('Saved as a picture you can add to Claude') } }
  return <aside className="drawer" aria-label="Notes and AI"><header><div className="tabs small" role="tablist">{[['notes', 'Notes', 'note'], ['todo', 'To do', 'tasks'], ['map', 'Map', 'maps'], ['ai', 'AI', 'sparkle']].map(([k, n, ic]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon n={ic} size={20} /><span>{n}</span></button>)}</div><IconBtn icon="close" label="Close" onClick={close} /></header>
    <div className="drawer-body">
      {tab === 'notes' && <><div className="row wrap"><Btn icon="sparkle" kind="primary" disabled={!!busy} onClick={() => run('Reading your handwriting…', async () => { append((await readHandwriting(await pic())).trim()); setEdit(false) })}>Read handwriting</Btn><Btn icon={edit ? 'eye' : 'edit'} onClick={() => setEdit(!edit)}>{edit ? 'Preview' : 'Edit'}</Btn></div>{busy && <Busy text={busy} />}{errBox}
        {edit ? <><textarea ref={ta} className="note" value={note} onChange={e => save(e.target.value)} placeholder="Type notes for this page…" aria-label="Notes for this page" /><div className="row wrap fmt">{[['Heading', '## '], ['List', '- '], ['Task', '- [ ] '], ['Link', '[[']].map(([n, t]) => <Btn key={n} onClick={() => { const el = ta.current!, a = el.selectionStart, nl = t !== '[[' && a > 0 && note[a - 1] !== '\n' ? '\n' : '', ins = nl + t + (t === '[[' ? ']]' : ''); save(note.slice(0, a) + ins + note.slice(a)); requestAnimationFrame(() => { el.focus(); const p = a + nl.length + t.length; el.setSelectionRange(p, p) }) }}>{n}</Btn>)}</div><p className="hint">Link to another notebook with two square brackets, like [[Physics]] or [[Physics#2]] for its second page.</p></> : <Markdown text={note} link={openLinkTarget} flip={l => save(flipTaskLine(note, l))} />}</>}
      {tab === 'todo' && <TaskList nb={nb.id} here={p => { const k = ed.pages.findIndex(q => q.id === p); if (k >= 0) ed.goPage(k) }} />}
      {tab === 'map' && <MapPanel id={nb.id} here={p => { const k = ed.pages.findIndex(q => q.id === p); if (k >= 0) ed.goPage(k) }} />}
      {tab === 'ai' && <><div className="row wrap"><Btn icon="sparkle" kind="primary" disabled={!!busy} onClick={() => run('Summarising this page…', async () => { const s = await summarise(await pic(), note); const at = ed.pages.findIndex(p => p.id === pid); if (at >= 0) ed.patchPage(at, { summary: JSON.stringify(s) }) })}>Summarise page</Btn><Btn icon="copy" onClick={share}>Copy for Claude</Btn></div>{busy && <Busy text={busy} />}{errBox}
        {sum && <div className="sum"><h4>Key points</h4>{sum.takeaways.map((t, k) => <div className="li" key={k}><span>•</span><div>{t}</div></div>)}{!!sum.flashcards.length && <><h4>Flashcards</h4>{sum.flashcards.map((f, k) => <button key={k} className={'flash' + (flipd.has(k) ? ' on' : '')} onClick={() => setFlip(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n })}><b>{f.question}</b><span>{flipd.has(k) ? f.answer : 'Tap for the answer'}</span></button>)}</>}{!!sum.tasks.length && <><h4>To do</h4>{sum.tasks.map((t, k) => <div className="li" key={k}><span>•</span><div>{t}</div></div>)}<Btn icon="tasks" onClick={() => { useStore.setState(s => ({ tasks: [...sum.tasks.map((text): Task => ({ id: uid() + Math.random(), text, done: false, created: Date.now() })), ...s.tasks] })); toast('Added to Tasks') }}>Add to Tasks</Btn></>}</div>}
        <Toggle label="Follow along" hint={local ? 'Comments when you pause writing. This uses more battery.' : `Comments when you pause writing. Each time sends a picture of the page to ${aiName()}, which counts towards your usage.`} on={follow} set={v => { seen.current = null; setFollow(v) }} />{live && <div className="live-tip" role="status"><Markdown text={live} /></div>}
        <div className="chat">{chat.map((c, k) => <div key={k}><p className="me">{c.q}</p><Markdown text={c.a} /></div>)}</div><form className="ask" onSubmit={e => { e.preventDefault(); const t = q.trim(); if (!t || busy) return; run('Thinking…', async () => { const a = await askPage(t, await pic(), note, chat); setChat(c => [...c, { q: t, a }]); setQ('') }) }}><textarea rows={2} value={q} onChange={e => setQ(e.target.value)} placeholder="Ask about this page" aria-label="Ask about this page" onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form!.requestSubmit() } }} /><Btn kind="primary" disabled={!!busy || !q.trim()} onClick={() => {}}>Ask</Btn></form><p className="hint">{local ? 'These run on your tablet. Nothing is sent anywhere.' : <>A picture of the open page is sent to {aiName()} when you use these.</>}</p></>}
    </div></aside>
}
