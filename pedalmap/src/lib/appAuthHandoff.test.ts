import { beforeEach, describe, expect, it } from 'vitest'
import {
  appReturnUrl,
  browserLoginUrl,
  decryptHandoff,
  encryptHandoff,
  isHandoffKey,
  newHandoffKey,
  parseAppReturn,
  rememberHandoffKey,
  takeHandoffKey,
} from './appAuthHandoff'
import { enabledAuthProviders } from './authProviders'

describe('appAuthHandoff', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a token and rejects a different key', async () => {
    const key = newHandoffKey()
    expect(isHandoffKey(key)).toBe(true)
    const cipher = await encryptHandoff(key, 'custom.token.value')
    expect(cipher).not.toContain('custom')
    expect(await decryptHandoff(key, cipher)).toBe('custom.token.value')
    await expect(decryptHandoff(newHandoffKey(), cipher)).rejects.toBeTruthy()
  })

  it('builds and parses the app return URL', async () => {
    const url = appReturnUrl('abc_DEF-123')
    expect(url).toBe('pedalmap://auth?ct=abc_DEF-123')
    expect(parseAppReturn(url)).toBe('abc_DEF-123')
    expect(parseAppReturn('pedalmap://shortcut/create_route')).toBeNull()
    expect(parseAppReturn('https://pedalmap.es/auth?ct=x')).toBeNull()
  })

  it('puts the key in the fragment, never in the query', () => {
    const key = newHandoffKey()
    const url = new URL(browserLoginUrl('microsoft', key))
    expect(url.origin).toBe('https://pedalmap.es')
    expect(url.pathname).toBe('/auth/app')
    expect(url.search).not.toContain(key)
    expect(url.hash).toBe(`#k=${key}`)
  })

  it('stores the key once and expires it', () => {
    const key = rememberHandoffKey()
    expect(takeHandoffKey()).toBe(key)
    expect(takeHandoffKey()).toBeNull()
    rememberHandoffKey()
    expect(takeHandoffKey(Date.now() + 31 * 60 * 1000)).toBeNull()
  })
})

describe('enabledAuthProviders', () => {
  it('parses the comma list', () => {
    expect([...enabledAuthProviders('microsoft, emailLink')].sort()).toEqual(['emailLink', 'microsoft'])
    expect(enabledAuthProviders('').size).toBe(0)
    expect(enabledAuthProviders('apple,foo').size).toBe(0)
  })
})
