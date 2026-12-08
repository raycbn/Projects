import { usePageMeta } from '@/hooks/usePageMeta'
import { track } from '@/lib/analytics'
import { ANDROID_BETA, isAndroidBetaOpen } from '@/lib/androidBeta'

const STEPS = [
  {
    title: 'Únete al grupo de probadores',
    text: 'Con la cuenta de Google de tu móvil Android. Es un clic: pulsa «Unirse al grupo».',
    cta: 'Unirme al grupo',
    href: ANDROID_BETA.groupUrl,
    event: 'group',
  },
  {
    title: 'Acepta la invitación de Google Play',
    text: 'Abre este enlace con la misma cuenta de Google y pulsa «Convertirme en tester».',
    cta: 'Ser tester',
    href: ANDROID_BETA.optInUrl,
    event: 'optin',
  },
  {
    title: 'Instala PedalMap y entra con tu cuenta',
    text: 'Descárgala desde Google Play y entra con tu cuenta de PedalMap. Al entrar se activan tus 3 meses de Premium.',
    cta: 'Abrir en Google Play',
    href: ANDROID_BETA.storeUrl,
    event: 'install',
  },
] as const

const FAQ = [
  {
    q: '¿Qué tengo que hacer durante la prueba?',
    a: 'Usarla como la usarías normalmente: planear alguna ruta, grabar una salida, mirar el viento… Lo importante es no salir de la prueba ni desinstalarla durante al menos 14 días: Google lo exige para publicarla.',
  },
  {
    q: '¿Me cuesta algo?',
    a: 'No. La app es gratis y los 3 meses de Premium son un regalo por ayudarnos. Al acabar no se renueva nada ni se cobra nada.',
  },
  {
    q: '¿Y si ya tengo Premium?',
    a: 'Los 3 meses se suman al final de tu regalo vigente. Si pagas una suscripción, sigue igual.',
  },
  {
    q: 'He encontrado un fallo',
    a: 'Cuéntanoslo en soporte@pedalmap.es o por Instagram. Nos ayuda muchísimo.',
  },
]

export function AndroidBetaPage() {
  usePageMeta({
    title: 'Prueba la app Android de PedalMap y llévate 3 meses de Premium',
    description:
      'Buscamos ciclistas con Android para probar la app de PedalMap antes de su lanzamiento en Google Play. Premio: 3 meses de Premium gratis.',
    path: ANDROID_BETA.pagePath,
  })
  const open = isAndroidBetaOpen()

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 pb-24">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-trail)]">Beta Android</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-[var(--color-forest)] sm:text-4xl">
        Prueba la app de PedalMap antes que nadie
      </h1>
      <p className="mt-3 text-[var(--color-stone)]">
        La app Android está casi lista y Google nos pide que un grupo de ciclistas la pruebe durante 14 días antes de
        publicarla. Si nos echas una mano, te regalamos <strong>{ANDROID_BETA.rewardMonths} meses de PedalMap Premium</strong>.
      </p>

      {open ? (
        <ol className="mt-8 space-y-4">
          {STEPS.map((step, i) => (
            <li key={step.event} className="rounded-3xl bg-white/80 p-5 ring-1 ring-[var(--color-fog)]">
              <div className="flex items-start gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-forest)] font-display text-lg font-bold text-white">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-bold text-[var(--color-forest)]">{step.title}</h2>
                  <p className="mt-1 text-sm text-[var(--color-stone)]">{step.text}</p>
                  <a
                    href={step.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('android_beta_step', { step: step.event })}
                    className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-[var(--color-signal)] px-4 text-sm font-semibold text-[var(--color-ink)] shadow-sm"
                  >
                    {step.cta}
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-8 rounded-3xl bg-white/80 p-5 text-sm text-[var(--color-stone)] ring-1 ring-[var(--color-fog)]">
          La beta ya ha terminado. ¡Gracias a todos los que la probasteis! Ya puedes descargar PedalMap desde{' '}
          <a className="font-semibold underline" href={ANDROID_BETA.storeUrl}>
            Google Play
          </a>
          .
        </p>
      )}

      <p className="mt-4 text-xs text-[var(--color-stone)]">
        Necesitas un móvil Android con una cuenta de Google. Plazas con premio limitadas; promoción válida hasta el 31
        de marzo de 2027.
      </p>

      <section className="mt-10 space-y-4">
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Preguntas frecuentes</h2>
        {FAQ.map((item) => (
          <details key={item.q} className="rounded-2xl bg-white/80 p-4 ring-1 ring-[var(--color-fog)]">
            <summary className="cursor-pointer font-semibold text-[var(--color-forest)]">{item.q}</summary>
            <p className="mt-2 text-sm text-[var(--color-stone)]">{item.a}</p>
          </details>
        ))}
      </section>
    </main>
  )
}
