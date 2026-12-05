import { describe, expect, it } from 'vitest'
import { handleWeeklyMetrics, isAllowedGithubClaims, previousIsoWeek, summarizeBusinessEvents } from './businessMetrics'
import type { Env } from './types'

const s = (v: string) => ({ stringValue: v })
const n = (v: number) => ({ integerValue: String(v) })

describe('summarizeBusinessEvents', () => {
  it('agrega por tipo, origen del registro y dinero sin exponer uids', () => {
    const out = summarizeBusinessEvents('2026-W49', [
      { fields: { type: s('signup'), uid: s('a'), method: s('google'), from: s('save') } },
      { fields: { type: s('signup'), uid: s('b'), method: s('email'), campaign: s('reyes') } },
      { fields: { type: s('trial_started'), uid: s('a'), product: s('solo'), interval: s('year') } },
      { fields: { type: s('payment_succeeded'), uid: s('c'), amountCents: n(399), currency: s('eur') } },
      { fields: { type: s('payment_succeeded'), uid: s('d'), amountCents: n(3999), currency: s('eur') } },
      { fields: { type: s('payment_failed'), uid: s('e'), amountCents: n(399), currency: s('eur') } },
      { fields: { type: s('otra_cosa') } },
    ])
    expect(out.total).toBe(6)
    expect(out.byType.signup).toBe(2)
    expect(out.byType.subscription_canceled).toBe(0)
    expect(out.signupsByMethod).toEqual({ google: 1, email: 1 })
    expect(out.signupsByFrom).toEqual({ save: 1, directo: 1 })
    expect(out.signupsByCampaign).toEqual({ 'sin campaña': 1, reyes: 1 })
    expect(out.startsByProduct).toEqual({ 'solo/year': 1 })
    expect(out.revenueCents).toEqual({ eur: 4398 })
    expect(out.failedCents).toEqual({ eur: 399 })
    expect(JSON.stringify(out)).not.toContain('"a"')
  })
})

describe('acceso', () => {
  it('solo master de raycbn/Projects', () => {
    expect(isAllowedGithubClaims({ repository: 'raycbn/Projects', ref: 'refs/heads/master' })).toBe(true)
    expect(isAllowedGithubClaims({ repository: 'raycbn/Projects', ref: 'refs/heads/growth/x' })).toBe(false)
    expect(isAllowedGithubClaims({ repository: 'otro/Projects', ref: 'refs/heads/master' })).toBe(false)
  })

  it('rechaza peticiones sin token OIDC válido', async () => {
    const res = await handleWeeklyMetrics(new Request('https://api.test/ops/metrics/weekly'), {} as Env)
    expect(res.status).toBe(403)
    const res2 = await handleWeeklyMetrics(
      new Request('https://api.test/ops/metrics/weekly', { headers: { Authorization: 'Bearer no.es.valido' } }),
      {} as Env,
    )
    expect(res2.status).toBe(403)
  })

  it('el lunes resume la semana anterior', () => {
    expect(previousIsoWeek(new Date('2026-12-07T06:00:00Z'))).toBe('2026-W49')
  })
})
