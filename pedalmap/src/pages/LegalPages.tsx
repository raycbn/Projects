import { Link } from 'react-router-dom'
import { usePageMeta } from '@/hooks/usePageMeta'
import { BRAND_EMAILS, PUBLIC_CONTACT_EMAIL } from '@/lib/brandEmails'

const contact = PUBLIC_CONTACT_EMAIL
const hello = BRAND_EMAILS.hello

export function PrivacyPage() {
  usePageMeta({
    title: 'Privacidad | PedalMap',
    description: 'Política de privacidad y minimización de datos de PedalMap (RGPD).',
    path: '/privacidad',
  })

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24">
      <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">Privacidad</h1>
      <p className="mt-2 text-xs text-[var(--color-stone)]">Última actualización: 8 diciembre 2026</p>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-[var(--color-stone)]">
        <p>
          PedalMap (responsable: contacto {contact}) minimiza los datos personales. Solo tratamos lo
          necesario para autenticación, rutas guardadas, preferencias de ciclismo, seguridad del
          servicio y, si contratas Premium, la gestión de la suscripción.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Datos que tratamos</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Cuenta: email, nombre/foto si usas Google, UID de Firebase Auth.</li>
          <li>Rutas y actividades que guardas (geometría, stats, metadatos).</li>
          <li>Preferencias de bici y filtros del planificador.</li>
          <li>
            Seguridad y prevención de abuso: para limitar la creación repetida de pruebas de invitado,
            el servicio de routing utiliza la IP recibida para generar un identificador seudónimo
            mediante hash y lo vincula al UID anónimo y al mes UTC. El marcador no guarda la IP en
            claro y no se utiliza para publicidad.
          </li>
          <li>Datos de facturación vía Stripe o Google Play (nosotros no almacenamos números de tarjeta).</li>
        </ul>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Finalidad y base legal</h2>
        <p>
          Prestación del servicio (contrato), seguridad y prevención del abuso del modo invitado
          mediante identificadores seudónimos limitados por mes, e interés legítimo en proteger la
          capacidad del servicio. Las métricas de analítica de producto solo se activan si das tu
          consentimiento.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Ubicación</h2>
        <p>
          No rastreamos tu ubicación de forma continua ni en segundo plano. La geolocalización del
          mapa o del GPS en actividad requiere tu permiso explícito (del navegador o de Android) y
          se usa en tu dispositivo para centrar el mapa y registrar la salida que tú inicias.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">App de Android</h2>
        <p>
          La app de PedalMap para Android trata los mismos datos que la web. Pide permiso de
          ubicación (solo mientras usas la app) y de notificaciones (avisos de viento y de tu
          cuenta). Puedes retirar ambos permisos en los ajustes de Android en cualquier momento.
          No incluye publicidad ni comparte datos con terceros con fines publicitarios.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Encargados</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Firebase (Google) — Auth, Firestore, Hosting.</li>
          <li>Cloudflare Workers — proxy de routing y webhooks Stripe.</li>
          <li>OpenRouteService / HeiGIT — cálculo de rutas (coordenadas del trayecto).</li>
          <li>MET Norway (Instituto Meteorológico de Noruega), a través de nuestro servidor — viento/meteo por punto de la ruta (solo coordenadas aproximadas, sin datos de la cuenta).</li>
          <li>Stripe — pagos Premium en la web (suscripción mensual/anual).</li>
          <li>Google Play — pagos Premium en la app de Android (Google trata el pago; nosotros solo recibimos el estado de la suscripción).</li>
        </ul>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Conservación y derechos</h2>
        <p>
          Conservamos la cuenta y rutas mientras mantengas el servicio activo. Puedes eliminar tu
          cuenta y todos sus datos tú mismo desde Perfil → Eliminar cuenta (en la web o en la app),
          o seguir los pasos de{' '}
          <Link className="underline" to="/eliminar-cuenta">
            /eliminar-cuenta
          </Link>
          . También puedes solicitar acceso, rectificación o borrado escribiendo a {contact}. Las
          facturas emitidas por Stripe se conservan el tiempo que exige la normativa fiscal.
        </p>
        <p>
          Más detalle sobre cookies en <Link className="underline" to="/cookies">/cookies</Link> y
          condiciones en <Link className="underline" to="/terminos">/terminos</Link>.
        </p>
      </div>
    </main>
  )
}

export function CookiesPage() {
  usePageMeta({
    title: 'Cookies | PedalMap',
    description: 'Información sobre cookies y almacenamiento local en PedalMap.',
    path: '/cookies',
  })
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24">
      <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">Cookies</h1>
      <p className="mt-2 text-xs text-[var(--color-stone)]">Última actualización: 10 agosto 2026</p>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-[var(--color-stone)]">
        <p>
          Usamos almacenamiento técnico necesario para que la app funcione (sesión Firebase Auth,
          preferencias de UI). Estas no requieren consentimiento.
        </p>
        <p>
          La analítica opcional (eventos agregados como <code>route_created</code>) solo se activa si
          aceptas en el banner de consentimiento. Puedes cambiar de opinión borrando la clave
          <code> pedalmap_consent</code> en el almacenamiento local del navegador o revisitando esta
          página tras limpiar datos del sitio.
        </p>
        <p>
          No usamos cookies de publicidad de terceros en el MVP. Ver también{' '}
          <Link className="underline" to="/privacidad">
            privacidad
          </Link>
          .
        </p>
      </div>
    </main>
  )
}

export function TermsPage() {
  usePageMeta({
    title: 'Términos | PedalMap',
    description: 'Términos de uso de PedalMap.',
    path: '/terminos',
  })
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24">
      <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
        Términos de uso
      </h1>
      <p className="mt-2 text-xs text-[var(--color-stone)]">Última actualización: 10 agosto 2026</p>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-[var(--color-stone)]">
        <p>
          PedalMap es una herramienta de planificación ciclista. Al usarla aceptas estas condiciones.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Servicio</h2>
        <p>
          PedalMap puede evolucionar con funciones nuevas. Premium se cobra según el plan que elijas
          (mensual o anual): en la web vía Stripe, y lo cancelas desde el portal de cliente; en la
          app de Android vía Google Play, y lo cancelas en Play Store → Pagos y suscripciones.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Uso responsable</h2>
        <p>
          Las rutas, el viento y el GPS son ayudas. No sustituyen el sentido común, la señalización
          ni las normas de circulación. Tú eres responsable de tu seguridad en carretera o trail.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Cuentas y límites</h2>
        <p>
          El plan Free incluye límites de guardado, creaciones mensuales y filtros. El modo invitado
          tiene una prueba más reducida y controles para evitar reinicios repetidos de esa cuota:
          utilizar una ventana privada no la restablece. Para continuar con los límites de la cuenta
          Free, puedes registrarte gratis. El abuso del API de routing puede resultar en limitación
          temporal (HTTP 429).
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Contenido</h2>
        <p>
          Las rutas públicas que compartas pueden verse en Explorar. No publiques datos personales de
          terceros ni contenido ilegal. No toleramos el spam, el acoso, el odio, el contenido sexual
          ni la suplantación de identidad.
        </p>
        <p>
          Puedes denunciar cualquier perfil, ruta o actividad con el enlace «Denunciar» y bloquear a
          un usuario para dejar de ver su contenido. Revisamos las denuncias en un plazo máximo de 48
          horas y retiramos el contenido o suspendemos las cuentas que incumplan estas normas.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Contacto</h2>
        <p>
          Dudas generales: {hello}. Soporte y privacidad: {contact}. Más en{' '}
          <Link className="underline" to="/privacidad">
            /privacidad
          </Link>
          .
        </p>
      </div>
    </main>
  )
}

export function DeleteAccountInfoPage() {
  usePageMeta({
    title: 'Eliminar tu cuenta | PedalMap',
    description: 'Cómo eliminar tu cuenta de PedalMap y todos tus datos, desde la web o la app de Android.',
    path: '/eliminar-cuenta',
  })
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24">
      <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">
        Eliminar tu cuenta de PedalMap
      </h1>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-[var(--color-stone)]">
        <p>Puedes borrar tu cuenta de PedalMap y todos sus datos cuando quieras, sin coste.</p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Desde la app o la web</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Inicia sesión en PedalMap (app de Android o pedalmap.es).</li>
          <li>
            Ve a{' '}
            <Link className="underline" to="/perfil">
              Perfil
            </Link>{' '}
            y baja hasta «Eliminar cuenta».
          </li>
          <li>Pulsa «Eliminar mi cuenta», escribe ELIMINAR y confirma.</li>
        </ol>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Si no puedes entrar</h2>
        <p>
          Escribe a {contact} desde el email de tu cuenta pidiendo el borrado. Lo hacemos en un
          plazo máximo de 30 días y te confirmamos por email.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Qué se borra</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Tu cuenta de acceso (email, nombre y foto).</li>
          <li>Rutas guardadas y compartidas, actividades, favoritos, seguidores y notificaciones.</li>
          <li>Perfil público, preferencias y conexiones con GPS o Strava.</li>
          <li>Ficheros GPX que hayas subido.</li>
          <li>
            Si tienes Premium, la suscripción se cancela al momento y no se vuelve a cobrar (si la
            contrataste en Google Play, compruébalo también en Play Store → Suscripciones).
          </li>
        </ul>
        <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">Qué se conserva</h2>
        <p>
          Solo las facturas de pagos ya realizados, que Stripe guarda el tiempo que exige la
          normativa fiscal, y métricas agregadas que no te identifican.
        </p>
      </div>
    </main>
  )
}
