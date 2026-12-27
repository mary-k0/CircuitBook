import { Guard } from './ui/Guard'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { App } from './App'
import { loadAll, useStore } from './lib/store'
import { tidyBlobs } from './lib/db'
loadAll().then(() => setTimeout(() => tidyBlobs(() => { const s = useStore.getState(); return [...[...s.notebooks, ...s.sims].flatMap(n => n.cover?.blob ?? []), ...(s.draft.cover?.blob ? [s.draft.cover.blob] : []), ...s.clips.flatMap(c => c.items.flatMap(i => i.t === 'image' ? i.blob : []))] }).catch(() => {}), 4000)).catch(() => useStore.setState({ ready: true, toast: 'Storage could not be opened. Changes may not be saved.' }))
navigator.storage?.persist?.().catch(() => {})
if (import.meta.env.DEV) (window as any).store = useStore
createRoot(document.getElementById('root')!).render(<Guard><App /></Guard>)
