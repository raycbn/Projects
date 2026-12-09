import { describe, expect, it } from 'vitest'
import { isAutomatedTestAccount } from './automatedAccounts'

describe('isAutomatedTestAccount', () => {
  it('flags Play pre-launch report accounts', () => {
    expect(isAutomatedTestAccount('lancearmstrong.22951@gmail.com')).toBe(true)
    expect(isAutomatedTestAccount('AndyWells.10634@gmail.com')).toBe(true)
    expect(isAutomatedTestAccount('robot@cloudtestlabaccounts.com')).toBe(true)
  })

  it('leaves real-looking accounts alone', () => {
    expect(isAutomatedTestAccount('mguindeo@gmail.com')).toBe(false)
    expect(isAutomatedTestAccount('joanventura15@gmail.com')).toBe(false)
    expect(isAutomatedTestAccount('juan.perez.12345@gmail.com')).toBe(false)
    expect(isAutomatedTestAccount('ana.12345@hotmail.com')).toBe(false)
    expect(isAutomatedTestAccount('ana.1234@gmail.com')).toBe(false)
    expect(isAutomatedTestAccount(null)).toBe(false)
  })
})
