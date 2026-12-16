import { describe, expect, it } from 'vitest'
import { breaches, latestDailyEnd, renderReport, summarize, THRESHOLDS, toDate } from './play-vitals-lib.mjs'

const row = (rate: number, users: number, metric = 'userPerceivedCrashRate') => ({
  metrics: [
    { metric, decimalValue: { value: String(rate) } },
    { metric: 'distinctUsers', decimalValue: { value: String(users) } },
  ],
})

describe('Android vitals (A02)', () => {
  it('calcula la media ponderada por usuarios e ignora días sin datos', () => {
    const s = summarize([row(0.02, 10), row(0, 30), { metrics: [] }], 'userPerceivedCrashRate')
    expect(s.days).toBe(2)
    expect(s.users).toBe(40)
    expect(s.rate).toBeCloseTo(0.005)
    expect(summarize([], 'userPerceivedCrashRate').rate).toBeNull()
  })

  it('usa la frescura diaria del metric set y resta días en UTC', () => {
    const set = { freshnessInfo: { freshnesses: [{ aggregationPeriod: 'HOURLY', latestEndTime: { year: 2026, month: 12, day: 15 } }, { aggregationPeriod: 'DAILY', latestEndTime: { year: 2026, month: 12, day: 14, timeZone: {} } }] } }
    expect(latestDailyEnd(set)).toEqual({ year: 2026, month: 12, day: 14 })
    expect(latestDailyEnd({})).toBeNull()
    expect(toDate(new Date(Date.UTC(2026, 0, 3)), -5)).toEqual({ year: 2025, month: 12, day: 29 })
  })

  it('marca lo que supera los umbrales de Play', () => {
    const ok = { crash: { days: 1, users: 5, rate: 0.001 }, anr: { days: 1, users: 5, rate: null } }
    const bad = { ...ok, anr: { days: 1, users: 5, rate: THRESHOLDS.userPerceivedAnrRate * 2 } }
    expect(breaches(ok)).toBe(false)
    expect(breaches(bad)).toBe(true)
    const md = renderReport({ ...bad, issues: [{ type: 'CRASH', cause: 'java.lang.NullPointerException', errorReportCount: '3' }], window: '1/12/2026 – 14/12/2026' })
    expect(md).toContain('0,10 %')
    expect(md).toContain('⚠️ por encima del umbral de Play')
    expect(md).toContain('java.lang.NullPointerException (3 informes)')
    expect(renderReport({ ...ok, window: 'x' })).toContain('sin datos')
  })
})
