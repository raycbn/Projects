import { describe, expect, it } from 'vitest'
import { formatMoney, renderWeeklyReport, type WeeklySummary } from './metricsReport'

const empty = (week: string): WeeklySummary => ({
  week,
  total: 0,
  byType: {},
  signupsByMethod: {},
  signupsByFrom: {},
  signupsByCampaign: {},
  startsByProduct: {},
  revenueCents: {},
  failedCents: {},
})

describe('renderWeeklyReport', () => {
  it('pinta tabla, diferencias, dinero y conversión', () => {
    const cur: WeeklySummary = {
      ...empty('2026-W50'),
      total: 7,
      byType: { signup: 4, checkout_completed: 1, trial_started: 1, payment_succeeded: 1 },
      signupsByMethod: { google: 3, email: 1 },
      revenueCents: { eur: 3999 },
    }
    const prev: WeeklySummary = { ...empty('2026-W49'), byType: { signup: 1 } }
    const md = renderWeeklyReport(cur, prev, new Date('2026-12-14T08:00:00Z'))
    expect(md).toContain('# Embudo semanal · 2026-W50')
    expect(md).toContain('| Registros | 4 | +3 |')
    expect(md).toContain('| Ingresos cobrados | 39,99 € | 0,00 € |')
    expect(md).toContain('Registro → checkout: 25 %')
    expect(md).toContain('**Registros por método:** google 3 · email 1')
  })

  it('avisa si la semana viene vacía', () => {
    expect(renderWeeklyReport(empty('2026-W50'))).toContain('Sin eventos esta semana')
  })

  it('formatea euros con coma', () => {
    expect(formatMoney(399)).toBe('3,99 €')
    expect(formatMoney(100, 'usd')).toBe('1,00 USD')
  })
})
