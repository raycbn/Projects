import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { usePageMeta } from '@/hooks/usePageMeta'
import {
  gpsSyncService,
  type GpsProviderId,
  type GpsProviderStatus,
} from '@/services/GpsSyncService'
import { stravaService } from '@/services/StravaService'
import { healthConnectService } from '@/services/HealthConnectService'
import { activityRepository } from '@/services/ActivityRepository'
import { useT } from '@/i18n/i18n'

/**
 * Single-purpose screen: how to get rides into PedalMap.
 * Wires official Wahoo OAuth when Worker secrets exist.
 */
export function ConnectGpsPage() {
  const { t } = useT()
  usePageMeta({
    title: `${t('connect.title')} | PedalMap`,
    description: t('connect.metaDesc'),
    path: '/actividades/conectar',
    noindex: true,
  })

  const { user } = useAuth()
  const [providers, setProviders] = useState<GpsProviderStatus[]>([])
  const [busy, setBusy] = useState<GpsProviderId | 'cloud' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [cloudConnected, setCloudConnected] = useState(false)
  const [cloudConfigured, setCloudConfigured] = useState(false)
  const [hc, setHc] = useState<Awaited<ReturnType<typeof healthConnectService.availability>>>(null)

  useEffect(() => {
    void healthConnectService.availability().then(setHc)
  }, [])

  async function connectHealth() {
    if (!user || user.isAnonymous) return
    setBusy('cloud')
    setMessage(null)
    try {
      if (hc?.status === 'update_required') {
        await healthConnectService.openSettings()
        return
      }
      const granted = hc?.granted || (await healthConnectService.connect())
      if (!granted) {
        setMessage(t('connect.hcNoPermission'))
        return
      }
      setHc((prev) => (prev ? { ...prev, granted: true } : prev))
      const r = await healthConnectService.syncRecent((input) => activityRepository.importFinished(user.uid, input), new Set())
      setMessage(
        t('connect.hcImported', { n: r.imported }) +
          (r.consentRequired ? ` · ${t('connect.hcConsent', { n: r.consentRequired })}` : ''),
      )
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.hcReadError'))
    } finally {
      setBusy(null)
    }
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!user || user.isAnonymous) return
      try {
        if (gpsSyncService.isApiReady()) {
          const st = await gpsSyncService.status()
          if (!cancelled) setProviders(st)
        }
        if (stravaService.isApiReady()) {
          const st = await stravaService.status()
          if (!cancelled) {
            setCloudConfigured(st.configured)
            setCloudConnected(st.connected)
          }
        }
      } catch (err) {
        console.warn('[connect-gps]', err)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user])

  const brand = (id: 'wahoo' | 'polar', label: string): GpsProviderStatus =>
    providers.find((p) => p.id === id) ??
    ({ id, label, configured: id === 'wahoo', connected: false, externalUserId: null } satisfies GpsProviderStatus)
  const brands = [
    { status: brand('wahoo', 'Wahoo'), hint: t('connect.wahooHint') },
    { status: brand('polar', 'Polar'), hint: t('connect.polarHint') },
  ].filter((b) => b.status.configured || b.status.connected)

  async function connect(provider: GpsProviderId) {
    setBusy(provider)
    setMessage(null)
    try {
      if (!gpsSyncService.isApiReady()) {
        throw new Error(t('connect.noApi'))
      }
      const { url } = await gpsSyncService.startConnect(provider)
      window.location.href = url
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.openError'))
      setBusy(null)
    }
  }

  async function disconnect(provider: GpsProviderId) {
    setBusy(provider)
    try {
      await gpsSyncService.disconnect(provider)
      setProviders((prev) =>
        prev.map((p) => (p.id === provider ? { ...p, connected: false, externalUserId: null } : p)),
      )
      setMessage(t('connect.disconnected', { provider }))
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.disconnectError'))
    } finally {
      setBusy(null)
    }
  }

  async function sync(provider: GpsProviderId) {
    setBusy(provider)
    try {
      const result = await gpsSyncService.sync(provider)
      setMessage(t('connect.syncResult', { imported: result.imported, skipped: result.skipped }))
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.syncError'))
    } finally {
      setBusy(null)
    }
  }

  async function connectCloud() {
    setBusy('cloud')
    try {
      const { url } = await stravaService.startConnect()
      window.location.assign(url)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('connect.bridgeError'))
      setBusy(null)
    }
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10 pb-28">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">
        {t('connect.kicker')}
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-[var(--color-forest)]">
        {t('connect.title')}
      </h1>
      <p className="mt-2 text-[var(--color-stone)]">
        {t('connect.intro')}
      </p>

      {!user || user.isAnonymous ? (
        <p className="mt-6 text-sm text-[var(--color-stone)]">
          <Link to="/login" className="font-semibold text-[var(--color-trail)]">
            {t('connect.signIn')}
          </Link>{' '}
          {t('connect.signInRest')}
        </p>
      ) : null}

      {message ? (
        <p className="mt-4 rounded-xl bg-[var(--color-mist)] px-3 py-2 text-sm text-[var(--color-forest)]">
          {message}
        </p>
      ) : null}

      <ul className="mt-8 space-y-4">
        <li className="rounded-3xl bg-white/80 p-5 ring-1 ring-[var(--color-fog)]">
          <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">
            {t('connect.phoneGps')}
          </h2>
          <p className="mt-1 text-sm text-[var(--color-stone)]">
            {t('connect.phoneGpsBody')}
          </p>
          <Link to="/actividad" className="mt-4 inline-block">
            <Button>{t('connect.startRecording')}</Button>
          </Link>
        </li>

        {brands.map(({ status: p, hint }) => (
          <li key={p.id} className="rounded-3xl bg-[var(--color-forest)] p-5 text-white">
            <h2 className="font-display text-xl font-bold">{p.label}</h2>
            <p className="mt-1 text-sm text-white/80">
              {p.connected ? t('connect.connected') : `${hint} ${t('connect.authorizeOnce')}`}
            </p>
            {user && !user.isAnonymous ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {p.connected ? (
                  <>
                    <Button type="button" variant="secondary" disabled={busy === p.id} onClick={() => void sync(p.id)}>
                      {busy === p.id ? t('connect.syncing') : t('connect.fetchRides')}
                    </Button>
                    <Button type="button" variant="ghost" disabled={busy === p.id} onClick={() => void disconnect(p.id)}>
                      {t('connect.disconnect')}
                    </Button>
                  </>
                ) : (
                  <Button type="button" disabled={busy === p.id} onClick={() => void connect(p.id)}>
                    {busy === p.id ? t('connect.opening', { name: p.label }) : t('connect.connectTo', { name: p.label })}
                  </Button>
                )}
              </div>
            ) : null}
          </li>
        ))}

        {hc && hc.declared && hc.status !== 'unavailable' ? (
          <li className="rounded-3xl bg-white/80 p-5 ring-1 ring-[var(--color-fog)]">
            <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">{t('connect.hcTitle')}</h2>
            <p className="mt-1 text-sm text-[var(--color-stone)]">
              {hc.granted
                ? t('connect.hcConnected')
                : t('connect.hcIntro')}
            </p>
            {user && !user.isAnonymous ? (
              <Button className="mt-4" disabled={busy === 'cloud'} onClick={() => void connectHealth()}>
                {busy === 'cloud'
                  ? t('connect.reading')
                  : hc.status === 'update_required'
                    ? t('connect.hcUpdate')
                    : hc.granted
                      ? t('connect.fetchRides')
                      : t('connect.connectTo', { name: 'Health Connect' })}
              </Button>
            ) : null}
          </li>
        ) : null}

        <li className="rounded-3xl bg-white/80 p-5 ring-1 ring-[var(--color-fog)]">
          <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">
            {t('connect.importTitle')}
          </h2>
          <p className="mt-1 text-sm text-[var(--color-stone)]">
            {t('connect.importBody')}
          </p>
          <Link to="/actividades#importar" className="mt-4 inline-block">
            <Button variant="secondary">{t('connect.goImport')}</Button>
          </Link>
        </li>

        <li className="rounded-3xl bg-white/80 p-5 ring-1 ring-[var(--color-fog)]">
          <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">
            Garmin, COROS, Suunto, iGPSPORT…
          </h2>
          <p className="mt-1 text-sm text-[var(--color-stone)]">
            {cloudConfigured
              ? cloudConnected
                ? t('connect.stravaOn')
                : t('connect.stravaOff')
              : t('connect.stravaUnavailable')}
          </p>
          {user && !user.isAnonymous && cloudConfigured ? (
            <div className="mt-4">
              {cloudConnected ? (
                <p className="text-sm font-semibold text-[var(--color-trail)]">{t('connect.bridgeOn')}</p>
              ) : (
                <Button disabled={busy === 'cloud'} onClick={() => void connectCloud()}>
                  {busy === 'cloud' ? t('connect.openingShort') : t('connect.enableSync')}
                </Button>
              )}
            </div>
          ) : null}
          <Link to="/ruta" className="mt-4 inline-block text-sm font-semibold text-[var(--color-trail)]">
            {t('connect.exportRoute')} →
          </Link>
        </li>
      </ul>

      <Link
        to="/actividades"
        className="mt-8 inline-block text-sm font-semibold text-[var(--color-trail)] underline-offset-2 hover:underline"
      >
        ← {t('connect.backToActivities')}
      </Link>
    </main>
  )
}
