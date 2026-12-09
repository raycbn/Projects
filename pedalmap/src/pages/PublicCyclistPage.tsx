import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/Button'
import { SignupCta } from '@/components/auth/SignupCta'
import { authHref, isPermissionDenied } from '@/lib/publicAccess'
import { RouteThumb } from '@/components/athlete/RouteThumb'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useBlockedUsers } from '@/hooks/useBlockedUsers'
import { ReportBlockActions } from '@/components/community/ReportBlockActions'
import { communityService } from '@/services/CommunityService'
import { routeRepository } from '@/services/RouteRepository'
import { activityRepository } from '@/services/ActivityRepository'
import { alertService } from '@/services/AlertService'
import { resolvePublicDisplayName } from '@/lib/communityIdentity'
import { coordsFromGeometry, coordsFromTrack } from '@/lib/routeThumb'
import { formatDistance, formatDuration, formatElevation } from '@/lib/stats'
import { track } from '@/lib/analytics'
import { displayRouteTitle } from '@/lib/approximatePlace'
import { ProfileHero, type FollowListKind } from '@/components/profile/ProfileHero'
import { FollowListSheet } from '@/components/profile/FollowListSheet'
import { profileMediaService, profilePhoto } from '@/services/ProfileMediaService'
import type { Activity, PublicProfile, SavedRoute } from '@/domain/types'
import { useT } from '@/i18n/i18n'

export function PublicCyclistPage() {
  const { t } = useT()
  const { uid = '' } = useParams()
  const { user, profile, firebaseReady } = useAuth()
  const [person, setPerson] = useState<PublicProfile | null>(null)
  const [routes, setRoutes] = useState<SavedRoute[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [following, setFollowing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [showSignupCta, setShowSignupCta] = useState(false)
  const [needsAccount, setNeedsAccount] = useState(false)
  const [banner, setBanner] = useState<string | null>(null)
  const [followList, setFollowList] = useState<FollowListKind | null>(null)
  const ready = firebaseReady && communityService.isConfigured()
  const signedIn = Boolean(user && !user.isAnonymous)
  const isSelf = Boolean(user && uid && user.uid === uid)
  const blocked = useBlockedUsers(signedIn ? user?.uid : null)
  const isBlocked = !isSelf && blocked.has(uid)

  const name = useMemo(
    () => resolvePublicDisplayName(person?.displayName, null) || t('explore.cyclist'),
    [person?.displayName, t],
  )

  usePageMeta({
    title: `${name} | PedalMap`,
    description: t('cyclist.metaDesc', { name }),
    path: uid ? `/ciclista/${uid}` : '/explorar',
  })

  const reload = useCallback(async () => {
    if (!ready || !uid) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [pub, publicRoutes, publicActs] = await Promise.all([
        communityService.getPublicProfile(uid),
        routeRepository.listPublicByUserIds([uid], 20),
        activityRepository.isConfigured()
          ? activityRepository.listPublicForUser(uid, 8)
          : Promise.resolve([] as Activity[]),
      ])
      setPerson(pub)
      setRoutes(publicRoutes)
      void profileMediaService.getBanner(uid).then(setBanner)
      setActivities(publicActs)
      if (signedIn && user && !isSelf) {
        setFollowing(await communityService.isFollowing(user.uid, uid))
      } else {
        setFollowing(false)
      }
    } catch (error) {
      // Sin cuenta y con reglas antiguas aún publicadas: comportamiento anterior (login y vuelta).
      if (!signedIn && isPermissionDenied(error)) setNeedsAccount(true)
      console.warn('[ciclista]', error)
      setPerson(null)
      setRoutes([])
      setActivities([])
    } finally {
      setLoading(false)
    }
  }, [ready, uid, signedIn, user, isSelf])

  useEffect(() => {
    void reload()
  }, [reload])

  const coverPoints = useMemo(() => {
    const act = activities.find((a) => (a.track?.length || 0) >= 2)
    if (act) return coordsFromTrack(act.track)
    const route = routes.find((r) => coordsFromGeometry(r.geometry).length >= 2)
    return route ? coordsFromGeometry(route.geometry) : []
  }, [activities, routes])

  async function handleFollow() {
    if (!signedIn || !user) {
      setShowSignupCta(true)
      return
    }
    if (!uid || isSelf) return
    setBusy(true)
    setMessage(null)
    try {
      const followerName =
        resolvePublicDisplayName(
          profile?.displayName ?? user.displayName,
          user.email ?? profile?.email,
        ) || t('explore.aCyclist')
      await communityService.upsertPublicProfile({
        uid: user.uid,
        displayName: profile?.displayName ?? user.displayName,
        photoURL: profile?.photoURL ?? user.photoURL,
        email: user.email ?? profile?.email,
      })
      await communityService.follow(user.uid, uid)
      track('community_follow', { followee: uid })
      setFollowing(true)
      setPerson((prev) =>
        prev ? { ...prev, followersCount: (prev.followersCount || 0) + 1 } : prev,
      )
      void communityService
        .notifyFollowInbox({
          followeeId: uid,
          followerId: user.uid,
          followerDisplayName: followerName,
        })
        .catch(() => undefined)
      void alertService.notifyFollow(uid, followerName)
      setMessage(t('explore.nowFollowing'))
    } catch (error) {
      console.error('[ciclista] follow', error)
      setMessage(t('explore.followError'))
    } finally {
      setBusy(false)
    }
  }

  async function handleUnfollow() {
    if (!signedIn || !user || !uid) return
    setBusy(true)
    setMessage(null)
    try {
      await communityService.unfollow(user.uid, uid)
      setFollowing(false)
      setPerson((prev) =>
        prev
          ? { ...prev, followersCount: Math.max(0, (prev.followersCount || 1) - 1) }
          : prev,
      )
      setMessage(t('explore.unfollowed'))
    } catch (error) {
      console.error('[ciclista] unfollow', error)
      setMessage(t('explore.unfollowError'))
    } finally {
      setBusy(false)
    }
  }

  if (!uid) return <Navigate to="/explorar" replace />
  if (needsAccount) return <Navigate to={authHref('login', `/ciclista/${uid}`)} replace />

  const photo = profilePhoto(person)
  const featuredId = person?.featuredRouteId
  const orderedRoutes = featuredId
    ? [...routes.filter((r) => r.id === featuredId), ...routes.filter((r) => r.id !== featuredId)]
    : routes
  const memberCity = person?.city ? `📍 ${person.city}` : undefined

  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-4 sm:pt-8">
      <Link to="/explorar" className="inline-flex min-h-10 items-center text-sm font-semibold text-[var(--color-trail)]">
        ← {t('landing.explore')}
      </Link>

      {loading ? (
        <div className="mt-3 space-y-4" aria-busy="true">
          <div className="h-72 animate-pulse rounded-3xl bg-white ring-1 ring-[var(--color-fog)]" />
          <div className="h-40 animate-pulse rounded-3xl bg-white ring-1 ring-[var(--color-fog)]" />
        </div>
      ) : !person || person.isPublic === false ? (
        <div className="mt-3 rounded-3xl bg-white p-6 text-center ring-1 ring-[var(--color-fog)]">
          <p aria-hidden className="text-3xl">🚲</p>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[var(--color-forest)]">{t('cyclist.unavailable')}</h1>
          <p className="mt-1 text-sm text-[var(--color-stone)]">{t('cyclist.unavailableBody')}</p>
          <Link to="/explorar" className="mt-4 inline-block">
            <Button variant="secondary">{t('cyclist.find')}</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-3 space-y-4">
          <ProfileHero
            name={name}
            photo={photo}
            banner={isBlocked ? null : banner}
            coverPoints={isBlocked ? [] : coverPoints}
            meta={memberCity}
            bio={!isBlocked ? person.bio : null}
            extras={
              !isBlocked
                ? {
                    bike: person.bike?.model || null,
                    strava: person.links?.strava,
                    instagram: person.links?.instagram,
                    milestones: person.milestones,
                  }
                : undefined
            }
            counts={{
              followers: person.followersCount,
              following: person.followingCount,
              routes: Math.max(person.routesPublicCount || 0, routes.length),
            }}
            onOpenList={setFollowList}
            onOpenRoutes={() => document.getElementById('rutas-publicas')?.scrollIntoView({ behavior: 'smooth' })}
            actions={
              isSelf ? (
                <Link to="/perfil">
                  <Button size="sm" variant="ghost">
                    {t('cyclist.edit')}
                  </Button>
                </Link>
              ) : isBlocked ? (
                <span className="inline-flex min-h-9 items-center rounded-xl bg-[var(--color-mist)] px-3 text-sm font-semibold text-[var(--color-stone)]">
                  {t('cyclist.blockedBadge')}
                </span>
              ) : following ? (
                <Button size="sm" variant="ghost" disabled={!signedIn || busy} onClick={() => void handleUnfollow()}>
                  {busy ? '…' : `${t('explore.following')} ✓`}
                </Button>
              ) : (
                <Button size="sm" disabled={busy} onClick={() => void handleFollow()}>
                  {busy ? '…' : t('explore.follow')}
                </Button>
              )
            }
          >
            {message ? <p role="status" className="mt-3 text-sm font-semibold text-[var(--color-trail)]">{message}</p> : null}
            {!signedIn && !isSelf && showSignupCta ? (
              <SignupCta
                className="mt-3"
                source="cyclist"
                action={t('cyclist.cta', { name })}
                onClose={() => setShowSignupCta(false)}
              />
            ) : null}
            {!isSelf ? (
              <ReportBlockActions
                className="mt-4"
                targetType="user"
                targetId={uid}
                ownerId={uid}
                ownerName={name}
                returnTo={`/ciclista/${uid}`}
                onBlocked={() => setFollowing(false)}
              />
            ) : null}
          </ProfileHero>

          {followList ? (
            <FollowListSheet
              uid={uid}
              kind={followList}
              ownerName={name}
              onClose={() => setFollowList(null)}
              onFollowChange={(target, nowFollowing) => {
                if (target === uid) {
                  setFollowing(nowFollowing)
                  setPerson((prev) =>
                    prev ? { ...prev, followersCount: Math.max(0, prev.followersCount + (nowFollowing ? 1 : -1)) } : prev,
                  )
                }
              }}
            />
          ) : null}

          {isBlocked ? (
            <p className="rounded-3xl bg-white p-5 text-sm text-[var(--color-stone)] ring-1 ring-[var(--color-fog)]">
              {t('cyclist.blockedBody')}
            </p>
          ) : null}

          {!isBlocked && activities.length > 0 ? (
            <section className="rounded-3xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
              <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">{t('cyclist.publicRides')}</h2>
              <ul className="mt-3 space-y-2">
                {activities.map((activity) => {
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
                          <span className="block truncate text-sm font-semibold text-[var(--color-forest)]">{activity.title}</span>
                          <span className="block text-xs text-[var(--color-stone)]">
                            {formatDistance(activity.stats.distanceMeters)} · {formatElevation(activity.stats.elevationGainMeters)} ·{' '}
                            {formatDuration(activity.stats.movingTimeSeconds ?? activity.stats.durationSeconds)}
                          </span>
                        </span>
                        <span aria-hidden className="text-lg text-[var(--color-stone)]">›</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}

          {!isBlocked ? (
            <section id="rutas-publicas" className="scroll-mt-20 rounded-3xl bg-white p-5 ring-1 ring-[var(--color-fog)]">
              <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">{t('cyclist.publicRoutes')}</h2>
              {routes.length === 0 ? (
                <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[var(--color-fog)] px-4 py-6 text-center">
                  <span aria-hidden className="text-2xl">🗺️</span>
                  <p className="text-sm text-[var(--color-stone)]">{t('cyclist.noRoutes')}</p>
                </div>
              ) : (
                <ul className="mt-3 space-y-2">
                  {orderedRoutes.map((route) => {
                    const pts = coordsFromGeometry(route.geometry)
                    const featured = route.id === person.featuredRouteId
                    return (
                      <li key={route.id}>
                        <Link
                          to={route.shareSlug ? `/route/${route.shareSlug}` : '/explorar'}
                          className={`flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-[var(--color-mist)] ${
                            featured ? 'bg-[var(--color-mist)]/60 ring-1 ring-[var(--color-signal)]' : ''
                          }`}
                        >
                          <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-mist)]">
                            {pts.length >= 2 ? <RouteThumb points={pts} width={64} height={48} /> : <span aria-hidden>🗺️</span>}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-[var(--color-forest)]">
                              {displayRouteTitle(route.title)}
                            </span>
                            <span className="block text-xs text-[var(--color-stone)]">
                              {featured ? `📌 ${t('cyclist.featured')} · ` : ''}
                              {formatDistance(route.stats.distanceMeters)} · {formatElevation(route.stats.elevationGainMeters)}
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
          ) : null}
        </div>
      )}
    </main>
  )
}
