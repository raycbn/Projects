import { useRef, type ReactNode } from 'react'
import { RouteThumb } from '@/components/athlete/RouteThumb'
import type { ThumbPoint } from '@/lib/routeThumb'
import { instagramUrl, MILESTONE_ICONS, stravaUrl } from '@/lib/profileExtras'
import { useT } from '@/i18n/i18n'

export type FollowListKind = 'followers' | 'following'

type Props = {
  name: string
  photo: string | null
  banner: string | null
  coverPoints: ThumbPoint[]
  badge?: { label: string; highlight: boolean } | null
  meta?: string
  bio?: string | null
  /** Etiquetas discretas bajo la bio: bici, redes y logros. */
  extras?: {
    bike?: string | null
    strava?: string | null
    instagram?: string | null
    milestones?: string[]
  }
  counts: { followers: number; following: number; routes: number }
  onOpenList?: (kind: FollowListKind) => void
  onOpenRoutes?: () => void
  actions?: ReactNode
  /** Modo edición: cámara sobre la foto y la portada. */
  editable?: boolean
  busy?: 'avatar' | 'banner' | null
  onPickAvatar?: (file: File) => void
  onPickBanner?: (file: File) => void
  children?: ReactNode
}

/** Cabecera común de /perfil y /ciclista/:uid. */
export function ProfileHero({
  name,
  photo,
  banner,
  coverPoints,
  badge,
  meta,
  bio,
  extras,
  counts,
  onOpenList,
  onOpenRoutes,
  actions,
  editable,
  busy,
  onPickAvatar,
  onPickBanner,
  children,
}: Props) {
  const { t } = useT()
  const avatarInput = useRef<HTMLInputElement>(null)
  const bannerInput = useRef<HTMLInputElement>(null)

  return (
    <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[var(--color-fog)]">
      <div className="relative h-32 overflow-hidden bg-[radial-gradient(120%_140%_at_0%_0%,var(--color-moss),var(--color-forest)_55%,var(--color-ink))] sm:h-44">
        {banner ? (
          <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : coverPoints.length >= 2 ? (
          <div className="absolute inset-0 flex items-center justify-center opacity-80">
            <RouteThumb
              points={coverPoints}
              width={360}
              height={120}
              stroke="var(--color-signal)"
              className="h-full w-full max-w-none"
            />
          </div>
        ) : null}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,rgba(7,21,16,0.45))]" />
        {badge ? (
          <span
            className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
              badge.highlight ? 'bg-[var(--color-signal)] text-[var(--color-ink)]' : 'bg-white/20 text-white backdrop-blur'
            }`}
          >
            {badge.label}
          </span>
        ) : null}
        {editable && onPickBanner ? (
          <>
            <button
              type="button"
              onClick={() => bannerInput.current?.click()}
              disabled={busy === 'banner'}
              className="absolute bottom-3 right-3 flex min-h-9 items-center gap-1.5 rounded-full bg-black/55 px-3 text-xs font-semibold text-white backdrop-blur transition hover:bg-black/70 disabled:opacity-60"
            >
              <span aria-hidden>📷</span>
              {busy === 'banner' ? t('hero.uploading') : banner ? t('hero.changeBanner') : t('hero.addBanner')}
            </button>
            <input
              ref={bannerInput}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label={t('hero.pickBanner')}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) onPickBanner(f)
                e.target.value = ''
              }}
            />
          </>
        ) : null}
      </div>

      <div className="px-5 pb-5">
        <div className="relative z-10 -mt-12 flex items-end justify-between gap-3">
          <div className="relative">
            {photo ? (
              <img src={photo} alt="" className="h-24 w-24 rounded-full bg-white object-cover shadow-md ring-4 ring-white" />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--color-mist)] font-display text-3xl font-extrabold text-[var(--color-forest)] shadow-md ring-4 ring-white">
                {name.slice(0, 1).toUpperCase()}
              </span>
            )}
            {editable && onPickAvatar ? (
              <>
                <button
                  type="button"
                  onClick={() => avatarInput.current?.click()}
                  disabled={busy === 'avatar'}
                  aria-label={photo ? t('hero.changePhoto') : t('hero.addPhoto')}
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-forest)] text-base text-white shadow ring-2 ring-white transition hover:bg-[var(--color-ink)] disabled:opacity-60"
                >
                  {busy === 'avatar' ? '…' : '📷'}
                </button>
                <input
                  ref={avatarInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  aria-label={t('hero.pickPhoto')}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) onPickAvatar(f)
                    e.target.value = ''
                  }}
                />
              </>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap justify-end gap-2 pb-1">{actions}</div> : null}
        </div>

        <div className="mt-3">
          <h1 className="font-display text-2xl font-extrabold leading-tight text-[var(--color-forest)]">{name}</h1>
          {meta ? <p className="mt-0.5 text-sm text-[var(--color-stone)]">{meta}</p> : null}
          {bio ? (
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--color-forest)]">{bio}</p>
          ) : null}
          <ExtrasRow extras={extras} />
        </div>

        <div className="mt-4 grid grid-cols-3 divide-x divide-[var(--color-fog)] rounded-2xl bg-[var(--color-mist)]/70 py-1 text-center">
          <CounterButton value={counts.followers} label={t('hero.followers')} onClick={onOpenList ? () => onOpenList('followers') : undefined} />
          <CounterButton value={counts.following} label={t('hero.following')} onClick={onOpenList ? () => onOpenList('following') : undefined} />
          <CounterButton value={counts.routes} label={t('hero.publicRoutes')} onClick={onOpenRoutes} />
        </div>

        {children}
      </div>
    </section>
  )
}

function CounterButton({ value, label, onClick }: { value: number; label: string; onClick?: () => void }) {
  const body = (
    <>
      <span className="block font-display text-xl font-bold text-[var(--color-forest)]">{value}</span>
      <span className="block text-[11px] font-semibold text-[var(--color-stone)]">{label}</span>
    </>
  )
  if (!onClick) return <div className="px-2 py-2">{body}</div>
  return (
    <button type="button" onClick={onClick} className="rounded-xl px-2 py-2 transition hover:bg-[var(--color-mist)]">
      {body}
    </button>
  )
}

function ExtrasRow({ extras }: { extras: Props['extras'] }) {
  const { t } = useT()
  if (!extras) return null
  const badges = (extras.milestones ?? []).filter((id) => MILESTONE_ICONS[id])
  const chip =
    'inline-flex min-h-7 items-center gap-1 rounded-full bg-[var(--color-mist)] px-2.5 text-xs font-semibold text-[var(--color-forest)]'
  const hasChips = Boolean(extras.bike || extras.strava || extras.instagram)
  if (!hasChips && !badges.length) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      {extras.bike ? (
        <span className={chip}>
          <span aria-hidden>🚲</span>
          {extras.bike}
        </span>
      ) : null}
      {extras.strava ? (
        <a href={stravaUrl(extras.strava)} target="_blank" rel="noopener noreferrer nofollow" className={`${chip} hover:bg-[var(--color-fog)]`}>
          <span aria-hidden className="text-[#fc4c02]">▲</span>
          Strava
        </a>
      ) : null}
      {extras.instagram ? (
        <a href={instagramUrl(extras.instagram)} target="_blank" rel="noopener noreferrer nofollow" className={`${chip} hover:bg-[var(--color-fog)]`}>
          <span aria-hidden>📸</span>@{extras.instagram}
        </a>
      ) : null}
      {badges.length ? (
        <span className="inline-flex min-h-7 items-center gap-0.5 rounded-full px-1" aria-label={`${t('hero.badges', { n: badges.length })} ${badges.map((id) => MILESTONE_ICONS[id].label).join(', ')}`}>
          {badges.map((id) => (
            <span key={id} title={MILESTONE_ICONS[id].label} aria-hidden className="text-sm leading-none">
              {MILESTONE_ICONS[id].icon}
            </span>
          ))}
        </span>
      ) : null}
    </div>
  )
}
