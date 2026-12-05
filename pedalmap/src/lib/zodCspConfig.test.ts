import { describe, expect, it } from 'vitest'
import './zodCspConfig'
import { globalConfig, util } from 'zod/v4/core'

describe('strict CSP compatibility', () => {
  it('disables Zod JIT and avoids the dynamic Function probe', () => {
    expect(globalConfig.jitless).toBe(true)
    expect(util.allowsEval.value).toBe(false)
  })
})
