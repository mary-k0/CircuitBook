import { memo, type ReactNode } from 'react'
/* Illustrated scenery, 1200 x 400. The middle 300 px also works on its own as a notebook cover. */
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const many = (n: number, seed: number, f: (r: () => number, i: number) => ReactNode) => { const r = rnd(seed); return Array.from({ length: n }, (_, i) => f(r, i)) }

const pine = (x: number, base: number, h: number, c: string, k: number | string) =>
  <path key={k} d={`M${x} ${base - h}l${h * 0.16} ${h * 0.34}h${-h * 0.07}l${h * 0.15} ${h * 0.3}h${-h * 0.08}l${h * 0.16} ${h * 0.36}h${-h * 0.64}l${h * 0.16} ${-h * 0.36}h${-h * 0.08}l${h * 0.15} ${-h * 0.3}h${-h * 0.07}Z`} fill={c} />
const mushroom = (x: number, y: number, s: number, c: string, k: number | string) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
  <path d="M-8 0c2-14 1-24 0-34h16c-1 10-2 20 0 34Z" fill="#f3e3c3" /><path d="M-32-30C-30-56-14-68 0-68s30 12 32 38c0 5-64 5-64 0Z" fill={c} />
  <circle cx="-13" cy="-47" r="5" fill="#fff6df" /><circle cx="6" cy="-56" r="4" fill="#fff6df" /><circle cx="17" cy="-40" r="5" fill="#fff6df" /></g>

function Forest() {
  return <><defs><linearGradient id="fo" x2="0" y2="1"><stop stopColor="#f8dfa0" /><stop offset=".55" stopColor="#c7d49a" /><stop offset="1" stopColor="#7da071" /></linearGradient></defs>
    <rect width="1200" height="400" fill="url(#fo)" /><circle cx="640" cy="120" r="56" fill="#fff3c9" />
    {many(20, 5, (r, i) => pine(i * 64 + r() * 30, 300, 130 + r() * 90, '#94b283', i))}
    {many(15, 9, (r, i) => { const x = i * 86 + r() * 36; return Math.abs(x - 610) < 90 ? null : pine(x, 345, 170 + r() * 110, '#5d8758', i) })}
    <path d="M0 330c200-40 380 0 600-14s420-30 600 8v76H0Z" fill="#466f42" />
    <path d="M585 400c-10-40 40-50 20-84h20c26 30-26 50 5 84Z" fill="#d9c08a" />
    <path d="M560 316c4-58 18-90 50-90s46 32 50 90Z" fill="#8a5a35" /><path d="M536 244c10-60 44-86 76-86s64 26 72 86c1 8-148 8-148 0Z" fill="#c8452f" />
    <circle cx="582" cy="206" r="10" fill="#fff6df" /><circle cx="622" cy="184" r="8" fill="#fff6df" /><circle cx="650" cy="222" r="11" fill="#fff6df" />
    <path d="M598 316v-34a13 13 0 0 1 26 0v34Z" fill="#4a2f1c" /><circle cx="640" cy="272" r="9" fill="#ffe08a" stroke="#4a2f1c" strokeWidth="3" />
    <path d="M0 366c180-26 330 4 520-6 60 10 130 8 180-2 170 12 330-18 500 4v38H0Z" fill="#2f5230" />
    {mushroom(498, 372, 0.8, '#dd7a3a', 1)}{mushroom(722, 376, 0.65, '#c8452f', 2)}{mushroom(214, 372, 0.95, '#c8452f', 3)}{mushroom(258, 380, 0.55, '#dd7a3a', 4)}{mushroom(968, 374, 1, '#dd7a3a', 5)}
    {many(34, 31, (r, i) => { const x = r() * 1200, y = 366 + r() * 26; return <path key={i} d={`M${x} ${y}q-12-22-20-24M${x} ${y}q0-26 4-32M${x} ${y}q12-20 22-22`} stroke="#7da453" strokeWidth="3" fill="none" strokeLinecap="round" /> })}
    {many(26, 77, (r, i) => { const x = r() * 1200, y = 150 + r() * 190; return <g key={i}><circle cx={x} cy={y} r="8" fill="#fff0a0" opacity=".35" /><circle cx={x} cy={y} r="3" fill="#fff6c4" /></g> })}</>
}
const cat = (x: number, y: number, s: number, c: string, eye: string, k: number) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
  <path d="M34-6c40 6 44-34 22-40" fill="none" stroke={c} strokeWidth="11" strokeLinecap="round" /><path d="M-34 0c-4-40 10-62 34-62S38-40 34 0Z" fill={c} />
  <path d="M-28-68-24-104-6-90H6L24-104l4 36c0 18-12 26-28 26s-28-8-28-26Z" fill={c} /><circle cx="-11" cy="-72" r="4.500" fill={eye} /><circle cx="11" cy="-72" r="4.500" fill={eye} /><path d="M-4-63h8l-4 5Z" fill="#e79aa0" /></g>
const cup = (x: number, y: number, s: number, c: string, k: number) => <g key={'cup' + k} transform={`translate(${x} ${y}) scale(${s})`}>
  <path d="M-10-58c-8-10 8-14 0-26M8-58c-8-10 8-14 0-26" stroke="#fff8ec" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".8" /><path d="M24-36c22-6 22 28 0 24" fill="none" stroke={c} strokeWidth="7" />
  <path d="M-28-44h56v20c0 16-10 24-28 24s-28-8-28-24Z" fill={c} /><ellipse cy="-44" rx="28" ry="6" fill="#6b3f25" /><ellipse cy="2" rx="40" ry="5" fill="#fff8ec" /></g>
function CatCafe() {
  return <><rect width="1200" height="400" fill="#e9c9a3" />{many(30, 3, (_, i) => <rect key={i} x={i * 42} width="21" height="400" fill="#e4c096" />)}
    {[150, 480, 810].map((x, i) => <g key={i}><rect x={x} y="34" width="240" height="206" rx="120" fill="#7b4a2e" /><path d={`M${x + 12} 240V150a108 104 0 0 1 216 0v90Z`} fill={i === 1 ? '#f8d79a' : '#bfd9d2'} />
      {i === 1 ? <><circle cx={x + 120} cy="118" r="34" fill="#fff0c6" /><path d={`M${x + 12} 240v-44q40-34 80-6 50-46 136 10v40Z`} fill="#a3b58a" /></> : <path d={`M${x + 12} 240v-50q60-50 110-10 50-30 106 6v54Z`} fill="#7fa595" />}
      <path d={`M${x + 120} 46v194M${x + 12} 150h216`} stroke="#7b4a2e" strokeWidth="7" /></g>)}
    {[80, 430, 770, 1110].map((x, i) => <g key={i}><path d={`M${x} 0v64`} stroke="#4b2f20" strokeWidth="4" /><path d={`M${x - 30} 92c0-20 12-30 30-30s30 10 30 30Z`} fill="#b5522b" /><ellipse cx={x} cy="93" rx="13" ry="7" fill="#fff0b8" /></g>)}
    <rect y="238" width="1200" height="16" fill="#8b5534" /><rect y="318" width="1200" height="82" fill="#9c5c36" /><rect y="312" width="1200" height="14" fill="#c98650" />
    {cat(600, 314, 1.15, '#3f3331', '#f6d27a', 1)}{cat(262, 314, 0.95, '#e39a4d', '#365845', 2)}{cat(985, 314, 1, '#f7efe4', '#5b8fb0', 3)}
    {cup(500, 312, 0.8, '#d9774a', 1)}{cup(704, 312, 0.72, '#6f8f7d', 2)}{cup(388, 312, 0.7, '#fff8ec', 3)}{cup(872, 312, 0.8, '#c9566a', 4)}{cup(120, 312, 0.8, '#6f8f7d', 5)}
    {[1090, 1130].map((x, i) => <path key={i} d={`M${x - 26} 312c4-26 40-34 52-6l-10 2c-8-10-26-6-28 4Z`} fill="#dc9a4c" stroke="#a8672a" strokeWidth="2" />)}
    {many(12, 6, (_, i) => <g key={i} transform={`translate(${i * 104 + 44} 362)`} fill="#8a4d2b"><ellipse cy="5" rx="10" ry="8" /><circle cx="-11" cy="-5" r="4" /><circle cx="-4" cy="-10" r="4" /><circle cx="4" cy="-10" r="4" /><circle cx="11" cy="-5" r="4" /></g>)}</>
}
function Space() {
  return <><defs><linearGradient id="sp" x2="1" y2="1"><stop stopColor="#1a1846" /><stop offset=".5" stopColor="#3b2a72" /><stop offset="1" stopColor="#172554" /></linearGradient><radialGradient id="sn"><stop stopColor="#d06bb8" stopOpacity=".5" /><stop offset="1" stopColor="#d06bb8" stopOpacity="0" /></radialGradient></defs>
    <rect width="1200" height="400" fill="url(#sp)" /><ellipse cx="820" cy="150" rx="420" ry="190" fill="url(#sn)" /><ellipse cx="240" cy="260" rx="330" ry="170" fill="url(#sn)" />
    {many(150, 12, (r, i) => <circle key={i} cx={r() * 1200} cy={r() * 340} r={0.7 + r() * 1.9} fill={r() > 0.8 ? '#ffe3a0' : '#fff'} opacity={0.4 + r() * 0.6} />)}
    {many(9, 41, (r, i) => { const x = r() * 1200, y = r() * 200 + 20, s = 7 + r() * 6; return <path key={i} d={`M${x} ${y - s}q0 ${s} ${s} ${s}q${-s} 0 ${-s} ${s}q0 ${-s} ${-s} ${-s}q${s} 0 ${s} ${-s}Z`} fill="#fff" /> })}
    <g><circle cx="960" cy="128" r="66" fill="#f0a35e" /><path d="M898 108q62 24 124 0M895 138q65 26 130 0M912 170q48 14 96 0" stroke="#d17f3f" strokeWidth="9" fill="none" /><path d="M850 156c-20 26 60 22 130-6s120-68 90-80" fill="none" stroke="#dfe5ff" strokeWidth="9" strokeLinecap="round" /></g>
    <circle cx="190" cy="104" r="40" fill="#6ec6c2" /><path d="M156 86q22 14 46-2t36 8M154 118q30-12 50 4t30 0" stroke="#3f9fa3" strokeWidth="8" fill="none" strokeLinecap="round" />
    <path d="M400 70 448 44l50 30 44-12M498 74l16 48" stroke="#9db0ff" strokeWidth="2" fill="none" opacity=".7" />{[[400, 70], [448, 44], [498, 74], [542, 62], [514, 122]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#ffe9a8" />)}
    <g transform="translate(606 210) rotate(24)"><path d="M-14 74Q0 150 14 74Z" fill="#ffc04d" /><path d="M-7 74Q0 116 7 74Z" fill="#fff3c0" /><path d="m-26 30-30 40 6 14 26-20ZM26 30l30 40-6 14-26-20Z" fill="#f0705e" /><path d="M0-100c34 28 44 72 30 172h-60C-44 0-34-72 0-100Z" fill="#f4f5ff" /><path d="M0-100c14 12 24 26 29 42h-58c5-16 15-30 29-42Z" fill="#f0705e" /><circle cy="-18" r="17" fill="#2b3170" /><circle cy="-18" r="12" fill="#7ed0f0" /><rect x="-29" y="42" width="58" height="9" fill="#9db0ff" /></g>
    <path d="M0 356c160-46 330-34 520-14s460-40 680 0v58H0Z" fill="#cfd3ec" /><path d="M0 376c260-30 520 12 760-4s320-6 440 0v28H0Z" fill="#aab0d4" />
    {[[140, 356, 30], [350, 366, 20], [560, 372, 32], [790, 362, 22], [1050, 358, 34]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.32} fill="#8d94bf" />)}</>
}
const fish = (x: number, y: number, s: number, c: string, k: number) => <g key={'fish' + k} transform={`translate(${x} ${y}) scale(${s} ${Math.abs(s)})`}><path d="M-30 0C-14-24 16-22 30-2l22-16v36L30 2C16 22-14 24-30 0Z" fill={c} /><path d="M-6-17c-6 10-6 24 0 34h9c-6-10-6-24 0-35Z" fill="#fff" /><circle cx="-17" cy="-4" r="3.500" fill="#12343c" /></g>
const coral = (x: number, s: number, c: string, k: number) => <g key={'coral' + k} transform={`translate(${x} 392) scale(${s})`} stroke={c} strokeWidth="15" fill="none" strokeLinecap="round"><path d="M0 0v-120M0-34q-40-6-42-60M0-60q38-4 40-54M-42-70q-20-2-22-26M40-88q22-2 22-28M0-96q-18-6-18-34" /></g>
const jelly = (x: number, y: number, s: number, c: string, k: number) => <g key={'jelly' + k} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-26 6q-10 26 2 46t-4 40M-8 8q-10 30 2 52t-2 44M10 8q10 28-2 50t4 42M27 6q10 24-2 44t4 38" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" opacity=".75" /><path d="M-42 6C-42-34-20-50 0-50S42-34 42 6q-10 10-21 0-10 10-21 0-10 10-21 0-10 10-21 0Z" fill={c} /><circle cx="-13" cy="-14" r="4" fill="#3a2a66" /><circle cx="13" cy="-14" r="4" fill="#3a2a66" /><path d="M-6-6q6 6 12 0" stroke="#3a2a66" strokeWidth="2.500" fill="none" strokeLinecap="round" /></g>
function Reef() {
  return <><defs><linearGradient id="re" x2="0" y2="1"><stop stopColor="#a4e6e0" /><stop offset=".5" stopColor="#3ba7b4" /><stop offset="1" stopColor="#125a78" /></linearGradient></defs>
    <rect width="1200" height="400" fill="url(#re)" />{[120, 330, 560, 760, 990].map((x, i) => <path key={i} d={`M${x} 0h70l${90 - i * 20} 400h-190Z`} fill="#fff" opacity=".1" />)}
    <path d="M0 0h1200v14q-50 16-100 0t-100 0-100 0-100 0-100 0-100 0-100 0-100 0-100 0-100 0-100 0-100 0Z" fill="#e4fbf5" opacity=".7" />
    <path d="M0 330c120-60 240-40 360 0s330 24 470-10 260-40 370 10v70H0Z" fill="#1c7389" /><path d="M0 376c200-30 420 6 620-6s400-26 580 2v28H0Z" fill="#f1d9a7" />
    {many(16, 8, (r, i) => { const x = r() * 1200, h = 60 + r() * 90; return Math.abs(x - 600) < 60 ? null : <path key={i} d={`M${x} 392q-22-${h * 0.3} 0-${h * 0.5}t0-${h * 0.5}`} stroke={i % 2 ? '#3f9a6a' : '#2b7d62'} strokeWidth="10" fill="none" strokeLinecap="round" /> })}
    {coral(520, 0.85, '#f2708a', 1)}{coral(700, 1.05, '#f5a742', 2)}{coral(130, 1, '#f2708a', 3)}{coral(1040, 1.15, '#e8638a', 4)}{coral(330, 0.7, '#f5a742', 5)}
    {jelly(610, 150, 1.25, '#c3a6f0', 1)}{jelly(240, 130, 0.8, '#f3b5cf', 2)}{jelly(960, 110, 0.9, '#c3a6f0', 3)}
    {fish(500, 226, 0.9, '#f28a3a', 1)}{fish(708, 234, -0.75, '#ffd35c', 2)}{fish(378, 176, 0.8, '#ffd35c', 3)}{fish(826, 226, -1, '#f28a3a', 4)}{fish(90, 236, -0.8, '#f28a3a', 5)}{fish(1120, 206, 0.8, '#ffd35c', 6)}
    {many(38, 19, (r, i) => <circle key={i} cx={r() * 1200} cy={40 + r() * 300} r={2 + r() * 7} fill="none" stroke="#fff" strokeWidth="2" opacity=".55" />)}</>
}
function Sakura() {
  const puff = (x: number, y: number, r: number, c: string, k: number | string) => <circle key={k} cx={x} cy={y} r={r} fill={c} />
  return <><defs><linearGradient id="sa" x2="0" y2="1"><stop stopColor="#cfe0ee" /><stop offset="1" stopColor="#fde4e4" /></linearGradient></defs>
    <rect width="1200" height="400" fill="url(#sa)" /><circle cx="600" cy="120" r="62" fill="#fff" opacity=".8" />
    <path d="m440 300 130-150q30-26 60 0l130 150Z" fill="#9db3cf" /><path d="m528 198 42-48q30-26 60 0l42 48-24 12-22-18-26 20-26-20-22 18Z" fill="#fff" />
    <path d="M0 300c140-50 260-30 400-10s400 10 800-20v130H0Z" fill="#a9c79c" /><path d="M0 344c260-24 420 14 640 4s360-26 560-4v56H0Z" fill="#8bb283" />
    <path d="M470 400c40-46 90-60 130-94 40 34 90 48 130 94Z" fill="#a9d3dc" />
    <path d="M500 356q100-66 200 0l-8 8q-92-56-184 0Z" fill="#b83232" /><path d="M500 352q100-66 200 0" stroke="#cf4545" strokeWidth="7" fill="none" />{[520, 550, 585, 615, 650, 680].map((x, i) => <path key={i} d={`M${x} ${352 - [10, 24, 32, 32, 24, 10][i]}v-20`} stroke="#cf4545" strokeWidth="5" />)}<path d="M500 334q100-66 200 0" stroke="#cf4545" strokeWidth="5" fill="none" />
    <g fill="#c23b3b"><path d="M828 208q90 16 184 0l-6-18q-86 14-172 0Z" /><rect x="852" y="210" width="15" height="150" /><rect x="973" y="210" width="15" height="150" /><rect x="842" y="238" width="156" height="12" /></g>
    {[[150, 1], [385, 0.72], [1130, 0.95]].map(([x, s], j) => <g key={j} transform={`translate(${x} 372) scale(${s})`}><path d="M-14 0c10-60-4-90-30-130M-4 0c6-70 20-110 50-150M-8-70c10-30 4-70 0-110" stroke="#6b4a3c" strokeWidth="17" fill="none" strokeLinecap="round" />
      {many(26, 14 + j, (r, i) => { const a = r() * 6.28, d = Math.sqrt(r()) * 105; return puff(Math.cos(a) * d * 1.25, -185 + Math.sin(a) * d * 0.75, 24 + r() * 20, ['#f3a9bd', '#f7c4d1', '#ee93ad', '#fbd9e1'][i % 4], i) })}</g>)}
    {many(60, 23, (r, i) => { const x = r() * 1200, y = r() * 390; return <ellipse key={i} cx={x} cy={y} rx="6" ry="3.500" fill="#f090aa" opacity=".85" transform={`rotate(${r() * 180} ${x} ${y})`} /> })}</>
}
function Arcade() {
  const s = 10
  const sprite = (rows: string[], x: number, y: number, c: string, k: number | string, z = s) => <g key={k} fill={c}>{rows.flatMap((r, j) => [...r].map((v, i) => v === '#' ? <rect key={i + '-' + j} x={x + i * z} y={y + j * z} width={z + 0.4} height={z + 0.4} /> : null))}</g>
  const inv = ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'], inv2 = ['...##...', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.', '#.#..#.#'], ship = ['.....#.....', '....###....', '....###....', '.#########.', '###########', '###########']
  return <g shapeRendering="crispEdges"><rect width="1200" height="400" fill="#1b1436" /><rect y="130" width="1200" height="90" fill="#2b1c55" /><rect y="220" width="1200" height="180" fill="#432873" />
    {many(70, 11, (r, i) => <rect key={i} x={Math.floor(r() * 120) * 10} y={Math.floor(r() * 26) * 10} width={r() > 0.7 ? 6 : 4} height={r() > 0.7 ? 6 : 4} fill={['#fff', '#ffd84d', '#5bb8ff'][i % 3]} />)}
    <g fill="#ffb347"><rect x="560" y="60" width="80" height="120" /><rect x="540" y="80" width="120" height="80" /></g><g fill="#ffd84d"><rect x="560" y="70" width="80" height="20" /></g>
    {many(24, 17, (r, i) => { const h = 40 + Math.floor(r() * 12) * 10; return Math.abs(i * 50 - 600) < 60 ? null : <g key={i}><rect x={i * 50} y={340 - h} width="50" height={h} fill={i % 2 ? '#2a1a50' : '#33205f'} />{many(Math.floor(h / 26), i + 3, (q, j) => <g key={j} fill={q() > 0.5 ? '#ffd84d' : '#ff6fae'}><rect x={i * 50 + 10} y={350 - h + j * 24} width="8" height="10" /><rect x={i * 50 + 30} y={350 - h + j * 24} width="8" height="10" /></g>)}</g> })}
    {sprite(inv, 250, 70, '#62e08f', 1)}{sprite(inv2, 440, 110, '#ff6fae', 2, 8)}{sprite(inv2, 690, 110, '#5bb8ff', 3, 8)}{sprite(inv, 840, 60, '#ff6fae', 4)}{sprite(inv2, 1050, 130, '#62e08f', 5, 8)}{sprite(inv2, 90, 150, '#5bb8ff', 6, 8)}
    {sprite(ship, 545, 274, '#f3eefc', 7)}<rect x="595" y="212" width="10" height="34" fill="#62e08f" />
    <rect y="340" width="1200" height="60" fill="#62e08f" /><rect y="350" width="1200" height="50" fill="#3a9a63" />{many(60, 21, (r, i) => <rect key={i} x={i * 20} y={350 + Math.floor(r() * 4) * 10} width="10" height="10" fill="#2d7d50" />)}</g>
}
function Apothecary() {
  const cols = ['#6fae86', '#b48ae0', '#dfae55', '#c9586a', '#6aa5c9']
  const jar = (x: number, y: number, w: number, h: number, c: string, round: boolean, k: string) => <g key={k}><rect x={x + w * 0.28} y={y - h - 9} width={w * 0.44} height="11" rx="2" fill="#a2703d" />
    <rect x={x} y={y - h} width={w} height={h} rx={round ? w * 0.48 : 6} fill="#dfe9e6" opacity=".35" /><path d={`M${x + 3} ${y - h * 0.55}q${w / 4}-6 ${w / 2 - 3} 0t${w / 2 - 3} 0V${y - 8}q0 5-6 5h${-(w - 18)}q-6 0-6-5Z`} fill={c} /><rect x={x + w * 0.25} y={y - h * 0.42} width={w * 0.5} height={h * 0.2} fill="#f5e6c4" /></g>
  const shelf = (x0: number, x1: number, y: number, seed: number) => { const r = rnd(seed), out: ReactNode[] = []; let x = x0 + 8, i = 0; while (x < x1 - 40) { const w = 28 + r() * 20; out.push(jar(x, y, w, 40 + r() * 28, cols[Math.floor(r() * 5)], r() > 0.55, y + '-' + i++)); x += w + 9 } return <g key={y + '' + x0}>{out}<rect x={x0} y={y} width={x1 - x0} height="11" fill="#7a5233" /><rect x={x0} y={y + 11} width={x1 - x0} height="4" fill="#4f331f" /></g> }
  return <><rect width="1200" height="400" fill="#352a48" />{many(30, 2, (_, i) => <path key={i} d={`M${i * 42} 0v400`} stroke="#2d233f" strokeWidth="3" />)}
    <path d="M486 330V160a114 130 0 0 1 228 0v170Z" fill="#6d4a2e" /><path d="M500 316V162a100 116 0 0 1 200 0v154Z" fill="#232c5a" />
    {many(26, 13, (r, i) => <circle key={i} cx={512 + r() * 176} cy={70 + r() * 170} r={0.8 + r() * 1.6} fill="#fff4d2" />)}
    <path d="M622 92a50 50 0 1 0 34 82 44 44 0 0 1-34-82Z" fill="#f8e3ae" /><path d="M500 316v-46q50-36 100-8t100-10v64Z" fill="#161c40" /><path d="M600 46v270M500 190h200" stroke="#6d4a2e" strokeWidth="6" />
    {shelf(40, 440, 120, 4)}{shelf(40, 440, 220, 15)}{shelf(760, 1160, 120, 27)}{shelf(760, 1160, 220, 36)}
    {many(9, 3, (_, i) => { const x = i * 145 + 20; return x > 470 && x < 730 ? null : <g key={i}><path d={`M${x} 0v26`} stroke="#a2703d" strokeWidth="3" />{[-14, -5, 5, 14].map((d, j) => <path key={j} d={`M${x} 26q${d} 10 ${d * 1.3} 34`} stroke={i % 2 ? '#7c9a62' : '#9a86c4'} strokeWidth="6" fill="none" strokeLinecap="round" />)}</g> })}
    <rect y="318" width="1200" height="82" fill="#5b3b25" /><rect y="312" width="1200" height="12" fill="#8a5f3b" />
    <g transform="translate(560 312)"><path d="M-46-44c-14 24-4 44 16 44h60c20 0 30-20 16-44Z" fill="#1e1a26" /><rect x="-54" y="-52" width="108" height="12" rx="6" fill="#322b3e" /><ellipse cy="-52" rx="44" ry="7" fill="#7be0a0" /><circle cx="-16" cy="-68" r="7" fill="#7be0a0" opacity=".8" /><circle cx="10" cy="-82" r="10" fill="#7be0a0" opacity=".6" /><circle cx="-4" cy="-104" r="5" fill="#7be0a0" opacity=".5" /></g>
    {[[662, 44], [690, 64], [130, 60], [1060, 54], [1090, 36], [880, 48]].map(([x, h], i) => <g key={i}><circle cx={x} cy={300 - h} r="26" fill="#ffc861" opacity=".22" /><rect x={x - 9} y={312 - h} width="18" height={h} fill="#efe3cc" /><path d={`M${x} ${288 - h}q9 12 0 20-9-8 0-20Z`} fill="#ffc861" /></g>)}
    <g transform="translate(300 312)"><rect x="-60" y="-16" width="120" height="16" rx="3" fill="#7a4a8c" /><rect x="-50" y="-31" width="104" height="15" rx="3" fill="#3f7060" /><rect x="-56" y="-45" width="96" height="14" rx="3" fill="#a5483f" /></g></>
}
/* ---- five more places ---- */
function Aurora() {
  const tent = (x: number, s: number, c: string, d: string) => <g transform={`translate(${x} 338) scale(${s})`}><path d="M0-92 78 0H-78Z" fill={c} /><path d="M0-92 78 0H34Z" fill={d} /><path d="M-6-66 18 0H-34Z" fill="#ffe2a0" /><path d="M0-92v-12" stroke="#e9f6f5" strokeWidth="4" /></g>
  return <><defs><linearGradient id="au" x2="0" y2="1"><stop stopColor="#0b1a33" /><stop offset="1" stopColor="#1f5063" /></linearGradient><linearGradient id="ag" x2="0" y2="1"><stop stopColor="#7fe3c0" stopOpacity="0" /><stop offset=".6" stopColor="#7fe3c0" stopOpacity=".75" /><stop offset="1" stopColor="#b48cf0" stopOpacity="0" /></linearGradient></defs>
    <rect width="1200" height="400" fill="url(#au)" />{many(80, 12, (r, i) => <circle key={i} cx={r() * 1200} cy={r() * 230} r={0.8 + r() * 1.6} fill="#fff" opacity={0.4 + r() * 0.6} />)}
    <path d="M0 90C180 10 300 150 470 80S760 10 900 90s200 40 300-20v120c-120 60-200 20-310 10s-240-80-420 0S160 260 0 210Z" fill="url(#ag)" /><path d="M0 20c120 60 190 60 300 20 160-50 260 60 420 20s260 20 480-10v80c-200 50-320 0-470 20S460 110 300 140C180 175 90 150 0 100Z" fill="url(#ag)" opacity=".7" />
    <path d="M0 300 150 180l70 60 120-120 130 130 90-70 110 90 140-150 130 120 100-80 160 140v100H0Z" fill="#2a5468" /><path d="m340 120-46 46 26-6 18 14 20-16 28 10ZM810 120l-44 47 24-6 20 14 22-16 28 6Z" fill="#e6f5f4" />
    {many(24, 44, (r, i) => { const x = i * 52 + r() * 24; return Math.abs(x - 600) < 130 ? null : pine(x, 350, 80 + r() * 80, '#12313c', i) })}<path d="M0 334c260-20 420 14 620 4s380-14 580 2v60H0Z" fill="#dcecef" /><path d="M0 368c300-20 700 20 1200-6v38H0Z" fill="#b9d6de" />
    {tent(552, 1, '#e0705a', '#b84f45')}{tent(690, 0.72, '#f0b04f', '#c98530')}
    <g transform="translate(628 366)"><path d="M-22 0 22-8M-22-8 22 0" stroke="#6b4630" strokeWidth="8" strokeLinecap="round" /><path d="M0-50c20 18 18 44 0 44s-20-22-8-32c0 8 6 10 8 6s-4-12 0-18Z" fill="#ffb347" /><path d="M1-28c8 8 7 20-1 20s-9-10-3-14c1 4 4 2 4-6Z" fill="#fff0b0" /></g></>
}
function Desert() {
  const cactus = (x: number, y: number, s: number, k: number) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`} stroke="#2f7a5c" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M0 0v-140" strokeWidth="34" /><path d="M0-52h-42v-40M0-36h42v-54" strokeWidth="21" /><path d="M-6-8v-126M6-8v-126" stroke="#5aa07d" strokeWidth="3" /><g stroke="none" fill="#e8518a"><circle cx="0" cy="-160" r="9" /><circle cx="-9" cy="-155" r="7" /><circle cx="9" cy="-155" r="7" /><circle cx="-42" cy="-104" r="7" /></g></g>
  return <><defs><linearGradient id="de" x2="0" y2="1"><stop stopColor="#f58f70" /><stop offset=".55" stopColor="#fbc583" /><stop offset="1" stopColor="#fde7b5" /></linearGradient></defs><rect width="1200" height="400" fill="url(#de)" /><circle cx="640" cy="168" r="74" fill="#fff1c4" /><circle cx="640" cy="168" r="104" fill="#fff1c4" opacity=".3" />
    <path d="M0 290V190h90l20-34h120l26 40h60l14 94ZM840 290l16-120h110l14 28h90l20-40h110v132Z" fill="#d9775a" /><path d="M0 232h316l8 58H0ZM850 214h350v76H840Z" fill="#c4624b" /><path d="M0 300c180-50 330-10 520-26s400-40 680 4v122H0Z" fill="#eda765" /><path d="M0 344c240-50 420 20 660-6s380-10 540-24v86H0Z" fill="#dd8a4d" />
    {cactus(560, 356, 1.05, 1)}{cactus(170, 340, 0.85, 2)}{cactus(1010, 342, 0.95, 3)}{cactus(370, 330, 0.5, 4)}{cactus(840, 326, 0.48, 5)}
    {[[690, 372, 1], [470, 376, 0.7], [270, 372, 0.9], [910, 378, 0.8], [1120, 372, 0.8]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill={i % 2 ? '#4f8f73' : '#3b7f63'}>{[-64, -32, 0, 32, 64].map(a => <path key={a} d="M0 0C-12-18-9-40 0-52 9-40 12-18 0 0Z" transform={`rotate(${a})`} />)}</g>)}
    <path d="M330 90c12-14 26-12 32 0 6-12 20-14 32 0M420 124c9-10 19-9 24 0 5-9 15-10 24 0M900 80c10-12 22-10 27 0 5-10 17-12 27 0" stroke="#8a3e35" strokeWidth="4" fill="none" strokeLinecap="round" /></>
}
function Lemon() {
  const lemon = (x: number, y: number, a: number, s: number, k: number | string) => <g key={k} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M0-34c4 0 5 5 8 7 24 10 24 44 0 54-3 2-4 7-8 7s-5-5-8-7c-24-10-24-44 0-54 3-2 4-7 8-7Z" fill="#f8cf35" /><path d="M-12-12c-7 8-7 20-1 28" stroke="#fff0a0" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
  const leaf = (x: number, y: number, a: number, s: number, k: number | string, c = '#4c8a3f') => <g key={k} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M0 0C16-24 16-52 0-76-16-52-16-24 0 0Z" fill={c} /><path d="M0-6v-58" stroke="#a6cc7e" strokeWidth="2.500" /></g>
  return <><defs><linearGradient id="le" x2="0" y2="1"><stop stopColor="#8fd0ec" /><stop offset="1" stopColor="#e2f4ee" /></linearGradient></defs><rect width="1200" height="400" fill="url(#le)" /><path d="M0 230h1200v90H0Z" fill="#2f86bd" />{many(26, 8, (r, i) => { const x = r() * 1180, y = 242 + r() * 60; return <path key={i} d={`M${x} ${y}h${18 + r() * 34}`} stroke="#9fd4ea" strokeWidth="3" strokeLinecap="round" /> })}
    <path d="M760 232c60-90 120-120 200-130 90-6 160 40 240 60v70Z" fill="#7da862" />{[[900, 150, '#f3a07c'], [950, 128, '#fff4dc'], [1004, 146, '#f6c667'], [1058, 132, '#e98a8a'], [1112, 160, '#fff4dc'], [850, 184, '#fff4dc'], [980, 184, '#e98a8a'], [1080, 192, '#f6c667']].map(([x, y, c], i) => <g key={i}><path d={`M${x} ${y}h42v44h-42Z`} fill={c as string} /><path d={`M${Number(x) - 4} ${y}h50l-8-14h-34Z`} fill="#bf5b3d" /><path d={`M${Number(x) + 9} ${Number(y) + 12}h8v12h-8ZM${Number(x) + 25} ${Number(y) + 12}h8v12h-8Z`} fill="#3f6f94" /></g>)}
    <g transform="translate(330 262)"><path d="M-50 0H54L36 24H-34Z" fill="#fff" /><path d="M0-6v-92l54 84ZM-6-10v-72l-38 72Z" fill="#fffaf0" /><path d="M0 0v-102" stroke="#6b4630" strokeWidth="4" /></g>
    <path d="M0 320h1200v80H0Z" fill="#fff8e6" />{many(30, 4, (_, i) => <g key={i} transform={`translate(${i * 40} 320)`}><rect width="40" height="40" fill={i % 2 ? '#fff' : '#d5e8f5'} /><path d="M20 4 36 20 20 36 4 20Z" fill="none" stroke="#1f5fa3" strokeWidth="3" /><circle cx="20" cy="20" r="5" fill="#f8cf35" /></g>)}<rect y="360" width="1200" height="40" fill="#e4d5a8" />
    <path d="M0 26C200 6 380 40 600 24S1000 4 1200 30" stroke="#6f5a36" strokeWidth="9" fill="none" />{many(30, 19, (r, i) => leaf(i * 41 + r() * 14, 28 + r() * 8, 130 + r() * 100, 0.7 + r() * 0.35, i, r() > 0.5 ? '#4c8a3f' : '#6aa552'))}{[[60, 86], [196, 74], [452, 72], [532, 104], [616, 84], [690, 112], [790, 66], [1150, 84]].map(([x, y], i) => lemon(x, y, (i % 3 - 1) * 14, 0.95 + (i % 2) * 0.2, i))}
    <g transform="translate(600 330)"><path d="M-74-30C-66 14 66 14 74-30Z" fill="#1f5fa3" /><path d="M-62-10q62 22 124 0" stroke="#fff" strokeWidth="5" fill="none" />{lemon(-34, -40, 70, 0.8, 'a')}{lemon(30, -42, -60, 0.8, 'b')}{lemon(-2, -58, 10, 0.85, 'c')}{leaf(8, -78, 40, 0.5, 'd')}</g></>
}
function Castle() {
  const tower = (x: number, w: number, y: number, c: string, k: number) => <g key={k}><rect x={x - w / 2} y={y} width={w} height={330 - y} fill="#e9dfd0" /><rect x={x + w / 6} y={y} width={w / 3} height={330 - y} fill="#d6c8b8" /><path d={`M${x - w / 2 - 9} ${y + 2}L${x} ${y - w * 1.35}l${w / 2 + 9} ${w * 1.35 + 2}Z`} fill={c} /><path d={`M${x} ${y - w * 1.35}v-34`} stroke="#5b4a55" strokeWidth="4" /><path d={`M${x} ${y - w * 1.35 - 34}l30 9-30 10Z`} fill="#f2b632" /><path d={`M${x - 7} ${y + 46}v-14a7 7 0 0 1 14 0v14Z`} fill="#4a5a84" /></g>
  const cloud = (x: number, y: number, s: number) => <path d="M-60 20c-26 0-26-32 0-32 4-26 40-30 50-8 14-14 44-6 42 14 26-2 30 26 6 26Z" transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity=".9" />
  return <><defs><linearGradient id="ca" x2="0" y2="1"><stop stopColor="#8fbce8" /><stop offset="1" stopColor="#fbe4d6" /></linearGradient></defs><rect width="1200" height="400" fill="url(#ca)" />{cloud(180, 90, 1.2)}{cloud(400, 60, 0.7)}{cloud(860, 74, 1)}{cloud(1080, 120, 1.2)}
    <path d="M0 320c140-90 260-90 400-30s480-90 800 10v100H0Z" fill="#a9c78e" />{tower(470, 46, 214, '#ad3343', 1)}{tower(730, 46, 214, '#ad3343', 2)}{tower(540, 54, 164, '#3f5c9a', 3)}{tower(662, 54, 164, '#3f5c9a', 4)}{tower(601, 66, 122, '#ad3343', 5)}
    <path d="M446 330v-84h14v-12h16v12h18v-12h16v12h18v-12h16v12h114v-12h16v12h18v-12h16v12h18v-12h16v12h12v84Z" fill="#f4ecdf" /><path d="M572 330v-40a29 29 0 0 1 58 0v40Z" fill="#6b4630" /><path d="M586 330v-52M601 330v-66M616 330v-52M572 304h58" stroke="#3f2a1e" strokeWidth="3" />
    <path d="M0 356c200-60 400-20 560-28h84c200 10 380-20 556 20v52H0Z" fill="#7fab69" /><path d="M574 328h54c10 24 60 34 90 72H470c30-40 94-46 104-72Z" fill="#ecd6a6" />
    {many(22, 61, (r, i) => { const x = i * 56 + r() * 24; return Math.abs(x - 600) < 180 ? null : <g key={i}><path d={`M${x} 366v-24`} stroke="#6b4630" strokeWidth="7" /><circle cx={x} cy={324} r={20 + r() * 10} fill={['#5f9450', '#89b765', '#e59a9a'][i % 3]} /></g> })}
    <g transform="translate(300 150)"><path d="M-10 6C-50-46-86-36-96-6c22-8 32 6 40 18 10-12 24-10 32 2Z" fill="#4c9a83" /><path d="M-96 30c40 14 60-28 96-28 30 0 40 16 60 6 10 14-6 28-26 24-20 24-70 26-130 10Z" fill="#5fb096" /><circle cx="44" cy="10" r="3" fill="#24304a" /><path d="M34-2l-6-14 14 10Z" fill="#f2b632" /></g>{many(30, 23, (r, i) => <circle key={i} cx={r() * 1200} cy={376 + r() * 20} r="3.500" fill={['#fff', '#f2b632', '#e8788a'][i % 3]} />)}</>
}
function Rainy() {
  const brolly = (x: number, y: number, s: number, c: string, d: string, coat: string, k: number) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-16 0v-32h12V0ZM4 0v-32h12V0Z" fill="#18212b" /><path d="M-24-26c-2-46 6-62 24-62s26 16 24 62Z" fill={coat} /><path d="M10-66V-150" stroke="#18212b" strokeWidth="5" /><path d="M-62-118C-56-164-20-178 10-178s66 14 72 60c-12-10-24-10-36 0-12-10-24-10-36 0-12-10-24-10-36 0-12-10-24-10-36 0Z" fill={c} /><path d="M10-178c-26 14-36 34-36 60 12-10 24-10 36 0Z" fill={d} /></g>
  return <><defs><linearGradient id="ra" x2="0" y2="1"><stop stopColor="#2b3b50" /><stop offset="1" stopColor="#5b6f80" /></linearGradient><radialGradient id="rl"><stop stopColor="#ffd58a" stopOpacity=".7" /><stop offset="1" stopColor="#ffd58a" stopOpacity="0" /></radialGradient></defs><rect width="1200" height="400" fill="url(#ra)" />
    {many(17, 21, (r, i) => { const h = 110 + r() * 120, x = i * 74 - 10; return <rect key={i} x={x} y={320 - h} width="66" height={h} fill="#3b4d60" /> })}
    {many(11, 7, (r, i) => { const h = 150 + r() * 110, x = i * 112 - 20, c = ['#24313f', '#2d3c4b', '#2a3543'][i % 3]; return <g key={i}><rect x={x} y={326 - h} width="100" height={h} fill={c} />{i % 3 === 1 && <path d={`M${x - 5} ${326 - h}h110l-22-28h-66Z`} fill="#7a3f3a" />}{Array.from({ length: Math.floor(h / 36) * 3 }, (_, k) => r() > 0.42 ? <rect key={k} x={x + 13 + (k % 3) * 28} y={326 - h + 14 + Math.floor(k / 3) * 34} width="17" height="21" rx="2" fill={r() > 0.3 ? '#ffcf7c' : '#8fb0c4'} /> : null)}</g> })}
    <rect y="322" width="1200" height="78" fill="#1b2530" />{many(20, 40, (r, i) => <rect key={i} x={r() * 1180} y={332 + r() * 54} width={24 + r() * 70} height="5" rx="2.500" fill={r() > 0.5 ? '#ffb95e' : '#5f88a3'} opacity=".5" />)}
    {[150, 440, 780, 1080].map((x, i) => <g key={i}><circle cx={x} cy="150" r="80" fill="url(#rl)" /><path d={`M${x} 330V160`} stroke="#141c25" strokeWidth="8" /><path d={`M${x - 16} 166l6-30h20l6 30Z`} fill="#ffe2a6" stroke="#141c25" strokeWidth="4" /></g>)}
    {brolly(598, 366, 1.1, '#d8504f', '#b23a40', '#e8b04a', 1)}{brolly(280, 358, 0.8, '#4d9aa3', '#357a85', '#46566a', 2)}{brolly(920, 360, 0.85, '#efb64c', '#cc9231', '#7a4a68', 3)}
    {many(120, 33, (r, i) => { const x = r() * 1240, y = r() * 380; return <path key={i} d={`M${x} ${y}l-6 ${16 + r() * 12}`} stroke="#cfe2ee" strokeWidth="2" strokeLinecap="round" opacity=".5" /> })}</>
}
const SCENES: Record<string, [string, () => ReactNode]> = {
  forest: ['Mushroom house', Forest], catcafe: ['Cat café window', CatCafe], space: ['Lift-off', Space], reef: ['Jellyfish reef', Reef], sakura: ['Bridge in spring', Sakura], arcade: ['Pixel invaders', Arcade], apothecary: ['Moonlit window', Apothecary],
  aurora: ['Northern lights', Aurora], desert: ['Blooming cactus', Desert], lemon: ['Lemons by the sea', Lemon], castle: ['Fairy-tale castle', Castle], rainy: ['Red umbrella', Rainy],
}
export const SCENE_IDS = Object.keys(SCENES)
export const sceneName = (id: string) => SCENES[id]?.[0] ?? ''
export const Scene = memo(function Scene({ id, className }: { id: string; className?: string }) {
  const C = SCENES[id]?.[1]
  return C ? <svg className={className} viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden><C /></svg> : null
})
