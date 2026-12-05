/**
 * S06 · Escribe docs/metrics/AAAA-Www.md con el embudo de la semana ISO terminada.
 *
 * Uso (GitHub Actions, workflow «PedalMap · métricas semanales»):
 *   METRICS_TOKEN=<token OIDC de GitHub> vite-node scripts/metrics-weekly.ts [AAAA-Www]
 * El Worker solo acepta tokens OIDC de raycbn/Projects en master: no hay secretos nuevos.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderWeeklyReport, type WeeklySummary } from '../src/lib/metricsReport'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'docs', 'metrics')
const api = (process.env.PEDALMAP_API_URL || 'https://pedalmap-api.broken-dietician.workers.dev').replace(/\/+$/, '')
const token = process.env.METRICS_TOKEN

function isoWeekKey(d: Date): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

function weekBefore(week: string): string {
  const [y, w] = week.split('-W').map(Number)
  // Thursday of ISO week w, minus 7 days.
  const jan4 = new Date(Date.UTC(y, 0, 4))
  const thursday = new Date(jan4.getTime() + ((w - 1) * 7 + (4 - (jan4.getUTCDay() || 7))) * 86400000)
  return isoWeekKey(new Date(thursday.getTime() - 7 * 86400000))
}

async function fetchWeek(week: string): Promise<WeeklySummary> {
  const res = await fetch(`${api}/ops/metrics/weekly?week=${encodeURIComponent(week)}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`Worker respondió ${res.status} para ${week}: ${(await res.text()).slice(0, 200)}`)
  return (await res.json()) as WeeklySummary
}

async function main() {
  if (!token) throw new Error('Falta METRICS_TOKEN (token OIDC de GitHub Actions).')
  const week = process.argv[2] || weekBefore(isoWeekKey(new Date()))
  if (!/^\d{4}-W\d{2}$/.test(week)) throw new Error(`Semana no válida: ${week}`)
  const current = await fetchWeek(week)
  const previous = await fetchWeek(weekBefore(week)).catch(() => null)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, `${week}.md`), renderWeeklyReport(current, previous))

  const weeks = readdirSync(outDir)
    .filter((f) => /^\d{4}-W\d{2}\.md$/.test(f))
    .sort()
    .reverse()
  const readmePath = join(outDir, 'README.md')
  const MARK = '<!-- semanas -->'
  const readme = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : `# Métricas del embudo\n\n${MARK}\n`
  const head = readme.includes(MARK) ? readme.slice(0, readme.indexOf(MARK)) : `${readme.trimEnd()}\n\n`
  writeFileSync(readmePath, `${head}${MARK}\n\n${weeks.map((f) => `- [${f.replace('.md', '')}](./${f})`).join('\n')}\n`)
  console.log(`docs/metrics/${week}.md escrito (${current.total} eventos).`)
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
