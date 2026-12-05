import { describe, expect, it } from 'vitest'
import { rememberCampaignFromUrl, rememberedCampaign, signupEventBody } from './businessFunnel'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}

describe('businessFunnel', () => {
  it('guarda la primera utm_campaign válida de la sesión', () => {
    const storage = memoryStorage()
    rememberCampaignFromUrl('?utm_source=ig&utm_campaign=Reyes_2027', storage)
    rememberCampaignFromUrl('?utm_campaign=otra', storage)
    expect(rememberedCampaign(storage)).toBe('reyes_2027')
  })

  it('ignora campañas con caracteres raros', () => {
    const storage = memoryStorage()
    rememberCampaignFromUrl('?utm_campaign=%3Cscript%3E', storage)
    expect(rememberedCampaign(storage)).toBeUndefined()
  })

  it('el cuerpo solo lleva método, origen y campaña', () => {
    expect(signupEventBody('google')).toEqual({ method: 'google' })
    expect(signupEventBody('email', 'save', 'reyes')).toEqual({ method: 'email', from: 'save', campaign: 'reyes' })
  })
})
