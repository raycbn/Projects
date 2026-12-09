import { useEffect, useMemo, useState } from 'react'
import { displayRouteTitle } from '@/lib/approximatePlace'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { App as CapacitorApp } from '@capacitor/app'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { BikeSelector } from '@/components/route/BikeSelector'
import { RoutePreferencesPanel } from '@/components/route/RoutePreferences'
import { usePageMeta } from '@/hooks/usePageMeta'
import { track } from '@/lib/analytics'
import { WIND_ALERT } from '@/lib/windAlerts'
import { BRAND_EMAILS } from '@/lib/brandEmails'
import { enableFollowPushPreference } from '@/lib/followNotify'
import { resolvePublicDisplayName } from '@/lib/communityIdentity'
import { formatDistance, formatDuration, formatElevation } from '@/lib/stats'
import {
  buildYearHeatmap,
  evaluateMilestones,
  sumWeekStats,
  sumYearStats,
} from '@/lib/athleteStats'
import { coordsFromGeometry, coordsFromTrack } from '@/lib/routeThumb'
import { RouteThumb } from '@/components/athlete/RouteThumb'
import { ActivityHeatmap } from '@/components/athlete/ActivityHeatmap'
import { communityService } from '@/services/CommunityService'
import { activityRepository } from '@/services/ActivityRepository'
import { routeRepository } from '@/services/RouteRepository'
import { grupetaService } from '@/services/GrupetaService'
import { stripeService } from '@/services/StripeService'
import { canPurchaseInApp } from '@/lib/storePolicy'
import { isPlayBillingAvailable, PLAY_MANAGE_SUBSCRIPTION_URL } from '@/services/PlayBillingService'
import { isNativeApp } from '@/lib/platform'
import { toDateOrNull } from '@/lib/toDate'
import { getBikeModality } from '@/lib/bikeSurfaceProfile'
import { parseInstagramHandle, parseStravaId, publishableMilestones, sameList, stravaInputValue } from '@/lib/profileExtras'
import { LinkRow, SettingsGroup, Toast, ToggleRow } from '@/components/profile/SettingsUi'
import { BlockedUsersSettings } from '@/components/profile/BlockedUsersSettings'
import { ProfileHero, type FollowListKind } from '@/components/profile/ProfileHero'
import { FollowListSheet } from '@/components/profile/FollowListSheet'
import {
  AVATAR_MAX_CHARS,
  AVATAR_SIZE,
  BANNER_HEIGHT,
  BANNER_MAX_CHARS,
  BANNER_WIDTH,
  compressImage,
  ImageTooLargeError,
  profileMediaService,
} from '@/services/ProfileMediaService'
import { DeleteAccountSection } from '@/components/profile/DeleteAccountSection'
import { doc, getDoc } from 'firebase/firestore'
import { getDb } from '@/lib/firebase'
import {
  ANNUAL_TRIAL_DAYS,
  FREE_TRIALS,
  type Activity,
  type BikeType,
  type PublicProfile,
  type RoutePreference,
  type SavedRoute,
} from '@/domain/types'
import { APP_LOCALE } from '@/lib/locale'
import { useT } from '@/i18n/i18n'
import { LanguageSelect } from '@/components/ui/LanguageSelect'

export function ProfilePage() {
  const { t } = useT()
  usePageMeta({
    title: 'Perfil | PedalMap',
    description: 'Tu perfil de ciclista en PedalMap: salidas, rutas y comunidad.',
    path: '/perfil',
    noindex: true,
  })
  const { user, profile, logout, updateBikePreferences, updateNotifications } = useAuth()
  const [bikeType, setBikeType] = useState<BikeType>(profile?.bikePreferences.bikeType ?? 'road')
  const [preferences, setPreferences] = useState<RoutePreference[]>(
    profile?.bikePreferences.preferences ?? [],
  )
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [alertsBusy, setAlertsBusy] = useState(false)
  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null)
  const [bioDraft, setBioDraft] = useState('')
  const [cityDraft, setCityDraft] = useState('')
  const [bioSaving, setBioSaving] = useState(false)
  const [activities, setActivities] = useState<Activity[]>([])
  const [routes, setRoutes] = useState<SavedRoute[]>([])
  const [statsLoading, setStatsLoading] = useState(false)
  const [trialing, setTrialing] = useState(false)
  const [trialEnd, setTrialEnd] = useState<string | null>(null)
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null)
  const [billingPortalBusy, setBillingPortalBusy] = useState(false)
  const [ownsGrupetaPack, setOwnsGrupetaPack] = useState(false)
  const [editing, setEditing] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [stravaDraft, setStravaDraft] = useState('')
  const [instagramDraft, setInstagramDraft] = useState('')
  const [bikeModelDraft, setBikeModelDraft] = useState('')
  const [banner, setBanner] = useState<string | null>(null)
  const [mediaBusy, setMediaBusy] = useState<'avatar' | 'banner' | null>(null)
  const [followList, setFollowList] = useState<FollowListKind | null>(null)
  const navigate = useNavigate()
  const [appVersion, setAppVersion] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: 'actividad' | 'ajustes' = searchParams.get('tab') === 'ajustes' ? 'ajustes' : 'actividad'
  const setTab = (next: 'actividad' | 'ajustes') =>
    setSearchParams(next === 'ajustes' ? { tab: 'ajustes' } : {}, { replace: true })

  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 4500)
    return () => clearTimeout(t)
  }, [message])

  useEffect(() => {
    if (!isNativeApp()) return
    void CapacitorApp.getInfo()
      .then((info) => setAppVersion(info.version))
      .catch(() => undefined)
  }, [])

  const windAlertsEnabled = Boolean(profile?.notifications?.windAlertsEnabled)
  const windAlertsEmail = Boolean(profile?.notifications?.windAlertsEmail)
  const followAlertsEmail = profile?.notifications?.followAlertsEmail !== false
  const followAlertsPush = Boolean(profile?.notifications?.followAlertsPush)
  const activitiesPublic = Boolean(profile?.notifications?.activitiesPublic)
  const lifecycleEmails = profile?.notifications?.lifecycleEmails !== false

  const displayName = useMemo(
    () =>
      resolvePublicDisplayName(publicProfile?.displayName, null) ||
      resolvePublicDisplayName(profile?.displayName ?? user?.displayName, profile?.email ?? user?.email) ||
      (user?.isAnonymous ? 'Invitado' : 'Ciclista'),
    [publicProfile?.displayName, profile?.displayName, profile?.email, user?.displayName, user?.email, user?.isAnonymous],
  )
  const photoURL = publicProfile?.avatar || profile?.photoURL || user?.photoURL || null
  const yearStats = useMemo(() => sumYearStats(activities), [activities])
  const weekStats = useMemo(() => sumWeekStats(activities), [activities])
  const heatDays = useMemo(() => buildYearHeatmap(activities), [activities])
  const milestones = useMemo(
    () =>
      evaluateMilestones({
        activities,
        routes,
        followersCount: publicProfile?.followersCount ?? 0,
      }),
    [activities, routes, publicProfile?.followersCount],
  )
  // Publica los logros desbloqueados para que se vean en la ficha pública.
  useEffect(() => {
    if (!user || user.isAnonymous || !publicProfile || statsLoading) return
    const unlocked = publishableMilestones(milestones.filter((m) => m.unlocked).map((m) => m.id))
    if (sameList(unlocked, publicProfile.milestones)) return
    void communityService
      .upsertPublicProfile({
        uid: user.uid,
        displayName: profile?.displayName ?? user.displayName,
        email: user.email ?? profile?.email,
        extras: { milestones: unlocked },
      })
      .then(() => setPublicProfile((prev) => (prev ? { ...prev, milestones: unlocked } : prev)))
      .catch(() => undefined)
  }, [milestones, publicProfile, statsLoading, user, profile?.displayName, profile?.email])

  const coverPoints = useMemo(() => {
    const lastAct = activities.find((a) => a.status === 'finished' && a.track?.length >= 2)
    if (lastAct) return coordsFromTrack(lastAct.track)
    const lastRoute = routes.find((r) => coordsFromGeometry(r.geometry).length >= 2)
    return lastRoute ? coordsFromGeometry(lastRoute.geometry) : []
  }, [activities, routes])
  const recentActivities = useMemo(
    () => activities.filter((a) => a.status === 'finished').slice(0, 5),
    [activities],
  )
  const recentRoutes = useMemo(() => routes.slice(0, 5), [routes])

  useEffect(() => {
    if (!profile) return
    setBikeType(profile.bikePreferences.bikeType)
    setPreferences(profile.bikePreferences.preferences)
  }, [profile])

  // Load the subscription directly: billing recovery must not depend on community setup.
  useEffect(() => {
    let cancelled = false
    async function loadSubscriptionStatus() {
      if (!user || user.isAnonymous) {
        setSubscriptionStatus(null)
        setTrialing(false)
        setTrialEnd(null)
        return
      }
      try {
        const snapshot = await getDoc(doc(getDb(), 'subscriptions', user.uid))
        if (cancelled) return
        const data = snapshot.data()
        const status = typeof data?.status === 'string' ? data.status : null
        setSubscriptionStatus(status)
        setTrialing(status === 'trialing')
        const end = data?.currentPeriodEnd
        setTrialEnd(end ? String(end) : null)
      } catch {
        if (!cancelled) {
          setSubscriptionStatus(null)
          setTrialing(false)
          setTrialEnd(null)
        }
      }
    }
    void loadSubscriptionStatus()
    return () => {
      cancelled = true
    }
  }, [user])

  useEffect(() => {
    let cancelled = false
    async function loadPack() {
      if (!user?.uid || user?.isAnonymous !== false || !grupetaService.isConfigured()) {
        setOwnsGrupetaPack(false)
        return
      }
      try {
        const res = await grupetaService.getPack()
        if (cancelled) return
        setOwnsGrupetaPack(
          Boolean(res.pack?.viewerRole === 'owner' && res.pack.billable),
        )
      } catch {
        if (!cancelled) setOwnsGrupetaPack(false)
      }
    }
    void loadPack()
    return () => {
      cancelled = true
    }
  }, [user?.uid, user?.isAnonymous, profile?.plan])

  useEffect(() => {
    let cancelled = false
    async function loadAthlete() {
      if (!user || user.isAnonymous || !communityService.isConfigured()) {
        setPublicProfile(null)
        setActivities([])
        setRoutes([])
        return
      }
      setStatsLoading(true)
      try {
        await communityService.upsertPublicProfile({
          uid: user.uid,
          displayName: profile?.displayName ?? user.displayName,
          photoURL: profile?.photoURL ?? user.photoURL,
          email: user.email ?? profile?.email,
        }).catch(() => undefined)

        const [pub, acts, ownRoutes] = await Promise.all([
          communityService.getPublicProfile(user.uid),
          activityRepository.isConfigured()
            ? activityRepository.listForUser(user.uid)
            : Promise.resolve([] as Activity[]),
          routeRepository.isConfigured()
            ? routeRepository.listByUser(user.uid)
            : Promise.resolve([] as SavedRoute[]),
        ])
        if (cancelled) return
        setPublicProfile(pub)
        setBioDraft(pub?.bio || '')
        setCityDraft(pub?.city || '')
        setNameDraft(pub?.displayName || '')
        setStravaDraft(stravaInputValue(pub?.links?.strava))
        setInstagramDraft(pub?.links?.instagram ? `@${pub.links.instagram}` : '')
        setBikeModelDraft(pub?.bike?.model || '')
        void profileMediaService.getBanner(user.uid).then((b) => {
          if (!cancelled) setBanner(b)
        })
        setActivities(acts)
        setRoutes(ownRoutes)
      } catch (error) {
        console.warn('[perfil] athlete load', error)
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    }
    void loadAthlete()
    return () => {
      cancelled = true
    }
    // Intentionally omit publicProfile.bio to avoid loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile?.displayName, profile?.photoURL, profile?.email])

  async function handleOpenBillingPortal() {
    setBillingPortalBusy(true)
    setMessage(null)
    try {
      const { url } = await stripeService.openCustomerPortal()
      window.location.assign(url)
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'No se pudo abrir el portal de facturación. Inténtalo de nuevo.',
      )
    } finally {
      setBillingPortalBusy(false)
    }
  }

  async function handleSavePrefs() {
    setSaving(true)
    setMessage(null)
    try {
      await updateBikePreferences({ bikeType, preferences })
      setMessage('Preferencias guardadas. Se usarán al abrir el planificador.')
    } catch (error) {
      console.error('[profile]', error)
      setMessage('No se pudieron guardar las preferencias.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveBio(): Promise<boolean> {
    if (!user || user.isAnonymous) return false
    const strava = stravaDraft.trim() ? parseStravaId(stravaDraft) : null
    const instagram = instagramDraft.trim() ? parseInstagramHandle(instagramDraft) : null
    if (stravaDraft.trim() && !strava) {
      setMessage('Pega el enlace de tu perfil de Strava (el de «Compartir perfil» en la app, strava.app.link/…, o strava.com/athletes/…).')
      return false
    }
    if (instagramDraft.trim() && !instagram) {
      setMessage('Escribe tu usuario de Instagram, por ejemplo @pedalmap.es')
      return false
    }
    setBioSaving(true)
    setMessage(null)
    try {
      await communityService.upsertPublicProfile({
        uid: user.uid,
        displayName: profile?.displayName ?? user.displayName,
        photoURL: profile?.photoURL ?? user.photoURL,
        email: user.email ?? profile?.email,
        bio: bioDraft.trim().slice(0, 280),
        city: cityDraft.trim().slice(0, 40) || null,
        ...(nameDraft.trim() ? { displayNameOverride: nameDraft.trim() } : {}),
        extras: {
          links: strava || instagram ? { ...(strava ? { strava } : {}), ...(instagram ? { instagram } : {}) } : null,
          bike: bikeModelDraft.trim() ? { model: bikeModelDraft.trim().slice(0, 60) } : null,
        },
      })
      const pub = await communityService.getPublicProfile(user.uid)
      setPublicProfile(pub)
      setMessage('Perfil público actualizado.')
      return true
    } catch (error) {
      console.error('[profile] bio', error)
      setMessage('No se pudo guardar el perfil.')
      return false
    } finally {
      setBioSaving(false)
    }
  }

  async function saveExtras(extras: Parameters<typeof communityService.upsertPublicProfile>[0]['extras'], ok?: string) {
    if (!user || user.isAnonymous) return
    await communityService.upsertPublicProfile({
      uid: user.uid,
      displayName: profile?.displayName ?? user.displayName,
      email: user.email ?? profile?.email,
      extras,
    })
    setPublicProfile((prev) => (prev ? { ...prev, ...extras } : prev))
    if (ok) setMessage(ok)
  }

  async function handleFeature(routeId: string) {
    const next = publicProfile?.featuredRouteId === routeId ? null : routeId
    try {
      await saveExtras({ featuredRouteId: next }, next ? 'Ruta destacada en tu perfil.' : 'Ruta quitada de destacada.')
    } catch {
      setMessage('No se pudo cambiar la ruta destacada.')
    }
  }

  async function handlePickAvatar(file: File) {
    if (!user || user.isAnonymous) return
    setMediaBusy('avatar')
    try {
      const avatar = await compressImage(file, AVATAR_SIZE, AVATAR_SIZE, AVATAR_MAX_CHARS)
      await communityService.upsertPublicProfile({
        uid: user.uid,
        displayName: profile?.displayName ?? user.displayName,
        email: user.email ?? profile?.email,
        avatar,
      })
      setPublicProfile((prev) => (prev ? { ...prev, avatar } : prev))
      setMessage('Foto de perfil actualizada.')
    } catch (error) {
      console.warn('[perfil] avatar', error)
      setMessage(error instanceof ImageTooLargeError ? 'Esa imagen es demasiado pesada. Prueba con otra.' : 'No se pudo cambiar la foto.')
    } finally {
      setMediaBusy(null)
    }
  }

  async function handlePickBanner(file: File) {
    if (!user || user.isAnonymous) return
    setMediaBusy('banner')
    try {
      const next = await compressImage(file, BANNER_WIDTH, BANNER_HEIGHT, BANNER_MAX_CHARS)
      await profileMediaService.setBanner(user.uid, next)
      setBanner(next)
      setMessage('Portada actualizada.')
    } catch (error) {
      console.warn('[perfil] banner', error)
      setMessage(error instanceof ImageTooLargeError ? 'Esa imagen es demasiado pesada. Prueba con otra.' : 'No se pudo cambiar la portada.')
    } finally {
      setMediaBusy(null)
    }
  }

  async function handleRemoveAvatar() {
    if (!user) return
    try {
      await communityService.upsertPublicProfile({
        uid: user.uid,
        displayName: profile?.displayName ?? user.displayName,
        email: user.email ?? profile?.email,
        avatar: null,
      })
      setPublicProfile((prev) => (prev ? { ...prev, avatar: null } : prev))
      setMessage('Foto quitada: se usa la de tu cuenta.')
    } catch {
      setMessage('No se pudo quitar la foto.')
    }
  }

  async function handleRemoveBanner() {
    if (!user) return
    try {
      await profileMediaService.setBanner(user.uid, null)
      setBanner(null)
      setMessage('Portada quitada.')
    } catch {
      setMessage('No se pudo quitar la portada.')
    }
  }

  async function setWindAlerts(next: { windAlertsEnabled?: boolean; windAlertsEmail?: boolean }) {
    if (!profile) return
    setAlertsBusy(true)
    setMessage(null)
    try {
      const notifications = {
        ...profile.notifications,
        windAlertsEnabled: next.windAlertsEnabled ?? windAlertsEnabled,
        windAlertsEmail: next.windAlertsEmail ?? windAlertsEmail,
        followAlertsEmail,
        followAlertsPush,
        activitiesPublic,
      }
      if (!notifications.windAlertsEnabled) {
        notifications.windAlertsEmail = false
      }
      await updateNotifications(notifications)
      if (notifications.windAlertsEnabled && !windAlertsEnabled) {
        track('wind_alert_opt_in', { email: notifications.windAlertsEmail })
      }
      setMessage(
        notifications.windAlertsEnabled
          ? 'Avisos de mejor ventana activados. Márcalos en Mis rutas.'
          : 'Avisos de viento desactivados.',
      )
    } catch (error) {
      console.error('[profile] alerts', error)
      setMessage('No se pudieron guardar los avisos.')
    } finally {
      setAlertsBusy(false)
    }
  }

  async function setFollowAlerts(next: {
    followAlertsEmail?: boolean
    followAlertsPush?: boolean
  }) {
    if (!profile || !user || user.isAnonymous) return
    setAlertsBusy(true)
    setMessage(null)
    try {
      let push = next.followAlertsPush ?? followAlertsPush
      if (next.followAlertsPush === true) {
        const ok = await enableFollowPushPreference(user.uid)
        push = ok
        if (!ok) {
          setMessage('Activa las notificaciones del navegador para avisos en la PWA.')
        }
      }
      await updateNotifications({
        ...profile.notifications,
        windAlertsEnabled,
        windAlertsEmail,
        followAlertsEmail: next.followAlertsEmail ?? followAlertsEmail,
        followAlertsPush: push,
        activitiesPublic,
      })
      if (next.followAlertsPush !== true || push) {
        setMessage('Avisos de comunidad guardados.')
      }
    } catch (error) {
      console.error('[profile] follow alerts', error)
      setMessage('No se pudieron guardar los avisos de comunidad.')
    } finally {
      setAlertsBusy(false)
    }
  }

  async function saveNotificationPatch(
    patch: Partial<NonNullable<typeof profile>['notifications']>,
    okMessage: string,
  ) {
    if (!profile) return
    setAlertsBusy(true)
    try {
      await updateNotifications({
        ...profile.notifications,
        windAlertsEnabled,
        windAlertsEmail,
        followAlertsEmail,
        followAlertsPush,
        activitiesPublic,
        lifecycleEmails,
        ...patch,
      })
      setMessage(okMessage)
    } catch {
      setMessage('No se pudo guardar la preferencia.')
    } finally {
      setAlertsBusy(false)
    }
  }

  async function handleShareProfile() {
    if (!user) return
    const url = `${window.location.origin}/ciclista/${user.uid}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `${displayName} en PedalMap`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setMessage('Enlace de tu perfil copiado.')
    } catch {
      // Compartir cancelado: nada que hacer.
    }
  }

  const planLabel = trialing ? 'Prueba Premium' : profile?.plan === 'premium' ? 'Premium' : 'Free'
  const isPremium = trialing || profile?.plan === 'premium'
  const native = isNativeApp()
  const registered = Boolean(user && !user.isAnonymous)
  const memberSince =
    toDateOrNull(profile?.createdAt)?.toLocaleDateString(APP_LOCALE, { month: 'long', year: 'numeric' }) ??
    toDateOrNull(user?.metadata?.creationTime)?.toLocaleDateString(APP_LOCALE, { month: 'long', year: 'numeric' }) ??
    null

  if (!user) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 pb-24">
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">Perfil</h1>
        <p className="mt-4 text-[var(--color-stone)]">Aún no has iniciado sesión.</p>
        <Link to="/login" className="mt-4 inline-block">
          <Button>Entrar</Button>
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-4 sm:pt-8">

      {/* Cabecera */}
      <ProfileHero
        name={displayName}
        photo={photoURL}
        banner={banner}
        coverPoints={coverPoints}
        badge={{ label: planLabel, highlight: Boolean(isPremium) }}
        meta={
          [
            publicProfile?.city ? `📍 ${publicProfile.city}` : null,
            getBikeModality(profile?.bikePreferences.bikeType ?? bikeType).label,
            memberSince ? `en PedalMap desde ${memberSince}` : null,
          ]
            .filter(Boolean)
            .join(' · ') || (user.isAnonymous ? 'Sesión de invitado' : '')
        }
        bio={!editing ? publicProfile?.bio : null}
        extras={
          !editing
            ? {
                bike: publicProfile?.bike?.model || null,
                strava: publicProfile?.links?.strava,
                instagram: publicProfile?.links?.instagram,
                milestones: publicProfile?.milestones,
              }
            : undefined
        }
        counts={{
          followers: publicProfile?.followersCount ?? 0,
          following: publicProfile?.followingCount ?? 0,
          routes: publicProfile?.routesPublicCount ?? routes.filter((r) => r.isPublic).length,
        }}
        onOpenList={registered ? setFollowList : undefined}
        onOpenRoutes={registered ? () => navigate(`/ciclista/${user.uid}`) : undefined}
        editable={registered}
        busy={mediaBusy}
        onPickAvatar={(f) => void handlePickAvatar(f)}
        onPickBanner={(f) => void handlePickBanner(f)}
        actions={
          registered ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
                {editing ? 'Cerrar' : 'Editar perfil'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void handleShareProfile()} aria-label="Compartir mi perfil">
                Compartir
              </Button>
            </>
          ) : null
        }
      >
        {editing && registered ? (
          <div className="mt-4 space-y-3 rounded-2xl bg-[var(--color-mist)]/50 p-4 ring-1 ring-[var(--color-fog)]">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">Nombre público</span>
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value.slice(0, 60))}
                placeholder="Cómo te verán otros ciclistas"
                className="mt-1 min-h-11 w-full rounded-xl border-0 bg-white px-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] outline-none placeholder:text-[var(--color-stone)] focus:ring-2 focus:ring-[var(--color-trail)]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">Bio pública</span>
              <textarea
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value.slice(0, 280))}
                rows={3}
                placeholder="Cómo ruedas: zona, bici, objetivos…"
                className="mt-1 w-full rounded-xl border-0 bg-white px-3 py-2 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] outline-none placeholder:text-[var(--color-stone)] focus:ring-2 focus:ring-[var(--color-trail)]"
              />
              <span className="block text-right text-xs text-[var(--color-stone)]">{bioDraft.length}/280</span>
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">Ciudad</span>
              <input
                type="text"
                value={cityDraft}
                onChange={(e) => setCityDraft(e.target.value.slice(0, 40))}
                placeholder="Madrid, Barcelona…"
                className="mt-1 min-h-11 w-full rounded-xl border-0 bg-white px-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] outline-none placeholder:text-[var(--color-stone)] focus:ring-2 focus:ring-[var(--color-trail)]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">Tu bici</span>
              <input
                type="text"
                value={bikeModelDraft}
                onChange={(e) => setBikeModelDraft(e.target.value.slice(0, 60))}
                placeholder="Canyon Endurace, Orbea Oiz…"
                className="mt-1 min-h-11 w-full rounded-xl border-0 bg-white px-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] outline-none placeholder:text-[var(--color-stone)] focus:ring-2 focus:ring-[var(--color-trail)]"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">Strava</span>
                <input
                  type="text"
                  inputMode="url"
                  value={stravaDraft}
                  onChange={(e) => setStravaDraft(e.target.value.slice(0, 120))}
                  placeholder="Enlace a tu perfil"
                  className="mt-1 min-h-11 w-full rounded-xl border-0 bg-white px-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] outline-none placeholder:text-[var(--color-stone)] focus:ring-2 focus:ring-[var(--color-trail)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">Instagram</span>
                <input
                  type="text"
                  value={instagramDraft}
                  onChange={(e) => setInstagramDraft(e.target.value.slice(0, 80))}
                  placeholder="@usuario"
                  className="mt-1 min-h-11 w-full rounded-xl border-0 bg-white px-3 text-sm text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] outline-none placeholder:text-[var(--color-stone)] focus:ring-2 focus:ring-[var(--color-trail)]"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-[var(--color-stone)]">Toca 📷 en la foto o la portada para cambiarlas.</span>
              {publicProfile?.avatar ? (
                <button type="button" onClick={() => void handleRemoveAvatar()} className="font-semibold text-[var(--color-danger)]">
                  Quitar foto
                </button>
              ) : null}
              {banner ? (
                <button type="button" onClick={() => void handleRemoveBanner()} className="font-semibold text-[var(--color-danger)]">
                  Quitar portada
                </button>
              ) : null}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={bioSaving}
                onClick={() => void handleSaveBio().then((ok) => ok && setEditing(false))}
              >
                {bioSaving ? 'Guardando…' : 'Guardar'}
              </Button>
            </div>
          </div>
        ) : null}

        {subscriptionStatus === 'past_due' || subscriptionStatus === 'unpaid' ? (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <p className="font-semibold">Hay un problema con el cobro de tu suscripción.</p>
            <p className="mt-1">Revisa tu método de pago para evitar una interrupción de Premium.</p>
            {canPurchaseInApp() ? (
              <Button
                type="button"
                variant="secondary"
                className="mt-3"
                disabled={billingPortalBusy}
                onClick={() => void handleOpenBillingPortal()}
              >
                {billingPortalBusy ? 'Abriendo portal…' : 'Revisar pago en Stripe'}
              </Button>
            ) : null}
          </div>
        ) : null}
      </ProfileHero>

      {followList && user ? (
        <FollowListSheet
          uid={user.uid}
          kind={followList}
          ownerName={displayName}
          onClose={() => setFollowList(null)}
          onFollowChange={(_, nowFollowing) =>
            setPublicProfile((prev) =>
              prev ? { ...prev, followingCount: Math.max(0, prev.followingCount + (nowFollowing ? 1 : -1)) } : prev,
            )
          }
        />
      ) : null}

      {/* Pestañas */}
      <div
        role="tablist"
        aria-label="Secciones del perfil"
        className="sticky top-[calc(env(safe-area-inset-top)+0.5rem)] z-20 mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-white/90 p-1 shadow-sm ring-1 ring-[var(--color-fog)] backdrop-blur"
      >
        {(
          [
            ['actividad', 'Actividad'],
            ['ajustes', 'Ajustes'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-10 rounded-xl text-sm font-semibold transition ${
              tab === id
                ? 'bg-[var(--color-forest)] text-white shadow'
                : 'text-[var(--color-stone)] hover:bg-[var(--color-mist)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'actividad' ? (
        <div className="mt-4 space-y-4" role="tabpanel" aria-label="Actividad">
          {!registered ? (
            <div className="rounded-3xl bg-white p-5 text-sm text-[var(--color-stone)] ring-1 ring-[var(--color-fog)]">
              Crea una cuenta para guardar tus salidas, ver tus estadísticas y seguir a otros ciclistas.
              <Link to="/register" className="mt-3 block">
                <Button>Crear cuenta gratis</Button>
              </Link>
            </div>
          ) : (
            <>
              <section className="rounded-3xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">Esta semana</h2>
                  <Link to="/actividades" className="text-sm font-semibold text-[var(--color-trail)]">
                    Ver salidas
                  </Link>
                </div>
                {statsLoading ? (
                  <div className="mt-3 grid grid-cols-4 gap-2" aria-busy="true">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-16 animate-pulse rounded-2xl bg-[var(--color-mist)]" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    <Stat icon="🚴" label="Salidas" value={String(weekStats.rides)} />
                    <Stat icon="📏" label="Distancia" value={formatDistance(weekStats.distanceMeters)} />
                    <Stat icon="⛰️" label="Desnivel" value={formatElevation(weekStats.elevationGainMeters)} />
                    <Stat icon="⏱️" label="Tiempo" value={formatDuration(weekStats.movingSeconds)} />
                  </div>
                )}

                <h3 className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-stone)]">
                  {new Date().getFullYear()}
                </h3>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  <Stat label="Salidas" value={String(yearStats.rides)} />
                  <Stat label="Km" value={formatDistance(yearStats.distanceMeters)} />
                  <Stat label="Desnivel" value={formatElevation(yearStats.elevationGainMeters)} />
                  <Stat label="Tiempo" value={formatDuration(yearStats.movingSeconds)} />
                </div>
                <ActivityHeatmap days={heatDays} className="mt-4" />
              </section>

              <section className="rounded-3xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">Hitos</h2>
                  <span className="text-xs font-semibold text-[var(--color-stone)]">
                    {milestones.filter((m) => m.unlocked).length}/{milestones.length}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-mist)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-trail)]"
                    style={{
                      width: `${(milestones.filter((m) => m.unlocked).length / Math.max(1, milestones.length)) * 100}%`,
                    }}
                  />
                </div>
                <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {milestones.map((m) => (
                    <li
                      key={m.id}
                      className={`flex items-center gap-2 rounded-2xl px-3 py-2 ${
                        m.unlocked
                          ? 'bg-[var(--color-mist)] text-[var(--color-forest)]'
                          : 'text-[var(--color-stone)] border border-dashed border-[var(--color-fog)]'
                      }`}
                    >
                      <span aria-hidden className="text-base">{m.unlocked ? '🏅' : '🔒'}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold">{m.label}</span>
                        {!m.unlocked ? <span className="block truncate text-[11px]">{m.hint}</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-3xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">Últimas salidas</h2>
                  <Link to="/actividades" className="text-sm font-semibold text-[var(--color-trail)]">
                    Todas
                  </Link>
                </div>
                {recentActivities.length === 0 ? (
                  <EmptyState
                    icon="🚴"
                    text="Aún no hay salidas. Graba en vivo o conecta tu GPS para importarlas."
                    action={{ to: '/actividades/conectar', label: 'Conectar GPS' }}
                  />
                ) : (
                  <ul className="mt-3 space-y-2">
                    {recentActivities.map((activity) => {
                      const pts = coordsFromTrack(activity.track)
                      return (
                        <li key={activity.id}>
                          <Link
                            to={`/actividades/${activity.id}`}
                            className="flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-[var(--color-mist)]"
                          >
                            <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-mist)]">
                              {pts.length >= 2 ? <RouteThumb points={pts} width={64} height={48} /> : <span aria-hidden>🚴</span>}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-[var(--color-forest)]">
                                {activity.title}
                              </span>
                              <span className="block text-xs text-[var(--color-stone)]">
                                {formatDistance(activity.stats.distanceMeters)} ·{' '}
                                {formatElevation(activity.stats.elevationGainMeters)} ·{' '}
                                {formatDuration(activity.stats.movingTimeSeconds ?? activity.stats.durationSeconds)}
                              </span>
                            </span>
                            <span aria-hidden className="text-lg text-[var(--color-stone)]">›</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>

              <section className="rounded-3xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">Mis rutas</h2>
                  <Link to="/my-routes" className="text-sm font-semibold text-[var(--color-trail)]">
                    Todas
                  </Link>
                </div>
                {recentRoutes.length === 0 ? (
                  <EmptyState
                    icon="🗺️"
                    text="Todavía no has guardado rutas."
                    action={{ to: '/route-planner', label: 'Crear una ruta' }}
                  />
                ) : (
                  <ul className="mt-3 space-y-2">
                    {recentRoutes.map((route) => {
                      const pts = coordsFromGeometry(route.geometry)
                      return (
                        <li key={route.id}>
                          <Link
                            to={route.shareSlug ? `/route/${route.shareSlug}` : '/my-routes'}
                            className="flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-[var(--color-mist)]"
                          >
                            <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-mist)]">
                              {pts.length >= 2 ? <RouteThumb points={pts} width={64} height={48} /> : <span aria-hidden>🗺️</span>}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-[var(--color-forest)]">
                                {displayRouteTitle(route.title)}
                              </span>
                              <span className="block text-xs text-[var(--color-stone)]">
                                {formatDistance(route.stats.distanceMeters)} ·{' '}
                                {formatElevation(route.stats.elevationGainMeters)}
                                {route.isPublic ? ' · Pública' : ''}
                              </span>
                            </span>
                            {route.id === publicProfile?.featuredRouteId ? (
                              <span className="shrink-0 rounded-full bg-[var(--color-signal)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--color-ink)]">
                                Destacada
                              </span>
                            ) : null}
                            <span aria-hidden className="text-lg text-[var(--color-stone)]">›</span>
                          </Link>
                          {route.isPublic ? (
                            <button
                              type="button"
                              onClick={() => void handleFeature(route.id)}
                              className="ml-[4.75rem] mt-0.5 text-xs font-semibold text-[var(--color-trail)]"
                            >
                              {route.id === publicProfile?.featuredRouteId ? 'Quitar de destacada' : '📌 Destacar en mi perfil'}
                            </button>
                          ) : null}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-6" role="tabpanel" aria-label="Ajustes">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/85 px-4 py-3 ring-1 ring-[var(--color-fog)]">
            <span className="text-sm font-semibold text-[var(--color-forest)]">🌐 {t('language.label')}</span>
            <LanguageSelect />
          </div>
          <SettingsGroup title="Suscripción" id="suscripcion">
            <LinkRow
              icon={isPremium ? '⭐' : '🚲'}
              label={
                trialing
                  ? `Prueba Premium${toDateOrNull(trialEnd) ? ` · hasta ${toDateOrNull(trialEnd)!.toLocaleDateString(APP_LOCALE)}` : ''}`
                  : isPremium
                    ? 'PedalMap Premium activo'
                    : 'Plan Free'
              }
              hint={
                isPremium
                  ? 'Rutas ilimitadas, todas las alternativas y avisos de viento en todas tus rutas.'
                  : `Pasa a Premium: ${ANNUAL_TRIAL_DAYS} días de prueba en el plan anual.`
              }
              to="/premium"
            />
            {isPremium && native && isPlayBillingAvailable() ? (
              <LinkRow icon="🧾" label="Gestionar suscripción" hint="Cambiar o cancelar en Google Play" href={PLAY_MANAGE_SUBSCRIPTION_URL} />
            ) : null}
            {isPremium && !native && canPurchaseInApp() && subscriptionStatus ? (
              <LinkRow
                icon="🧾"
                label={billingPortalBusy ? 'Abriendo portal…' : 'Facturas y método de pago'}
                hint="Portal seguro de Stripe"
                onClick={() => void handleOpenBillingPortal()}
              />
            ) : null}
            {registered && (ownsGrupetaPack || (!isPremium && (canPurchaseInApp() || isPlayBillingAvailable()))) ? (
              <LinkRow
                icon="👥"
                label={ownsGrupetaPack ? 'Gestionar Pack Grupeta' : 'Pack Grupeta'}
                hint={ownsGrupetaPack ? 'Asigna hasta 3 emails de tu grupeta.' : '4 Premium por 14,99 €/mes o 119,99 €/año.'}
                to="/premium#grupeta"
              />
            ) : null}
            <LinkRow icon="🎁" label="Regalar Premium" hint="Tarjeta regalo de un año" to="/regalo" />
          </SettingsGroup>

          <SettingsGroup
            title="Bici y rutas"
            id="bici"
            description="Se aplican al abrir el planificador. Puedes cambiarlas en cada ruta."
          >
            <div className="space-y-4 p-4">
              <BikeSelector value={bikeType} onChange={setBikeType} />
              <RoutePreferencesPanel
                value={preferences}
                onChange={setPreferences}
                profile={profile}
                onLimitReached={() =>
                  setMessage('Free permite hasta 2 filtros a la vez. Quita uno o pasa a Premium.')
                }
              />
              <Button disabled={saving} onClick={() => void handleSavePrefs()} className="w-full sm:w-auto">
                {saving ? 'Guardando…' : 'Guardar preferencias'}
              </Button>
            </div>
          </SettingsGroup>

          {registered ? (
            <SettingsGroup title="Notificaciones" id="notificaciones">
              <ToggleRow
                icon="🌬️"
                label="Avisos de mejor ventana de viento"
                hint={`En las rutas que marques en Mis rutas (próximas ${WIND_ALERT.maxHoursAhead} h). Free: ${FREE_TRIALS.windAlertRoutes} ruta · Premium: todas.`}
                checked={windAlertsEnabled}
                disabled={alertsBusy}
                onChange={(next) => void setWindAlerts({ windAlertsEnabled: next })}
              />
              <ToggleRow
                icon="✉️"
                label="Avisos de viento también por email"
                hint={`Desde ${BRAND_EMAILS.alerts}`}
                checked={windAlertsEmail}
                disabled={alertsBusy || !windAlertsEnabled}
                onChange={(next) => void setWindAlerts({ windAlertsEnabled: true, windAlertsEmail: next })}
              />
              <ToggleRow
                icon="👋"
                label="Email cuando alguien me sigue"
                checked={followAlertsEmail}
                disabled={alertsBusy}
                onChange={(next) => void setFollowAlerts({ followAlertsEmail: next })}
              />
              <ToggleRow
                icon="🔔"
                label={native ? 'Notificaciones en el móvil' : 'Notificaciones en la app instalada'}
                hint={
                  native
                    ? 'Nuevos seguidores y avisos de tus rutas.'
                    : 'Instala PedalMap (iPhone: Safari → Compartir → Añadir a pantalla de inicio; Android: Chrome → Instalar app) y acepta los avisos.'
                }
                checked={followAlertsPush}
                disabled={alertsBusy}
                onChange={(next) => void setFollowAlerts({ followAlertsPush: next })}
              />
              <ToggleRow
                icon="💡"
                label="Consejos y avisos de mi cuenta"
                hint="Bienvenida, ayuda con tu primera ruta y aviso antes de que acabe la prueba. El aviso de pago fallido llega siempre."
                checked={lifecycleEmails}
                disabled={alertsBusy}
                testId="lifecycle-emails-toggle"
                onChange={(next) =>
                  void saveNotificationPatch(
                    { lifecycleEmails: next },
                    next
                      ? 'Recibirás consejos y avisos de tu cuenta por email.'
                      : 'No te enviaremos más consejos por email. Los avisos de pago fallido siguen llegando.',
                  )
                }
              />
            </SettingsGroup>
          ) : null}

          {registered ? (
            <SettingsGroup title="Privacidad" id="privacidad">
              <ToggleRow
                icon="🌍"
                label="Permitir salidas públicas"
                hint="Podrás marcar salidas como públicas en tu ficha de ciclista. Por defecto siguen privadas."
                checked={activitiesPublic}
                disabled={alertsBusy}
                onChange={(next) =>
                  void saveNotificationPatch(
                    { activitiesPublic: next },
                    next
                      ? 'Las nuevas salidas pueden publicarse en tu perfil (márcalas en cada salida).'
                      : 'Salidas públicas desactivadas por defecto.',
                  )
                }
              />
              <ToggleRow
                icon="🔎"
                label="Aparecer en Explorar"
                hint="Si lo desactivas, no sales en las búsquedas ni en «cerca de ti». Tu enlace de perfil y tus rutas públicas siguen funcionando."
                checked={publicProfile?.discoverable !== false}
                disabled={alertsBusy || !publicProfile}
                onChange={(next) =>
                  void saveExtras(
                    { discoverable: next },
                    next ? 'Vuelves a aparecer en Explorar.' : 'Ya no apareces en Explorar.',
                  ).catch(() => setMessage('No se pudo guardar la preferencia.'))
                }
              />
              <LinkRow icon="👤" label="Ver mi perfil público" hint="Así te ven los demás ciclistas" to={`/ciclista/${user.uid}`} />
              <details className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-[var(--color-mist)]/60">
                  <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-mist)] text-lg">
                    🚫
                  </span>
                  <span className="flex-1 text-sm font-semibold text-[var(--color-forest)]">Ciclistas bloqueados</span>
                  <span aria-hidden className="text-lg text-[var(--color-stone)] transition group-open:rotate-90">›</span>
                </summary>
                <BlockedUsersSettings uid={user.uid} onMessage={setMessage} />
              </details>
            </SettingsGroup>
          ) : null}

          {registered ? (
            <SettingsGroup title="Conexiones" id="conexiones">
              <LinkRow icon="⌚" label="Conectar GPS y Strava" hint="Importa tus salidas de Garmin, Wahoo, Strava…" to="/actividades/conectar" />
            </SettingsGroup>
          ) : null}

          <SettingsGroup title="Ayuda y legal" id="ayuda">
            <LinkRow icon="💬" label="Contactar con soporte" hint={BRAND_EMAILS.support} href={`mailto:${BRAND_EMAILS.support}`} />
            <LinkRow icon="🔒" label="Privacidad" to="/privacidad" />
            <LinkRow icon="📄" label="Términos de uso" to="/terminos" />
            {!native ? <LinkRow icon="🍪" label="Cookies" to="/cookies" /> : null}
          </SettingsGroup>

          <SettingsGroup title="Cuenta" id="cuenta">
            <div className="px-4 py-3 text-xs text-[var(--color-stone)]">
              {profile?.email || (user.isAnonymous ? 'Sesión de invitado' : '')}
              {appVersion ? ` · PedalMap ${appVersion}` : ''}
            </div>
            <LinkRow icon="↩️" label="Cerrar sesión" onClick={() => void logout()} trailing={<span />} />
          </SettingsGroup>

          {registered ? <DeleteAccountSection onDeleted={logout} /> : null}
        </div>
      )}

      <Toast message={message} onClose={() => setMessage(null)} />
    </main>
  )
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: string }) {
  return (
    <div className="rounded-2xl bg-[var(--color-mist)]/70 px-1.5 py-2.5 text-center">
      {icon ? <p aria-hidden className="text-sm leading-none">{icon}</p> : null}
      <p className="mt-1 truncate font-display text-base font-bold text-[var(--color-forest)] sm:text-lg">{value}</p>
      <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-[var(--color-stone)] sm:text-[11px]">
        {label}
      </p>
    </div>
  )
}


function EmptyState({
  icon,
  text,
  action,
}: {
  icon: string
  text: string
  action: { to: string; label: string }
}) {
  return (
    <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[var(--color-fog)] px-4 py-6 text-center">
      <span aria-hidden className="text-2xl">{icon}</span>
      <p className="text-sm text-[var(--color-stone)]">{text}</p>
      <Link to={action.to}>
        <Button size="sm" variant="secondary">
          {action.label}
        </Button>
      </Link>
    </div>
  )
}
