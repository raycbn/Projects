import { afterEach, describe, expect, it } from 'vitest'
import { APP_LOCALE } from '@/lib/locale'
import { __resetLocaleForTests, getLocale, setLocale, t, loadLocale } from './i18n'
import { LOCALES, matchLocale } from './locales'
import { es } from './messages/es'
import { ca } from './messages/ca'
import { pt } from './messages/pt'
import { fr } from './messages/fr'
import { en } from './messages/en'

afterEach(() => {
  localStorage.clear()
  __resetLocaleForTests('es')
})

describe('matchLocale', () => {
  it('picks the first supported language', () => {
    expect(matchLocale(['fr-FR', 'en'])).toBe('fr')
    expect(matchLocale(['pt-BR'])).toBe('pt')
    expect(matchLocale(['ca-AD', 'es'])).toBe('ca')
    expect(matchLocale(['de-DE', 'en-US'])).toBe('en')
  })

  it('maps regional Spanish languages and defaults to Spanish', () => {
    expect(matchLocale(['gl-ES'])).toBe('es')
    expect(matchLocale(['eu'])).toBe('es')
    expect(matchLocale(['ja-JP'])).toBe('es')
  })
})

describe('t / setLocale', () => {
  it('translates and updates the format locale', async () => {
    expect(t('nav.myRoutes')).toBe('Mis rutas')
    await loadLocale('fr')
    setLocale('fr')
    expect(getLocale()).toBe('fr')
    expect(t('nav.myRoutes')).toBe('Mes itinéraires')
    expect(APP_LOCALE).toBe('fr-FR')
    expect(document.documentElement.lang).toBe('fr')
    expect(localStorage.getItem('pm_locale')).toBe('fr')
  })
})

describe('catalog', () => {
  const catalogs = { es, ca, pt, fr, en }
  it('has every language and no empty text', () => {
    expect(Object.keys(catalogs).sort()).toEqual([...LOCALES].sort())
    for (const [code, messages] of Object.entries(catalogs)) {
      for (const key of Object.keys(es)) {
        expect((messages as Record<string, string>)[key], `${code}:${key}`).toBeTruthy()
      }
    }
  })

  it('keeps the same {placeholders} as Spanish', () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
    for (const [code, messages] of Object.entries(catalogs)) {
      for (const [key, text] of Object.entries(es)) {
        expect(vars((messages as Record<string, string>)[key]), `${code}:${key}`).toBe(vars(text))
      }
    }
  })
})

describe('initLocale', () => {
  it('always honours a saved choice; browser detection only when enabled', async () => {
    const { initLocale } = await import('./i18n')
    localStorage.setItem('pm_locale', 'ca')
    expect(initLocale(false)).toBe('ca')
    localStorage.clear()
    expect(initLocale(false)).toBe('es')
  })
})
