// A02 · Funciones puras del informe de Android vitals (Play Developer Reporting API).
// Umbrales de «mal comportamiento» de Google Play (todos los dispositivos):
// fallos percibidos por el usuario 1,09 % y ANR percibidos 0,47 %.
export const THRESHOLDS = { userPerceivedCrashRate: 0.0109, userPerceivedAnrRate: 0.0047 }

/** {year,month,day} de una fecha UTC, desplazada `days` días. */
export function toDate(d, days = 0) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days))
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() }
}

/** Fin del intervalo diario consultable según `freshnesses` del metric set (o null). */
export function latestDailyEnd(metricSet) {
  const f = (metricSet?.freshnessInfo?.freshnesses || []).find((x) => x.aggregationPeriod === 'DAILY')
  const e = f?.latestEndTime
  return e ? { year: e.year, month: e.month, day: e.day } : null
}

/** Media ponderada por usuarios de una métrica en las filas diarias. */
export function summarize(rows = [], metric) {
  let users = 0
  let weighted = 0
  let days = 0
  for (const row of rows) {
    const values = Object.fromEntries((row.metrics || []).map((m) => [m.metric, Number(m.decimalValue?.value ?? NaN)]))
    const v = values[metric]
    const u = values.distinctUsers
    if (!Number.isFinite(v) || !Number.isFinite(u)) continue
    users += u
    weighted += v * u
    days += 1
  }
  return { days, users, rate: users > 0 ? weighted / users : null }
}

const pct = (r) => (r == null ? 'sin datos' : `${(r * 100).toFixed(2).replace('.', ',')} %`)

/** Informe en Markdown (español) para el resumen del job. */
export function renderReport({ crash, anr, issues = [], window }) {
  const lines = [`## Android vitals · com.pedalmap.app`, '', `Ventana: ${window}`, '']
  const row = (name, s, limit) => {
    const flag = s.rate == null ? '—' : s.rate > limit ? '⚠️ por encima del umbral de Play' : '✅'
    return `| ${name} | ${pct(s.rate)} | ${pct(limit)} | ${s.users} | ${flag} |`
  }
  lines.push('| Métrica | Valor | Umbral | Usuarios·día | Estado |', '|---|---|---|---|---|')
  lines.push(row('Fallos percibidos', crash, THRESHOLDS.userPerceivedCrashRate))
  lines.push(row('ANR percibidos', anr, THRESHOLDS.userPerceivedAnrRate))
  lines.push('')
  if (issues.length) {
    lines.push('### Errores principales', '')
    for (const i of issues.slice(0, 5)) {
      lines.push(`- ${i.type || 'ERROR'} · ${i.cause || i.location || i.name} (${i.errorReportCount ?? '?'} informes)`)
    }
  } else {
    lines.push('Sin errores agrupados en el periodo.')
  }
  return lines.join('\n')
}

/** true si alguna métrica supera el umbral de Play. */
export function breaches({ crash, anr }) {
  return (
    (crash.rate != null && crash.rate > THRESHOLDS.userPerceivedCrashRate) ||
    (anr.rate != null && anr.rate > THRESHOLDS.userPerceivedAnrRate)
  )
}
