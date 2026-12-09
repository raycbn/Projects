import { describe, expect, it } from 'vitest'
import { normalizeEmailLocale, userLocale } from './emailLocale'
import { lifecycleEmail, LIFECYCLE_KINDS } from './lifecycleEmails'
import { alertCopy } from './alertsI18n'
import { giftCodeEmail, giftCheckoutParams } from './giftCards'

describe('idioma de los correos', () => {
  it('normaliza y cae a español', () => {
    expect(normalizeEmailLocale('fr')).toBe('fr')
    expect(normalizeEmailLocale('pt-BR')).toBe('pt')
    expect(normalizeEmailLocale('de')).toBe('es')
    expect(normalizeEmailLocale(undefined)).toBe('es')
    expect(userLocale({ fields: { locale: { stringValue: 'en' } } })).toBe('en')
    expect(userLocale(null)).toBe('es')
  })

  it('cada correo de ciclo de vida existe en todos los idiomas y sin texto español fuera de es', () => {
    for (const kind of LIFECYCLE_KINDS) {
      const es = lifecycleEmail(kind, { appUrl: 'https://pedalmap.es', trialEnd: 1798761600, amountCents: 499 })
      for (const locale of ['ca', 'pt', 'fr', 'en'] as const) {
        const m = lifecycleEmail(kind, { appUrl: 'https://pedalmap.es', trialEnd: 1798761600, amountCents: 499 }, locale)
        expect(m.subject).not.toBe(es.subject)
        expect(m.text).toContain('https://pedalmap.es')
      }
    }
    expect(lifecycleEmail('welcome', { appUrl: 'https://pedalmap.es' }, 'en').subject).toBe('Welcome to PedalMap 🚴')
    expect(lifecycleEmail('payment_failed', { appUrl: 'https://pedalmap.es', amountCents: 499, currency: 'eur' }, 'en').text).toContain('€4.99')
  })

  it('avisos y tarjeta regalo en el idioma del destinatario', () => {
    expect(alertCopy('fr').followSubject('Ana')).toBe('PedalMap · Ana vous suit')
    expect(alertCopy('es').cheersSubject('Ana')).toBe('PedalMap · Ana te dio Cheers 🙌')
    const gift = giftCodeEmail({ to: 'a@b.co', code: 'PM-AAAA-BBBB-CCCC', appUrl: 'https://pedalmap.es', locale: 'pt' })
    expect(gift.subject).toBe('O teu cartão-presente PedalMap Premium: PM-AAAA-BBBB-CCCC')
    expect(gift.html).toContain('lang="pt"')
    expect(giftCheckoutParams({ uid: 'u', appUrl: 'https://pedalmap.es', locale: 'ca' }).locale).toBe('es')
    expect(giftCheckoutParams({ uid: 'u', appUrl: 'https://pedalmap.es', locale: 'fr' })['metadata[locale]']).toBe('fr')
  })
})
