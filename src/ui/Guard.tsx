import { Component, type ReactNode } from 'react'
/** If something breaks, offer a way back instead of a blank screen. Pages are saved as you write. */
export class Guard extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null }
  static getDerivedStateFromError(err: Error) { return { err } }
  render() {
    const e = this.state.err; if (!e) return this.props.children
    return <div className="app empty" role="alert"><h3>Something went wrong</h3><p>Your saved pages are safe on this device.</p><button className="btn primary" onClick={() => location.reload()}>Open the library</button><small>{e.message}</small></div>
  }
}
