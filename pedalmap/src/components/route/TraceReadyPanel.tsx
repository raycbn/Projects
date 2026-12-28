import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { RouteWeatherPanel } from '@/components/route/RouteWeatherPanel'
import { TelegramInviteCard } from '@/components/route/TelegramInviteCard'
import { RideChooserSheet } from '@/components/route/RideChooserSheet'
import { AuthCaptureSheet } from '@/components/auth/AuthCaptureSheet'
import { useResumePendingAuthAction } from '@/hooks/useResumePendingAuthAction'
import { getPublicRouteUrl } from '@/lib/share'
import {
  clearPendingAuthAction,
  setPendingAuthAction,
  type PendingAuthKind,
} from '@/lib/pendingAuthAction'
import {
  closeWhatsAppPlaceholder,
  openWhatsAppPlaceholder,
  shareRouteCard,
  shareRouteStory,
} from '@/lib/shareCard'
import { buildInstructionAtMeters, stashGpsRoute } from '@/lib/gpsRouteHandoff'
import { stashReadyRoute } from '@/lib/readyRouteHandoff'
import { buildRouteWindOverlay } from '@/lib/routeWindOverlay'
import {
  formatWeatherHourCaption,
  formatWeatherWindowCaption,
} from '@/lib/weatherFormat'
import { bearingLabel, windRelativePhrase } from '@/lib/wind'
import { track } from '@/lib/analytics'
import { canSaveRoute } from '@/services/EntitlementService'
import { routeRepository } from '@/services/RouteRepository'
import { alertService } from '@/services/AlertService'
import type { RouteDraft } from '@/domain/types'
import type { HourlyWeatherPoint, RideWindowAdvice } from '@/services/WeatherService'
import type { FeatureCollection } from 'geojson'
import { ShareMenuButton } from '@/components/route/ShareMenuButton'
import { useT } from '@/i18n/i18n'
import { dataLabel } from '@/i18n/dataLabels'

type Props = {
  draft: RouteDraft
  showPaywall: (reason: string) => void
  /** Parent paints these on MapView. */
  onWindOverlayChange?: (overlay: {
    overlay: FeatureCollection | null
    caption: string | null
    showArrows: boolean
    loading: boolean
  }) => void
}

/**
 * Salir a rodar / Compartir / Guardar + viento for Trazar (map-first) without
 * leaving the planner. Mirrors /ruta behaviour; keeps A→B / Objetivo untouched.
 */
export function TraceReadyPanel({ draft, showPaywall, onWindOverlayChange }: Props) {
  const { t, locale } = useT()
  const navigate = useNavigate()
  const { user, profile, firebaseReady, loading: authLoading } = useAuth()
  const [rideOpen, setRideOpen] = useState(false)
  const [windOpen, setWindOpen] = useState(true)
  const [shareBusy, setShareBusy] = useState(false)
  const [storyBusy, setStoryBusy] = useState(false)
  const [saveBusy, setSaveBusy] = useState(false)
  const [message, setMessageRaw] = useState<string | null>(null)
  const [authPrompt, setAuthPrompt] = useState<'save' | 'share' | null>(null)
  const setMessage = (value: string | null) => {
    setMessageRaw(value)
    setAuthPrompt(null)
  }
  const [authSheetOpen, setAuthSheetOpen] = useState(false)
  const [authSheetKind, setAuthSheetKind] = useState<PendingAuthKind>('save')
  const [telegramInvite, setTelegramInvite] = useState(false)
  const [savedRouteId, setSavedRouteId] = useState<string | null>(null)
  const [shareSlug, setShareSlug] = useState<string | null>(null)
  const [selectedWindWindow, setSelectedWindWindow] = useState<RideWindowAdvice | null>(null)
  const [selectedWindHour, setSelectedWindHour] = useState<HourlyWeatherPoint | null>(null)
  const [showWindArrows, setShowWindArrows] = useState(true)
  const [windLoading, setWindLoading] = useState(false)
  const [bestLine, setBestLine] = useState<string | null>(null)
  const draftKey = `${draft.selectedOptionId ?? 'main'}-${Math.round(draft.stats.distanceMeters)}-${draft.geometry?.coordinates?.length ?? 0}`

  // New calculate / option → clear save id + action message for this draft.
  useEffect(() => {
    setSavedRouteId(null)
    setShareSlug(null)
    setMessage(null)
    setTelegramInvite(false)
  }, [draftKey])

  const windOverlay = useMemo(() => {
    if (!draft.geometry) return null
    if (!selectedWindHour && !selectedWindWindow) return null
    return buildRouteWindOverlay(draft.geometry, {
      routeType: draft.type,
      hour: selectedWindHour,
      window: selectedWindHour ? null : selectedWindWindow,
    })
  }, [draft, selectedWindHour, selectedWindWindow])

  const windCaption = useMemo(() => {
    if (selectedWindHour) {
      return `${formatWeatherHourCaption(selectedWindHour.time)} · ${selectedWindHour.windSpeedKmh} km/h ${dataLabel(bearingLabel(selectedWindHour.windDirectionDeg))}`
    }
    if (selectedWindWindow) {
      return `${formatWeatherWindowCaption(selectedWindWindow.startHour, selectedWindWindow.endHour)} · ${selectedWindWindow.windSpeedKmh} km/h ${dataLabel(selectedWindWindow.windDirLabel)} (${dataLabel(windRelativePhrase(selectedWindWindow.relative))})`
    }
    return null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWindHour, selectedWindWindow, locale])

  // Reset wind when geometry / option changes.
  useEffect(() => {
    setSelectedWindWindow(null)
    setSelectedWindHour(null)
    setBestLine(null)
    setWindLoading(Boolean(draft.geometry?.coordinates?.length))
  }, [draft.geometry, draft.selectedOptionId, draft.stats.distanceMeters])

  useEffect(() => {
    if (windOverlay?.features?.length) setWindLoading(false)
  }, [windOverlay])

  useEffect(() => {
    onWindOverlayChange?.({
      overlay: windOverlay,
      caption: windCaption,
      showArrows: showWindArrows,
      loading: windLoading,
    })
  }, [windOverlay, windCaption, showWindArrows, windLoading, onWindOverlayChange])

  function stashForRide() {
    stashGpsRoute({
      title: draft.title || 'Salida PedalMap',
      bikeType: draft.bikeType,
      geometry: draft.geometry,
      instructions: draft.instructions,
      maneuvers: draft.maneuvers,
      instructionAtMeters: buildInstructionAtMeters(
        draft.instructions,
        draft.stats.distanceMeters,
      ),
      surfaceEdges: draft.surfaceEdges,
    })
  }

  function requestAccount(kind: PendingAuthKind) {
    stashReadyRoute({ draft, savedRouteId, source: 'calculate' })
    setPendingAuthAction({ kind, source: 'trazar', returnPath: '/route-planner' })
    track('auth_prompt_shown', { reason: kind, via: 'trazar' })
    setAuthSheetKind(kind)
    setAuthSheetOpen(true)
  }

  async function handleSave(opts?: { afterAuth?: boolean }) {
    if (!user || user.isAnonymous) {
      requestAccount('save')
      return
    }
    const entitlement = canSaveRoute(profile)
    if (!entitlement.ok) {
      showPaywall(entitlement.reason ?? 'save_limit')
      return
    }
    if (!firebaseReady || !routeRepository.isConfigured()) {
      setMessage(t('ready.firebaseMissing'))
      return
    }
    setSaveBusy(true)
    setMessage(null)
    try {
      const draftToSave: RouteDraft = selectedWindWindow
        ? {
            ...draft,
            bestWindWindow: {
              startHour: selectedWindWindow.startHour,
              endHour: selectedWindWindow.endHour,
              score: selectedWindWindow.score,
              label: selectedWindWindow.label,
              caption: formatWeatherWindowCaption(
                selectedWindWindow.startHour,
                selectedWindWindow.endHour,
              ),
            },
          }
        : draft
      if (savedRouteId) {
        await routeRepository.update(savedRouteId, user.uid, draftToSave)
        setMessage(t('ready.updated'))
      } else {
        const saved = await routeRepository.save(user.uid, draftToSave, { isPublic: false })
        setSavedRouteId(saved.id)
        stashReadyRoute({
          draft: draftToSave,
          savedRouteId: saved.id,
          shareSlug: saved.shareSlug ?? null,
          isPublic: false,
          source: 'saved',
        })
        setMessage(
          draftToSave.bestWindWindow
            ? t('ready.savedBestWindow', { caption: draftToSave.bestWindWindow.caption })
            : t('ready.saved'),
        )
        setTelegramInvite(true)
      }
      track('route_saved', {
        distance_m: draft.stats.distanceMeters,
        via: 'trazar',
        after_auth: Boolean(opts?.afterAuth),
      })
      void alertService.notifyRouteSaved({
        routeTitle: draftToSave.title,
        distanceMeters: draftToSave.stats.distanceMeters,
        elevationGainMeters: draftToSave.stats.elevationGainMeters,
      })
    } catch (error) {
      console.error('[trazar] save', error)
      const msg = error instanceof Error ? error.message : ''
      if (msg === 'save_limit' || msg.includes('permission')) {
        showPaywall('save_limit')
        return
      }
      setMessage(t('ready.saveError'))
    } finally {
      setSaveBusy(false)
    }
  }

  async function handleShare(opts?: { afterAuth?: boolean }) {
    if (!user || user.isAnonymous || !firebaseReady || !routeRepository.isConfigured()) {
      if (!user || user.isAnonymous) requestAccount('share')
      else {
        setMessage(t('ready.signInToPublish'))
        setAuthPrompt('share')
      }
      return
    }
    const waWindow = opts?.afterAuth ? null : openWhatsAppPlaceholder()
    setShareBusy(true)
    setMessage(t('ready.publishing'))
    try {
      const published = await routeRepository.publishForShare(user.uid, draft, {
        routeId: savedRouteId,
      })
      setSavedRouteId(published.routeId)
      setShareSlug(published.shareSlug)
      const url = getPublicRouteUrl(published.shareSlug)
      stashReadyRoute({
        draft,
        savedRouteId: published.routeId,
        shareSlug: published.shareSlug,
        source: 'calculate',
      })
      const result = await shareRouteCard(draft, url, { waWindow })
      setMessage(
        result === 'whatsapp' || result === 'shared'
          ? t('ready.whatsappReady', { url })
          : result === 'copied'
            ? t('ready.messageCopied', { url })
            : t('ready.link', { url }),
      )
      track('route_shared', { via: 'trazar', public: true, share_after: true })
      void alertService.notifyRouteSaved({
        routeTitle: draft.title,
        shareSlug: published.shareSlug,
        distanceMeters: draft.stats.distanceMeters,
        elevationGainMeters: draft.stats.elevationGainMeters,
      })
    } catch (error) {
      closeWhatsAppPlaceholder(waWindow)
      console.error('[trazar] share', error)
      const msg = error instanceof Error ? error.message : ''
      if (msg.includes('save_limit')) {
        showPaywall('save_limit')
        setMessage(t('ready.freeLimit'))
        return
      }
      setMessage(t('ready.shareError'))
    } finally {
      setShareBusy(false)
    }
  }

  async function handleStory(opts?: { afterAuth?: boolean }) {
    if (!user || user.isAnonymous || !firebaseReady || !routeRepository.isConfigured()) {
      if (!user || user.isAnonymous) requestAccount('story')
      else {
        setMessage(t('ready.signInToPublish'))
        setAuthPrompt('share')
      }
      return
    }
    setStoryBusy(true)
    setMessage(t('ready.preparingStory'))
    try {
      let slug = shareSlug
      if (!slug) {
        const published = await routeRepository.publishForShare(user.uid, draft, {
          routeId: savedRouteId,
        })
        slug = published.shareSlug
        setSavedRouteId(published.routeId)
        setShareSlug(published.shareSlug)
        stashReadyRoute({
          draft,
          savedRouteId: published.routeId,
          shareSlug: published.shareSlug,
          source: 'calculate',
        })
      }
      const url = getPublicRouteUrl(slug)
      const result = await shareRouteStory(draft, url)
      setMessage(
        result === 'shared'
          ? t('ready.storyReady')
          : t('ready.storyDownloaded'),
      )
      track('route_shared', {
        via: 'instagram_story',
        public: true,
        after_auth: Boolean(opts?.afterAuth),
      })
      void alertService.notifyRouteSaved({
        routeTitle: draft.title,
        shareSlug: slug ?? undefined,
        distanceMeters: draft.stats.distanceMeters,
        elevationGainMeters: draft.stats.elevationGainMeters,
      })
    } catch (error) {
      console.error('[trazar] story', error)
      const msg = error instanceof Error ? error.message : ''
      if (msg.includes('save_limit')) {
        showPaywall('save_limit')
        setMessage(t('ready.freeLimit'))
        return
      }
      setMessage(t('ready.storyError'))
    } finally {
      setStoryBusy(false)
    }
  }

  useResumePendingAuthAction({
    source: 'trazar',
    ready: Boolean(draft.geometry?.coordinates?.length) && !authLoading,
    onSave: () => handleSave({ afterAuth: true }),
    onShare: () => handleShare({ afterAuth: true }),
    onStory: () => handleStory({ afterAuth: true }),
  })

  return (
    <div className="space-y-2">
      {bestLine ? (
        <button
          type="button"
          className="w-full rounded-2xl bg-[color-mix(in_oklab,var(--color-signal)_22%,white)] px-3 py-2.5 text-left text-sm font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-trail)]/30"
          onClick={() => setWindOpen(true)}
        >
          {t('ready.bestStart')} · {bestLine}
        </button>
      ) : null}

      <Button className="w-full !py-3 text-base" onClick={() => setRideOpen(true)}>
        {t('ready.goRide')}
      </Button>
      <div className="grid grid-cols-2 gap-2">
            <ShareMenuButton
              busy={shareBusy || storyBusy}
              onShareLink={() => void handleShare()}
              onShareStory={() => void handleStory()}
            />
        <Button variant="ghost" disabled={saveBusy} onClick={() => void handleSave()}>
          {saveBusy ? '…' : savedRouteId ? t('ready.update') : t('ready.save')}
        </Button>
      </div>

      {message ? (
        <div
          className="rounded-2xl bg-[var(--color-mist)] px-3 py-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]"
          role="status"
        >
          <p>{message}</p>
          {authPrompt ? (
            <button
              type="button"
              className="mt-2 inline-block font-semibold text-[var(--color-trail)] underline"
              onClick={() => requestAccount(authPrompt)}
            >
              {t('ready.createOrSignIn')}
            </button>
          ) : null}
        </div>
      ) : null}

      {telegramInvite ? <TelegramInviteCard source="route_saved" /> : null}

      <details
        className="rounded-2xl bg-[var(--color-mist)]/50"
        open={windOpen}
        onToggle={(e) => setWindOpen((e.target as HTMLDetailsElement).open)}
      >
        <summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-[var(--color-forest)]">
          {t('ready.windTitle')}
        </summary>
        <div className="border-t border-[var(--color-fog)] px-1 pb-2 pt-1">
          <div className="mb-2 flex items-center justify-between gap-2 px-2">
            <p className="text-xs text-[var(--color-stone)]">
              {windLoading && !windOverlay?.features?.length
                ? t('trace.loadingWind')
                : windCaption ?? t('ready.pickHour')}
            </p>
            {windOverlay?.features?.length ? (
              <button
                type="button"
                className="inline-flex min-h-9 shrink-0 items-center rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-fog)]"
                aria-pressed={showWindArrows}
                onClick={() => setShowWindArrows((v) => !v)}
              >
                {showWindArrows ? t('ready.hideArrows') : t('ready.showArrows')}
              </button>
            ) : null}
          </div>
          <RouteWeatherPanel
            route={draft}
            selectedWindow={selectedWindWindow}
            selectedHour={selectedWindHour}
            onSelectWindow={(w) => {
              setSelectedWindWindow(w)
              setSelectedWindHour(null)
              if (w) {
                setBestLine(
                  `${formatWeatherWindowCaption(w.startHour, w.endHour)} · ${dataLabel(w.label)}`,
                )
              }
            }}
            onSelectHour={(h) => {
              setSelectedWindHour(h)
              if (h) {
                setBestLine(`${formatWeatherHourCaption(h.time)} · ${h.windSpeedKmh} km/h`)
              }
            }}
            onForecast={(f) => {
              setWindLoading(false)
              const best = f?.windows?.[0]
              if (!best) {
                setBestLine(null)
                return
              }
              setBestLine(
                `${formatWeatherWindowCaption(best.startHour, best.endHour)} · ${dataLabel(best.label)}`,
              )
              if (!selectedWindHour && !selectedWindWindow) {
                setSelectedWindWindow(best)
              }
            }}
          />
        </div>
      </details>

      <RideChooserSheet
        open={rideOpen}
        onClose={() => setRideOpen(false)}
        onNavigate={() => {
          stashForRide()
          setRideOpen(false)
          navigate('/navegacion')
        }}
        onRecord={() => {
          stashForRide()
          setRideOpen(false)
          navigate(
            `/actividad?title=${encodeURIComponent(draft.title || 'Salida PedalMap')}&bike=${draft.bikeType}`,
          )
        }}
        onExportGpx={() => {
          console.log('[gpx] EXPORT BUTTON CLICK source=TraceReadyPanel (navigate to ReadyRoute)')
          console.log('[gpx] handler ENTER source=TraceReadyPanel (navigate only)')
          stashReadyRoute({ draft, savedRouteId, source: 'calculate' })
          setRideOpen(false)
          navigate('/ruta')
        }}
      />
      <AuthCaptureSheet
        open={authSheetOpen}
        kind={authSheetKind}
        onDismiss={() => {
          setAuthSheetOpen(false)
          clearPendingAuthAction()
        }}
        onAuthenticated={() => setAuthSheetOpen(false)}
      />
    </div>
  )
}
