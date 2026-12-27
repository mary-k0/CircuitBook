import type { ReactNode } from 'react'
import { Check } from './kit'
/** Small Markdown reader. Builds React elements, so text from notes or AI can never run as HTML. */
function inline(t: string, link?: (n: string) => void): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]]+\]\]|(?<![\w*])\*[^*\s][^*]*\*)/g).map((s, i) => s.startsWith('**') && s.length > 4 ? <b key={i}>{s.slice(2, -2)}</b> : s.startsWith('`') && s.length > 2 ? <code key={i}>{s.slice(1, -1)}</code> : s.startsWith('[[') ? <button key={i} className="wikilink" onClick={() => link?.(s.slice(2, -2))}>{s.slice(2, -2)}</button> : /^\*[^*]+\*$/.test(s) ? <i key={i}>{s.slice(1, -1)}</i> : s)
}
export function Markdown({ text, link, flip }: { text: string; link?: (n: string) => void; flip?: (line: number) => void }) {
  const out: ReactNode[] = [], ls = text.split('\n'); let code: string[] | null = null
  ls.forEach((l, i) => {
    if (/^```/.test(l)) { if (code) { out.push(<pre key={i}>{code.join('\n')}</pre>); code = null } else code = []; return } if (code) { code.push(l); return }
    let m: RegExpMatchArray | null
    if ((m = l.match(/^\s*[-*] \[( |x|X)\] (.*)/))) { const on = m[1] !== ' '; out.push(flip ? <Check key={i} label={m[2]} on={on} set={() => flip(i)} /> : <p key={i}>{on ? 'Done: ' : 'To do: '}{m[2]}</p>) }
    else if ((m = l.match(/^(#{1,4}) (.*)/))) { const H = (['h3', 'h4', 'h5', 'h5'] as const)[m[1].length - 1]; out.push(<H key={i}>{inline(m[2], link)}</H>) }
    else if ((m = l.match(/^\s*(?:[-*•]|(\d+)[.)]) (.*)/))) out.push(<div key={i} className="li"><span>{m[1] ? m[1] + '.' : '•'}</span><div>{inline(m[2], link)}</div></div>)
    else if ((m = l.match(/^> (.*)/))) out.push(<blockquote key={i}>{inline(m[1], link)}</blockquote>)
    else if (l.trim()) out.push(<p key={i}>{inline(l, link)}</p>)
  }); if (code) out.push(<pre key="c">{(code as string[]).join('\n')}</pre>); return <div className="md">{out}</div>
}
