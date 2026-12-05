import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose'
import { BUSINESS_EVENT_TYPES, type BusinessEventType } from './businessEvents'
import { getAccessToken, isoWeekKey, parseServiceAccount } from './firestore'
import type { Env } from './types'
import { json } from './types'

/**
 * Resumen semanal del embudo (S06) para `docs/metrics/`.
 *
 * Lo pide el workflow «PedalMap · métricas semanales» con un token OIDC de GitHub
 * Actions (sin secretos nuevos): solo el repo raycbn/Projects en master puede leerlo.
 * Devuelve agregados, nunca uids ni datos personales.
 */

export const METRICS_OIDC_AUDIENCE = 'pedalmap-api-metrics'
const GITHUB_OIDC_ISSUER = 'https://token.actions.githubusercontent.com'
const githubJwks = createRemoteJWKSet(new URL(`${GITHUB_OIDC_ISSUER}/.well-known/jwks`))

export function isAllowedGithubClaims(payload: JWTPayload): boolean {
  return payload.repository === 'raycbn/Projects' && payload.ref === 'refs/heads/master'
}

export async function verifyGithubOidc(authHeader: string | null): Promise<boolean> {
  if (!authHeader?.startsWith('Bearer ')) return false
  try {
    const { payload } = await jwtVerify(authHeader.slice('Bearer '.length), githubJwks, {
      issuer: GITHUB_OIDC_ISSUER,
      audience: METRICS_OIDC_AUDIENCE,
    })
    return isAllowedGithubClaims(payload)
  } catch {
    return false
  }
}

export type WeeklySummary = {
  week: string
  total: number
  byType: Record<BusinessEventType, number>
  signupsByMethod: Record<string, number>
  signupsByFrom: Record<string, number>
  signupsByCampaign: Record<string, number>
  startsByProduct: Record<string, number>
  revenueCents: Record<string, number>
  failedCents: Record<string, number>
}

type FsValue = { stringValue?: string; integerValue?: string; doubleValue?: number }
type FsDoc = { fields?: Record<string, FsValue> }

function str(doc: FsDoc, key: string): string | undefined {
  return doc.fields?.[key]?.stringValue
}

function num(doc: FsDoc, key: string): number {
  const v = doc.fields?.[key]
  if (!v) return 0
  if (v.integerValue !== undefined) return Number(v.integerValue) || 0
  if (typeof v.doubleValue === 'number') return v.doubleValue
  return 0
}

function bump(map: Record<string, number>, key: string | undefined, by = 1): void {
  const k = key || 'desconocido'
  map[k] = (map[k] ?? 0) + by
}

/** Pure aggregation of raw Firestore documents into the weekly summary. */
export function summarizeBusinessEvents(week: string, docs: FsDoc[]): WeeklySummary {
  const byType = Object.fromEntries(BUSINESS_EVENT_TYPES.map((t) => [t, 0])) as Record<BusinessEventType, number>
  const summary: WeeklySummary = {
    week,
    total: 0,
    byType,
    signupsByMethod: {},
    signupsByFrom: {},
    signupsByCampaign: {},
    startsByProduct: {},
    revenueCents: {},
    failedCents: {},
  }
  for (const doc of docs) {
    const type = str(doc, 'type') as BusinessEventType | undefined
    if (!type || !(type in byType)) continue
    summary.total += 1
    byType[type] += 1
    if (type === 'signup') {
      bump(summary.signupsByMethod, str(doc, 'method'))
      bump(summary.signupsByFrom, str(doc, 'from') ?? 'directo')
      bump(summary.signupsByCampaign, str(doc, 'campaign') ?? 'sin campaña')
    }
    if (type === 'trial_started' || type === 'subscription_started') {
      bump(summary.startsByProduct, `${str(doc, 'product') ?? 'solo'}/${str(doc, 'interval') ?? '?'}`)
    }
    if (type === 'payment_succeeded') bump(summary.revenueCents, str(doc, 'currency') ?? 'eur', num(doc, 'amountCents'))
    if (type === 'payment_failed') bump(summary.failedCents, str(doc, 'currency') ?? 'eur', num(doc, 'amountCents'))
  }
  return summary
}

/** ISO week before `d` (the week that has just finished on a Monday run). */
export function previousIsoWeek(d = new Date()): string {
  return isoWeekKey(new Date(d.getTime() - 7 * 24 * 60 * 60 * 1000))
}

export async function fetchWeeklySummary(env: Env, week: string): Promise<WeeklySummary> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new Error('FIREBASE_SERVICE_ACCOUNT missing')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'businessEvents' }],
          where: { fieldFilter: { field: { fieldPath: 'week' }, op: 'EQUAL', value: { stringValue: week } } },
          limit: 5000,
        },
      }),
    },
  )
  if (!res.ok) {
    const t = await res.text().catch(() => '')
    throw new Error(`businessEvents query failed: ${res.status} ${t.slice(0, 200)}`)
  }
  const rows = (await res.json()) as Array<{ document?: FsDoc }>
  return summarizeBusinessEvents(
    week,
    rows.map((r) => r.document).filter((d): d is FsDoc => Boolean(d)),
  )
}

const WEEK_RE = /^\d{4}-W\d{2}$/

/** GET /ops/metrics/weekly?week=AAAA-Www (default: last finished week). */
export async function handleWeeklyMetrics(request: Request, env: Env): Promise<Response> {
  if (!(await verifyGithubOidc(request.headers.get('Authorization')))) {
    return json({ error: 'forbidden' }, 403)
  }
  const requested = new URL(request.url).searchParams.get('week')
  const week = requested && WEEK_RE.test(requested) ? requested : previousIsoWeek()
  try {
    return json(await fetchWeeklySummary(env, week))
  } catch (err) {
    console.error('[metrics weekly] failed', { errorName: err instanceof Error ? err.name : 'UnknownError' })
    return json({ error: 'metrics_unavailable' }, 503)
  }
}
