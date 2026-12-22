export type RankingIconKey =
  | 'light' | 'tools' | 'pump' | 'gloves' | 'bottle' | 'phone' | 'lock' | 'thermal' | 'backpack'
  | 'bar' | 'gel' | 'helmet' | 'jacket' | 'bag' | 'drink' | 'seed' | 'repair' | 'rearlight' | 'glasses'

export interface RankingItem {
  name: string
  /** Por qué ocupa ese puesto: criterio práctico, sin precios ni promesas. */
  why: string
  /** Búsqueda en amazon.es (el enlace lleva el tag de afiliado). */
  query: string
  /** Icono propio (SVG interno). Sin icono, solo se muestra el número. */
  icon?: RankingIconKey
}

export type BlogBlock =
  | { type: 'h2'; text: string }
  | { type: 'p'; text: string }
  | { type: 'ranking'; items: RankingItem[] }

export interface BlogPost {
  slug: string
  title: string
  description: string
  date: string
  readMinutes: number
  tags: string[]
  socialHook: string
  socialCaption: string
  /** Intro under the H1 */
  lead: string
  blocks: BlogBlock[]
  /** Main button → product surface that does the thing */
  primaryCta: { to: string; label: string }
  secondaryCtas?: Array<{ to: string; label: string }>
  relatedPaths?: Array<{ to: string; label: string }>
  /** Temas para los bloques de afiliado (ver affiliateOffers.ts). Opcional. */
  affiliateTopics?: string[]
}
