import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/app/AuthContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useJsonLd } from '@/hooks/useJsonLd'
import {
  FREE_LIMITS,
  FREE_TRIALS,
  ANNUAL_TRIAL_DAYS,
  GRUPETA_MEMBER_SEATS,
  GRUPETA_PRICE_MONTH,
  GRUPETA_PRICE_YEAR,
  GRUPETA_SEAT_LIMIT,
} from '@/domain/types'
import { landingFaqs } from '@/content/faqs'
import { BRAND_CLAIMS } from '@/content/growthContent'
// TESTIMONIALS: sección oculta a petición (2026-08-12). Re-mostrar cuando el usuario lo pida.
import {
  faqPageJsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  webSiteJsonLd,
} from '@/lib/jsonLd'

export function LandingPage() {
  const { profile } = useAuth()
  const isPremium = profile?.plan === 'premium'

  usePageMeta({
    title: 'PedalMap — planificador de rutas bici en España',
    description:
      'PedalMap es el planificador de rutas de bicicleta para España (no Petal Maps): mapa, desnivel, viento y superficie según tu bici. Free para empezar, Premium cuando lo necesites.',
    path: '/',
  })

  const jsonLd = useMemo(
    () => [
      organizationJsonLd(),
      webSiteJsonLd(),
      softwareApplicationJsonLd(),
      faqPageJsonLd(landingFaqs),
    ],
    [],
  )
  useJsonLd('landing', jsonLd)

  return (
    <main>
      <section className="relative min-h-[88vh]">
        <div
          className="absolute inset-0 overflow-hidden bg-cover bg-center"
          style={{
            backgroundImage:
              'linear-gradient(115deg, rgba(7,21,16,0.78), rgba(13,59,43,0.28)), url(https://images.unsplash.com/photo-1541625602330-2277a4c46182?auto=format&fit=crop&w=2000&q=80)',
          }}
          role="img"
          aria-label="Ciclistas en carretera entre paisaje abierto"
        />
        <div className="relative mx-auto flex min-h-[88vh] max-w-6xl flex-col justify-end px-4 pb-16 pt-24 md:justify-center md:px-6">
          <p className="animate-rise font-display text-[clamp(2.1rem,9.5vw,4.25rem)] font-extrabold leading-[0.95] tracking-[-0.03em] text-white drop-shadow md:text-7xl">
            PEDALMAP
          </p>
          <h1
            className="mt-4 max-w-2xl animate-rise text-balance text-3xl font-semibold text-white md:text-4xl"
            style={{ animationDelay: '80ms' }}
          >
            Crea tu próxima ruta en bici.
          </h1>
          <p
            className="mt-4 max-w-xl animate-rise text-lg text-white/85"
            style={{ animationDelay: '140ms' }}
          >
            Planifica con el suelo adecuado a tu modalidad, mira el viento y sal con la ruta lista.
            Empieza gratis.
          </p>
          <p
            className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.14em] text-white/70 animate-rise"
            style={{ animationDelay: '170ms' }}
          >
            {BRAND_CLAIMS.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </p>
          <div className="mt-8 flex flex-wrap gap-3 animate-rise" style={{ animationDelay: '200ms' }}>
            <Link to="/route-planner">
              <Button className="!px-6 !py-3 text-base">Crear una ruta</Button>
            </Link>
            {!isPremium ? (
              <Link to="/premium">
                <Button
                  variant="ghost"
                  className="!border-white/55 !bg-white/10 !px-6 !py-3 !text-white backdrop-blur-sm"
                >
                  Ver Premium
                </Button>
              </Link>
            ) : null}
            <Link to="/explorar">
              <Button
                variant="ghost"
                className="!border-white/55 !bg-white/10 !px-6 !py-3 !text-white backdrop-blur-sm"
              >
                Explorar
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">Cómo funciona</h2>
        <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
          Tres pasos claros para salir a rodar con la ruta preparada.
        </p>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            ['01', 'Elige puntos y bici', 'Origen, destino u Objetivo. Cada modalidad prioriza su suelo.'],
            ['02', 'Calcula', 'Distancia, desnivel, viento y la mejor superficie para tu bici.'],
            ['03', 'Guarda, GPX o GPS', 'Sincroniza, exporta GPX o inicia el seguimiento.'],
          ].map(([num, title, text]) => (
            <li key={num}>
              <p className="font-display text-4xl font-extrabold text-[var(--color-fog)]">{num}</p>
              <h3 className="mt-2 font-display text-xl font-bold text-[var(--color-forest)]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-stone)]">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          Misma ruta. Con y sin PedalMap.
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
          Antes improvisas. Después sales con viento, superficie y GPX listos.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl bg-white/70 p-5 ring-1 ring-[var(--color-fog)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-stone)]">Antes</p>
            <ul className="mt-3 space-y-2 text-sm text-[var(--color-stone)]">
              <li>· Tres apps para mapa, viento y export</li>
              <li>· GPX a ojo y desnivel sorpresa</li>
              <li>· «¿Hacia dónde sopla hoy?»</li>
            </ul>
          </div>
          <div className="rounded-3xl bg-[var(--color-forest)] p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-signal)]">
              Con PedalMap
            </p>
            <ul className="mt-3 space-y-2 text-sm text-white/85">
              <li>· Una ruta con suelo para tu bici</li>
              <li>· Viento sobre la línea y mejor ventana</li>
              <li>· GPX / GPS y compartir con un toque</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          Guías para empezar
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
          Rutas, GPX y ciudades — el atajo a lo que más buscan los ciclistas en Google.
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {[
            ['/crear-ruta-bicicleta', 'Crear ruta bicicleta'],
            ['/crear-ruta-gpx', 'Crear ruta GPX'],
            ['/calcular-desnivel-ruta-bici', 'Calcular desnivel'],
            ['/alternativa-komoot', 'Alternativa a Komoot'],
            ['/rutas-bicicleta-madrid', 'Rutas bici Madrid'],
            ['/rutas-bicicleta-barcelona', 'Rutas bici Barcelona'],
            ['/exportar-gpx-garmin', 'GPX a Garmin'],
            ['/pasar-ruta-wahoo', 'Pasar ruta a Wahoo'],
            ['/blog', 'Blog ciclista'],
          ].map(([to, label]) => (
            <li key={to}>
              <Link
                to={to}
                className="block rounded-2xl px-4 py-3 text-sm font-semibold text-[var(--color-forest)] ring-1 ring-[var(--color-fog)] transition hover:bg-[var(--color-mist)] hover:ring-[var(--color-trail)]"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Testimonios ocultos de momento — contenido en growthContent.TESTIMONIALS; reactivar cuando se pida. */}

      <section className="bg-[var(--color-mist)] px-4 py-16 md:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
            Free para empezar. Premium cuando lo pidas.
          </h2>
          <p className="mt-2 max-w-2xl text-[var(--color-stone)]">
            Sin tarjeta para probar. Los límites Free están pensados para salidas reales; Premium quita
            el techo. Pack Grupeta para salir juntos.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl bg-white/80 p-6 ring-1 ring-[var(--color-fog)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-stone)]">
                Free
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--color-stone)]">
                <li>· Hasta {FREE_LIMITS.maxRoutesSaved} rutas guardadas</li>
                <li>· {FREE_LIMITS.maxRoutesCreatedPerMonth} creaciones al mes</li>
                <li>· {FREE_TRIALS.gpxPerWeek} GPX / semana · {FREE_TRIALS.circularPerMonth} Objetivo / mes</li>
                <li>· {FREE_LIMITS.maxActivePreferences} filtros a la vez</li>
                <li>· A→B, ida-vuelta, viento y superficie</li>
              </ul>
              <Link to="/route-planner" className="mt-6 inline-block">
                <Button>Probar gratis</Button>
              </Link>
            </div>
            <div className="rounded-3xl bg-[var(--color-panel)] p-6 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-signal)]">
                Premium individual
              </p>
              <ul className="mt-4 space-y-2 text-sm text-white/85">
                <li>· Rutas y filtros ilimitados</li>
                <li>· Objetivo y GPX ilimitados</li>
                <li>· Avisos de viento en todas tus rutas</li>
                <li>· {ANNUAL_TRIAL_DAYS} días de prueba con el anual · 39,99 €/año</li>
                <li>· o 4,99 €/mes</li>
              </ul>
              {isPremium ? (
                <p className="mt-6 text-sm font-semibold text-[var(--color-signal)]">
                  Ya eres Premium
                </p>
              ) : (
                <Link to="/premium" className="mt-6 inline-block">
                  <Button className="!bg-[var(--color-signal)] !text-[var(--color-ink)]">
                    Ir a Premium
                  </Button>
                </Link>
              )}
            </div>
            <div className="rounded-3xl bg-white/80 p-6 ring-1 ring-[var(--color-fog)] md:bg-[var(--color-panel)] md:text-white md:ring-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)] md:text-[var(--color-signal)]">
                Pack Grupeta
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--color-stone)] md:text-white/85">
                <li>· {GRUPETA_SEAT_LIMIT} plazas Premium (tú + {GRUPETA_MEMBER_SEATS})</li>
                <li>· Asignas emails tras el pago</li>
                <li>· Mismas ventajas ilimitadas</li>
                <li>· {ANNUAL_TRIAL_DAYS} días de prueba · {GRUPETA_PRICE_YEAR} €/año</li>
                <li>· o {GRUPETA_PRICE_MONTH} €/mes</li>
              </ul>
              <Link to="/premium#grupeta" className="mt-6 inline-block">
                <Button className="md:!bg-[var(--color-signal)] md:!text-[var(--color-ink)]">
                  Ver Pack Grupeta
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-panel)] px-4 py-16 text-white md:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-3xl font-extrabold">Todo lo que necesitas para salir</h2>
          <p className="mt-2 max-w-2xl text-white/70">
            Routing real, viento, elevación y exportación — sin mapas falsos.
          </p>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2">
            {[
              [
                'Crear rutas',
                'Motor ciclista afinado por modalidad y tipo de suelo, con idoneidad clara.',
              ],
              [
                'Viento y elevación',
                'Previsión de MET Norway sobre la línea y perfil de desnivel sincronizado con el mapa.',
              ],
              [
                'Guardar y compartir',
                'Tus recorridos en la nube, con enlace de solo lectura cuando quieras.',
              ],
              [
                'GPS y GPX',
                'Actividad en el móvil o exporta a OsmAnd, Organic Maps, Garmin Connect o Wahoo.',
              ],
            ].map(([title, text]) => (
              <li key={title}>
                <h3 className="font-display text-xl font-bold text-[var(--color-signal)]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 md:px-6">
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
          Preguntas frecuentes
        </h2>
        <div className="mt-6 space-y-3">
          {landingFaqs.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl bg-white/80 p-4 ring-1 ring-[var(--color-fog)]"
            >
              <summary className="cursor-pointer list-none font-semibold text-[var(--color-forest)]">
                {item.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-stone)]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-4 pb-24 md:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 rounded-3xl bg-[var(--color-forest)] px-6 py-8 text-white md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-extrabold">¿Listo para trazar tu salida?</h2>
            <p className="mt-1 text-white/75">Abre el mapa y crea tu primera ruta en segundos.</p>
          </div>
          <Link to="/route-planner">
            <Button>Crear una ruta</Button>
          </Link>
        </div>
      </section>
    </main>
  )
}
