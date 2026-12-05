/**
 * S06 · Render del resumen semanal del embudo (docs/metrics/AAAA-Www.md).
 * Recibe los agregados que devuelve el Worker (/ops/metrics/weekly): sin uids ni emails.
 */
export type WeeklySummary = {
  week: string
  total: number
  byType: Record<string, number>
  signupsByMethod: Record<string, number>
  signupsByFrom: Record<string, number>
  signupsByCampaign: Record<string, number>
  startsByProduct: Record<string, number>
  revenueCents: Record<string, number>
  failedCents: Record<string, number>
}

const LABELS: Array<[string, string]> = [
  ['signup', 'Registros'],
  ['checkout_completed', 'Checkouts completados'],
  ['trial_started', 'Pruebas iniciadas'],
  ['subscription_started', 'Altas de pago directas'],
  ['trial_converted', 'Pruebas convertidas a pago'],
  ['subscription_canceled', 'Bajas'],
  ['payment_succeeded', 'Cobros'],
  ['payment_failed', 'Pagos fallidos'],
]

export function formatMoney(cents: number, currency = 'eur'): string {
  const value = (cents / 100).toFixed(2).replace('.', ',')
  return currency.toLowerCase() === 'eur' ? `${value} €` : `${value} ${currency.toUpperCase()}`
}

function delta(now: number, before: number | undefined): string {
  if (before === undefined) return '—'
  const d = now - before
  if (d === 0) return '='
  return d > 0 ? `+${d}` : String(d)
}

function pct(part: number, whole: number): string {
  if (!whole) return '—'
  return `${Math.round((part / whole) * 100)} %`
}

function breakdown(title: string, map: Record<string, number>): string[] {
  const rows = Object.entries(map).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  if (!rows.length) return []
  return [`**${title}:** ${rows.map(([k, v]) => `${k} ${v}`).join(' · ')}`, '']
}

function money(map: Record<string, number>): string {
  const rows = Object.entries(map).filter(([, v]) => v)
  if (!rows.length) return formatMoney(0)
  return rows.map(([c, v]) => formatMoney(v, c)).join(' + ')
}

export function renderWeeklyReport(current: WeeklySummary, previous?: WeeklySummary | null, generatedAt = new Date()): string {
  const t = (k: string) => current.byType[k] ?? 0
  const p = (k: string) => previous?.byType[k]
  const lines: string[] = [
    `# Embudo semanal · ${current.week}`,
    '',
    `Generado automáticamente el ${generatedAt.toISOString().slice(0, 10)} desde \`businessEvents\` (webhook de Stripe y registro).`,
    'Solo agregados: sin uids, emails ni nombres.',
    '',
    `| Paso | ${current.week} | vs. ${previous?.week ?? 'semana anterior'} |`,
    '|---|---:|---:|',
    ...LABELS.map(([k, label]) => `| ${label} | ${t(k)} | ${delta(t(k), p(k))} |`),
    `| Ingresos cobrados | ${money(current.revenueCents)} | ${previous ? money(previous.revenueCents) : '—'} |`,
    `| Importe de pagos fallidos | ${money(current.failedCents)} | ${previous ? money(previous.failedCents) : '—'} |`,
    '',
    '## Conversión',
    '',
    `- Registro → checkout: ${pct(t('checkout_completed'), t('signup'))}`,
    `- Prueba → pago (misma semana, orientativo): ${pct(t('trial_converted'), t('trial_started'))}`,
    '',
  ]
  const details = [
    ...breakdown('Registros por método', current.signupsByMethod),
    ...breakdown('Registros por acción de origen', current.signupsByFrom),
    ...breakdown('Registros por campaña', current.signupsByCampaign),
    ...breakdown('Altas por producto/intervalo', current.startsByProduct),
  ]
  if (details.length) lines.push('## Desglose', '', ...details)
  if (!current.total) {
    lines.push('_Sin eventos esta semana. Si no es esperable, revisa el webhook de Stripe y `/me/signup-event`._', '')
  }
  lines.push(
    'Notas: `paywall_shown` (con `reason` y `surface`) se mide en Plausible/GA4 solo con consentimiento; este resumen',
    'cuenta hechos de servidor, que no dependen del consentimiento.',
    '',
  )
  return lines.join('\n')
}
