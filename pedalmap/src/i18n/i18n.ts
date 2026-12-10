import { createElement, Fragment, useSyncExternalStore, type ReactNode } from 'react'
import { setAppLocaleTag } from '@/lib/locale'
import { AUTO_DETECT_LOCALE, DEFAULT_LOCALE, INTL_TAG, isLocale, matchLocale, type Locale } from './locales'
import { es, type MessageKey, type Messages } from './messages/es'

// Solo el español va en el arranque (y sirve de respaldo); los demás idiomas se cargan al usarse.
const CATALOG: Partial<Record<Locale, Messages>> = { es }
const LOADERS: Record<Exclude<Locale, 'es'>, () => Promise<Messages>> = {
  ca: () => import('./messages/ca').then((m) => m.ca),
  pt: () => import('./messages/pt').then((m) => m.pt),
  fr: () => import('./messages/fr').then((m) => m.fr),
  en: () => import('./messages/en').then((m) => m.en),
}

/** Carga el catálogo de un idioma (no hace nada si ya está). */
export async function loadLocale(locale: Locale): Promise<void> {
  if (CATALOG[locale]) return
  try {
    CATALOG[locale] = await LOADERS[locale as Exclude<Locale, 'es'>]()
  } catch {
    /* sin el fichero (p. ej. sin conexión en la web): se queda en español */
  }
}
const STORAGE_KEY = 'pm_locale'

function detect(autoDetect: boolean): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    /* sin almacenamiento */
  }
  if (!autoDetect || typeof navigator === 'undefined') return DEFAULT_LOCALE
  return matchLocale(navigator.languages?.length ? navigator.languages : [navigator.language])
}

let current: Locale = DEFAULT_LOCALE
const listeners = new Set<() => void>()

function apply(locale: Locale) {
  current = locale
  setAppLocaleTag(INTL_TAG[locale])
  if (typeof document !== 'undefined') document.documentElement.lang = locale
}

/** Arranque: idioma guardado o el del navegador. */
export function initLocale(autoDetect = AUTO_DETECT_LOCALE): Locale {
  apply(detect(autoDetect))
  return current
}

export function getLocale(): Locale {
  return current
}

export function setLocale(locale: Locale): void {
  if (!isLocale(locale) || locale === current) return
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    /* se mantiene solo en esta sesión */
  }
  apply(locale)
  for (const fn of listeners) fn()
  // Fuel (embebido en /fuel) escucha este evento para cambiar de idioma a la vez.
  try {
    window.dispatchEvent(new CustomEvent('pm-locale-change', { detail: locale }))
  } catch {
    /* sin window (tests de nodo) */
  }
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Avisa cuando cambia el idioma (p. ej. para guardarlo en el perfil). */
export function onLocaleChange(fn: () => void): () => void {
  return subscribe(fn)
}

/** Texto traducido; `{nombre}` se sustituye por `vars.nombre`. Sin traducción → español. */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const text = CATALOG[current]?.[key] ?? es[key] ?? key
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match))
}

/**
 * Como `t`, pero las variables pueden ser elementos (p. ej. `<strong>`): así cada idioma
 * coloca la parte resaltada donde le toca en la frase.
 */
export function tRich(key: MessageKey, vars: Record<string, ReactNode>): ReactNode[] {
  const text = CATALOG[current]?.[key] ?? es[key] ?? key
  return text.split(/(\{\w+\})/g).map((part, i) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1]
    return createElement(Fragment, { key: i }, name && name in vars ? vars[name] : part)
  })
}

/** Hook: devuelve `t` y vuelve a pintar el componente al cambiar de idioma. */
export function useT(): { t: typeof t; tRich: typeof tRich; locale: Locale } {
  const locale = useSyncExternalStore(subscribe, getLocale, getLocale)
  return { t, tRich, locale }
}

/** Solo para tests. */
export function __resetLocaleForTests(locale: Locale = DEFAULT_LOCALE): void {
  apply(locale)
}
