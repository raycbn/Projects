import type { RankingIconKey } from '@/content/blogTypes'

/** Iconos propios (trazo, 24×24). Ilustrativos: no son fotos del producto ni de ninguna tienda. */
const PATHS: Record<RankingIconKey, string> = {
  light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  tools: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z',
  repair: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v4M12 16h.01M8 12h8',
  pump: 'M9 9h6v12H9zM12 9V3M8 3h8',
  gloves: 'M7 21v-8l-2-3 2-1 2 3V4h2v8V3h2v9V4h2v9V6h2v9c0 3-2 6-5 6z',
  bottle: 'M10 2h4v3l1.5 2v13a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V7L10 5zM8.5 11h7',
  phone: 'M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 19h2',
  lock: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 8 0v4',
  thermal: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9',
  backpack: 'M9 8V6a3 3 0 0 1 6 0v2M7 8h10a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1zM9 15h6',
  bar: 'M5 9h14a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM8 9v6M12 9v6M16 9v6',
  gel: 'M9 3h6v4l1 2v12H8V9l1-2zM8 13h8',
  helmet: 'M3 16a9 9 0 0 1 18 0v2H3zM8 11l2 7M13 8l1 10',
  jacket: 'M8 3L3 7l2 4 3-1v11h8V10l3 1 2-4-5-4-4 3z',
  bag: 'M9 9V6h6v3M5 9h14l1 9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
  drink: 'M6 4h12l-1.5 17h-9zM6.5 9h11',
  seed: 'M12 3c4 3 6 7 6 11a6 6 0 0 1-12 0c0-4 2-8 6-11z',
}

export function RankingIcon({ name }: { name: RankingIconKey }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
