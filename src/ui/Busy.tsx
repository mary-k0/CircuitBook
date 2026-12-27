import { useEffect, useState } from 'react'
import { onWriting, stopLocal } from '../lib/local'
import { useSettings } from '../lib/store'
import { Btn } from './kit'
/** What the AI is doing. On the tablet, also the answer so far and a way to stop. */
export function Busy({ text, className = 'busy-line' }: { text: string; className?: string }) {
  const local = useSettings().aiProvider === 'local', [w, set] = useState(''); useEffect(() => onWriting(set), [])
  if (!local) return <p className={className} role="status">{text}</p>
  return <div className={className + ' writing'}><span role="status">{text}</span>{w && <p>{w}</p>}<Btn icon="close" onClick={stopLocal}>Stop</Btn></div>
}
