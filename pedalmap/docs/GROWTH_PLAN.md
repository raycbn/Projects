# Plan de crecimiento — ejecución por sesiones (v2, 5/12/2026)

**Fuente de verdad del avance.** La tarea programada (lunes, miércoles y viernes ~9:48 Madrid) toma la
**primera sesión sin marcar** (web `SNN` o Android `ANN`, intercaladas), la implementa y la marca aquí. Documento estratégico: «PedalMap + Fuel —
Plan de crecimiento y monetización» (Claude Docs).

## Punto de partida verificado (5/12/2026)

- **(Histórico; desde S01 producción = `master`, ver `docs/DEPLOY.md`.) Producción ≠ GitHub.** Hosting, Firestore Rules y Worker de PRD salen del árbol local del PC
  (`E:\Projects\Projects`, rama `work/mandatory-auth-20261120`, base `a57f85c` + ~220 ficheros sin commit,
  desplegado el 22/11). `master` está en el código del 13/10 + vídeos + CI. Fuel local (`f564275`, 6 commits
  por delante de `main`) va como submódulo `pedalmap/fuel`.
- **Deploy automático activo desde el 5/12** (tras S01): cada merge a `master` publica la web por GitHub Actions (canal preview → smoke → live). El Worker también sale solo desde GitHub (secret `CLOUDFLARE_API_TOKEN` desde el 5/12). Las Firestore Rules e índices también salen solos desde GitHub (permisos de la service account completados el 5/12); el respaldo desde PCRAY queda solo para emergencias.
- **Registro obligatorio en todo** (planner, rutas compartidas, explorar, premium, perfiles, Fuel).
- **Stripe live:** 6 clientes, 3 suscripciones activas (2 mensuales con promo, 1 anual), 2 canceladas
  (1 «unused», 1 pago fallido). Ninguna compra nueva desde finales de septiembre.
- Local y no publicado: análisis de subidas, roadbook, deshacer/rehacer, editor híbrido, GPX enriquecido.
  Publicado: catálogo nacional de 322.582 POI (ODbL).

## Restricciones (del backlog del 22/11, mandan sobre este plan)

- Coste incremental **0 €**: nada de Blaze, Stadia/VPS, KV/Durable Objects ni APIs de pago.
- Alcance **web/PWA + app Android** (Capacitor, `com.pedalmap.app`, Google Play; reabierta por el usuario el 8/12/2026).
  Offline nativo, Health e iOS siguen aparcados salvo que el usuario los reabra. Lo gratuito de Google
  (FCM, Crashlytics, Play Integrity en su cupo gratis, Pub/Sub en su nivel gratis) está permitido.
- Licencias: Open-Meteo gratis no permite uso comercial (P0); OSM/ODbL con atribución; no usar datos de
  Strava de terceros; no presentar estimaciones como mediciones ni inferencias como «seguro/legal».

## Reglas de cada sesión

1. Una sesión = un bloque cerrado = **una rama `growth/sNN-<tema>` y un PR**.
2. Tests de lo tocado antes del PR. **Merge squash automático solo con CI en verde.** Si sigue rojo tras
   2 arreglos: PR abierto, sesión «⚠️ bloqueada» con motivo, y la siguiente ejecución sigue con la próxima.
3. Nunca: secretos en el repo, cargos reales, borrar/archivar precios de Stripe, cambiar precios
   publicados, relajar Firestore Rules fuera de lo que la sesión describe (y siempre con tests de reglas).
4. Lo que dependa de algo no configurado va detrás de flag apagado.
   Despliegue: la web sale sola al hacer merge. El Worker también sale solo. Solo si el paso «Firestore Rules» del workflow falla, despliega las reglas desde PCRAY con Desktop Commander: `powershell -NoProfile -ExecutionPolicy Bypass -File E:\Projects\_deploy\deploy-from-pc.ps1 -Target rules`.
5. Al terminar: `[x]`, fecha, PR y una línea de resultado; lo que necesite el usuario va a «Pendiente del usuario».
7. **Android en cada sesión.** La app empaqueta la web (Capacitor), así que todo cambio visible de la web llega
   a la app solo con una AAB nueva. Tras el merge de cualquier sesión que toque `pedalmap/src`, `pedalmap/public`
   o `pedalmap/android`, lanza el workflow «PedalMap · app Android (Google Play)» en `master` con `track=alpha`:
   `status=draft` mientras la prueba cerrada no esté aprobada por Google, `status=completed` en cuanto lo esté
   (va a revisión sola). Si hace falta un clic del usuario en Play Console, va a «Pendiente del usuario» y se
   le avisa. Sesiones `ANN`: rama `growth/aNN-<tema>`; prueban con `npx cap sync android` y el workflow de
   Android en el PR.
6. **Bloqueo por reconciliación:** mientras S01 no esté hecha, ninguna otra sesión toca `pedalmap/`.
   Si faltan las ramas `sync/*`, la ejecución avisa al usuario y termina sin hacer nada más.

## Pendiente del usuario

- [x] Árbol local subido a GitHub (5/12): `sync/prd-2026-11-22` (Projects, commit 6702af0), `work/mandatory-auth-20261120` y `sync/fuel-local-2026-12-05` (SportFuel; esta última con 3 cambios sin commit de Fuel). Desde ahora se trabaja solo en GitHub.
- [ ] Pedir a Open-Meteo autorización comercial gratuita por escrito (opcional desde S07: MET Norway ya está en producción; con permiso, activar `WEATHER_OPEN_METEO_ENABLED=true`).
- [x] `RESEND_API_KEY` y `MAIL_FROM` ya estaban en el Worker (comprobado por el usuario el 6/12).
- [x] Emails de ciclo de vida (S10): `LIFECYCLE_EMAILS_ENABLED="true"` desde el 6/12. Ya salen: el Worker tiene `RESEND_API_KEY`.
- [x] Stripe: webhook de producción `we_1UTj8fD9NwIvrlQEgQzEfFnS` reactivado el 6/12 (estaba `disabled`), con `customer.subscription.trial_will_end` y `checkout.session.async_payment_succeeded` añadidos.
- [x] Reglas de Firestore desde GitHub (5/12): la service account del CI ya tiene «Service Usage Consumer», «Firebase Rules Admin» y «Cloud Datastore Index Admin»; las reglas de S04 están publicadas y el respaldo desde PCRAY ya no hace falta.
- [x] Android/Play reabierto (8/12): cuenta personal, ficha, contenido, suscripciones y tarjeta regalo en Play; AAB 1.0.12 en la prueba cerrada «Alpha» (España), grupo `pedalmap-probadores@googlegroups.com`.
- [x] Prueba cerrada «Alpha» aprobada por Google y activa el 8/12/2026 (versión 1.0.12). Desde ya, las AAB nuevas van con `status=completed`.
- [ ] (Opcional, S12) Encender la prueba inversa de 14 días: decirlo y la siguiente sesión pone `REVERSE_TRIAL_ENABLED = "true"` en `workers/api/wrangler.toml`.
- [ ] Prueba cerrada: ≥12 testers apuntados 14 días seguidos (captación: `/android-beta`, correo diario desde el 9/12 y redes). Después, solicitar acceso a producción (A07 deja las respuestas preparadas).
- [ ] **Declaración de apps de salud** en Play Console (Contenido de la app → «Apps de salud», por Health Connect). Desde el 9/12 Play rechaza enviar versiones a revisión sin ella. La AAB 1.0.34 (A01) está subida como **borrador** en «Alpha»: tras completar la declaración, enviarla a revisión (o la próxima sesión la sube ya con `status=completed`). 11/12: la variable `PEDALMAP_HEALTH_CONNECT` está en `true`, pero Play sigue diciendo «You must complete the health declaration», así que la AAB 1.0.46 (S12) se subió **sin Health Connect** (`health_connect=no`, `status=completed`). Hasta completar la declaración, las sesiones siguen subiendo así.

- [ ] (A02, opcional) Encender Crashlytics: en Play Console → Contenido de la app → Seguridad de los datos, declarar «Registros de fallos» y «Diagnóstico» (recogidos, no compartidos, para analítica/estabilidad); en Firebase Console abrir Crashlytics una vez; y crear la variable del repositorio `PEDALMAP_CRASHLYTICS=true`. Hasta entonces la app no envía fallos.
- [ ] (A04) Encender la grabación con pantalla apagada: en Play Console → Contenido de la app → «Permisos de servicios en primer plano», declarar **Ubicación** para «Grabación de actividad iniciada por el usuario» (piden un vídeo corto: iniciar salida en PedalMap, bloquear la pantalla y ver la notificación con Pausar/Terminar). Después crear la variable del repositorio `PEDALMAP_RECORDING_SERVICE=true`; la siguiente AAB ya lo lleva. No hace falta la declaración de ubicación en segundo plano.
- [ ] (A05) Encender las notificaciones en tiempo real de Play (5 min, `docs/PLAY_BILLING_QA.md` §2): crear en Cloud Shell el tema `play-rtdn` y la suscripción push al Worker, poner el secreto `PLAY_RTDN_TOKEN` en Cloudflare y el tema en Play Console → Monetizar → Configuración de monetización (enviar la notificación de prueba). Después, hacer las compras de prueba con un tester de licencia (§3).
- [ ] (A06, opcional) Encender Play Integrity: en Play Console → Integridad de la app → API Play Integrity, vincular el proyecto de Google Cloud `pedalmap-79b3a` (el de Firebase) y activar la «Play Integrity API» en ese proyecto. Después crear la variable del repositorio `PEDALMAP_PLAY_INTEGRITY=true` (la siguiente AAB pide tokens) y decirlo: una sesión pondrá `PLAY_INTEGRITY_MODE = "monitor"` y, si los veredictos salen bien, `"enforce"`.
- [ ] (A02) Si el workflow «PedalMap · Android vitals» dice que la API está desactivada: activar «Google Play Developer Reporting API» en el proyecto de Google Cloud de la cuenta de servicio.

## Sesiones

### Bloque 0 · Base común
- [x] **S01** (sáb 5 dic) Reconciliar PedalMap: PR de `sync/prd-2026-11-22` a `master`. Conservar `pedalmap/public/social/**`, `pedalmap-videos/**` y `.github/**` de master. Submódulo `pedalmap/fuel` con `submodules: true` en el CI (quitar el checkout `PedalMapFuel`). Quitar `pedalmap/scripts/__pycache__/` y añadirlo a `.gitignore`. Web, Worker y reglas en verde. **No** activar deploy.
  - ✅ 5/12 · PR #74 · `pedalmap/` = árbol de PRD del 22/11 (submódulo Fuel en `f564275`); conservados social, vídeos, `.github`, `hosting_patch.py` (lo usa el workflow de estáticos) y los iconos/logo/OG del rebrand del 3/12 (más nuevos que PRD). Web 455 tests y Worker 312 en verde. Deploy sigue bloqueado.
- [x] **S02** (lun 7) Reconciliar Fuel: PR `sync/fuel-local-2026-12-05` (= `work/mandatory-auth-20261120` + 3 cambios locales) → `main` de SportFuel (comprobar deploy preview de Netlify), merge y actualizar el submódulo en Projects. — Hecha el 5/12: SportFuel#7 mergeado en `main` y submódulo `pedalmap/fuel` en `97d458a` siguiendo `main`. PR #75.
- [x] **S03** (mié 9) Humo de producción tras el primer deploy automático: Playwright contra pedalmap.es (portada, login, blog, POI, roadbook, deshacer/rehacer, editor híbrido) y corregir lo que falle. — Hecha el 5/12 (PR #76): `pedalmap/e2e/prod` + workflow «PedalMap · humo de producción» (tras cada deploy, diario y a mano); 13 comprobaciones en verde contra pedalmap.es, nada que corregir. Sin cuenta de prueba, roadbook/deshacer/editor híbrido se verifican en el bundle desplegado y tras el login.

### Bloque 1 · Que la gente pueda entrar
- [x] **S04** (vie 11) Puertas abiertas en lectura: `/route/:slug`, `/ciclista/:uid`, `/explorar`, `/premium` y portada de `/fuel` visibles sin cuenta. Calcular, guardar, exportar y navegar siguen pidiendo registro, con CTA contextual. Reglas: lectura pública solo de lo marcado público, con tests. — Hecha el 5/12 (PR #77): las 5 pantallas se ven sin cuenta; seguir, Cheers, contratar y abrir en el planificador muestran `SignupCta` y vuelven tras registrarse. Reglas: rutas, perfiles y actividades `isPublic` y enlaces de rutas aún públicas legibles sin cuenta; tests de reglas añadidos al CI con el emulador.
- [x] **S05** (lun 14) Planner de demostración sin cuenta: ruta de ejemplo precalculada (estática, 0 € de routing) y registro al pulsar «Calcular». — Hecha el 5/12 (PR #79): `/planificador-demo` con Cercedilla → Puerto de Navacerrada (mapa, desnivel, perfil y tiempo estimado); `/route-planner` sin cuenta abre la demo; «Calcular mi ruta» lleva al registro y vuelve al planificador. La ruta se precalcula una vez por build con BRouter (gratis, © OSM) en `public/data/demo-route.json`; si BRouter falla, la demo sale sin mapa. Eventos `demo_planner_viewed` y `demo_calculate_clicked`.
- [x] **S06** (mié 16) Embudo medible: `businessEvents` desde el webhook de Stripe y el registro, `reason` en `paywall_shown`, y un resumen semanal en `docs/metrics/`. — Hecha el 5/12 (PR #82): el webhook de Stripe y el registro (`POST /me/signup-event`, solo cuentas nuevas) escriben `businessEvents` idempotentes y sin datos personales; `paywall_shown` siempre lleva `reason` y `surface`; el workflow «PedalMap · métricas semanales» escribe cada lunes `docs/metrics/AAAA-Www.md` leyendo el Worker con OIDC de GitHub (sin secretos nuevos). Reglas: `businessEvents` cerrado a clientes, con test.

### Bloque 2 · Cumplimiento
- [x] **S07** (vie 18) Meteorología con licencia: interfaz de proveedor + proveedor con uso comercial gratuito permitido (MET Norway o AEMET OpenData, verificar términos) con atribución. Open-Meteo detrás de flag hasta tener permiso. — Hecha el 6/12 (PR #83): el Worker usa por defecto MET Norway (Locationforecast 2.0, NLOD 2.0 / CC BY 4.0, uso comercial gratuito con atribución; User-Agent identificado, 2 decimales y caché de 30 min) detrás de una interfaz `WeatherProvider`; la serie UTC/6 h se pasa a horas locales. La web muestra «Datos de MET Norway (CC BY 4.0)» con enlace a la licencia y ya no llama a Open-Meteo desde el navegador. Open-Meteo solo vuelve con `WEATHER_OPEN_METEO_ENABLED=true` (Worker) o `VITE_WEATHER_OPEN_METEO=true` (web), ambos apagados.

### Bloque 3 · Ingresos
- [x] **S08** (lun 21) Tarjeta regalo (backend): fecha fin de Premium, Checkout pago único 39,99 € con `price_data`, webhook con código, canje. — Hecha el 6/12 (PR #84), detrás de `GIFT_CARDS_ENABLED` (apagado): `POST /gift/checkout` (pago único 39,99 € con `price_data`), el webhook emite un código `PM-XXXX-XXXX-XXXX` una vez por sesión (`giftCards` + `giftCheckoutSessions`, reglas cerradas con tests), `GET /gift/code` para que el comprador lo vea, y `POST /gift/redeem` suma 365 días a `subscriptions/{uid}.giftPremiumUntil` en una escritura atómica. El plan efectivo respeta esa fecha fin (una cancelación no quita Premium antes) y `/me/entitlements` devuelve `premiumUntil`. Eventos `gift_purchased` y `gift_redeemed`. S09 enciende el flag.
- [x] **S09** (mié 23) Tarjeta regalo (página `/regalo`, canje en `/premium`, email). Pensado para Reyes. — Hecha el 6/12 (PR #85): `/regalo` pública (39,99 €, pago único; sin cuenta pasa por el registro y vuelve), tras pagar muestra el código con copiar/imprimir; `/premium` tiene «Canjear tarjeta regalo» (`#canjear`, admite `?codigo=`) y muestra la fecha fin. El Worker envía el código por email al comprador una sola vez (Resend; sin `RESEND_API_KEY` no envía y el código sigue en `/regalo`) y expone `GET /gift/config`. `GIFT_CARDS_ENABLED` encendido. `/regalo` en sitemap y prerender.
- [x] **S10** (vie 25) Emails de ciclo de vida (Resend, nivel gratuito): bienvenida, primera ruta, fin de prueba, win-back de cancelados y aviso de pago fallido. — Hecha el 6/12 (PR #86), detrás de `LIFECYCLE_EMAILS_ENABLED` (apagado): bienvenida al registrarse (`/me/signup-event`, solo cuentas nuevas), «primera ruta» por el cron diario a quien lleva 2 días sin rutas, fin de prueba con `customer.subscription.trial_will_end`, win-back al cancelarse una suscripción de pago y aviso de pago fallido una vez por factura. Cada envío reserva `lifecycleEmails/{uid}_{tipo}_{clave}` (create-only, sin email; reglas cerradas con test), así que reintentos no duplican. Baja en Perfil («Consejos y avisos de mi cuenta por email», `notifications.lifecycleEmails`); el de pago fallido llega siempre.
- [x] **S11** (lun 28) Precios y paywall contextual: «ahorra 33 %», «Premium incluye Fuel», mensajes con el valor concreto de la ruta y códigos promo en Grupeta. — Hecha el 7/12 (PR #89): el muro de Premium habla de la ruta que tienes delante (km y desnivel reales según el motivo: GPX, guardadas, 3.ª opción, viento, límites) y muestra «39,99 €/año (ahorra 33 %) o 4,99 €/mes · Premium incluye Fuel»; `/premium` lleva insignias «Ahorra 33 %» (individual y Grupeta) y «Fuel incluido»; el Checkout del Pack Grupeta admite códigos promocionales (`allow_promotion_codes`). El % se calcula de los precios publicados, que no cambian.
- [x] **A01** App Links: `assetlinks.json` con el SHA-256 del certificado de App Signing de Play (Play Console → Integridad de la app; si no se puede leer por API, abrirlo en el navegador del usuario) además del de subida; `autoVerify` para `pedalmap.es` en `/route/*`, `/ciclista/*`, `/actividades/*`, `/regalo`, `/premium`; test del manifest.
  - ✅ 9/12 · PR #115 · El SHA-256 de firma de apps de Play ya estaba en `assetlinks.json` desde el 8/12 (firma actual, anterior y poscuántica + subida). El filtro `autoVerify` cubre ahora `https://{pedalmap.es,www.pedalmap.es}` en `/route/*`, `/ruta/*`, `/ciclista/*`, `/actividades/*`, `/regalo` y `/premium` (no `/actividades` a secas, que es la vuelta de OAuth de Strava); la app los abre en su pantalla conservando `?codigo=`/UTM/`#canjear` (`src/lib/deepLinks.ts`). Test que cruza manifest, `assetlinks.json` y el enrutado. Llega con la AAB nueva.
- [x] **S12** (mié 30) Prueba inversa de 14 días al registrarse, detrás de flag.
  - ✅ 11/12 · PR #146 · Con `REVERSE_TRIAL_ENABLED="true"` (apagado), cada cuenta nueva recibe al registrarse 14 días de Premium sin tarjeta, una sola vez (`reverseTrials/{uid}` create-only + `subscriptions/{uid}.trialPremiumUntil`; reglas cerradas con tests). Al acabar vuelve a Free sin cargos; `/premium` muestra los días que quedan y deja contratar durante la prueba. Evento `reverse_trial_started`.

### Bloque 4 · SEO con lo que ya tenéis (0 €)
- [x] **S13** (vie 1 ene) Rutas públicas indexables: prerender, JSON-LD y sitemap.
  - ✅ 14/12 · PR #147 · Cada build de la web lee de Firestore (REST sin credenciales, solo `isPublic == true`, sin geometría ni autor) las rutas públicas con enlace compartido (≥ 1 km, máx. 500) y prerenderiza `/route/:slug` con título, descripción, canonical, `index,follow` y JSON-LD (`WebPage` + `BreadcrumbList`); también entran en el sitemap. Títulos sin «Estoy aquí» y distancia/desnivel como estimación. Si Firestore no responde, el build sigue sin ellas; `PRERENDER_PUBLIC_ROUTES=0` lo apaga. La lista se refresca en cada despliegue de la web.
- [x] **A02** Calidad Android: R8/minify con reglas para Capacitor y Billing, subida del archivo de desofuscación con la AAB, Firebase Crashlytics (gratis) y revisión de Android vitals.
  - ✅ 16/12 · PR #148 · La AAB de release sale con R8 (reglas para plugins de Capacitor, puente JS, Cordova, Billing y Health Connect; trazas con línea); el workflow comprueba que los plugins conservan su nombre y sube `mapping.txt` a Play con cada AAB. Crashlytics va dentro pero apagado hasta `PEDALMAP_CRASHLYTICS=true`. Nuevo workflow semanal «PedalMap · Android vitals» (fallos/ANR percibidos de 28 días frente a los umbrales de Play).
- [x] **A03** Notificaciones push nativas (FCM, gratis): nuevo seguidor, Cheers y avisos de viento de rutas guardadas; permiso Android 13+ pedido en contexto y preferencia en Perfil. Detrás de flag hasta probarlo en la prueba cerrada.
  - ✅ 18/12 · PR #149 · La app Android pide el permiso de notificaciones solo al activar «Notificaciones en el móvil» en Perfil, registra el móvil en FCM (`@capacitor/push-notifications`) y manda el token al Worker; desactivarlo lo borra. Llegan push de nuevo seguidor, Cheers y ventanas de viento de rutas guardadas (cuando la app detecta la ventana, como el email); tocar el aviso abre su pantalla. Flag `VITE_NATIVE_PUSH` encendido en internal/alpha y apagado en production salvo la variable `PEDALMAP_NATIVE_PUSH=true`. Aviso de viento por cron del servidor, pendiente para más adelante.
- [x] **S14** (lun 4) Páginas de avituallamiento por provincia desde el catálogo POI (agua, comida, tiendas), con atribución ODbL y sin certificar apertura ni potabilidad.
  - ✅ 20/12 · PR #150 · `/avituallamiento` y las 52 páginas `/avituallamiento/<provincia>` (públicas, prerenderizadas y en el sitemap): recuentos de fuentes, manantiales, cafeterías, panaderías, bares y tiendas/alquiler de bici de OSM asignados con los límites del IGN, hasta 24 puntos por tipo repartidos por la provincia con municipio y enlace a OSM, aviso de que no se certifica apertura ni potabilidad y atribución ODbL + IGN. Datos estáticos regenerables con `scripts/build-supply-pages.ts`; enlace en el pie.
- [x] **A04** Grabación de salidas fiable: servicio en primer plano con notificación (pausar/terminar), GPS en segundo plano, permisos explicados y recuperación si Android mata la app; declaración de ubicación en segundo plano en Play si hace falta (al usuario).
  - ✅ 21/12 · PR #169 · Servicio en primer plano de ubicación (módulo `:recording`) con notificación fija «Pausar/Reanudar» y «Terminar»; cada punto GPS va a disco y, si Android mata la app, al abrirla se recupera el track entero y el servicio vuelve a arrancar. Permisos explicados antes de pedirlos y sin ubicación en segundo plano (no hace falta esa declaración en Play). Va **apagado** hasta `PEDALMAP_RECORDING_SERVICE=true` (requiere la declaración de servicio en primer plano en Play Console); mientras, la app graba como antes, con la pantalla encendida.
- [x] **S15** (mié 6) Catálogo curado de 30 puertos con nombre y coordenadas verificados, perfil con `climbAnalysis` y enlace a Fuel.
  - ✅ 23/12 · PR #179 · `/puertos` y 30 páginas `/puertos/<puerto>` (públicas, prerenderizadas, en el sitemap y en el pie): salida, cima y cifras de referencia como estimación, aviso de tráfico/nieve, perfil por kilómetros con `ElevationChart` + `ClimbAnalysisPanel` y botón «Plan de comida en Fuel» (km, desnivel y duración estimada; en la app abre el Fuel integrado). Perfiles con BRouter en el build, solo si cuadran con el catálogo (caché por huella: 0 llamadas si no cambia); en el CI del PR, 19/30 válidos y 20 cimas contrastadas con OSM (Nominatim). Sin perfil, la página sale con las cifras de referencia y sin enlace a la cima. Por afinar coordenadas de Naranco, Arrate, Rocacorba y El Morredero.
- [x] **A05** Pagos de Play de punta a punta: compras de prueba con testers de licencia (Premium, Grupeta, regalo, cancelación, renovación), RTDN por Pub/Sub (nivel gratis) al Worker y alerta si una compra no se verifica.
  - ✅ 25/12 · PR #180 · `/play/rtdn` entiende suscripciones, compras únicas, anulaciones y la notificación de prueba. Si Play cobra una compra y en 30 min nadie la liga a una cuenta (o Play no respondía, o se anula un regalo), queda en `playUnverified` y el cron de 30 min manda un email a `PLAY_ALERT_EMAIL` (por defecto `soporte@pedalmap.es`). Reglas de `playUnverified` solo para el Worker. Guía `docs/PLAY_BILLING_QA.md` con la puesta en marcha de RTDN y las 8 compras de prueba con testers de licencia. Inactivo hasta crear el secreto `PLAY_RTDN_TOKEN` (ver «Pendiente del usuario»).
- [x] **S16** (vie 8) Provincia × tipo de bici con rutas reales (mínimo 3 por página).
  - ✅ 28/12 · PR #185 · `/rutas-bici` y `/rutas-bici/<provincia>/<carretera|gravel|mtb|urbana|ebike>` (públicas, prerenderizadas con `ItemList`, en el sitemap y en el pie). En cada build, las rutas públicas con enlace (S13) se sitúan en su provincia por el punto de salida con los límites del IGN (las coordenadas no salen del build) y solo se abre página con ≥ 3 rutas reales; títulos sin coordenadas ni código postal y cifras como estimación. Hoy: Madrid carretera (9) y Madrid MTB (5); las demás salen solas al compartirse rutas. Cada `/route/:slug` enlaza su página.
- [x] **A06** Play Integrity (cupo gratis) en `/beta/claim`, `/play/verify` y `/play/gift`; atajos de app (nueva ruta, grabar salida) y abrir GPX/TCX desde otras apps.
  - ✅ 30/12 · PR #193 · La app pide un token de Play Integrity (API estándar) ligado a acción + cuenta y lo manda en `X-Play-Integrity`; el Worker exige app de Play, hash, token reciente y `MEETS_DEVICE_INTEGRITY`. Apagado en los dos lados (`PLAY_INTEGRITY_MODE="off"`, variable `PEDALMAP_PLAY_INTEGRITY`); en `enforce`, si Google no responde, deja pasar. Atajo «Grabar salida» (segundo tras «Crear ruta») y la app abre TCX de Garmin (actividad o curso) desde otras apps y en el importador. Llega con la AAB nueva.
- [x] **S17** (lun 11) Dividir bundle (MapView ~1,08 MB) y Core Web Vitals.
  - ✅ 1/1/2027 · PR #196 · MapLibre va en su propio chunk (`MapView` de 1,07 MB a ~25 KB; solo se baja al abrir un mapa y queda en caché entre despliegues) y los catálogos de catalán, portugués, francés e inglés se descargan bajo demanda (el `i18n` precargado pasa de 493 a 100 KB; en otro idioma se espera a su catálogo, máx. 1,5 s, para no parpadear en español). JS crítico de la portada ~550 → 433 KB gzip. `scripts/check-bundle-budget.mjs` corre en cada build y falla si pasa de 470 KB gzip, si se precarga un idioma no español o si MapLibre vuelve a `MapView`.
- [ ] **A07** Paso a producción (solo si la prueba cerrada ya cumple 12 testers × 14 días; si no, saltar a la siguiente y reintentar en la próxima ejecución): respuestas del formulario de acceso a producción en `store/play/`, notas de versión, lanzamiento por fases (20 % → 100 %) y aviso al usuario para enviarlo.
- [ ] **S18** (mié 13) Herramientas GPX: invertir, recortar, TCX y round-trip de tramos híbridos.

### Bloque 5 · Viralidad
- [ ] **A08** Tras producción: valoraciones dentro de la app (In-App Review), banner «Descárgala en Google Play» en la web para Android, enlace en emails y ficha de Play con capturas renovadas.
- [ ] **S19** (vie 15) Share card y GPX con enlace corto y UTM.
- [ ] **S20** (lun 18) Referidos: backend con límites antiabuso.
- [ ] **S21** (mié 20) Referidos: UI.
- [ ] **S22** (vie 22) Salidas de grupo: modelo y reglas con tests.
- [ ] **S23** (lun 25) Salidas de grupo: UI y «me apunto».
- [ ] **S24** (mié 27) Salidas de grupo: recordatorio y aviso de viento la víspera.

### Bloque 6 · Producto (backlog 22/11)
- [ ] **S25** (vie 29) Viento por sentido en rutas circulares (sobre `CircularWindDirectionPanel`), solo con meteorología con licencia.
- [ ] **S26** (lun 1 feb) Plan Fuel desde la ruta: km, desnivel, temperatura prevista y puntos de agua del catálogo.
- [ ] **S27** (mié 3) Incidencias comunitarias con caducidad, votos y moderación (límites Spark).
- [ ] **S28** (vie 5) i18n + inglés: núcleo de la UI.
- [ ] **S29** (lun 8) Landings en inglés (Mallorca, Girona, Calpe, Gran Canaria) + `hreflang`.
- [ ] **S30** (mié 10) Revisión de métricas y siguiente trimestre.

## Aparcado (reabrir solo si el usuario lo pide)

Routing de pago (Stadia/VPS) · Firebase Blaze · iOS / App Store · mapas offline nativos ·
Garmin Courses (Enterprise) · heatmap comunitario · radar meteorológico · asistente IA de pago.

## Registro

- 2026-12-05 · S00 · CI en PRs, deploy automático (bloqueado hasta S03) y tracker. PR #73.
- 2026-12-05 · v2 del plan tras revisar el PC (producción = árbol local), Stripe live y el backlog del 22/11.
- 2026-12-05 · S01 · Reconciliación GitHub ↔ PRD desde `sync/prd-2026-11-22`; CI usa el submódulo `pedalmap/fuel`. PR #74.
- 2026-12-05 · S02 · Fuel reconciliado: `sync/fuel-local-2026-12-05` → SportFuel `main` (#7, deploy preview OK); submódulo actualizado. PR #75.
- 2026-12-06 · S08 · Tarjeta regalo (backend) detrás de `GIFT_CARDS_ENABLED`. PR #84.
- 2026-12-07 · S11 · Precios y paywall contextual; códigos promo en Grupeta. PR #89.
- 2026-12-08 · App Android reabierta por el usuario: sesiones A01–A08 intercaladas en el plan y regla 7 (AAB nueva tras cada sesión). Beta Android (#95) y correo de la beta (#96).
- 2026-12-09 · A01 · App Links verificados para rutas, ciclistas, actividades, regalo y Premium. PR #115.
- 2026-12-11 · S12 · Prueba inversa de 14 días al registrarse, detrás de `REVERSE_TRIAL_ENABLED` (apagado). PR #146.
- 2026-12-14 · S13 · Rutas públicas indexables (prerender, JSON-LD y sitemap de `/route/:slug`). PR #147.
- 2026-12-16 · A02 · R8 en release, mapping a Play, Crashlytics tras flag y Android vitals semanal. PR #148.
- 2026-12-18 · A03 · Push nativas (FCM) en la app Android: seguidores, Cheers y viento; permiso en contexto; flag en la prueba cerrada. PR #149.
- 2026-12-20 · S14 · Avituallamiento por provincia (52 páginas con agua, comida y tiendas de bici de OSM). PR #150.
- 2026-12-21 · A04 · Grabación en segundo plano (servicio en primer plano, notificación, recuperación) tras `PEDALMAP_RECORDING_SERVICE`. PR #169.
- 2026-12-23 · S15 · Catálogo de 30 puertos con perfil por kilómetros (BRouter validado), análisis de subida y enlace a Fuel. PR #179.
- 2026-12-25 · A05 · Pagos de Play: RTDN completo (anulaciones, prueba) y alerta por email de compras sin verificar; guía de compras de prueba. PR #180.
- 2026-12-28 · S16 · Rutas por provincia × tipo de bici con rutas reales (≥ 3): Madrid carretera y MTB al arrancar. PR #185.
- 2026-12-30 · A06 · Play Integrity tras flag en beta/compras de Play, atajo «Grabar salida» y abrir TCX. PR #193.
