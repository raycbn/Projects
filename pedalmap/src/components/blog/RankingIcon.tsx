import type { ReactNode } from 'react'
import type { RankingIconKey } from '@/content/blogTypes'

/**
 * Ilustraciones propias de PedalMap (color plano, 64×64). Son dibujos genéricos del tipo de producto:
 * no son fotos ni imitan ninguna marca o tienda.
 */
const D = '#134e3a' // verde oscuro
const M = '#2f9e6b' // verde medio
const L = '#cfe9dc' // verde claro
const A = '#d8f542' // lima de marca
const G = '#5b6b66' // gris
const O = '#e8a23a' // ámbar
const R = '#d93025' // rojo (luz trasera)

const ART: Record<RankingIconKey, ReactNode> = {
  light: (
    <>
      <path d="M44 24l14-6M44 32h15M44 40l14 6" stroke={A} strokeWidth="3" strokeLinecap="round" />
      <rect x="8" y="22" width="30" height="20" rx="6" fill={D} />
      <circle cx="38" cy="32" r="10" fill={L} stroke={D} strokeWidth="3" />
      <circle cx="38" cy="32" r="5" fill={A} />
      <rect x="18" y="42" width="8" height="6" fill={G} />
      <rect x="6" y="48" width="44" height="4" rx="2" fill={G} />
    </>
  ),
  rearlight: (
    <>
      <path d="M8 22l-5-3M8 32H2M8 42l-5 3" stroke={R} strokeWidth="3" strokeLinecap="round" />
      <rect x="26" y="4" width="8" height="56" rx="4" fill={G} />
      <rect x="12" y="20" width="26" height="24" rx="8" fill={D} />
      <rect x="15" y="23" width="14" height="18" rx="5" fill={R} />
      <circle cx="22" cy="32" r="3" fill="#ffd9d6" />
      <rect x="36" y="28" width="8" height="8" rx="2" fill={G} />
    </>
  ),
  glasses: (
    <>
      <path d="M6 28h52" stroke={D} strokeWidth="4" strokeLinecap="round" />
      <path d="M6 28l-2 12M58 28l2 12" stroke={D} strokeWidth="4" strokeLinecap="round" />
      <path d="M9 28h22c0 12-4 20-11 20S9 40 9 28z" fill={M} stroke={D} strokeWidth="3" />
      <path d="M33 28h22c0 12-4 20-11 20S33 40 33 28z" fill={M} stroke={D} strokeWidth="3" />
      <path d="M14 33l5-4M38 33l5-4" stroke={L} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  repair: (
    <>
      <circle cx="30" cy="34" r="20" fill={M} />
      <circle cx="30" cy="34" r="15" fill={L} />
      <path d="M30 26v16M22 34h16" stroke={D} strokeWidth="4" strokeLinecap="round" />
      <rect x="44" y="8" width="8" height="34" rx="4" fill={D} transform="rotate(25 48 25)" />
    </>
  ),
  tools: (
    <>
      <g transform="translate(32 54)">
        <rect x="-3" y="-44" width="6" height="40" rx="3" fill={D} transform="rotate(-36)" />
        <rect x="-3" y="-44" width="6" height="40" rx="3" fill={M} transform="rotate(-18)" />
        <rect x="-3" y="-44" width="6" height="40" rx="3" fill={G} />
        <rect x="-3" y="-44" width="6" height="40" rx="3" fill={M} transform="rotate(18)" />
        <rect x="-3" y="-44" width="6" height="40" rx="3" fill={D} transform="rotate(36)" />
      </g>
      <rect x="22" y="46" width="20" height="12" rx="5" fill={A} stroke={D} strokeWidth="2.5" />
    </>
  ),
  pump: (
    <>
      <rect x="18" y="8" width="28" height="6" rx="3" fill={D} />
      <rect x="29" y="12" width="6" height="14" fill={G} />
      <rect x="23" y="24" width="18" height="30" rx="4" fill={M} />
      <rect x="23" y="30" width="18" height="6" fill={A} />
      <rect x="18" y="54" width="28" height="5" rx="2.5" fill={D} />
      <path d="M41 46c10 0 12 6 12 12" stroke={G} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  gloves: (
    <>
      <rect x="14" y="26" width="30" height="26" rx="8" fill={M} />
      <rect x="14" y="10" width="7" height="22" rx="3.5" fill={M} />
      <rect x="22" y="6" width="7" height="26" rx="3.5" fill={M} />
      <rect x="30" y="8" width="7" height="24" rx="3.5" fill={M} />
      <rect x="38" y="12" width="7" height="20" rx="3.5" fill={M} />
      <path d="M44 38c8-2 12 2 10 8-2 4-6 4-10 2z" fill={M} />
      <rect x="14" y="48" width="30" height="10" rx="3" fill={D} />
      <rect x="14" y="40" width="30" height="3" fill={A} />
    </>
  ),
  bottle: (
    <>
      <rect x="25" y="4" width="14" height="8" rx="3" fill={D} />
      <rect x="28" y="12" width="8" height="4" fill={G} />
      <path d="M24 16h16l4 8v30a5 5 0 0 1-5 5H25a5 5 0 0 1-5-5V24z" fill={L} stroke={D} strokeWidth="2.5" />
      <path d="M21 36h22v18a3 3 0 0 1-3 3H24a3 3 0 0 1-3-3z" fill={M} />
      <rect x="21" y="40" width="22" height="8" fill={A} />
    </>
  ),
  phone: (
    <>
      <rect x="4" y="52" width="56" height="5" rx="2.5" fill={G} />
      <rect x="27" y="44" width="10" height="9" fill={D} />
      <rect x="18" y="6" width="28" height="40" rx="5" fill={D} />
      <rect x="21" y="10" width="22" height="30" rx="2" fill={L} />
      <path d="M24 34l6-8 5 5 6-9" stroke={M} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="41" cy="22" r="0" fill={A} />
    </>
  ),
  lock: (
    <>
      <path d="M18 30V20a14 14 0 0 1 28 0v10" fill="none" stroke={G} strokeWidth="7" strokeLinecap="round" />
      <rect x="10" y="30" width="44" height="26" rx="6" fill={D} />
      <circle cx="32" cy="42" r="5" fill={A} />
      <rect x="30" y="44" width="4" height="8" rx="2" fill={A} />
    </>
  ),
  thermal: (
    <>
      <path d="M20 6h18v28l14 10c4 4 2 12-4 12H26c-5 0-8-4-8-9z" fill={M} />
      <rect x="20" y="6" width="18" height="8" fill={D} />
      <rect x="18" y="20" width="22" height="4" fill={A} />
      <path d="M30 50h18" stroke={L} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  backpack: (
    <>
      <path d="M24 12a8 8 0 0 1 16 0" fill="none" stroke={D} strokeWidth="4" />
      <rect x="12" y="12" width="40" height="46" rx="13" fill={M} />
      <rect x="20" y="36" width="24" height="16" rx="5" fill={D} />
      <rect x="20" y="22" width="24" height="3" fill={A} />
      <path d="M12 30c-5 4-5 16 0 20M52 30c5 4 5 16 0 20" stroke={D} strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  bar: (
    <>
      <path d="M6 20l6-4h40l6 4v24l-6 4H12l-6-4z" fill={D} />
      <rect x="6" y="28" width="52" height="8" fill={A} />
      <path d="M6 20l-3 3 3 3M58 20l3 3-3 3M6 44l-3-3 3-3M58 44l3-3-3-3" stroke={G} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="18" cy="32" r="2" fill={D} />
      <circle cx="46" cy="32" r="2" fill={D} />
    </>
  ),
  gel: (
    <>
      <path d="M20 6h24l-4 8H24z" fill={G} />
      <path d="M22 14h20l3 6v34a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V20z" fill={M} />
      <rect x="19" y="28" width="26" height="18" fill={A} />
      <path d="M26 6v6M32 6v6M38 6v6" stroke={D} strokeWidth="2" />
      <circle cx="32" cy="37" r="5" fill={D} />
    </>
  ),
  helmet: (
    <>
      <path d="M6 40C6 20 18 10 32 10s26 10 26 30z" fill={M} />
      <path d="M6 40h52v5a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill={D} />
      <path d="M20 14l-2 24M30 12l-1 26M40 12l1 26M50 16l2 22" stroke={L} strokeWidth="5" strokeLinecap="round" />
      <path d="M30 48v6M36 48v6" stroke={G} strokeWidth="3" />
      <rect x="22" y="54" width="20" height="4" rx="2" fill={A} />
    </>
  ),
  jacket: (
    <>
      <path d="M22 6l-16 12 6 14 8-3v28h28V29l8 3 6-14L42 6l-10 7z" fill={M} />
      <path d="M32 13v45" stroke={D} strokeWidth="3" />
      <path d="M22 6l10 7 10-7" fill="none" stroke={D} strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 32l-2 10M52 32l2 10" stroke={A} strokeWidth="3" strokeLinecap="round" />
      <rect x="35" y="40" width="9" height="3" fill={D} />
    </>
  ),
  bag: (
    <>
      <rect x="8" y="8" width="48" height="6" rx="3" fill={G} />
      <path d="M14 14h36l4 28c0 6-4 10-10 10H20c-6 0-10-4-10-10z" fill={M} />
      <path d="M14 26h36" stroke={D} strokeWidth="3" />
      <rect x="26" y="30" width="12" height="9" rx="2" fill={A} />
      <path d="M22 52v6M42 52v6" stroke={D} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  drink: (
    <>
      <path d="M12 10h40l-4 46a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill={L} stroke={D} strokeWidth="2.5" />
      <path d="M14 26h36l-2 30a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2z" fill={A} />
      <path d="M14 32c6-5 10 5 18 0s12 4 18 0" stroke={M} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M40 4l6 16" stroke={D} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  seed: (
    <>
      <ellipse cx="24" cy="36" rx="12" ry="20" fill="#7a4a21" transform="rotate(-18 24 36)" />
      <ellipse cx="44" cy="38" rx="11" ry="18" fill={O} transform="rotate(16 44 38)" />
      <ellipse cx="44" cy="38" rx="4" ry="8" fill="#7a4a21" transform="rotate(16 44 38)" />
      <path d="M20 22c2 8 2 16 0 24" stroke="#a46a35" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M34 10c4 0 8 2 10 6" stroke={M} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
}

export function RankingIcon({ name }: { name: RankingIconKey }) {
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true" focusable="false">
      {ART[name]}
    </svg>
  )
}
