import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthContext'
import { communityService } from '@/services/CommunityService'
import { profilePhoto } from '@/services/ProfileMediaService'
import { resolvePublicDisplayName } from '@/lib/communityIdentity'
import { authHref } from '@/lib/publicAccess'
import { track } from '@/lib/analytics'
import type { PublicProfile } from '@/domain/types'
import type { FollowListKind } from '@/components/profile/ProfileHero'
import { useT } from '@/i18n/i18n'

type Props = {
  uid: string
  kind: FollowListKind
  ownerName: string
  onClose: () => void
  /** Avisa al padre de cambios en «Siguiendo» del propio usuario. */
  onFollowChange?: (targetUid: string, following: boolean) => void
}

/** Hoja con la lista de seguidores o seguidos y botón seguir/dejar de seguir. */
export function FollowListSheet({ uid, kind, ownerName, onClose, onFollowChange }: Props) {
  const { t } = useT()
  const { user, profile } = useAuth()
  const signedIn = Boolean(user && !user.isAnonymous)
  const [rows, setRows] = useState<PublicProfile[] | null>(null)
  const [mine, setMine] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!signedIn) {
      setRows([])
      return
    }
    let cancelled = false
    setRows(null)
    void (async () => {
      try {
        const [list, myFollowing] = await Promise.all([
          kind === 'followers'
            ? communityService.listFollowerProfiles(uid)
            : communityService.listProfilesByIds(await communityService.listFollowingIds(uid)),
          user ? communityService.listFollowingIds(user.uid) : Promise.resolve([] as string[]),
        ])
        if (cancelled) return
        setRows(list)
        setMine(new Set(myFollowing))
      } catch {
        if (!cancelled) {
          setRows([])
          setError(t('follow.loadError'))
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [uid, kind, signedIn, user])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function toggle(target: PublicProfile) {
    if (!user) return
    const isFollowing = mine.has(target.uid)
    setBusy(target.uid)
    try {
      if (isFollowing) {
        await communityService.unfollow(user.uid, target.uid)
      } else {
        await communityService.upsertPublicProfile({
          uid: user.uid,
          displayName: profile?.displayName ?? user.displayName,
          photoURL: profile?.photoURL ?? user.photoURL,
          email: user.email ?? profile?.email,
        })
        await communityService.follow(user.uid, target.uid)
        track('community_follow', { followee: target.uid, surface: 'follow_list' })
      }
      setMine((prev) => {
        const next = new Set(prev)
        if (isFollowing) next.delete(target.uid)
        else next.add(target.uid)
        return next
      })
      onFollowChange?.(target.uid, !isFollowing)
    } catch {
      setError(t('follow.updateError'))
    } finally {
      setBusy(null)
    }
  }

  const title = kind === 'followers' ? t('hero.followers') : t('hero.following')
  const isOwn = user?.uid === uid

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label={t('common.close')} className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative flex max-h-[80vh] w-full max-w-md flex-col rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-[var(--color-fog)] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">{title}</h2>
            <p className="text-xs text-[var(--color-stone)]">{isOwn ? t('follow.yourProfile') : ownerName}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t('common.close')} className="rounded-full p-2 text-lg text-[var(--color-stone)] hover:bg-[var(--color-mist)]">
            ✕
          </button>
        </div>

        <div className="overflow-y-auto px-2 py-2">
          {!signedIn ? (
            <div className="px-3 py-6 text-center text-sm text-[var(--color-stone)]">
              Entra en tu cuenta para ver quién sigue a {ownerName}.
              <Link to={authHref('login', window.location.pathname)} className="mt-3 block font-semibold text-[var(--color-trail)]">
                {t('auth.signIn')}
              </Link>
            </div>
          ) : rows === null ? (
            <ul aria-busy="true" className="space-y-2 p-2">
              {[0, 1, 2].map((i) => (
                <li key={i} className="h-14 animate-pulse rounded-2xl bg-[var(--color-mist)]" />
              ))}
            </ul>
          ) : rows.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-[var(--color-stone)]">
              {error ??
                (kind === 'followers'
                  ? isOwn
                    ? t('follow.noFollowersOwn')
                    : t('follow.noFollowers')
                  : isOwn
                    ? t('follow.noFollowingOwn')
                    : t('follow.noFollowing'))}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-fog)]">
              {rows.map((p) => {
                const name = resolvePublicDisplayName(p.displayName, null) || t('profile.cyclist')
                const photo = profilePhoto(p)
                const self = p.uid === user?.uid
                const following = mine.has(p.uid)
                return (
                  <li key={p.uid} className="flex items-center gap-3 px-3 py-2.5">
                    <Link to={`/ciclista/${p.uid}`} onClick={onClose} className="flex min-w-0 flex-1 items-center gap-3">
                      {photo ? (
                        <img src={photo} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-mist)] font-bold text-[var(--color-forest)]">
                          {name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[var(--color-forest)]">{name}</span>
                        {p.city ? <span className="block truncate text-xs text-[var(--color-stone)]">{p.city}</span> : null}
                      </span>
                    </Link>
                    {!self ? (
                      <button
                        type="button"
                        disabled={busy === p.uid}
                        onClick={() => void toggle(p)}
                        className={`min-h-9 shrink-0 rounded-xl px-3 text-xs font-semibold transition disabled:opacity-50 ${
                          following
                            ? 'text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] hover:bg-[var(--color-mist)]'
                            : 'bg-[var(--color-forest)] text-white hover:bg-[var(--color-ink)]'
                        }`}
                      >
                        {busy === p.uid ? '…' : following ? t('hero.following') : t('nearby.follow')}
                      </button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
