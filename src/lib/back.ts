import { useEffect, useRef } from 'react'
/* What the tablet's Back button closes first: the newest open menu, sheet or full-page view. */
const open: { f: () => void }[] = []
export function useBack(on: boolean, close: () => void) {
  const r = useRef(close); r.current = close
  useEffect(() => { if (!on) return; const e = { f: () => r.current() }; open.push(e); return () => { open.splice(open.indexOf(e), 1) } }, [on])
}
export const closeTop = () => { const e = open.at(-1); e?.f(); return !!e }
