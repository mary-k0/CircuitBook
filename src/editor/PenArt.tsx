import type { ReactNode } from 'react'
import type { PenId } from '../lib/types'
/* Upright pens for the tray, 44 x 104, tips pointing up. The tip takes the ink colour. */
const b = (body: string, dark: string, tip: ReactNode, extra?: ReactNode) => <><path d="M11 50h22v60H11Z" fill={body} /><path d="M11 50h6v60h-6Z" fill="#fff" opacity=".22" /><path d="M27 50h6v60h-6Z" fill={dark} opacity=".35" />{extra}{tip}</>
const ART: Record<PenId, (c: string) => ReactNode> = {
  fountain: c => b('#2b2f3d', '#000', <><path d="M14 50 16 36h12l2 14Z" fill="#454b5e" /><path d="M16 36C15 24 20 14 22 6c2 8 7 18 6 30Z" fill="#e3c06a" /><path d="M20 15c1-3 1-6 2-9 1 3 1 6 2 9l-2 3Z" fill={c} /><circle cx="22" cy="26" r="2" fill="#7a5c1c" /><path d="M22 24V9" stroke="#7a5c1c" strokeWidth=".9" /></>, <path d="M11 58h22v4H11Z" fill="#e3c06a" />),
  ballpoint: c => b(c, '#000', <><path d="M11 50 17 24h10l6 26Z" fill="#dfe2ea" /><path d="M18 24 20.500 10h3L26 24Z" fill="#9aa1b1" /><circle cx="22" cy="9" r="2.200" fill={c} /></>, <path d="M11 54h22v3H11Z" fill="#fff" opacity=".5" />),
  technical: c => b('#eef0f4', '#7c8496', <><path d="M12 50V38h20v12Z" fill={c} /><path d="M15 38 18 26h8l3 12Z" fill="#5d6475" /><path d="M20.600 26V8h2.800v18Z" fill="#a9b0c0" /><path d="M21 12V6h2v6Z" fill={c} /></>, <path d="M11 70h22v7H11Z" fill={c} />),
  pencil: c => <><path d="M11 42h22v68H11Z" fill="#f0b83c" /><path d="M11 42h7v68h-7Z" fill="#f8d272" /><path d="M26 42h7v68h-7Z" fill="#cf9423" /><path d="M11 42 22 8l11 34c-2 3-5 3-7 0-2 3-6 3-8 0-2 3-5 3-7 0Z" fill="#f2dcb6" /><path d="M18.500 19 22 8l3.500 11c-2 1.500-5 1.500-7 0Z" fill={c} /></>,
  calligraphy: c => b('#7a2f3f', '#2c0d15', <><path d="M13 50V40h18v10Z" fill="#d8b25c" /><path d="M14 40 17 14l10-6 3 32Z" fill="#c9ced9" /><path d="M16.700 18 17 14l10-6 .5 5Z" fill={c} /></>),
  brush: c => b('#a9713f', '#5a3517', <><path d="M12 50V36h20v14Z" fill="#c9ced9" /><path d="M12 42h20v2H12Z" fill="#8d94a5" /><path d="M12 36C9 24 20 18 21 5c7 8 14 20 11 31Z" fill="#5b4332" /><path d="M14 24C19 18 20 12 21 5c5 6 9 12 11 20-6 4-12 4-18-1Z" fill={c} /></>),
  liner: c => b('#3d5a80', '#14233a', <><path d="M13 50V36h18v14Z" fill="#dfe5ee" /><path d="M16 36 19 20h6l3 16Z" fill="#98a4b8" /><path d="M20.500 20V7h3v13Z" fill={c} /></>, <><path d="M15 60h14v38H15Z" fill="#ffd35c" /><path d="M15 65h6M15 71h4M15 77h6M15 83h4M15 89h6" stroke="#6b4b00" strokeWidth="1.600" /></>),
  highlighter: c => b(c, '#000', <><path d="M11 50V38l4-6h14l4 6v12Z" fill="#3a3d48" /><path d="M15 32V18l14-8v22Z" fill={c} /><path d="M15 32V18l5-3v17Z" fill="#fff" opacity=".3" /></>, <path d="M11 62h22v16H11Z" fill="#fff" opacity=".45" />),
}
export const PenArt = ({ pen, color }: { pen: PenId; color: string }) => <svg className="pen-art" width="44" height="104" viewBox="0 0 44 104" aria-hidden>{ART[pen](color)}</svg>
