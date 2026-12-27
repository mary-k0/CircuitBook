import { useState } from 'react'
import { flipTaskLine, go, noteTasks, setNote, useStore } from '../lib/store'
import type { Task } from '../lib/types'
import { uid } from '../lib/util'
import { Btn, Check, Empty, Field } from './kit'
import { Icon } from '../theme/icons'
/** Your to-do list, plus the tasks written in notes. Inside a notebook its own tasks come first. */
export function TaskList({ nb, here }: { nb?: string; here?: (page: string) => void }) {
  const { tasks, notebooks } = useStore(), [t, setT] = useState(''), all = noteTasks(notebooks), mine = nb ? all.filter(x => x.nb.id === nb) : [], other = nb ? [] : all, open = tasks.filter(x => !x.done), done = tasks.filter(x => x.done)
  const add = () => { if (!t.trim()) return; useStore.setState(s => ({ tasks: [{ id: uid(), text: t.trim(), done: false, created: Date.now() }, ...s.tasks] })); setT('') }, set = (id: string, d: boolean) => useStore.setState(s => ({ tasks: s.tasks.map(x => x.id === id ? { ...x, done: d } : x) }))
  const row = (x: Task) => <div className="task" key={x.id}><Check label={x.text} on={x.done} set={v => set(x.id, v)} /><button className="mini" aria-label={'Delete ' + x.text} onClick={() => useStore.setState(s => ({ tasks: s.tasks.filter(q => q.id !== x.id) }))}><Icon n="close" size={18} plain /></button></div>
  const noted = (l: typeof all) => l.map(x => <div className="task" key={x.page + x.line}><Check label={x.text} hint={nb ? undefined : x.nb.title} on={x.done} set={() => setNote(x.nb.id, x.page, flipTaskLine(x.nb.notes![x.page], x.line))} /><button className="mini" aria-label="Open its page" onClick={() => here ? here(x.page) : go({ s: 'note', id: x.nb.id, page: x.page })}><Icon n="next" size={20} plain /></button></div>)
  return <div className="tasklist"><div className="row"><Field value={t} set={setT} placeholder="Add a task" onEnter={add} /><Btn kind="primary" icon="plus" onClick={add}>Add</Btn></div>
    {!tasks.length && !mine.length && !other.length && <Empty icon="tasks" title="Nothing to do"><p>Tasks you write in a page's notes show up here too.</p></Empty>}
    {!!mine.length && <><h2>In this notebook</h2>{noted(mine)}{!!open.length && <h2>My tasks</h2>}</>}{open.map(row)}{!!other.length && <><h2>From your notebooks</h2>{noted(other)}</>}{!!done.length && <><h2>Done</h2>{done.map(row)}</>}</div>
}
