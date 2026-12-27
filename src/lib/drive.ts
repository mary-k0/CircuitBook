/* Google Drive backup. Uses the drive.file scope, so the app only ever sees files it made itself. */
import { call } from './native'
import { setS } from './store'
const API = 'https://www.googleapis.com/drive/v3', NAME = 'CircuitBook backup.json'
let tok = ''
export async function signIn(interactive = true, stale = '') {
  tok = (await call<{ token: string }>('driveToken', { interactive, stale })).token
  if (interactive) { const a = await fetch(`${API}/about?fields=user(emailAddress)`, { headers: { Authorization: 'Bearer ' + tok } }).then(r => r.json()).catch(() => null); setS({ driveEmail: a?.user?.emailAddress ?? 'Google account' }) }
}
export async function signOut() { await call('driveSignOut', { token: tok }).catch(() => {}); tok = ''; setS({ driveEmail: '', driveAuto: false }) }
async function req(url: string, o: RequestInit = {}, again = true): Promise<Response> {
  if (!tok) await signIn(false); const r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + tok } }); if (r.status === 401 && again) { const old = tok; tok = ''; await signIn(false, old); return req(url, o, false) }
  if (!r.ok && r.status !== 308) { const m = await r.json().catch(() => null); throw new Error(m?.error?.message ?? `Google Drive answered with error ${r.status}`) } return r
}
export interface DriveFile { id: string; modifiedTime: string; size?: string }
export async function findBackup(): Promise<DriveFile | null> { const q = encodeURIComponent(`name='${NAME}' and trashed=false`); return (await (await req(`${API}/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,modifiedTime,size)`)).json()).files?.[0] ?? null }
async function folder(): Promise<string> {
  const q = encodeURIComponent("name='CircuitBook' and mimeType='application/vnd.google-apps.folder' and trashed=false"), f = (await (await req(`${API}/files?q=${q}&fields=files(id)`)).json()).files?.[0]; if (f) return f.id
  return (await (await req(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'CircuitBook', mimeType: 'application/vnd.google-apps.folder' }) })).json()).id
}
export async function upload(b: Blob, existing?: string) {
  const meta = existing ? {} : { name: NAME, parents: [await folder()] }, u = `https://www.googleapis.com/upload/drive/v3/files${existing ? '/' + existing : ''}?uploadType=resumable`
  const r = await req(u, { method: existing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/json' }, body: JSON.stringify(meta) }), loc = r.headers.get('Location'); if (!loc) throw new Error('Google Drive did not accept the upload')
  await req(loc, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: b }); setS({ driveLast: Date.now() })
}
export const download = async (id: string) => (await req(`${API}/files/${id}?alt=media`)).blob()
export const remove = (id: string) => req(`${API}/files/${id}`, { method: 'DELETE' })
