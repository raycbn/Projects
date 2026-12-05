import { describe, expect, it } from 'vitest'
import { isSocialScheduleEnabled } from './index'
import type { Env } from './types'

describe('social schedule safety gate', () => {
  it('keeps scheduled Instagram publishing disabled by default', () => {
    expect(isSocialScheduleEnabled({} as Env)).toBe(false)
    expect(isSocialScheduleEnabled({ SOCIAL_SCHEDULE_ENABLED: 'false' } as Env)).toBe(false)
    expect(isSocialScheduleEnabled({ SOCIAL_SCHEDULE_ENABLED: 'TRUE' } as Env)).toBe(false)
  })

  it('requires explicit opt-in to enable scheduled publishing', () => {
    expect(isSocialScheduleEnabled({ SOCIAL_SCHEDULE_ENABLED: 'true' } as Env)).toBe(true)
  })
})
