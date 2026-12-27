import { useEffect, useState } from 'react'
import { fit, gb, getModel, localState, MODELS, removeModel, type LocalId, type LocalState } from '../lib/local'
import { native } from '../lib/native'
import { ask, setS, toast, useSettings } from '../lib/store'
import { Btn } from '../ui/kit'
import { Icon } from '../theme/icons'
const FIT = { good: 'Fits your tablet', slow: 'May be slow, or close the app', no: 'Your tablet has too little memory' }
/** Download, choose and delete the models that run on the tablet. */
export function LocalModels() {
  const s = useSettings(), [st, setSt] = useState<Partial<Record<LocalId, LocalState>>>({}), [err, setErr] = useState(''), ids = Object.keys(MODELS) as LocalId[]
  const look = async () => { try { const r = await Promise.all(ids.map(localState)); setSt(Object.fromEntries(ids.map((id, i) => [id, r[i]]))); setErr('') } catch (e) { setErr((e as Error).message) } }
  useEffect(() => { if (!native) return; look(); const t = setInterval(() => { if (!document.hidden) look() }, 1500); return () => clearInterval(t) }, [])
  const any = st['gemma-e2b'], act = async (f: () => Promise<unknown>) => { try { await f() } catch (e) { toast((e as Error).message) } look() }
  // The first model that arrives is the one that gets used.
  useEffect(() => { if (st[s.localModel]?.state === 'ready') return; const r = ids.find(i => st[i]?.state === 'ready'); if (r) setS({ localModel: r }) }, [st])
  return <section><h2>AI on this tablet</h2><p>Free, with no key and no limits. Download a model once over Wi-Fi, and it works offline. Your notes stay on the tablet.</p>
    {!native && <p className="hint">This works in the Android app. In the browser, use Gemini or Claude.</p>}{err && <p className="hint">{err}</p>}{any && !any.possible && <p className="hint">This tablet's processor can't run AI models. Use Gemini or Claude instead.</p>}
    <div className="models">{ids.map(id => { const m = MODELS[id], q = st[id], f = q ? fit(id, q.ram) : null, on = s.localModel === id && q?.state === 'ready', going = q && ['waiting', 'downloading', 'checking'].includes(q.state), pct = Math.min(100, Math.round((q?.done ?? 0) / m.size * 100))
      return <div key={id} className={'model' + (on ? ' on' : '')}><div className="model-top"><Icon n="sparkle" size={26} /><div className="grow"><b>{m.name}</b><small>{m.hint} · {gb(m.size)}</small>{f && q!.possible && <small className={'fit ' + f}>{FIT[f]}</small>}</div>
        {on ? <span className="in-use"><Icon n="check" size={18} plain />In use</span> : q?.state === 'ready' ? <Btn onClick={() => setS({ localModel: id })}>Use this</Btn> : null}
        {q?.state === 'ready' && <Btn icon="trash" onClick={() => ask({ title: `Delete ${m.name}?`, body: `This frees ${gb(m.size)}. You can download it again later.`, ok: 'Delete model', danger: true, run: () => act(() => removeModel(id)) })}>Delete</Btn>}
        {(!q || q.state === 'none' || q.state === 'failed') && <Btn icon="download" kind={f === 'good' ? 'primary' : undefined} disabled={!q?.possible || f === 'no'} onClick={() => act(() => getModel(id))}>Download</Btn>}
        {going && q.state !== 'checking' && <Btn icon="close" onClick={() => act(() => removeModel(id))}>Cancel</Btn>}</div>
        {going && <><div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={'Downloading ' + m.name}><i style={{ width: (q.state === 'checking' ? 100 : pct) + '%' }} /></div><small>{q.state === 'checking' ? 'Checking the file…' : q.state === 'waiting' ? q.why === 'wifi' ? 'Waiting for Wi-Fi' : 'Waiting to start…' : `${gb(q.done ?? 0)} of ${gb(m.size)}. You can leave this page.`}</small></>}
        {q?.state === 'failed' && <small className="fit no">{q.why || 'The download stopped. Try again.'}</small>}</div> })}</div>
    <p className="hint">It writes more slowly than Gemini or Claude and makes more mistakes, most of all with hand-drawn circuits. Check its answers.</p></section>
}
