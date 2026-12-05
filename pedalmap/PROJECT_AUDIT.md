# Auditoría integral de PedalMap — línea base 14-10-2026

**Estado:** auditoría técnica de primera pasada terminada; quedan pruebas de seguridad/operación que necesitan QA configurado o confirmación del propietario.
**Decisión de release:** **NO-GO para un nuevo despliegue** hasta resolver los bloqueos P0/P1 del roadmap.
**Roadmap único activo:** [ROADMAP.md](ROADMAP.md).
**Copias archivadas:** docs/ROADMAP_ARCHIVE_2026-10-14.md, docs/ROADMAP_ROOT_ARCHIVE_2026-10-14.md y docs/PROJECT_AUDIT_GREENFIELD_ARCHIVE_2026-08-09.md.

## 1. Alcance y método

Se revisó el estado del árbol local de PedalMap, React/Vite/TypeScript, Firebase Auth/Firestore/Storage, Cloudflare Worker, routing, Fuel embebido/independiente, Stripe, SEO/prerender, Android/Capacitor, pruebas, dependencias, documentación y endpoints de producción.

Se ejecutaron gates locales (tests, typecheck, lint, npm audit, build, Playwright E2E y Android Lint) y solicitudes HTTPS de solo lectura al sitio y endpoints de salud. Seguimiento operativo 14–15-10-2026: se publicaron las Firestore Rules de `pedalmap-79b3a` y se volvieron a activar/verificar en la release `cloud.firestore` el 15-10-2026; también se publicaron dos commits limitados de configuración en el repo independiente `raycbn/SportFuel`. No se ejecutaron Checkout, pagos, compras, reembolsos, escrituras productivas de datos de usuarios ni cambios de configuración de Stripe; no se desplegaron el Worker ni el Hosting principal de PedalMap.

Limitaciones importantes:
- No se validó una transacción Stripe Live, un evento de webhook Live ni el ciclo de cancelación, para evitar movimientos financieros.
- No se ejecutó el sync autenticado de plan: faltan credenciales de servicio en workers/api/.dev.vars.
- Las dos E2E que necesitan routing real no lograron recibir la respuesta esperada; el Worker local carece de parte de la configuración de proveedor/Firestore. No se interpreta como prueba de que el routing de producción esté roto.
- En el seguimiento de Fase 2 se publicaron solo las Firestore Rules al proyecto `pedalmap-79b3a`; la release activa se volvió a leer por API y apunta al ruleset `20aca43d-dd14-4477-80c4-79bf04815b5d`, actualizado el 2026-10-15 08:33:26 UTC. La comparación excluyendo comentarios confirma 541/541 líneas de lógica iguales al archivo local. Las 20 pruebas de Rules Emulator pasan, incluidas compatibilidad de perfiles legados, follow/unfollow, privacidad, manipulación de cuota y contadores comunitarios. No se hizo smoke de escritura con datos de usuarios reales.
- Accesibilidad no ha tenido todavía un recorrido manual completo con lector de pantalla ni un gate axe.
- La revisión Android fue estática + lint; falta prueba en dispositivo real.

## 2. Identidad del árbol y preservación

- Repositorio Git raíz: C:/Users/rayvf/Documents/Projects; PedalMap vive en la carpeta pedalmap/, no tiene un .git separado.
- Rama: master.
- HEAD y origin/master: a57f85cba77b6d9aaee36639f6460de33fcb07ca.
- Antes de actualizar este informe existían cambios locales en src/app/AuthContext.tsx, src/app/PlannerContext.tsx, src/components/FuelEmbed.tsx, src/lib/authBridge.test.ts, src/lib/fuel.test.ts, src/lib/fuel.ts, src/pages/AuthBridgePage.tsx, src/pages/ReadyRoutePage.tsx, src/test/fuelEmbed.routeContext.test.tsx y docs/ROADMAP.md; además, pruebas no seguidas en AuthContext, AuthBridgePage y CommunityService. Se han preservado; no se han descartado ni incorporado a Git.
- El build de auditoría se lanzó después de copiar dist/ y public/sitemap.xml a un directorio temporal. Tras completarlo, se restauraron ambas copias preexistentes y se verificó su restauración. El build no se desplegó.
- Workers/API .dev.vars conserva la configuración local (archivo ignorado) para CORS de localhost/127.0.0.1 en los puertos 5000/5173; no se añadieron secretos para esta iteración. No se modificó la configuración OAuth remota. El Worker se arrancó puntualmente en 8787 para el smoke read-only del 15-10-2026 y se detuvo al terminar.
- Los tres documentos previos que se iban a sustituir se copiaron y verificaron por SHA-256 a las rutas de archivo citadas arriba.
- No se hicieron commit/push de cambios del árbol PedalMap ni se desplegó su Worker/Hosting. Como seguimiento de seguridad sí se desplegaron únicamente Firestore Rules. En el repo separado `raycbn/SportFuel` se publicaron solo `netlify.toml` y `.github/workflows/deploy-netlify.yml` (commits `43b1c18`, `265071e`); no se incluyeron las demás modificaciones locales de Fuel.

## 3. Resumen de gates técnicos

| Gate | Resultado comprobado | Lectura |
|---|---|---|
| Tests frontend | 65 archivos / 374 tests, todos pasan (validación local del 15-10-2026) | Verde |
| Tests Firestore Rules | 20/20 con Firebase Emulator aislado | Verde; la lógica idéntica está desplegada en producción y la release activa se verificó por API |
| Tests Worker | 34 archivos / 270 tests, todos pasan (validación previa de Fase 1) | Verde |
| TypeScript web | npx tsc -b, exit 0 | Verde |
| Typecheck Worker | npm --prefix workers/api run typecheck, exit 0 | Verde |
| npm audit completo | 0 vulnerabilidades | Verde |
| npm audit producción | 0 vulnerabilidades | Verde |
| Lint web + Worker | 0 errores / 35 advertencias | Advertencias abiertas |
| Build web | Exit 0, 83 páginas prerenderizadas | Verde con avisos de tamaño |
| Validación de blog | 36 posts, slugs únicos | Verde |
| Playwright E2E | 4 pasan / 2 fallan | No-go de routing E2E |
| Android lintDebug | 7 errores / 44 advertencias | Rojo |
| Worker local /health | HTTP 200 | Verde superficial |
| CORS Worker desde localhost:5000 | OPTIONS 204 con allow-origin correcto | Verde |
| Sync de plan autenticado local | No ejecutado con éxito; falta cuenta de servicio | Bloqueado por entorno |

### Playwright

Pasan los dos smoke tests y los dos tests de Planner UI/happy path. Fallan:
- e2e/ors-route.spec.ts: Madrid → Colmenar Viejo no recibe la respuesta esperada del motor de rutas.
- e2e/planner-recommendation.spec.ts: tras intentar crear Madrid → Chamartín no aparece el resultado/las métricas esperadas.

La configuración local del Worker no incluye FIREBASE_SERVICE_ACCOUNT ni ORS_API_KEY/credenciales completas para el camino de routing. Antes de clasificarlo como defecto de producto, configurar un entorno de QA separado y volver a ejecutar esos flujos. No convertir el fallo en skip silencioso ni aumentar el timeout sin diagnóstico.

### Lint web/Worker

El lint completo terminó con exit 0, sin errores, pero con 35 advertencias, entre ellas:
- React hooks: coords se reconstruye en cada render en NavigationPage y hace inefectivos varios useMemo; dependencia profile.email ausente en ExplorePage; dependency departureResult ausente en ReadyRoutePage.
- Fast Refresh: AuthContext, PlannerContext y funciones helper exportadas desde MapView.
- Tests de m4-quota: variables/imports sin usar y una clave monthKey duplicada.

Las advertencias se deben revisar una por una. No se aplicó autofix global.

## 4. Producción observada en solo lectura

| Recurso | Estado observado |
|---|---|
| https://pedalmap.es | HTTP 200 |
| https://www.pedalmap.es | HTTP 200 |
| https://fuel.pedalmap.es | HTTP 200 |
| Worker /health | HTTP 200 |
| Worker /health/stripe | HTTP 200 |
| sitemap.xml | HTTP 200, 82 URLs |
| robots.txt | HTTP 200 |
| sw.js | HTTP 200 |

Páginas representativas validadas con HTTP 200 y canonical/título propios: /route-planner, /crear-ruta-bicicleta, /explorar, /blog, /blog/exportar-gpx-garmin y /blog/pasar-ruta-wahoo. No se recorrieron manualmente todas las 82 URLs.

La respuesta principal de `pedalmap.es` incluye HSTS, X-Content-Type-Options: nosniff, X-Frame-Options: SAMEORIGIN, Referrer-Policy, Permissions-Policy y `Content-Security-Policy-Report-Only`; CSP enforcement sigue deshabilitado. El repo independiente `raycbn/SportFuel` publicó dos cambios de configuración (commits `43b1c18`, `265071e`) con cabeceras para todas las rutas/recursos y `VITE_SITE_URL=https://fuel.pedalmap.es` fijado en `netlify.toml` además del workflow. GitHub Actions runs #11 y #12 concluyeron `success`. Verificación en producción de `fuel.pedalmap.es` y del JS estático: HTTP 200 y HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy y CSP Report-Only presentes. El bundle publicado contiene `https://fuel.pedalmap.es` y ya no contiene el hostname temporal de Netlify. Smoke Playwright público: título esperado, cero mensajes CSP en consola y cero errores de página. Esto no sustituye un recorrido autenticado completo: CSP se mantiene Report-Only hasta recoger más evidencia de esos flujos y proveedores.

## 5. Stripe Live: modo verificado en solo lectura; operaciones reales no ejecutadas

La consulta de solo lectura a https://pedalmap-api.broken-dietician.workers.dev/health/stripe respondió:
- mode = live
- secretConfigured = true
- missingPrices = []
- cuatro precios de suscripción se reportan válidos.

El propietario ha confirmado que Stripe Live es intencionado y debe mantenerse activo. La antigua referencia a test/sandbox en `docs/PRODUCTION_CHECKLIST.md` era una contradicción documental, no una indicación para cambiar de modo; se corrigió. No cambiar modo, claves, precios ni configuración remota. La cobertura local simulada de `stripe.test.ts` valida estados autoritativos fuera de orden, `unpaid`, `trialing`, `past_due`, recuperación a `active`, renovación `invoice.paid` y cancelación parcial Solo/Grupeta. Los errores públicos de Checkout y Customer Portal están sanitizados, incluidos los fallos por configuración ausente: usan `billing_unavailable` y no exponen el texto interno `Stripe secret missing`; tampoco devuelven mensajes internos upstream de Stripe. En logs del webhook se mantienen datos operativos mínimos y se excluyen customer ID, subscription ID y email cuando falta `firebaseUid`. `resolveAppUrl` solo acepta orígenes explícitos de `ALLOWED_ORIGINS`; CORS `*` nunca convierte un host arbitrario en URL de retorno confiable. Checkout valida `https://checkout.stripe.com` en sesiones nuevas y reutilizadas, y Customer Portal valida `https://billing.stripe.com`. Las pruebas negativas incluyen dominios señuelo, userinfo, puertos alternativos y HTTP. `StripeService` vuelve a validar ambos dominios antes de devolver la URL a `PremiumPage`. Última validación dirigida completada: `stripe.test.ts` 63/63 + `types.test.ts` 3/3 + `StripeService.test.ts` 4/4 = 70/70 pruebas. `npm run typecheck` en Worker y `npx tsc -b` en frontend correctos; OXlint de los cuatro archivos Worker afectados con 0 advertencias/errores y `git diff --check` correcto. Fase 1 queda cerrada en el ámbito de la auditoría local de Stripe Live y de errores/logs relevantes de Worker/API, incluidas las integraciones cliente de routing/geocoding. Se sanitizaron respuestas de error y logs confirmados en `index.ts`, `bikeRoute.ts`, proxies ORS/Valhalla, `publishRoute.ts`, Instagram/publicación programada, Strava/GPS OAuth, sincronización Wahoo, Firestore/cuotas, correo y cron. Se añadieron regresiones con fixtures sintéticos que comprueban que marcadores tipo token no aparecen en respuestas, redirects ni logs. Validación final completa: Worker Vitest 270/270 en 34 archivos; typecheck Worker correcto; Oxlint Worker 0 errores/24 advertencias; frontend Vitest 366/366 en 64 archivos; `npx tsc -b` correcto; Oxlint frontend 0 errores/11 advertencias; `git diff --check -- pedalmap` correcto. Una consulta de solo lectura a `/health/stripe` confirma `mode=live`, secreto configurado, cero precios faltantes y cuatro precios válidos. No se ejecutaron transacciones financieras ni se cambiaron claves/precios/configuración remota y no se desplegó. Este cierre no aprueba la release global: la Fase 2 está cerrada para los controles cubiertos, pero siguen pendientes los dos E2E de routing real, Android Lint y la revisión CSP autenticada antes de considerar enforcement. El inventario general de logs de depuración de UI ajenos a routing/geocoding queda como hardening separado; no se afirma que todos los `console.*` del frontend hayan sido auditados.

## 6. Seguridad e integridad

### Cierre de revisión de errores/logs relevantes de Worker/API — 14-10-2026

Se revisaron las respuestas de error públicas y los puntos de log de las rutas del Worker/API, con atención a cuerpos de proveedores externos, mensajes de excepciones, tokens/PII y detalles de persistencia. Las correcciones locales incluyen:

- `bikeRoute.ts`: los errores generales devuelven un `provider_error` genérico y los fallos de cuota mantienen `quota_unavailable`; los catches internos de candidatos/rerouting dejaron de registrar objetos de error.
- `valhalla.ts` y `ors.ts`: las excepciones de red y respuestas HTTP no exitosas no se propagan con cuerpos de proveedor; se conservan respuestas controladas para no-route, rate-limit y mantenimiento.
- `index.ts`, `entitlements.ts`, `firestore.ts`, `retentionCron.ts`, `rateLimit.ts` y `windAlert.ts`: se eliminaron mensajes/objetos de error y fragmentos de cuerpos upstream de logs; el catch global devuelve `500/internal` en lugar de inferir 401 por palabras en el mensaje de excepción.
- `publishRoute.ts`, `instagram.ts`, `socialSchedule.ts`, `mail.ts` y `gps/wahoo.ts`: las respuestas de fallo se normalizaron y ya no revelan mensajes de proveedor o destinatarios.
- Strava y OAuth Garmin/iGPSPORT/Wahoo: los logs de fallo de token no registran cuerpos OAuth; los errores de Strava se normalizan y los parámetros `error` no confiables en callbacks Strava/Wahoo se convierten en motivos conocidos.
- Consumidores cliente de routing/geocoding: los logs de ORS/Valhalla, fallback de geocoding, planificación y autenticación de routing no imprimen cuerpos arbitrarios de proveedor, excepciones ni longitud/UID de token.

Las pruebas sintéticas confirman que los marcadores tipo token usados como fixtures no aparecen en respuestas, redirects ni logs. Validación final local: Worker Vitest 270/270 en 34 archivos; typecheck Worker correcto; Oxlint Worker 0 errores/24 advertencias. Frontend Vitest 366/366 en 64 archivos; `npx tsc -b` correcto; Oxlint frontend 0 errores/11 advertencias; `git diff --check -- pedalmap` correcto. La consulta de solo lectura de `/health/stripe` indicó `mode=live`, secreto configurado y 4/4 precios válidos. No se ejecutaron pagos, cambios remotos, commits ni despliegues.

Límite del cierre: la revisión de logs cliente se limitó a routing/geocoding y a sus respuestas upstream; no afirma que todos los logs generales de depuración de la UI hayan sido inventariados. La Fase 1 queda cerrada en el ámbito documentado y la Fase 2 queda cerrada en producción para los controles cubiertos: Rules activas verificadas, 20/20 tests de Emulator, headers de Fuel publicados y canonical comprobado. CSP permanece en Report-Only hasta probar flujos autenticados/proveedores. La release global continúa NO-GO por los dos E2E de routing real y Android Lint.

### Hallazgo P1 original y endurecimiento de publicProfiles — 14-10-2026
La release antigua (`937eaf5f-721c-40a7-b632-6e0c3f5abdd4`) permitía una vía de creación de `publicProfiles/{uid-ajena}` con campos arbitrarios y sin demostrar una relación de follow atómica. Se corrigió localmente `firebase/firestore.rules`: allowlist estricta, tipos/límites, perfil público completo reservado al dueño, stub privado mínimo y obligación de crear/retirar ambos edges de follow en el mismo batch que cambia contadores. `CommunityService.follow` crea también un stub privado completo para el seguidor si no había perfil; Rules mantiene compatibilidad con un stub propietario legado de `{followingCount, updatedAt}` y sin exponerlo a terceros.

Se añadieron tests `@firebase/rules-unit-testing` + Firestore Emulator para titular, spoofing, perfil público/privado, stubs, contadores, follow/unfollow, ownership, cuota y datos comunitarios. Resultado final: **20/20 pasan**. El deploy se limitó a `firestore:rules`; la release activa es `20aca43d-dd14-4477-80c4-79bf04815b5d`, actualizada 2026-10-15 08:33:26 UTC. La comparación por API de la fuente recuperada con `firebase/firestore.rules` dio seis diferencias en comentarios/guiones codificados y **cero diferencias no comentadas**. No se hicieron escrituras de prueba en datos de usuarios de producción.

### Integridad de rankings, segmentos, retos y cheers
Las escrituras cliente de `segmentEfforts`, `challengeEntries` y `rankings` están denegadas por las Rules activas hasta que exista un evaluador de confianza del lado servidor que valide actividad, duración, segmento y elegibilidad; la búsqueda no encontró call sites de los tres métodos de escritura en el árbol `src`/`workers/api` consultado. Antes de reactivar estas capacidades debe implementarse el flujo Worker/servidor y migrarse el cliente. Las actualizaciones preservan `userId`/`createdBy` para evitar transferir propiedad de actividades, segmentos y retos. Se endureció `routeCheers` para que el contador público solo cambie junto a un edge único de usuario en el mismo batch, que la ruta sea pública al dar el cheer y que cada edge personal solo sea legible por su dueño. Se añadieron pruebas negativas para la manipulación del plan Premium, las suscripciones y la cuota. El ruleset con estas restricciones se desplegó y se verificó por API de lectura; 20/20 tests de Emulator pasan. No se hicieron escrituras de prueba con cuentas/datos de usuarios de producción.

### Datos/secretos y entorno local
- .gitignore ignora .env.*, workers/**/.dev.vars, .wrangler, claves y salidas de build.
- git ls-files solo muestra .env.example entre las rutas de entorno consultadas; no encontró archivos locales de servicio/keystore en seguimiento.
- La inspección detectó client Firebase config/Google API key en recursos Android y builds. Son identificadores/claves cliente, no se consideran credenciales privadas por sí solos; revisar sus restricciones de API y Android.
- El escaneo textual encontró falsos positivos de PEM marker en código Worker que implementa el tratamiento de private_key y bundles .wrangler generados; no se confirmó una clave privada real en seguimiento.
- No se pudo comparar el bundle actual por igualdad exacta con ORS_API_KEY/STRIPE_SECRET_KEY porque esas claves no estaban configuradas en .env.local. Eso no equivale a un análisis completo de todos los secretos históricos.
- El log detallado en `src/lib/routingAuth.ts` que incluía UID y longitud de token se eliminó. Otros logs generales de depuración de UI ajenos a routing/geocoding no se inventariaron exhaustivamente y quedan como hardening separado; este cierre no certifica que todos los logs cliente estén libres de datos personales.

### CORS y Worker
El Worker local se levantó de nuevo el 15-10-2026 para un smoke read-only: /health = 200, POST /me/sync-plan sin token = 401 y GET /me/entitlements sin token = 401. El Worker se detuvo después. Typecheck Worker correcto; 15/15 tests focalizados para clasificación de identidad, decisiones de plan y cuota/lecturas simuladas. La web pasa 374/374 tests en 65 archivos y TypeScript correcto. Se añadieron 6/6 tests de planSync (cabeceras auth sintéticas, POST/GET, fallos HTTP y logs redactados) y regresiones de logout/perfil obsoleto. No se validó una llamada autenticada real ni una escritura de perfil porque no hay credenciales/cuenta QA separadas: FIREBASE_SERVICE_ACCOUNT y STRIPE_SECRET_KEY no están presentes en workers/api/.dev.vars ni en el entorno del proceso. No se copiaron credenciales de producción. /me/sync-plan y /me/entitlements necesitan el acceso de Firebase Admin para Firestore y pueden consultar Stripe al reconciliar suscripciones; ORS_API_KEY no es requisito de esos endpoints. La Fase 3 se mantiene abierta hasta realizar las pruebas autenticadas en un proyecto/cuenta QA separado.

### Preflight routing E2E — 15-10-2026
Se añadieron `scripts/check-routing-e2e.mjs`, `scripts/check-routing-e2e.node.mjs` y `scripts/run-routing-e2e.mjs`, además de `e2e/wrangler.local.toml` y `.env.e2e.example`. El preflight sólo contacta al Worker local loopback:8787 mediante `/health` y OPTIONS CORS; exige configuración de QA aislada y rechaza destinos remotos o Firebase Live. `npm run test:e2e:routing` pasó dos ejecuciones consecutivas: en ambas el preflight pasó 11/11 y Playwright pasó 6/6 pruebas de 4 specs, incluyendo rutas Valhalla reales Madrid–Colmenar Viejo y Madrid–Chamartín (HTTP 200), métricas, mapa, alternativas y recomendación. Pruebas de error: 7/7 para geocodificación vacía, timeout y JSON mal formado; 6/6 para cuota y fail-closed; 4/4 regresiones del preflight; 6/6 para la restricción del bypass de test. La suite Worker pasa 281/281 tests en 36 archivos y su typecheck; la suite frontend pasa 377/377 en 65 archivos y TypeScript. Oxlint focalizado: 0 errores y 0 warnings. La configuración E2E usa el proyecto sintético `pedalmap-e2e-qa`, el proveedor público Valhalla y no ejecuta llamadas a Firebase ni escribe cuotas. El bypass requiere modo explícito, el mismo proyecto QA, HTTP POST a `/valhalla/bike-route`, loopback:8787 y origen Playwright 127.0.0.1:5174. El runner detuvo el Worker y liberó el puerto 8787. No hubo escrituras de producción, llamadas a Stripe, commits, push ni despliegues. **Fase 4 cerrada**; la release global sigue NO-GO por bloqueos de otras fases.

## 7. Build, tamaño de bundle y SEO

El build web finalizó con código 0, validación de blog correcta, sitemap de 82 URLs y 83 páginas prerenderizadas. Avisos:
- bundle principal aproximado: 1,838.29 kB minificado, 528.46 kB gzip.
- MapView: 1,080.93 kB minificado, 291.85 kB gzip.
- imports dinámicos inefectivos de src/lib/firebase.ts y src/lib/planSync.ts, porque ambos también se importan estáticamente.
- Vite informa chunks mayores que 500 kB.

El sitemap tiene 82 URLs y el prerender reporta 83 páginas. Confirmar si /sorteo (prerenderizado) debe estar excluido del sitemap o si es una incoherencia. No llamarlo defecto confirmado hasta definir la intención de indexación.

## 8. Android — 7 errores y 44 advertencias

Se ejecutó lintDebug con JDK del Android Studio y ANDROID_HOME/ANDROID_SDK_ROOT establecidos solo para el proceso. Gradle llegó a ejecutar el lint, que falló con 7 errores y 44 advertencias.

Errores identificados:
- LocalNotificationPlugin.java (169 y 305): MissingPermission para NotificationManagerCompat.notify y NotificationPermission para Android 13+ (dos clases de lint en dos sitios).
- MainActivity.java:500: onBackPressed ya no es válido para gestos de retroceso; migrar a OnBackPressedDispatcher.
- android/local.properties: PropertyEscape por separadores de la ruta Windows sin escapar.
- AndroidManifest.xml:81: se declara FINE_LOCATION sin COARSE_LOCATION.

Entre las advertencias: orden de permisos en Manifest, filtros de App Links, Package Visibility/queries, locale por defecto, shortcuts con atributos API 25 y minSdk 24, recursos sin uso, versiones más recientes disponibles de dependencias y de Gradle. Hay que priorizar permisos/funcionalidad y después limpieza. No se modificó el código Android durante el intento.

Metadatos revisados: applicationId com.pedalmap.app; minSdk 24, target/compileSdk 36, versionCode 1, versionName 1.0. El Manifest fuente cambió `android:allowBackup` de `true` a `false`; se ejecutaron `:app:processDebugMainManifest` y `:app:processReleaseMainManifest`, y ambos manifiestos combinados reflejan `allowBackup="false"`. No se han resuelto con ello los otros 7 errores/44 avisos de Android Lint identificados en la línea base. App Links no deben habilitarse hasta verificar el certificado App Signing.

## 9. Documentación contradictoria/obsoleta

- El antiguo PROJECT_AUDIT.md describía PedalMap como greenfield/no existente; se archivó.
- Había dos roadmaps activos, uno raíz corto y docs/ROADMAP.md largo con históricos mezclados; se archivaron y este ROADMAP.md pasa a ser el maestro.
- README.md presenta VITE_ORS_API_KEY como obligatoria para routing, pero vite.config.ts fuerza las claves cliente vacías y el diseño actual enruta por Worker. Actualizar README y .env.example con el flujo actual.
- Root `DEPLOY.md` enlaza a `docs/DEPLOY.md`, que sí existe; el documento detallado tenía instrucciones obsoletas que describían Stripe test/sandbox. Se alinearon las referencias de modo de pago con la decisión Live del propietario en esta iteración.
- PRODUCTION_CHECKLIST.md describía Stripe como test/sandbox pese a que el health indicaba live; esta contradicción se corrigió en esta iteración después de que el propietario confirmara que Live es intencionado.
- Los checkpoints históricos difieren entre sí sobre hashes publicados, CSP y el estado de algunas fases; se debe distinguir fecha, versión y evidencia en lugar de trasladar afirmaciones antiguas al estado actual.

## 10. Cambios realizados durante esta auditoría

Cambios de documentación de gobierno, configuración local de QA y una mejora local read-only de seguridad financiera:
- Se archivaron los dos roadmaps anteriores y el informe PROJECT_AUDIT greenfield, con hashes idénticos a los originales.
- Se creó el roadmap maestro y se sustituyó docs/ROADMAP.md por un puntero corto; los originales se mantienen archivados.
- Se añadieron orígenes locales CORS a workers/api/.dev.vars (ignorado por Git) y se levantó el Worker local para probar health/preflight; no se modificó la configuración remota de OAuth.
- Se ejecutó npm run build bajo snapshot/restauración; dist/ y public/sitemap.xml se restauraron a las copias previas.
- Tras la confirmación del propietario, se alinearon `ROADMAP.md`, este informe, `docs/PRODUCTION_CHECKLIST.md`, `docs/MONETIZATION.md`, `docs/DEPLOY.md` y el `DEPLOY.md` raíz con la decisión de mantener Stripe Live. Las claves/configuración remotas no se modificaron; QA de Stripe queda limitado a un entorno Test separado.
- En la iteración siguiente a la primera pasada se modificó localmente `workers/api/src/stripe.ts` para que el endpoint read-only de readiness no se limite a validar precio activo/Live: ahora también valida importe esperado, EUR, intervalo mensual/anual e intervalo de cobro. Se ampliaron `stripe-readiness.test.ts` con casos simulados de importe, moneda e intervalo; no se realizaron llamadas desde las pruebas a Stripe Live.
- Se añadieron a `workers/api/src/stripe.test.ts` pruebas de regresión para estados autoritativos `unpaid` y `trialing` cuando el payload del evento trae un estado antiguo diferente. `unpaid` persiste Free; `trialing` conserva Premium y marca el trial como usado. También se completó la tabla unitaria: `trialing` → Premium, `unpaid`/`canceled` → Free; `active`/`past_due` → Premium. La suite Stripe queda en 37/37 tests; typecheck, lint focalizado y `git diff --check` pasan. Falta la matriz completa de integración para recuperación de impago y renovaciones.
- En la Fase 2 se endurecieron localmente `firebase/firestore.rules`, `CommunityService.follow`, el runner/configuración de Firebase Emulator y sus 18 tests; se separó este suite de Vitest web para que el test global no intente conectar a un Emulator detenido. Se mantuvieron de solo lectura en Rules las escrituras cliente de puntuaciones/tiempos no verificables, se cerró el fraude del contador de cheers y se bloquearon transferencias de ownership.
- Se cambió `android/app/src/main/AndroidManifest.xml` a `allowBackup=false` y se generaron los manifiestos combinados Debug/Release para verificar el resultado. No se abordaron los otros errores/warnings de Android Lint.
- Se consultó la release activa Firestore por API read-only y después se desplegó únicamente `firestore:rules`; verificación posterior confirma el ruleset `20aca43d-dd14-4477-80c4-79bf04815b5d` y coincidencia exacta de la lógica con fuente local. No se desplegaron otros servicios Firebase.
- Se corrigieron y publicaron de forma aislada las cabeceras y el canonical de Fuel en `raycbn/SportFuel` (commits `43b1c18`, `265071e`). Actions #11/#12 verdes; cabeceras HTML/JS y canonical verificados en producción; Playwright público sin errores ni avisos CSP.
- Se preservaron las modificaciones locales preexistentes. No se hizo commit/push del árbol PedalMap, no se desplegó su Worker/Hosting, no hubo Checkout/pagos ni escrituras intencionadas en datos de usuarios. Stripe Live permanece intacto.

## 11. Orden de trabajo recomendado

1. Mantener Stripe Live por decisión expresa del propietario y auditar checkout, webhook, idempotencia, estados de suscripción y entitlements con tests/mocks o un entorno de prueba separado, sin operaciones financieras reales.
2. Fase 2 quedó cerrada en producción para los controles verificados: ruleset activo `20aca43d-dd14-4477-80c4-79bf04815b5d` coincide en lógica con fuente local y Fuel sirve los headers previstos/canonical correcto. Mantener CSP en Report-Only hasta completar QA autenticado, y mantener cerrada la escritura de puntuaciones cliente hasta tener evaluador de servidor.
3. Configurar entorno QA del Worker y ejecutar E2E real de routing y sync plan.
4. Corregir los 7 errores de Android lint y añadir/priorizar permisos de Android 13+.
5. Revisar hooks y 35 advertencias de lint, eliminar duplicación/variables sin uso y mejorar logging.
6. Reducir bundle principal/MapView y corregir imports dinámicos inefectivos.
7. CSP Report-Only, accesibilidad y verificación final SEO/sitemap/prerender.
8. Actualizar docs de arquitectura/deploy/monetización para reflejar la realidad.
9. Release gate: comprobar Rules publicadas, hashes de Hosting/Worker, reproducción del build y rollback, con autorización expresa.

El detalle paso a paso, los criterios de aceptación y los gates se mantienen en [ROADMAP.md](ROADMAP.md).
