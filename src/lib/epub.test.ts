import { expect, test } from 'vitest'
import { join, layout, unzip, type Block } from './epub'
const bytes = async (st: ReadableStream) => new Uint8Array(await new Response(st).arrayBuffer()), glue = (l: Uint8Array[]) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let w = 0; for (const x of l) { o.set(x, w); w += x.length } return o }
async function zip(files: [string, string, boolean][]): Promise<ArrayBuffer> {
  const parts: Uint8Array[] = [], dir: Uint8Array[] = [], enc = new TextEncoder(); let at = 0
  for (const [n, t, pack] of files) {
    const nm = enc.encode(n), raw = enc.encode(t), d = pack ? await bytes(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))) : raw, h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), how = pack ? 8 : 0
    h.setUint32(0, 0x04034b50, true); h.setUint16(8, how, true); h.setUint32(18, d.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nm.length, true)
    c.setUint32(0, 0x02014b50, true); c.setUint16(10, how, true); c.setUint32(20, d.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, at, true)
    parts.push(new Uint8Array(h.buffer), nm, d); dir.push(new Uint8Array(c.buffer), nm); at += 30 + nm.length + d.length
  }
  const D = glue(dir), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(10, files.length, true); e.setUint32(12, D.length, true); e.setUint32(16, at, true); return glue([...parts, D, new Uint8Array(e.buffer)]).buffer as ArrayBuffer
}
test('packed and stored files both open', async () => { const z = unzip(await zip([['a.txt', 'plain', false], ['b/c.txt', 'packed '.repeat(200), true]])), s = async (n: string) => new TextDecoder().decode(await z.get(n)!.data()); expect(await s('a.txt')).toBe('plain'); expect(await s('b/c.txt')).toBe('packed '.repeat(200)) })
test('other files are turned away', () => { expect(() => unzip(new TextEncoder().encode('not a book at all, just some text').buffer as ArrayBuffer)).toThrow('not an EPUB') })
test('links inside a book resolve and never climb out of it', () => { expect(join('OEBPS/text/ch1.xhtml', '../img/a%20b.png')).toBe('OEBPS/img/a b.png'); expect(join('a/b.html', '../../../../x.png')).toBe('x.png') })
test('text stays inside the margins and no words are lost', () => {
  const words = Array.from({ length: 900 }, (_, i) => 'word' + i), blocks: Block[] = [{ k: 'text', runs: [{ t: words.slice(0, 450).join(' ') + ' ' }, { t: words.slice(450).join(' '), b: true }], size: 15, indent: 0, gap: 9 }, { k: 'text', runs: [{ t: 'x'.repeat(400) }], size: 15, indent: 24, gap: 9 }], S = { w: 560, h: 790, mx: 50, my: 50 }, m = (t: string, s: number) => t.length * s * 0.5
  const p = layout(blocks, S, m, () => null), all = p.flat().map(b => b.t).join(' '); expect(p.length).toBeGreaterThan(1); for (const w of words) expect(all).toContain(w); for (const b of p.flat()) { expect(b.x + m(b.t!, b.s!)).toBeLessThanOrEqual(511); expect(b.y).toBeLessThanOrEqual(740) }
})
