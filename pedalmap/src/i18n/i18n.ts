import { createElement, Fragment, useSyncExternalStore, type ReactNode } from 'react'
import { setAppLocaleTag } from '@/lib/locale'
import { AUTO_DETECT_LOCALE, DEFAULT_LOCALE, INTL_TAG, isLocale, matchLocale, type Locale } from './locales'
import { es, type MessageKey, type Messages } from './messages/es'

/**
 * El español va en el bundle principal; los demás idiomas se descargan solo si hacen falta
 * (S17: ~120 KB gzip menos en la ruta crítica). Mientras llegan, `t` cae al español.
 */
const LOADERS: Record<Exclude<Locale, 'es'>, () => Promise<Messages>> = {
  ca: () => import('./messages/ca').then((m) => m.ca),
  pt: () => import('./messages/pt').then((m) => m.pt),
  fr: () => import('./messages/fr').then((m) => m.fr),
  en: () => import('./messages/en').then((m) => m.en),
}
const CATALOG: Partial<Record<Locale, Messages>> = { es }
const pending = new Map<Locale, Promise<void>>()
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
/** Cambia con el idioma y cuando llega su catálogo: es lo que vigila `useT`. */
let version = 0
const listeners = new Set<() => void>()

function notify() {
  version += 1
  for (const fn of listeners) fn()
}

function apply(locale: Locale) {
  current = locale
  setAppLocaleTag(INTL_TAG[locale])
  if (typeof document !== 'undefined') document.documentElement.lang = locale
}

/** ¿Está ya descargado el catálogo de ese idioma? */
export function isLocaleLoaded(locale: Locale = current): boolean {
  return Boolean(CATALOG[locale])
}

/**
 * Descarga (una vez) el catálogo de un idioma. Al llegar, si es el idioma activo, vuelve a
 * pintar. Si falla la red, se queda en español y se puede reintentar más tarde.
 */
export function loadLocaleMessages(locale: Locale): Promise<void> {
  if (CATALOG[locale] || locale === 'es') return Promise.resolve()
  let task = pending.get(locale)
  if (!task) {
    task = LOADERS[locale]()
      .then((messages) => {
        CATALOG[locale] = messages
        if (current === locale) notify()
      })
      .catch(() => {
        /* sin red: seguimos en español */
      })
      .finally(() => pending.delete(locale))
    pending.set(locale, task)
  }
  return task
}

/** Arranque: idioma guardado o el del navegador (su catálogo empieza a descargarse). */
export function initLocale(autoDetect = AUTO_DETECT_LOCALE): Locale {
  apply(detect(autoDetect))
  void loadLocaleMessages(current)
  return current
}

/** Resuelve cuando el catálogo del idioma activo está listo (o tras `timeoutMs`). */
export function whenLocaleReady(timeoutMs = 1500): Promise<void> {
  if (isLocaleLoaded()) return Promise.resolve()
  return Promise.race([
    loadLocaleMessages(current),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ])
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
  void loadLocaleMessages(locale)
  notify()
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

function getVersion(): number {
  return version
}

/** Hook: devuelve `t` y vuelve a pintar el componente al cambiar de idioma. */
export function useT(): { t: typeof t; tRich: typeof tRich; locale: Locale } {
  useSyncExternalStore(subscribe, getVersion, getVersion)
  return { t, tRich, locale: current }
}

/** Solo para tests. */
export function __resetLocaleForTests(locale: Locale = DEFAULT_LOCALE): void {
  apply(locale)
}
