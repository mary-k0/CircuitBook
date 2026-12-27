import type { ReactNode } from 'react'
/* Hand-drawn sidebar icons, one set per illustrated theme. 32 x 32. */
type Set = Record<string, ReactNode>
const line = (d: string, c: string, w = 2) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />

const forest: Set = {
  library: <><path d="M4 15C4 7 10 3 16 3s12 4 12 12c0 1.500-1 2-2 2H6c-1 0-2-.5-2-2Z" fill="#c8452f" /><circle cx="11" cy="10" r="2.300" fill="#fff4dc" /><circle cx="19" cy="7.500" r="1.700" fill="#fff4dc" /><circle cx="22" cy="13" r="2" fill="#fff4dc" /><path d="M11 17h10l1.500 10c.2 1.500-.8 2-2 2h-9c-1.200 0-2.200-.5-2-2Z" fill="#f1dfbd" /><path d="M14 29v-5a2 2 0 0 1 4 0v5Z" fill="#7a4a28" /></>,
  favorites: <><path d="M16 28C6 21 3 16 4 11c1-5 8-6 12-1 4-5 11-4 12 1 1 5-2 10-12 17Z" fill="#4e8a45" />{line('M16 27V12M16 17l-5-4M16 21l6-5', '#cfe5b0', 1.6)}</>,
  tags: <><path d="M5 5c9-3 19 1 22 9 2 6-2 12-9 13C9 28 3 18 5 5Z" fill="#7da453" />{line('M6 6c6 5 11 11 15 20M12 12l1-6M16 17l7-3M13 13l-6 3', '#35592c', 1.6)}</>,
  tasks: <><path d="M9 13h14l-1 9c-.4 4-3 7-6 7s-5.600-3-6-7Z" fill="#c78a4b" /><path d="M7 13c0-5 4-7 9-7s9 2 9 7Z" fill="#7a4a28" />{line('M16 6V3', '#7a4a28', 2.4)}{line('M12.500 20l2.500 2.500 4.500-5', '#fff4dc', 2.2)}</>,
  maps: <><path d="M14 30c1-6 0-10 0-14h4c0 4-1 8 1 14Z" fill="#7a4a28" />{line('M15 19 8 14M17 18l7-4', '#7a4a28', 2)}<circle cx="8" cy="11" r="5" fill="#4e8a45" /><circle cx="24" cy="11" r="5" fill="#7da453" /><circle cx="16" cy="7" r="5.500" fill="#386b39" /><circle cx="16" cy="6" r="1.500" fill="#ffe08a" /></>,
  simulator: <><ellipse cx="9" cy="13" rx="8" ry="4.500" fill="#dcebc4" transform="rotate(28 9 13)" /><ellipse cx="23" cy="13" rx="8" ry="4.500" fill="#dcebc4" transform="rotate(-28 23 13)" /><circle cx="16" cy="7.500" r="4" fill="#5a4a2c" />{line('M14 4l-3-2M18 4l3-2', '#5a4a2c', 1.6)}<ellipse cx="16" cy="19" rx="6" ry="9.500" fill="#f2b632" /><path d="M10.500 15.500a6 9.500 0 0 1 11 0Z" fill="#5a4a2c" /><path d="m17 17-4 5h3l-1 4 4-6h-3Z" fill="#7a4a28" /></>,
  pomodoro: <>{line('M10 6c0-4 12-4 12 0', '#5a4a2c')}<rect x="9" y="6" width="14" height="3" rx="1.500" fill="#5a4a2c" /><rect x="8" y="9" width="16" height="18" rx="5" fill="#dcebc4" stroke="#5a4a2c" strokeWidth="2" /><circle cx="13" cy="17" r="2.200" fill="#f2b632" /><circle cx="19" cy="14" r="1.700" fill="#f2b632" /><circle cx="18" cy="21" r="2.500" fill="#f2b632" /></>,
  settings: <>{[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cx="16" cy="7" rx="4" ry="5" fill="#e9c24d" transform={`rotate(${a} 16 16)`} />)}<circle cx="16" cy="16" r="5" fill="#7a4a28" /><circle cx="16" cy="16" r="2" fill="#c78a4b" /></>,
}
const catcafe: Set = {
  library: <><rect x="4" y="14" width="7" height="14" rx="1.500" fill="#c9683a" /><rect x="11" y="11" width="6" height="17" rx="1.500" fill="#6f8f7d" /><rect x="17" y="15" width="11" height="13" rx="5" fill="#3f3331" /><path d="m18 17 1-5 4 3h1l4-3v6Z" fill="#3f3331" /><circle cx="21" cy="19" r="1" fill="#f6d27a" /><circle cx="25.500" cy="19" r="1" fill="#f6d27a" /></>,
  favorites: <><ellipse cx="16" cy="21" rx="8" ry="7" fill="#d9774a" />{[[6, 14], [12, 8], [20, 8], [26, 14]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="3" ry="4" fill="#d9774a" />)}<path d="M16 25c-4-3-4-6-2-6 1 0 2 1 2 1s1-1 2-1c2 0 2 3-2 6Z" fill="#fff3e2" /></>,
  tags: <>{line('M8 5c4 4 12 4 16 0', '#6f8f7d', 3)}<circle cx="16" cy="18" r="9" fill="#e8b04a" /><circle cx="16" cy="9" r="2" fill="none" stroke="#9c6a1f" strokeWidth="1.500" /><path d="M12.500 22c0-2 2-4 3.500-4s3.500 2 3.500 4-7 2-7 0Z" fill="#9c6a1f" /><circle cx="12.500" cy="17" r="1.300" fill="#9c6a1f" /><circle cx="16" cy="15" r="1.300" fill="#9c6a1f" /><circle cx="19.500" cy="17" r="1.300" fill="#9c6a1f" /></>,
  tasks: <><path d="M4 21C6 11 12 6 20 7c6 1 9 6 7 9-1 2-3 1-5 0-3-1-6 1-8 5-2 3-6 5-8 4-1.600-.7-2.400-2-2-4Z" fill="#e2a659" />{line('M9 19c2-1 3-3 3-5M14 15c2-1 3-2 3-4M20 13c1-1 1.500-2 1.500-3', '#a8672a', 1.8)}{line('M18 25l2.500 2.500L26 22', '#6f8f7d', 2.6)}</>,
  maps: <><circle cx="15" cy="17" r="10" fill="#c9566a" />{line('M7 13c5-1 11 1 15 7M6 18c4-1 9 1 12 7M13 7.500c4 2 8 6 11 11', '#f3c3cb', 1.6)}{line('M22 24c2 3 5 3 6 0', '#c9566a', 2)}</>,
  simulator: <><path d="M6 13 7 3l6 4h6l6-4 1 10c0 5-3 7-5 10H11c-2-3-5-5-5-10Z" fill="#f2c55c" /><rect x="11" y="23" width="10" height="3" fill="#6b4430" /><rect x="12.500" y="26" width="7" height="3" rx="1.500" fill="#6b4430" /><circle cx="12" cy="13" r="1.500" fill="#3f3331" /><circle cx="20" cy="13" r="1.500" fill="#3f3331" />{line('M13.500 16.500c1 1.500 2.500 1 2.500 0 0 1 1.500 1.500 2.500 0', '#3f3331', 1.5)}</>,
  pomodoro: <>{line('M11 3c-2 2 2 3 0 6M17 3c-2 2 2 3 0 6', '#b99a80', 1.8)}<path d="M5 12h19v8c0 5-4 8-9.500 8S5 25 5 20Z" fill="#fff" stroke="#6b4430" strokeWidth="2" />{line('M24 14c6-1 6 8 0 8', '#6b4430')}<ellipse cx="14.500" cy="14" rx="7.500" ry="1.800" fill="#8a5433" /><path d="M11 21l.5-3 2 1.500h2l2-1.500.5 3c0 3-7 3-7 0Z" fill="#d9774a" /></>,
  settings: <><path d="M6 12 8 3l6 5h4l6-5 2 9c2 9-3 16-10 16S4 21 6 12Z" fill="#3f3331" /><circle cx="11.500" cy="16" r="2.200" fill="#f6d27a" /><circle cx="20.500" cy="16" r="2.200" fill="#f6d27a" /><path d="M14.500 20h3L16 22Z" fill="#e79aa0" />{line('M3 18l5 1M3 23l5-1M29 18l-5 1M29 23l-5-1', '#8b7a74', 1.2)}</>,
}
const space: Set = {
  library: <><circle cx="16" cy="16" r="8.500" fill="#f0a35e" /><path d="M8 13c5 2 11 2 16 0M8 19c5 2 11 2 16 0" stroke="#c97339" strokeWidth="2" fill="none" /><ellipse cx="16" cy="16" rx="14.500" ry="4.500" fill="none" stroke="#c4ceff" strokeWidth="2" transform="rotate(-20 16 16)" strokeDasharray="33 14 60" /></>,
  favorites: <><path d="m13 8 3 7 7 1-5 5 1 8-6-4-7 3 2-7-5-5 7-1Z" fill="#ffd66b" />{line('M19 10 28 3M22 14l7-4M16 8l5-5', '#9db0ff', 1.8)}</>,
  tags: <><circle cx="16" cy="12" r="8" fill="#dfe5ff" /><path d="M9 11c0-4 14-4 14 0v2c0 4-14 4-14 0Z" fill="#2b3170" />{line('M12 11l3-1', '#9db0ff', 1.6)}<path d="M8 29c0-6 3-9 8-9s8 3 8 9Z" fill="#dfe5ff" /><rect x="13" y="23" width="6" height="4" rx="1" fill="#f0705e" /></>,
  tasks: <><path d="M16 2c5 4 7 9 6 17H10C9 11 11 6 16 2Z" fill="#eef0ff" /><circle cx="16" cy="11" r="2.800" fill="#5a78ff" /><path d="m10 14-5 6 1 4 4-4ZM22 14l5 6-1 4-4-4Z" fill="#f0705e" /><path d="M12 20h8l-4 10Z" fill="#ffc04d" /></>,
  maps: <>{line('M5 23 11 9l9 4 6-8M20 13l3 13', '#9db0ff', 1.5)}{[[5, 23, 2.6], [11, 9, 3], [20, 13, 3.4], [26, 5, 2.4], [23, 26, 2.8]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#ffe9a8" />)}</>,
  simulator: <><path d="M5 9a13 13 0 0 0 17 17Z" fill="#dfe5ff" />{line('M13.500 17.500 21 10', '#9db0ff')}<circle cx="22" cy="9" r="2.600" fill="#f0705e" /><path d="m12 24-3 6h12l-4-4Z" fill="#5a78ff" />{line('M23 3.500a6 6 0 0 1 5.500 5.500', '#ffd66b')}</>,
  pomodoro: <><circle cx="16" cy="17" r="11.500" fill="#e8ebfa" /><circle cx="12" cy="13" r="2.600" fill="#c0c7e6" /><circle cx="21" cy="22" r="3" fill="#c0c7e6" /><circle cx="11" cy="22" r="1.600" fill="#c0c7e6" />{line('M16 10v7l5 3', '#2b3170', 2.4)}</>,
  settings: <><rect x="12" y="12" width="8" height="8" rx="2" fill="#eef0ff" transform="rotate(45 16 16)" /><g transform="rotate(45 16 16)"><rect x="1" y="12" width="9" height="8" fill="#5a78ff" /><rect x="22" y="12" width="9" height="8" fill="#5a78ff" />{line('M5.500 12v8M26.500 12v8M1 16h9M22 16h9', '#c4ceff', 1)}{line('M10 16h2M20 16h2M16 12V7', '#c4ceff')}<circle cx="16" cy="6" r="2" fill="#f0705e" /></g></>,
}
const reef: Set = {
  library: <><path d="M16 28C7 26 2 18 4 11c4 1 6 2 7 4-1-6 1-10 5-12 4 2 6 6 5 12 1-2 3-3 7-4 2 7-3 15-12 17Z" fill="#f2937f" />{line('M16 26V6M14 26 7 15M18 26l7-11', '#c95b4a', 1.6)}</>,
  favorites: <><path d="M16 3l3.500 8.500 9 .7-7 6 2.300 9L16 22l-7.800 5.200 2.300-9-7-6 9-.7Z" fill="#f5a742" strokeLinejoin="round" stroke="#f5a742" strokeWidth="3" />{[[16, 9], [16, 16], [10, 14.500], [22, 14.500], [12, 21], [20, 21]].map(([x, y]) => <circle key={x + '' + y} cx={x} cy={y} r="1.200" fill="#b86a10" />)}</>,
  tags: <><path d="M3 16c5-9 14-9 19-1l6-5v13l-6-5c-5 8-14 7-19-2Z" fill="#f28a3a" /><path d="M11 9.500c-2 4-2 9 0 13h4c-2-4-2-10 0-13.500Z" fill="#fff" /><circle cx="7.500" cy="14.500" r="1.400" fill="#12343c" /></>,
  tasks: <><ellipse cx="16" cy="17" rx="10" ry="8.500" fill="#4f9a73" /><path d="m16 11 5 3v5l-5 3-5-3v-5Z" fill="#b6dfae" /><circle cx="28" cy="15" r="3" fill="#79b98c" /><circle cx="7" cy="25" r="2.500" fill="#79b98c" /><circle cx="24" cy="25" r="2.500" fill="#79b98c" /><circle cx="8" cy="9" r="2.500" fill="#79b98c" /><circle cx="23" cy="8.500" r="2.500" fill="#79b98c" /></>,
  maps: <>{line('M16 29V17M16 22 8 15V8M16 20l8-6V6M16 17V5M8 12 4 9M24 11l4-3', '#d8527a', 3.4)}</>,
  simulator: <>{line('M4 25c5 4 8-1 6-6s3-10 8-7 0 10 5 11 6-5 5-9', '#2f8f9a', 5)}<circle cx="27.500" cy="11" r="4" fill="#2f8f9a" /><circle cx="28.500" cy="10" r="1.200" fill="#fff" /><path d="m17 1-4 6h3l-1 4 5-6h-3ZM7 7l-3 5h2.500l-1 3 4-5H7Z" fill="#f5a742" /></>,
  pomodoro: <><path d="M5 15C5 7 10 3 16 3s11 4 11 12c0 2-22 2-22 0Z" fill="#a98be0" />{line('M9 17c-2 4 2 6 0 11M14 17c-2 4 2 7 0 12M19 17c2 4-2 7 0 12M23 17c2 4-2 6 0 11', '#a98be0', 2)}<circle cx="12" cy="11" r="1.300" fill="#3a2a66" /><circle cx="20" cy="11" r="1.300" fill="#3a2a66" /></>,
  settings: <><circle cx="16" cy="16" r="9" fill="none" stroke="#0b6f7c" strokeWidth="3" />{[0, 45, 90, 135].map(a => <path key={a} d="M16 2v28" stroke="#0b6f7c" strokeWidth="2.400" strokeLinecap="round" transform={`rotate(${a} 16 16)`} />)}<circle cx="16" cy="16" r="3.500" fill="#f5a742" /></>,
}
const blossom = (x: number, y: number, r: number, c = '#f3a9bd', k = 0) => <g key={k} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="0" cy={-r * 0.62} rx={r * 0.42} ry={r * 0.6} fill={c} transform={`rotate(${a})`} />)}<circle r={r * 0.25} fill="#ad3860" /></g>
const sakura: Set = {
  library: <><path d="M2 9c9 2 19 2 28 0l-1-4C20 7 12 7 3 5Z" fill="#c23b3b" /><rect x="6" y="9" width="3.500" height="20" fill="#c23b3b" /><rect x="22.500" y="9" width="3.500" height="20" fill="#c23b3b" /><rect x="5" y="13" width="22" height="3" fill="#c23b3b" /><rect x="14.500" y="8" width="3" height="6" fill="#43272f" /></>,
  favorites: blossom(16, 17, 13),
  tags: <>{line('M16 2v4', '#43272f')}<rect x="11" y="6" width="10" height="18" rx="1.500" fill="#fff" stroke="#ad3860" strokeWidth="2" />{blossom(16, 13, 5)}{line('M14 20h4', '#ad3860', 1.6)}{line('M16 24v5M14 24l-1 5M18 24l1 5', '#c23b3b', 1.4)}</>,
  tasks: <><path d="M4 21 16 4l12 17c1 2 0 4-2 4H6c-2 0-3-2-2-4Z" fill="#fff" stroke="#43272f" strokeWidth="2" strokeLinejoin="round" /><rect x="11" y="16" width="10" height="9" fill="#2f4a3a" />{line('M13 11.500l2 2 4-4', '#ad3860', 2)}</>,
  maps: <>{line('M4 29C10 25 10 18 16 14S26 8 28 3M14 16c4 1 7 4 11 3M10 23c-3-2-4-5-7-6', '#6b4a3c', 2.4)}{blossom(27, 5, 5, '#f3a9bd', 1)}{blossom(25, 19, 5, '#f7c4d1', 2)}{blossom(5, 16, 4.500, '#f3a9bd', 3)}{blossom(16, 11, 5, '#f7c4d1', 4)}</>,
  simulator: <><path d="M8 18a6 6 0 0 1 0-12 8 8 0 0 1 14-1 6.500 6.500 0 0 1 2 13Z" fill="#f7c4d1" stroke="#ad3860" strokeWidth="2" /><path d="m18 12-7 10h5l-2 8 8-11h-5Z" fill="#c23b3b" /></>,
  pomodoro: <><rect x="12" y="2" width="8" height="3" fill="#43272f" /><ellipse cx="16" cy="15" rx="11" ry="10" fill="#e2574c" />{line('M16 5v20M10 7c-3 5-3 11 0 16M22 7c3 5 3 11 0 16', '#b8372e', 1.4)}<rect x="12" y="24" width="8" height="3" fill="#43272f" />{line('M16 27v4', '#e0a93f')}</>,
  settings: <><path d="M3 20a13 13 0 0 1 26 0L17.500 27h-3Z" fill="#f7c4d1" />{line('M16 27 5 17M16 27l-6-15M16 27V7M16 27l6-15M16 27l11-10', '#ad3860', 1.6)}{line('M3 20a13 13 0 0 1 26 0', '#ad3860', 2)}<circle cx="16" cy="27" r="2" fill="#e0a93f" /></>,
}
const px = (rows: string[], pal: Record<string, string>) => {
  const n = rows.length, s = 32 / n
  return <g shapeRendering="crispEdges">{rows.flatMap((r, y) => [...r].map((c, x) => pal[c] ? <rect key={x + '-' + y} x={x * s} y={y * s} width={s + 0.05} height={s + 0.05} fill={pal[c]} /> : null))}</g>
}
const P = { g: '#62e08f', p: '#ff6fae', y: '#ffd84d', b: '#5bb8ff', w: '#f3eefc', d: '#4b3d6b', r: '#ff5a5a', o: '#ff9d47' }
const arcade: Set = {
  library: px(['............', '.dddddddddd.', '.dbbbbbbbbd.', '.dbgbbbbgbd.', '.dbggbbggbd.', '.dbbbggbbbd.', '.dbbbbbbbbd.', '.dddddddddd.', '.dpddddddyd.', '.ddddwwdddd.', '.dddddddddd.', '..dd....dd..'], P),
  favorites: px(['............', '..rr....rr..', '.rwrr..rrrr.', '.rwrrrrrrrr.', '.rrrrrrrrrr.', '.rrrrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '....rrrr....', '.....rr.....', '............', '............'], P),
  tags: px(['............', '....yyyy....', '..yyyyyyyy..', '..yywoooyy..', '.yywoyyyoyy.', '.yyoyyyyoyy.', '.yyoyyyyoyy.', '.yyoyyyyoyy.', '..yyooooyy..', '..yyyyyyyy..', '....yyyy....', '............'], P),
  tasks: px(['............', '.........gg.', '........ggg.', '.......ggg..', '......ggg...', '.gg..ggg....', '.ggggg......', '..gggg......', '...ggo......', '..oo.oo.....', '.oo.........', '............'], P),
  maps: px(['............', '....pppp....', '....pppp....', '.....dd.....', '.....dd.....', '..dddddddd..', '..d..dd..d..', '..d..dd..d..', 'bbb.yyy..ggg', 'bbb.yyy..ggg', 'bbb.yyy..ggg', '............'], P),
  simulator: px(['......yyyy..', '.....yyyy...', '....yyyy....', '...yyyy.....', '..yyyyyyyy..', '.yyyyyyyy...', '.....yyy....', '....yyy.....', '....yy......', '...yy.......', '...y........', '............'], P),
  pomodoro: px(['..wwwwwwww..', '..dyyyyyyd..', '..dyyyyyyd..', '...dyyyyd...', '....dyyd....', '.....yy.....', '.....yy.....', '....d..d....', '...d.yy.d...', '..d.yyyy.d..', '..dyyyyyyd..', '..wwwwwwww..'], P),
  settings: px(['............', '............', '.....rr.....', '....rrrr....', '....rrrr....', '.....ww.....', '.....ww.....', '..dddwwddd..', '.ddddddddpp.', '.ddddddddpp.', '.dddddddddd.', '............'], P),
}
const apothecary: Set = {
  library: <><path d="M4 7c4-2 8-2 12 1 4-3 8-3 12-1v19c-4-2-8-2-12 1-4-3-8-3-12-1Z" fill="#5d4a7a" stroke="#dfae55" strokeWidth="1.600" /><path d="M16 8v19" stroke="#dfae55" strokeWidth="1.600" /><path d="M23 11a4 4 0 1 0 2 6 4.500 4.500 0 0 1-2-6Z" fill="#f3d89a" />{line('M8 13h4M8 17h4M8 21h3', '#c9b6e4', 1.4)}</>,
  favorites: <><path d="M22 4A13 13 0 1 0 28 22 11 11 0 0 1 22 4Z" fill="#f3d89a" /><path d="m23 10 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#dfae55" /></>,
  tags: <><rect x="12" y="3" width="8" height="4" rx="1" fill="#a2703d" /><path d="M13 7h6v5c5 2 7 6 7 10 0 5-4 7-10 7S6 27 6 22c0-4 2-8 7-10Z" fill="#b9d7c9" opacity=".9" /><path d="M7 20c6-2 11 2 18 0v2c0 5-4 6-9 6s-9-1-9-6Z" fill="#6fae86" /><circle cx="13" cy="24" r="1.300" fill="#d9f2df" /><circle cx="18" cy="22" r="1" fill="#d9f2df" /></>,
  tasks: <><path d="M7 5h16v20c0 3 4 3 4 0v-2H13v3c0 4-6 4-6 0Z" fill="#efdcb4" />{line('M11 10h8M11 14h8', '#8a6a3c', 1.6)}{line('M11.500 18.500l2 2 4-4', '#7a4a8c', 2)}</>,
  maps: <>{line('M16 30V16', '#7c9a62', 2.4)}{line('M16 24c-6 0-8-3-9-7M16 22c6 0 8-3 9-7M16 17c-3-2-4-5-4-8M16 17c3-2 4-5 4-8', '#7c9a62', 2)}<circle cx="6.500" cy="15" r="3" fill="#b48ae0" /><circle cx="25.500" cy="13" r="3" fill="#b48ae0" /><circle cx="12" cy="7" r="3" fill="#dfae55" /><circle cx="20.500" cy="7" r="3" fill="#dfae55" /></>,
  simulator: <><rect x="12" y="2" width="8" height="4" rx="1" fill="#a2703d" /><path d="M13 6h6v4c5 2 8 6 8 11 0 6-5 9-11 9S5 27 5 21c0-5 3-9 8-11Z" fill="#5d4a7a" stroke="#c9b6e4" strokeWidth="1.600" /><path d="m18 12-6 9h4l-1 6 6-8h-4Z" fill="#ffc861" /></>,
  pomodoro: <><path d="M16 2c4 4 4 7 0 9-4-2-4-5 0-9Z" fill="#ffc861" />{line('M16 10v4', '#5d4a7a', 1.6)}<path d="M11 13h10v15H11Z" fill="#efe3cc" /><path d="M11 13h10v3c-1 3-2 0-3 2s-2 3-3 0-3 1-4-1Z" fill="#fff" /><path d="M6 27h20v2c0 2-20 2-20 0Z" fill="#dfae55" /></>,
  settings: <><circle cx="16" cy="16" r="6" fill="#dfae55" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => <path key={a} d={i % 2 ? 'M16 7l1.500-4h-3Z' : 'M16 1l2.500 7h-5Z'} fill="#dfae55" transform={`rotate(${a} 16 16)`} />)}<circle cx="14" cy="15" r="1" fill="#2e2639" /><circle cx="18" cy="15" r="1" fill="#2e2639" />{line('M13.500 18c1.500 1.500 3.500 1.500 5 0', '#2e2639', 1.2)}</>,
}
const star = (c: string, d = 'M16 2l4 9.500 10 .8-7.700 6.600L25 29l-9-5.500L7 29l2.700-10.100L2 12.300l10-.8Z') => <path d={d} fill={c} strokeLinejoin="round" />
const aurora: Set = {
  library: <><path d="M16 4 30 28H2Z" fill="#e0705a" /><path d="M16 4 30 28h-7Z" fill="#b84f45" /><path d="M15 13l6 15H8Z" fill="#ffe2a0" /></>,
  favorites: <>{star('#ffe2a0')}<circle cx="27" cy="5" r="1.500" fill="#7fe3c0" /></>,
  tags: <><path d="M15 3 5 17h5L4 27h24l-6-10h5Z" fill="#4fa98c" /><path d="M13.500 27h5v3h-5Z" fill="#a2703d" /><path d="M16 3l5 7-5 2-5-2Z" fill="#e9f6f5" /></>,
  tasks: <><path d="M7 11c0-6 18-6 18 0v15c0 3-18 3-18 0Z" fill="#f0b04f" /><path d="M11 6c0-5 10-5 10 0" fill="none" stroke="#c98530" strokeWidth="2.500" /><rect x="10" y="17" width="12" height="9" rx="2" fill="#c98530" />{line('M12.500 21.500l2.500 2.500 4.500-5', '#fff4dc', 2.2)}</>,
  maps: <>{line('M6 24 12 9l9 5 6-9', '#9fd4ea', 2)}{[[6, 24], [12, 9], [21, 14], [27, 5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.300" fill="#ffe2a0" />)}<path d="M21 14l3 12" stroke="#9fd4ea" strokeWidth="2" /><circle cx="24" cy="26" r="2.500" fill="#7fe3c0" /></>,
  simulator: <><rect x="8" y="7" width="16" height="4" rx="1.500" fill="#9fd4ea" /><path d="M9 11h14l2 14H7Z" fill="#ffe2a0" /><rect x="6" y="25" width="20" height="4" rx="1.500" fill="#9fd4ea" /><path d="M11 7c0-6 10-6 10 0" fill="none" stroke="#9fd4ea" strokeWidth="2" /><path d="m17.500 13-5 6.500h3l-1 4 5-6.500h-3Z" fill="#b84f45" /></>,
  pomodoro: <><path d="M4 27l22-5M4 22l22 5" stroke="#a2703d" strokeWidth="4" strokeLinecap="round" /><path d="M16 2c8 7 7 19 0 19S6 13 11 8c0 4 3 5 4 3s-1-6 1-9Z" fill="#ffb347" /><path d="M16 11c4 4 3 9 0 9s-4-4-1-6c0 2 1 1 1-3Z" fill="#fff0b0" /></>,
  settings: <><circle cx="16" cy="16" r="13" fill="#e9f6f5" /><circle cx="16" cy="16" r="10" fill="#2a5468" /><path d="m21 8-3 10-4-4Z" fill="#e0705a" /><path d="m11 24 3-10 4 4Z" fill="#e9f6f5" /></>,
}
const desert: Set = {
  library: <><path d="M9 22h14l-2 7H11Z" fill="#c4624b" /><rect x="7" y="19" width="18" height="4" rx="1.500" fill="#d9775a" /><path d="M16 19V7M16 15h-5v-4M16 13h5V8" stroke="#2f7a5c" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="16" cy="4" r="2.500" fill="#e8518a" /></>,
  favorites: <>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="16" cy="8" rx="4.800" ry="6.500" fill="#e8518a" transform={`rotate(${a} 16 16)`} />)}<circle cx="16" cy="16" r="4" fill="#f6c667" /></>,
  tags: <>{[-60, -30, 0, 30, 60].map((a, i) => <path key={a} d="M16 27C11 20 12 10 16 4c4 6 5 16 0 23Z" fill={i % 2 ? '#2f7a5c' : '#5aa07d'} transform={`rotate(${a} 16 27)`} />)}</>,
  tasks: <><path d="M10 4h12l-2 5c7 3 9 9 7 14-2 4-6 6-11 6S7 27 5 23c-2-5 0-11 7-14Z" fill="#d9775a" /><path d="M6 15l4 3 4-3 4 3 4-3 4 3" stroke="#ffe7b8" strokeWidth="2" fill="none" />{line('M12 23l3 3 5-5', '#fff4dc', 2.2)}</>,
  maps: <><path d="M2 27 11 11l6 9 4-6 9 13Z" fill="#d9775a" /><circle cx="23" cy="7" r="4" fill="#f6b545" />{line('M6 25c5-4 9 2 13-2s5 0 7 2', '#fff1c4', 2)}<circle cx="6" cy="25" r="2.200" fill="#2f7a5c" /><circle cx="26" cy="25" r="2.200" fill="#2f7a5c" /></>,
  simulator: <><path d="M7 13c0-7 18-7 18 0 3 4 1 13-9 13S4 17 7 13Z" fill="#8a4a35" /><path d="M7 14 2 9M25 14l5-5M6 19H1M26 19h5M8 23l-4 4M24 23l4 4" stroke="#8a4a35" strokeWidth="2" strokeLinecap="round" /><path d="m18 9-7 9h4l-1 6 7-9h-4Z" fill="#f6b545" /></>,
  pomodoro: <><path d="M7 3h18v3H7ZM7 26h18v3H7Z" fill="#a2543a" /><path d="M9 6h14c0 6-5 7-5 10s5 4 5 10H9c0-6 5-7 5-10S9 12 9 6Z" fill="#fff1d6" stroke="#a2543a" strokeWidth="1.500" /><path d="M11 25c1-4 4-4 5-6 1 2 4 2 5 6ZM12 9h8l-4 5Z" fill="#eda765" /></>,
  settings: <>{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M16 1l2.800 6h-5.600Z" fill="#e5823f" transform={`rotate(${a} 16 16)`} />)}<circle cx="16" cy="16" r="8" fill="#f6b545" /><circle cx="16" cy="16" r="3.500" fill="#fff1c4" /></>,
}
const lemon: Set = {
  library: <><path d="M4 15h24l-3 12c0 2-18 2-18 0Z" fill="#1f5fa3" /><path d="M6 20h20" stroke="#fff" strokeWidth="2" /><ellipse cx="11" cy="12" rx="6" ry="5" fill="#f8cf35" /><ellipse cx="21" cy="12" rx="6" ry="5" fill="#f3bd1f" /><path d="M15 7c0-4 4-5 7-4-1 4-4 5-7 4Z" fill="#4c8a3f" /></>,
  favorites: <><circle cx="16" cy="16" r="13" fill="#f3bd1f" /><circle cx="16" cy="16" r="10.500" fill="#fff6c9" />{[0, 60, 120, 180, 240, 300].map(a => <path key={a} d="M16 15 12.500 8c2-1.500 5-1.500 7 0Z" fill="#f8cf35" transform={`rotate(${a} 16 16)`} />)}</>,
  tags: <><path d="M6 28C4 14 12 4 28 4c1 16-8 25-22 24Z" fill="#4c8a3f" />{line('M7 27C12 18 17 12 24 8M13 19l-1-7M17 14l7 1', '#c9e29f', 1.800)}</>,
  tasks: <><rect x="4" y="4" width="24" height="24" rx="3" fill="#fff" stroke="#1f5fa3" strokeWidth="2.500" /><path d="M4 11V4h7ZM28 11V4h-7ZM4 21v7h7ZM28 21v7h-7Z" fill="#1f5fa3" />{line('M10 16l4.500 4.500L22 12', '#d99a0c', 3)}</>,
  maps: <><path d="M16 30V16" stroke="#8a6a3c" strokeWidth="3" /><circle cx="16" cy="12" r="10" fill="#4c8a3f" />{[[11, 9], [20, 8], [15, 15], [22, 14], [9, 15]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.500" fill="#f8cf35" />)}</>,
  simulator: <><ellipse cx="16" cy="19" rx="12" ry="8.500" fill="#f8cf35" /><path d="M10 12V5M22 12V5" stroke="#6b7480" strokeWidth="3.500" strokeLinecap="round" />{line('M10 5C10 1 22 1 22 5', '#1f5fa3', 1.8)}<path d="m17.500 13-5 6.500h3l-1 4.500 5-6.500h-3Z" fill="#1f5fa3" /></>,
  pomodoro: <><path d="M9 9h14l-2 18c0 2-10 2-10 0Z" fill="#e6f3fa" stroke="#1f5fa3" strokeWidth="1.800" /><path d="M10.200 15h11.600l-1.300 11.500c0 1-9 1-9 0Z" fill="#f8cf35" />{line('M18 13l4-11h4', '#4c8a3f', 2.200)}<circle cx="9.500" cy="9.500" r="4.500" fill="#fff6c9" stroke="#f3bd1f" strokeWidth="2" /></>,
  settings: <>{[0, 90, 180, 270].map(a => <path key={a} d="M16 16C9 11 11 4 16 2c5 2 7 9 0 14Z" fill="#1f5fa3" transform={`rotate(${a} 16 16)`} />)}{[45, 135, 225, 315].map(a => <circle key={a} cx="16" cy="5" r="2" fill="#4c8a3f" transform={`rotate(${a} 16 16)`} />)}<circle cx="16" cy="16" r="4.500" fill="#f8cf35" /></>,
}
const castle: Set = {
  library: <><path d="M4 28V13h3v3h3v-3h3v3h6v-3h3v3h3v-3h3v15Z" fill="#d6c8b8" /><path d="M10 14 16 3l6 11Z" fill="#ad3343" /><path d="M13 28v-5a3 3 0 0 1 6 0v5Z" fill="#6b4630" /><path d="M16 4V0l5 2-5 2Z" fill="#f2b632" /></>,
  favorites: <><path d="M3 9l6 6 7-11 7 11 6-6-3 17H6Z" fill="#f2b632" /><path d="M6 23h20v4H6Z" fill="#d99a1c" /><circle cx="16" cy="19" r="2.500" fill="#ad3343" /><circle cx="9" cy="20" r="1.700" fill="#3f5c9a" /><circle cx="23" cy="20" r="1.700" fill="#3f5c9a" /></>,
  tags: <><path d="M6 2v28" stroke="#6b4630" strokeWidth="2.500" strokeLinecap="round" /><path d="M7 4h20l-5 6 5 6H7Z" fill="#ad3343" />{star('#f2b632', 'M13 6l1.300 2.700 3 .3-2.200 2 .6 3-2.700-1.500L10.300 14l.6-3-2.200-2 3-.3Z')}</>,
  tasks: <><path d="M8 6h18v18c0 4-4 4-4 1H4c0 4 4 4 4 1Z" fill="#f4e3bd" /><path d="M8 6c0-4-5-4-5 0v2h5ZM4 25h18c0 4 2 4 2 4H8c-3 0-4-2-4-4Z" fill="#dcc18c" />{line('M12 15l3 3 6-7', '#ad3343', 2.500)}</>,
  maps: <><path d="M3 7l8-3 10 3 8-3v21l-8 3-10-3-8 3Z" fill="#f4e3bd" /><path d="M11 4v21M21 7v21" stroke="#dcc18c" strokeWidth="1.500" />{line('M6 21c3-6 7 0 10-5s4-3 6-5', '#3f5c9a', 1.800)}{line('M22 8l4 5M26 8l-4 5', '#ad3343', 2.200)}</>,
  simulator: <><path d="M5 28 20 13" stroke="#6b4630" strokeWidth="4" strokeLinecap="round" />{star('#f2b632', 'M22 2l2.200 5.200 5.800.5-4.400 3.700 1.400 5.600-5-3-5 3 1.400-5.600L14 7.700l5.800-.5Z')}<circle cx="8" cy="9" r="1.700" fill="#ad3343" /><circle cx="27" cy="23" r="1.700" fill="#3f5c9a" /><circle cx="17" cy="27" r="1.300" fill="#ad3343" /></>,
  pomodoro: <><path d="M10 13 16 2l6 11Z" fill="#3f5c9a" /><path d="M9 13h14v16H9Z" fill="#e9dfd0" /><circle cx="16" cy="20" r="5" fill="#fff" stroke="#ad3343" strokeWidth="1.800" />{line('M16 17v3l2 1.500', '#24304a', 1.600)}</>,
  settings: <><path d="M16 2 28 6c0 12-3 19-12 24C7 25 4 18 4 6Z" fill="#3f5c9a" /><path d="M16 5v21c-6-4-9-10-9-18Z" fill="#7b98cf" /><circle cx="16" cy="13" r="3.500" fill="#f2b632" /><path d="M14.500 15h3l1 7h-5Z" fill="#f2b632" /></>,
}
const rainy: Set = {
  library: <><rect x="4" y="9" width="13" height="20" fill="#5f88a3" /><rect x="15" y="4" width="13" height="25" fill="#8fb0c4" />{[[7, 12], [12, 12], [7, 18], [12, 18], [18, 8], [23, 8], [18, 14], [23, 14], [18, 20]].map(([x, y]) => <rect key={x + 'a' + y} x={x} y={y} width="3" height="4" fill="#ffcf7c" />)}<rect x="22" y="22" width="4" height="7" fill="#273442" /></>,
  favorites: <><path d="M16 3v25c0 3-5 3-5 0" stroke="#eef1f2" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M2 17C3 8 9 4 16 4s13 4 14 13c-3-2-6-2-9 0-3-2-7-2-10 0-3-2-6-2-9 0Z" fill="#d8504f" /><path d="M16 4c-4 3-5 8-5 13-3-2-6-2-9 0C3 8 9 4 16 4Z" fill="#f07a70" /></>,
  tags: <>{[[10, 4, 1], [22, 10, 0.8], [13, 18, 0.7]].map(([x, y, s]) => <path key={x} d="M0 0c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12Z" fill={s === 1 ? '#8cc4dd' : s === 0.8 ? '#5f9fc0' : '#b9dcea'} transform={`translate(${x} ${y}) scale(${s})`} />)}</>,
  tasks: <><path d="M9 3h9v14l9 4c2 1 2 4 2 5H9Z" fill="#efb64c" /><path d="M8 26h21v3H8Z" fill="#b97e24" /><path d="M9 3h9v3H9Z" fill="#fff0c6" />{line('M11 17l3 3 4-5', '#5a3b0c', 2.200)}</>,
  maps: <><path d="M4 8h24M4 16h24M4 24h24" stroke="#46566a" strokeWidth="1.500" /><path d="M6 8h9l6 8v8h6" stroke="#ffb95e" strokeWidth="3.500" fill="none" strokeLinejoin="round" /><path d="M6 24h7l8-8" stroke="#4d9aa3" strokeWidth="3.500" fill="none" />{[[6, 8], [6, 24], [21, 16], [27, 24]].map(([x, y]) => <circle key={x + 'q' + y} cx={x} cy={y} r="3" fill="#fff" stroke="#273442" strokeWidth="1.500" />)}</>,
  simulator: <><path d="M8 19c-7 0-7-9 0-9 1-8 12-9 14-2 8-1 9 11 1 11Z" fill="#b9cbd8" /><path d="m18 13-8 9h5l-2 8 9-11h-5Z" fill="#ffcf5c" /></>,
  pomodoro: <><path d="M5 12h18v8c0 6-3 9-9 9s-9-3-9-9Z" fill="#4d9aa3" /><path d="M23 14c7-1 7 9-1 9" fill="none" stroke="#4d9aa3" strokeWidth="2.800" />{line('M10 9c-2-3 2-4 0-7M17 9c-2-3 2-4 0-7', '#eef1f2', 2)}<path d="M8 16h12" stroke="#b9dcea" strokeWidth="2" strokeLinecap="round" /></>,
  settings: <><path d="M14 30V13h4v17Z" fill="#8fb0c4" /><path d="M9 28h14v3H9Z" fill="#5f88a3" /><path d="M10 14 8 5h16l-2 9Z" fill="#ffe2a6" stroke="#8fb0c4" strokeWidth="2" /><path d="M9 4 16 0l7 4Z" fill="#8fb0c4" /></>,
}
export const NAV_ART: Record<string, Set> = { forest, catcafe, space, reef, sakura, arcade, apothecary, aurora, desert, lemon, castle, rainy }

/* Shapes that sit behind tool icons in the illustrated themes. */
export const BADGES: Record<string, ReactNode> = {
  leaf: <path d="M4 20C2 9 11 2 30 3c1 17-7 27-18 26-3 0-6-3-8-9Z" />,
  paw: <><ellipse cx="16" cy="21" rx="11" ry="9" /><circle cx="5" cy="12" r="3.500" /><circle cx="12" cy="6" r="3.700" /><circle cx="20" cy="6" r="3.700" /><circle cx="27" cy="12" r="3.500" /></>,
  orbit: <><circle cx="16" cy="16" r="11" /><ellipse cx="16" cy="16" rx="15.500" ry="5" fill="none" stroke="currentColor" strokeWidth="1.500" transform="rotate(-24 16 16)" /></>,
  bubble: <><circle cx="15" cy="17" r="13" /><circle cx="28" cy="5" r="3" /></>,
  petal: <g>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="16" cy="8" rx="7" ry="8" transform={`rotate(${a} 16 16)`} />)}</g>,
  pixel: <path d="M4 0h24v4h4v24h-4v4H4v-4H0V4h4Z" />,
  star: <path d="M16 1l4.500 10L31 12l-8 7 2.500 11L16 24.500 6.500 30 9 19l-8-7 10.500-1Z" />,
  sun: <>{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M16 0l3 7h-6Z" transform={`rotate(${a} 16 16)`} />)}<circle cx="16" cy="16" r="10" /></>,
  lemon: <path d="M3 27c1-2 0-4 0-6C2 9 11 2 21 3c3 0 5 0 8-1-1 3-1 5-1 8 1 11-6 19-18 18-2 0-5 0-7-1Z" />,
  crown: <path d="M1 8l8 7 7-12 7 12 8-7-4 20H5Z" />,
  drop: <path d="M16 0c8 10 12 15 12 20a12 12 0 0 1-24 0C4 15 8 10 16 0Z" />,
  moon: <path d="M20 1A15 15 0 1 0 31 21 13 13 0 0 1 20 1Z" />,
}
