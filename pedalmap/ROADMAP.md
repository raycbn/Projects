# PedalMap — Roadmap maestro (reinicio desde auditoría)

**Fecha de línea base:** 14-10-2026
**Código revisado:** rama master, HEAD a57f85cba77b6d9aaee36639f6460de33fcb07ca; origin/master coincide con HEAD.
**Auditoría de primera pasada:** [PROJECT_AUDIT.md](PROJECT_AUDIT.md)
**Único roadmap activo.** Se preservaron los anteriores en docs/ROADMAP_ARCHIVE_2026-10-14.md y docs/ROADMAP_ROOT_ARCHIVE_2026-10-14.md.

## Estado ejecutivo

**NO-GO para un nuevo release general hasta cerrar los bloqueos P1 restantes.** Fase 2 está desplegada y verificada; Fase 4 queda cerrada tras 6/6 Playwright E2E reales en QA local aislado y 11/11 checks de preflight. La release global sigue sin ser aprobable por los gates de autenticación/sincronización de plan de Fase 3, los 7 errores/44 advertencias Android Lint, CSP aún en Report-Only y otros gates pendientes.

### Línea base comprobada

- Web (validación más reciente, 15-10-2026): `npm test` — 65 archivos, 377/377 tests; `npx tsc -b` correcto.
- Firestore Rules Emulator: `npm run test:firestore-rules` — 20/20 tests, incluido `unfollow` en perfiles heredados sin `followersCount`.
- Worker (validación más reciente, 15-10-2026): 36 archivos, 281/281 tests; typecheck correcto.
- TypeScript web (npx tsc -b) y typecheck Worker: correctos.
- npm audit y npm audit --omit=dev: 0 vulnerabilidades.
- Blog: 36 posts, slugs únicos; sitemap público: 82 URLs; build web correcto y prerender: 83 páginas.
- Playwright E2E (15-10-2026): `npm run test:e2e:routing` completó 6/6 dos veces consecutivas; preflight 11/11. Incluye routing real Valhalla a Colmenar Viejo y Chamartín en QA local aislado. El runner liberó el puerto 8787 al terminar.
- Lint web/Worker: 0 errores y 35 advertencias.
- Android lintDebug: 7 errores y 44 advertencias.
- En producción, PedalMap, www, Fuel y el health del Worker responden HTTP 200.
- **Stripe Live intencionado:** el propietario confirma que debe mantenerse activo. `/health/stripe` devuelve modo live, secreto configurado y cuatro precios válidos; se auditará la seguridad operativa sin cambiar el modo ni realizar operaciones financieras reales.
- Se preservaron cambios locales anteriores de PedalMap; no se hizo commit/push de ese árbol ni se desplegó el Worker/Hosting de PedalMap. Seguimiento limitado: se desplegaron únicamente Firestore Rules al proyecto Firebase, y se publicaron dos commits de configuración en el repo independiente `raycbn/SportFuel` (cabeceras de Netlify y canonical de Fuel). Stripe Live no se modificó.

---

## Fase 0 — Línea base, custodia y coherencia documental

**CERRADA como primera pasada.** Se preservaron copias íntegras de los roadmaps e informe antiguo; no se borró el historial. Este fichero queda como punto de entrada único.

- [x] Inventariar estado Git, branch/HEAD, cambios locales y estructura de módulos.
- [x] Ejecutar pruebas web/Worker, TypeScript, lint, auditoría npm y build web.
- [x] Contrastar endpoints públicos y páginas prerenderizadas en solo lectura.
- [x] Ejecutar Playwright E2E y registrar fallos.
- [x] Inspeccionar Android Lint y registrar errores.
- [x] Archivar los roadmaps anteriores y el informe greenfield obsoleto.
- [ ] Sincronizar README, DEPLOY, PRODUCTION_CHECKLIST y seguridad con el modo real.

**Criterio de salida:** evidencia y límites anotados; esto no implica aprobar el release.

## Fase 1 — P0: operación segura de Stripe Live

**Estado: CERRADA a nivel de auditoría local.** Stripe Live es intencionado y debe mantenerse activo. No volver a sandbox ni modificar las claves, precios o configuración remota. Este cierre no aprueba por sí solo la release global.

### 1.1 Auditar el flujo Live sin generar operaciones financieras
- [x] Registrar la decisión del propietario: conservar Stripe Live.
- [x] Confirmación de solo lectura observada en producción: `/health/stripe` indicaba `mode: live`, secreto configurado, sin precios faltantes y cuatro precios activos Live.
- [x] Revisión estática de checkout, portal, recuperación de customer por Firebase UID, bloqueo de checkout concurrente y flujo de entitlements/escritura de plan.
- [x] Revisar firma del webhook (HMAC, tolerancia temporal), idempotencia/reintentos y protección frente a eventos fuera de orden; tests de Stripe/webhook y persistencia pasan.
- [x] Test de webhook para `unpaid`: aunque el evento entregue un estado obsoleto `active`, se consulta el estado autoritativo, se persiste `plan: free` y `soloStatus: unpaid` y el evento se marca procesado.
- [x] Test de webhook para `trialing`: aunque el evento diga `past_due`, el estado autoritativo `trialing` mantiene Premium y registra el trial anual usado.
- [x] Completar la tabla unitaria de decisión de plan: `active` y `past_due` mantienen Premium; `trialing` también; `unpaid` y `canceled` dan Free. Tras ampliar la cobertura de URLs de Checkout/Portal y los errores de configuración, `stripe.test.ts` llega a 63/63.
- [x] Webhook: `past_due` conserva Premium según el estado autoritativo; la recuperación de `past_due` a `active` y la renovación recurrente `invoice.paid` persisten el estado vigente y procesan el evento.
- [x] Cancelación parcial: al cancelar Solo, se persiste `soloStatus: canceled` pero se conserva Premium porque Grupeta sigue `active`; no se desactiva Grupeta.
- [x] Sanitizar el `catch` del webhook: el log solo contiene `eventId`, `eventType` y `errorName`, nunca el objeto Error/mensaje/stack.
- [x] Sanitizar log cuando falta `firebaseUid`: no se registran customer ID, subscription ID ni email; test de regresión con datos ficticios.
- [x] Sanitizar errores públicos de Customer Portal y Checkout: códigos estables `portal_unavailable`, `customer_unavailable`, `checkout_unavailable` y `billing_unavailable`; los fallos de configuración devuelven texto genérico/503, no el literal `Stripe secret missing`. Las pruebas comprueban que no se revelen mensajes upstream y que se libere el lock si falla la creación de sesión.
- [x] Endurecer URLs de retorno usadas por Checkout y Customer Portal: `resolveAppUrl` solo acepta coincidencia explícita en `ALLOWED_ORIGINS` y vuelve a `APP_URL` si no coincide, incluso con regla CORS `*`. `wrangler.toml` mantiene allowlist explícita.
- [x] Validar URLs de Checkout nuevas y reutilizadas: solo se devuelven URLs con origen exacto `https://checkout.stripe.com`; URL externa, malformada o no segura falla de forma cerrada. Customer Portal aplica la misma regla para `https://billing.stripe.com`.
- [x] Añadir defensa en profundidad en `StripeService` antes de que `PremiumPage` navegue a la URL, con pruebas para hosts oficiales y externos en Checkout y Customer Portal.
- [x] Validación final de la tanda: `stripe.test.ts` 63/63 + `types.test.ts` 3/3 + `StripeService.test.ts` 4/4 = 70/70 pruebas; typecheck Worker (`npm run typecheck`) y frontend (`npx tsc -b`) correctos; OXlint de los cuatro archivos Worker afectados 0 advertencias/errores; `git diff --check` exit 0.
- [x] Comparar las referencias de modo Live de `docs/PRODUCTION_CHECKLIST.md`, `docs/MONETIZATION.md` y los documentos de despliegue; ningún secreto fue leído ni mostrado.
- [x] La readiness local continúa validando active/live y los cuatro precios contra EUR, importes e intervalos esperados; verificación previa aislada: 52/52 tests en 5 archivos; sin llamadas a Stripe Live.
- [x] Completar la revisión de errores públicos y logs ajenos a Stripe en Worker/API y consumidores de routing/geocoding: `index.ts` catch global y rutas de cuotas; `bikeRoute.ts`; proxies Valhalla/ORS; publicación de rutas; Instagram/publicación programada; Strava y callbacks OAuth GPS; sincronización Wahoo; logs de Firestore/cuotas, correo y cron. Se normalizan errores upstream, se evita registrar cuerpos de tokens/respuestas y se normalizan parámetros OAuth no confiables. Se conservan los códigos y mensajes controlados necesarios para cuotas/permisos.
- [x] Añadir pruebas de regresión con fixtures sintéticos tipo token para confirmar que las rutas revisadas no filtran esos valores en respuestas, redirects o logs. No se usaron credenciales reales en los tests.
- [x] Validación final: Worker Vitest 270/270 en 34 archivos; typecheck Worker correcto; Oxlint Worker con 0 errores y 24 advertencias. Frontend Vitest 366/366 en 64 archivos; `npx tsc -b` correcto; Oxlint frontend con 0 errores y 11 advertencias. `git diff --check -- pedalmap` correcto.
- [x] Verificación de producción de solo lectura tras los cambios: `/health/stripe` indicó `mode=live`, secreto configurado, cero precios faltantes y 4/4 precios válidos. No se ejecutaron pagos ni operaciones financieras reales; Stripe permanece intacto.
- [x] Cierre local y de producción de Fase 2: Firestore Rules publicadas y verificadas por la API de Rules; las 541 líneas de lógica coinciden con el fichero local y las 20 pruebas del Emulator pasan. Fuel publicó las cabeceras y canonical mediante commits aislados; Actions #11 y #12 pasaron, y el smoke público confirmó HTTP 200, canonical correcto, cero mensajes CSP y cero errores de página.
- [x] La release global sigue NO-GO por el routing E2E real y los errores de Android Lint, aunque Fase 2 ya está cerrada en producción.

**Aceptación:** modo Live intencionado documentado y sin alteraciones; flujo y webhook revisados con tests seguros; Premium solo se concede o retira según estado válido verificado por backend. No se ejecutan transacciones reales para dar esta fase por validada.

## Fase 2 — P1: autorización, identidad e integridad de datos

**CERRADA en local/QA y verificada en producción (15-10-2026).** Release activa Firestore `projects/pedalmap-79b3a/rulesets/20aca43d-dd14-4477-80c4-79bf04815b5d`, actualizada 2026-10-15 08:33:26 UTC. La comparación por API read-only muestra seis diferencias solo en comentarios/guiones codificados y **cero diferencias en lógica ejecutable** con `firebase/firestore.rules`; las 20 pruebas del Emulator pasan. Fuel: commits `43b1c18` y `265071e` comprobados en `raycbn/SportFuel`; hoy se han verificado por HTTPS las cabeceras en HTML, `/robots.txt` y bundle JS con HTTP 200. CSP permanece en Report-Only deliberadamente. La release global de PedalMap continúa NO-GO por otros gates; no se desplegó el Worker ni Hosting principal.

### 2.1 Creación de publicProfiles
- [x] Comparación histórica de solo lectura el 14-10: la release previa (`937eaf5f-721c-40a7-b632-6e0c3f5abdd4`) mantenía la lógica vulnerable. Tras desplegar la corrección, se volvió a leer la release activa y se verificó el ruleset nuevo; detalle en el siguiente punto.
- [x] Corregir localmente la creación de perfiles: allowlist estricta, tipos y límites, perfil público reservado al dueño y stub privado mínimo para follow.
- [x] Exigir que crear el stub ajeno y cambiar `followersCount` suceda en la misma operación atómica que ambos documentos de follow; validar los edges con `existsAfter/getAfter`.
- [x] Alinear `CommunityService.follow` para crear un stub privado completo también cuando falta el perfil del propio seguidor.
- [x] Añadir configuración y runner independiente de Firebase Emulator; pruebas de perfil propio, stub válido, suplantación, contadores y relaciones.
- [x] Desplegar solo `firestore:rules` y verificar por API de solo lectura la release activa `20aca43d-dd14-4477-80c4-79bf04815b5d`, actualizada 2026-10-15 08:33:26 UTC. Comparación con la fuente local: seis líneas de comentario difieren por codificación; cero diferencias no comentadas. No se desplegó ningún otro servicio Firebase.

### 2.2 Integridad de comunidad
- [x] Confirmar que el cliente podía escribir tiempos/esfuerzos y entradas de puntuación sin verificación de actividad/elegibilidad.
- [x] Fallar de forma cerrada en Rules para escrituras cliente de `segmentEfforts`, `challengeEntries` y `rankings`. No se hallaron consumidores/call sites de los tres métodos de escritura en el árbol de código consultado; antes de reactivar estas funciones, implementar un evaluador de confianza en Worker/servidor y migrar el flujo cliente.
- [x] Impedir transferir la propiedad de una actividad, segmento, reto o enlace compartido mediante actualización del documento.
- [x] Cubrir con Emulator los permisos y las transiciones público/privado de perfiles, rutas y actividades, además de la privacidad de enlaces compartidos.
- [x] Cerrar una vía adicional de manipulación de los `routeCheers`: el contador público requiere un edge de usuario único creado/eliminado en el mismo batch; dar un cheer a ruta privada se rechaza y el edge personal solo lo puede leer su dueño.
- [x] Añadir comprobaciones de que un usuario no puede editar el plan Premium, escribir su documento `subscriptions` ni falsear cuota desde el cliente.
- [x] Ejecutar `npm run test:firestore-rules`: **20/20 pruebas pasan**, incluidas la compatibilidad de stub legado y retirada de follow cuando falta `followersCount`.
- [x] Verificar por API de solo lectura que la release publicada contiene la lógica probada y que la política de escrituras no verificadas está activa. No se hicieron escrituras artificiales en perfiles reales para probar follow/unfollow; la suite aislada cubre estos flujos con 20/20 tests. Para reactivar segmentos/retos/clasificaciones hará falta un evaluador validado en servidor.

### 2.3 Cabeceras y datos locales
- [x] Verificar en producción los headers del HTML principal: HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy y CSP Report-Only presentes.
- [ ] Recoger y revisar violaciones CSP contra el bundle/proveedores reales. La política sigue en Report-Only; no pasar a enforcement sin evidencia y sin ampliar orígenes a ciegas.
- [x] Publicar en el repo independiente `raycbn/SportFuel` los headers de seguridad y `VITE_SITE_URL` correcto en `netlify.toml`; workflow de despliegue fija también `https://fuel.pedalmap.es`. Commits `43b1c18` y `265071e`; workflow Actions #11 y #12 completados con éxito.
- [x] Verificar cabeceras en producción tanto en `https://fuel.pedalmap.es/` como en el asset JS servido: HTTP 200, HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy y CSP Report-Only.
- [x] Smoke Playwright público Fuel: página HTTP 200, título esperado, 0 mensajes CSP en consola y 0 errores de página; bundle tiene canonical `https://fuel.pedalmap.es` y no contiene el hostname temporal `tranquil-basbousa-7fec55.netlify.app`.
- [x] Mantener CSP en `Report-Only` sin enforcement ni añadir `unsafe-eval`; cabeceras verificadas en HTML principal de PedalMap y HTML/`robots.txt`/JS de Fuel.
- [ ] Recoger más cobertura de violaciones en flujos autenticados y proveedores antes de plantear enforcement. No se hizo un recorrido autenticado de Google/Firebase en producción; este gate de enforcement queda aplazado.
- [x] Cambiar `android:allowBackup` a `false` en el Manifest y regenerar los manifiestos combinados Debug y Release; ambos reflejan `allowBackup="false"`.

**Aceptación de Fase 2:** cumplida en local/QA y producción para los controles cubiertos. Firestore Rules activas verificadas (20/20 Emulator tests y 541 líneas de lógica idénticas); hosting de Fuel validado en HTML/JS y canonical correcto; `allowBackup=false` verificado en manifiestos Debug/Release. La Fase 2 queda cerrada. La release global sigue NO-GO hasta completar routing E2E real, resolver Android Lint y revisar violaciones CSP con más cobertura.

## Fase 3 — P1: autenticación, perfil y sincronización del plan

**Cuenta registrada obligatoria implementada y validada localmente; Fase 3 NO cerrada end-to-end.** La suite actual pasa 393/393 tests frontend y 300/300 Worker, con typecheck. El proyecto `pedalmap-qa` ya esta creado y separado de produccion: Authentication (email/password y Google) y Firestore (europe-west3, reglas e indices del repositorio) estan configurados. Fase 3 sigue abierta hasta validar signup/login interactivo, persistencia y perfil, logout/handoff y endpoints autenticados; falta credencial de servicio QA para Worker/Firestore Admin y la clave Stripe Test solo si se prueba reconciliacion de suscripciones. No se sustituyen por mocks ni se usan credenciales de producción.

- [x] Login Google real local con http://localhost:5000 (origen previamente autorizado).
- [x] Sesión Firebase persiste tras recarga.
- [x] Fallback del planificador para perfiles heredados sin bikePreferences.
- [x] CommunityService omite photoURL cuando es undefined; test unitario añadido.
- [x] Alta real email/password en `pedalmap-qa`: cuenta activa no an?nima; `users/{uid}` y `publicProfiles/{uid}` creados y verificados. El Worker QA acept? un token Firebase real y `/me/entitlements` y `/me/sync-plan` devolvieron 200 en un smoke temporal. Google Sign-In, logout, expiraci?n y handoff siguen pendientes.
- [x] Añadir regresión para inicialización de perfil que termina después del logout: no revive la sesión ni instala listener del perfil anterior (AuthContext, 8/8).
- [x] Probar delegación de `AuthService.logout()` a Firebase `signOut` con mock; casos simulados de error del proveedor/handoff controlado y no duplicación cubiertos por AuthBridge (17 tests).
- [ ] Probar logout real, expiración de token/sesión y recuperación de proveedor con cuenta QA; los tests con mocks no reemplazan esta integración.
- [ ] Validar dominio/cliente OAuth y handoff cross-domain cuando aplique.

### 3.1 /me/sync-plan
- [x] Smoke local (15-10-2026): Worker health 200; `POST /me/sync-plan` sin token = 401; `GET /me/entitlements` sin token = 401. El Worker de prueba se detuvo al terminar el smoke.
- [x] Orígenes locales localhost/127.0.0.1, puertos 5000/5173, añadidos solo a `workers/api/.dev.vars` (ignorado por Git).
- [x] Añadir `src/lib/planSync.test.ts`: 6/6 tests cubren POST autenticado con token sintético, GET de entitlements, errores HTTP, cierre seguro de cuota GPX y ausencia de detalles sensibles en logs.
- [x] Tests Worker seleccionados: 15/15 pasan en clasificación de identidad, decisión de plan y lecturas/cuotas de Firestore simuladas; `npm run typecheck` correcto.
- [x] Crear `pedalmap-qa-worker` en `pedalmap-qa` y asignar `roles/datastore.user` ?nicamente en ese proyecto. La clave de usuario creada para el smoke se revoc? tras las pruebas y `workers/api/qa/.dev.vars` se elimin?; la cuenta de servicio queda sin claves. No se reutilizan credenciales de producci?n. Stripe Test sigue fuera de alcance.
- [x] Smoke autenticado QA con usuario temporal y token Firebase real: `GET /me/entitlements` y `POST /me/sync-plan` devuelven HTTP 200, `ok=true`, plan `free`; GPX restante=1 y limite de cinco rutas. Sin Stripe Test; el fallo de lookup Stripe queda controlado y no impide el camino Free.
- [x] Aclarar alcance de configuración por ruta: `/me/sync-plan` y `/me/entitlements` usan Firebase Admin para Firestore y pueden consultar Stripe para reconciliar suscripciones; `ORS_API_KEY` no se necesita en esos dos endpoints de plan (sí en funciones de routing).

### 3.2 Regla global: cuenta registrada obligatoria para cualquier función

**Activa en producci?n desde 22-11-2026; Firestore Rules adicionales desplegadas para denegar lecturas de producto sin cuenta registrada.** Ninguna función de producto debe ejecutarse con un visitante sin cuenta ni con una sesión Firebase anónima. Se mantienen públicas únicamente las páginas informativas/editoriales/legales y las pantallas de acceso/registro necesarias para crear la cuenta.

- [x] Aplicar `RequireAuth` a planificador, ruta preparada, rutas guardadas, importación GPX, actividades, conexión GPS, navegación, explorar, Premium, perfil, perfiles de ciclistas, sorteo, enlaces compartidos y Fuel embebido.
- [x] Retirar `AuthService.signInGuest` y `AuthContext.signInGuest`; el cliente no crea sesiones anónimas implícitamente. Se conserva el enlace de una antigua sesión anónima a una cuenta registrada como mecanismo de migración, pero esa sesión no puede acceder a funciones antes de completar el registro.
- [x] Hacer fail-closed `routingAuthHeaders`: con Firebase configurado exige usuario actual no anónimo y nunca crea invitado; si no hay cuenta, devuelve `registration_required`. El modo sin Firebase solo se admite en el harness E2E local aislado.
- [x] Mantener la barrera del Worker: token ausente/inválido = 401 `auth_required`; identidad Firebase anónima = 403 `registration_required`. Se añadieron tests de regresión para ambas condiciones.
- [x] E2E negativo: 17/17 pruebas verifican que las rutas funcionales redirigen a login conservando el destino y que login, registro y blog siguen accesibles sin sesión.
- [x] E2E integral de routing: 23/23 pruebas, incluidos dos recorridos reales Valhalla (Madrid–Colmenar Viejo y Madrid–Chamartín), smoke de UI y la matriz de rutas protegidas. Preflight 11/11.
- [x] Validación posterior: frontend 393/393 tests (67 archivos), Worker 300/300 (37 archivos) y TypeScript Worker correcto. Oxlint focalizado: cero errores; una advertencia Fast Refresh preexistente en `AuthContext`.
- [x] La identidad sintética E2E `pm_dev_auth` solo se usa en Vite DEV/local y no toca Firebase ni datos; el bypass del Worker se limita a `pedalmap-e2e-qa`, modo explícito, `POST /valhalla/bike-route`, loopback `127.0.0.1:18787` y origen Playwright `127.0.0.1:5174`.
- [x] Real email/password signup in `pedalmap-qa`: active non-anonymous account; `users/{uid}` and `publicProfiles/{uid}` created and verified. QA Worker accepts a real Firebase token and both `/me/entitlements` and `/me/sync-plan` return 200 in a temporary smoke test. Google Sign-In, logout, token expiry and handoff remain pending.

**Acceptance (pending):** QA email/password signup, real profile persistence and authenticated Free endpoints are verified. Phase 3 remains open until Google Sign-In, logout, token expiry/refresh and token handoff are tested; evaluate separate Stripe Test credentials for Premium.

## Fase 4 — P1: E2E de routing real

**CERRADA — 15-10-2026, E2E real validado en QA local aislado.** `npm run test:e2e:routing` se ejecutó dos veces y ambas finalizaron con 6/6 Playwright E2E aprobados, incluyendo rutas reales Valhalla Madrid–Colmenar Viejo y Madrid–Chamartín. El preflight pasa 11/11; la suite Node de seguridad, 4/4; el guard del bypass local, 6/6; el Worker, 281/281 tests en 36 archivos y typecheck correcto; el frontend pasa 377/377 tests en 65 archivos y `npx tsc -b` correcto. El bypass está limitado al proyecto sintético `pedalmap-e2e-qa`, modo local explícito, método POST, ruta exacta, HTTP loopback:8787 y origen Playwright 127.0.0.1:5174. El runner detiene su Worker y comprueba que el puerto 8787 queda libre. No se hicieron escrituras en Firestore de producción, llamadas a Stripe, commits, push ni despliegues. El cierre de Fase 4 no levanta el NO-GO global de release por las otras fases abiertas.

**Revalidación 21-11-2026 tras imponer cuenta registrada:** `npm run test:e2e:routing` finalizó con **23/23 Playwright**, incluidos 17 casos sin cuenta que redirigen a login y mantienen la ruta de retorno, smoke del planner y dos rutas reales Valhalla (Madrid–Colmenar Viejo y Madrid–Chamartín, ambas HTTP 200). Preflight 11/11. Suites actuales: frontend 393/393 (67 archivos) y Worker 300/300 (37 archivos), typecheck Worker correcto. El bypass de routing QA se ha movido a loopback `127.0.0.1:18787`, proyecto sintético y origen `127.0.0.1:5174`; el proceso lo inicia/detiene el runner. No se escribieron datos Firestore ni se tocaron servicios de producción.

- [x] Smoke/UI básico: 4 tests pasan.
- [x] Preparar Worker/entorno QA local aislado (`e2e/wrangler.local.toml`, `.env.e2e.local`): proveedor público Valhalla, sin credenciales de producción, sin Firebase Admin ni escritura de cuotas. El bypass de pruebas queda restringido al endpoint exacto en loopback.
- [x] Añadir `scripts/check-routing-e2e.mjs` y los comandos `npm run check:e2e-routing` / `npm run test:e2e:routing`: exige API loopback:8787, valida health/CORS, credenciales y configuración Firebase. Rechaza destinos remotos, proyectos Firebase live/mal emparejados y cuentas de servicio fuera del proyecto QA. Añadido `scripts/check-routing-e2e.node.mjs` con `npm run test:check-routing-e2e`; 4/4 pruebas pasan, incluyendo rechazo remoto antes de health/CORS. Sintaxis, Oxlint (0 errores/avisos), parseo de `package.json` y `git diff --check` pasan. Los tests usan hostname `.invalid` y valores sintéticos; no llaman a servicios externos.
- [x] Ejecutar `npm run test:e2e:routing` dos veces: ambas pasaron 6/6 E2E. Madrid–Colmenar Viejo y Madrid–Chamartín recibieron HTTP 200 de `/valhalla/bike-route`; se verificaron métricas, mapa, alternativas y recomendación. Los smoke UI también pasan.
- [x] Validar errores y cuota: fallback de geocodificación vacía y Valhalla timeout/JSON mal formado (frontend 7/7); cuota de creación agotada y fail-closed (Worker 6/6). Además, bypass local E2E con 6/6 pruebas negativas/positivas.

**Aceptación CUMPLIDA:** 6/6 E2E reales en QA local aislado en dos ejecuciones consecutivas, preflight 11/11, sin escrituras productivas ni operaciones financieras.

**Seguridad y estado final (15-10-2026):** el entorno anterior que apuntaba a Firebase Live no se utilizó para E2E. Se agregó configuración QA que usa la identidad de proyecto sintética `pedalmap-e2e-qa`, proveedor público Valhalla y cero escrituras Firebase. Preflight 11/11, guard del bypass 6/6 y suite Worker 281/281. El test runner confirma que detiene el Worker aislado y libera el puerto 8787. La Fase 4 queda cerrada; la release global sigue NO-GO mientras existan bloqueos de otras fases.

## Fase 5 — P1: Android Lint y QA de dispositivo

**Rojo: 7 errores, 44 advertencias.**

- [ ] Corregir permiso POST_NOTIFICATIONS para Android 13+, llamadas a notify y flujo de permiso denegado.
- [ ] Migrar MainActivity.onBackPressed a OnBackPressedDispatcher.
- [ ] Revisar permisos coarse/fine según uso real de ubicación.
- [ ] Corregir la propiedad sdk.dir local sin versionar rutas de máquina; el error de escape de local.properties debe desaparecer.
- [ ] Clasificar warnings de Manifest/App Links, locale, queries, recursos, Gradle y dependencias.
- [ ] Ejecutar lintDebug, testDebugUnitTest y build local de APK/AAB; revisar metadatos y firma.
- [ ] Probar GPX, compartir, notificaciones y ubicación en dispositivo Android real.
- [ ] Mantener App Links apagados hasta confirmar la huella real de Play App Signing.

**Aceptación:** lint sin errores, JVM tests verdes, APK/AAB compilable y flujos críticos probados en dispositivo.

## Fase 6 — P2: deuda de lint y estabilidad de pruebas

- [ ] Priorizar hooks en NavigationPage, ExplorePage y ReadyRoutePage con dependencias de referencia inestables o faltantes.
- [ ] Corregir la clave monthKey duplicada y variables/imports sin usar en workers/api/src/m4-quota.test.ts.
- [ ] Revisar advertencias Fast Refresh en AuthContext, PlannerContext y helpers exportados de MapView.
- [ ] Minimizar logs de routing que imprimen UID/tokenLen por defecto; nunca registrar access tokens, auth headers o PII.
- [ ] Reducir warnings gradualmente, con tests/diff por cambio; no aplicar autofix global.
- [ ] Mantener tests web y Worker en sus runners/roots separados.
- [ ] Revisar allowScripts: no habilitar scripts de instalación de esbuild/workerd sin justificarlo y validar integridad.

**Aceptación:** 0 errores, advertencias relevantes reducidas y pruebas estables sin ampliar timeouts como sustituto del diagnóstico.

## Fase 7 — P2: rendimiento y UX

- [ ] Reducir bundle de entrada (~1,84 MB minificado / ~528 KB gzip) y MapView (~1,08 MB / ~292 KB gzip).
- [ ] Corregir imports dinámicos inefectivos de Firebase y planSync y medir los chunks tras el cambio.
- [ ] Medir Fuel integrado, MapLibre/DEM y coste de carga en móvil.
- [ ] Probar Planner, mapa, búsqueda, circular, edición, guardar, compartir, GPX, alternativas y perfiles de superficie con ratón/táctil/teclado.
- [ ] Probar Fuel integrado e independiente: contexto de ruta, auth, base path, persistencia y navegación.
- [ ] Hacer auditoría de accesibilidad: teclado, foco, nombres accesibles, contraste, tamaño táctil, lector de pantalla, errores/diálogos.
- [ ] Revisar consentimiento de analítica, permisos de geolocalización y estados offline/error.

**Aceptación:** pesos/tiempos medidos y mejorados; smoke funcional y accesibilidad reproducibles.

## Fase 8 — P2: SEO, documentación y prerender

- [x] Build produce 83 páginas prerenderizadas; sitemap público tiene 82 URLs.
- [x] 36 posts de blog; slugs únicos.
- [x] Páginas representativas en producción responden 200 con título y canonical adecuados.
- [ ] Aclarar diferencia entre 83 páginas prerenderizadas y 82 URLs en sitemap; confirmar si /sorteo debe excluirse.
- [ ] Revisar canonical/H1/metadata/JSON-LD para páginas indexables y noindex para privadas.
- [ ] Actualizar README: todavía presenta `VITE_ORS_API_KEY` como obligatoria aunque la ruta actual usa Worker y las claves directas se fuerzan vacías; revisar root `DEPLOY.md` y `docs/DEPLOY.md` (el archivo existe, pero contenía instrucciones antiguas de Stripe Test); terminar la conciliación de documentación de arquitectura/despliegue/monetización con el modo Live.
- [ ] Revisar cache headers de JS/CSS, robots.txt, sitemap y service worker en cada candidato.

**Aceptación:** sitemap, rutas indexables y documentación coinciden con el comportamiento observado.

## Fase 9 — P2: observabilidad, recuperación y privacidad

- [ ] Separar health superficial de readiness de Firebase, proveedores y routing.
- [ ] Medir errores de routing/cuotas/sync/auth/Stripe/Fuel con logs redactados.
- [ ] Documentar runbooks para checkout/webhook, rollback, OAuth, routing y GPX.
- [ ] Definir límites/costes de ORS, geocodificación, Workers, email y Stripe; evitar sorpresas de facturación.
- [ ] Simular fallos de Firebase/proveedores y confirmar fail-closed para cuotas/entitlements.
- [ ] Verificar exportación/eliminación de datos personales y el comportamiento documentado.

**Aceptación:** runbooks ejecutables, alertas y recuperación comprobadas, sin datos sensibles en logs.

## Fase 10 — Release gate

**No desplegar hasta que el usuario lo autorice expresamente.**

- [ ] Revisar y separar cambios locales preexistentes en bloques pequeños; no descartarlos.
- [ ] Confirmar en el release gate que Stripe Live continúa intencionado y sin cambios; verificar checkout/webhook/entitlements con pruebas seguras sin operaciones financieras reales.
- [ ] Suites web/Worker, TypeScript, lint, build, E2E y Android aprobados.
- [ ] Firestore Rules/indexes/storage y Worker publicados contrastados con fuente.
- [ ] Comparar el candidato local y los hashes de los ficheros realmente servidos por Hosting.
- [ ] Asociar artefacto reproducible con SHA de Git; construir en carpeta aislada si hay cambios locales.
- [ ] Practicar rollback de forma segura o con autorización.
- [ ] Smoke post-deploy y prueba de que el release anunciado es el realmente servido.

**Criterio de cierre:** ningún P0/P1 pendiente sin aceptación explícita; gates con evidencia; artefacto y commit de origen conocidos; rollback practicable. Estado actual: la Fase 2 está desplegada y verificada; la release global continúa NO-GO mientras estén abiertos routing E2E y Android Lint, y CSP no se hace enforce hasta ampliar el QA.

---

## Protocolo de ejecución

1. Un único cambio lógico por iteración.
2. Antes de editar código, leer contexto y fijar criterio de aceptación.
3. Añadir/ajustar prueba junto al cambio; ejecutar pruebas dirigidas.
4. Ejecutar lint, TypeScript y git diff --check.
5. Actualizar este roadmap con evidencia, resultado y bloqueo real.
6. No commit, push, despliegue, migración, compra Live ni escritura productiva sin autorización expresa.
7. No compartir secretos por chat; usar entorno local ignorado o gestor de secretos.


## Publicaci?n en producci?n: cuenta registrada obligatoria - 22/11/2026

- Desplegado frontend a Firebase Hosting site `pedalmap-79b3a` (`https://pedalmap.es` y `https://pedalmap-79b3a.web.app`) mediante `firebase deploy --only hosting --project pedalmap-79b3a`. Se publicaron 154 archivos. Build de producci?n completado con configuraci?n p?blica Firebase del proyecto productivo y Worker URL `https://pedalmap-api.broken-dietician.workers.dev`; comprobado que el bundle no contiene URL localhost ni valores de secretos server-side.
- Desplegado Worker `pedalmap-api` en Cloudflare, proyecto Firebase `pedalmap-79b3a`, versi?n `807f3f66-6f30-4b4a-872f-870732098e9a`. Se conserva cron `0 8 * * *`, APP_URL, ALLOWED_ORIGINS y los cuatro IDs de precio Live existentes. No se han modificado ni mostrado secretos Cloudflare.
- Pol?tica aplicada en frontend: `RequireAuth` envuelve planificador, ruta lista, rutas guardadas, GPX, actividades, navegaci?n, explorar, Premium, perfil, perfil ciclista, sorteo, rutas compartidas y Fuel embebido. Login/registro conservan `return` para volver al destino solicitado. Se retira el alta invitada impl?cita del AuthContext, AuthService y PlannerContext; `routingAuth` falla de forma cerrada.
- Pol?tica aplicada en Worker: `requireFirebaseUser` rechaza token ausente/inv?lido con 401 y Firebase an?nimo con 403 `registration_required`. Checkout y Portal Stripe usan `requireBillingIdentity` y rechazan identidades an?nimas antes de operaciones de facturaci?n.
- Verificaci?n local de la release aislada: frontend Vitest 24/24 (RequireAuth, AuthContext, AuthService guest, authReturnPath); Worker Vitest 8/8 (registration gate y Stripe billing gate); Worker TypeScript correcto; build Vite/prerender correcto con 83 p?ginas.
- Verificaci?n posterior en producci?n: HTTP 200 para `/`, `/login`, `/register`, `/blog`, `/privacidad` y `pedalmap-79b3a.web.app`; navegador Playwright limpio: ocho rutas privadas redirigen a `/login?return=...`, cinco rutas p?blicas siguen accesibles y cero errores JavaScript.
- Worker productivo: `/health` = 200; `GET /me/entitlements`, `POST /me/sync-plan`, `POST /stripe/checkout` y `POST /stripe/portal` sin token = 401. No se crearon sesiones Checkout/Portal ni se ejecutaron pagos.
- Alcance de publicaci?n aislado desde el commit base `a57f85c` (`origin/master`) en worktree temporal. No se publicaron las dem?s modificaciones del ?rbol de trabajo (GPS, routing, Stripe no relacionadas, SEO, reglas, Android, etc.). No se desplegaron Firestore Rules ni Storage Rules.
- No se realizaron escrituras en Firestore/Auth de producci?n, cambios de planes, pagos ni webhooks. No se hizo commit ni push. El ?rbol de trabajo original conserva sus modificaciones previas sin mezclar con la release.
- La pol?tica de cuenta obligatoria ya est? activa en producci?n. La Fase 3 sigue abierta para pruebas reales de Google Sign-In, logout, expiraci?n/renovaci?n y token handoff; esta publicaci?n no acredita esas pruebas.


## Segunda publicaci?n amplia en producci?n y auditor?a transversal - 22/11/2026

### Publicado

- **Worker Cloudflare `pedalmap-api`**: nueva versi?n `d63c0079-2446-4310-a616-91d73ce17565`. Desplegados los cambios revisados de entitlements/sincronizaci?n Premium, idempotencia y reconciliaci?n Stripe, cuotas, rate limit, sanitizaci?n de errores, proveedores GPS, webhooks y servicios sociales. Se mantienen Firebase `pedalmap-79b3a`, precios Stripe Live existentes, `APP_URL`, `ALLOWED_ORIGINS` y cron previo `0 8 * * *`.
- **Emails de retenci?n**: se a?adi? `RETENTION_EMAILS_ENABLED`; el cron no consulta Firestore ni env?a mensajes salvo que la variable se configure expl?citamente a `true`. En producci?n permanece sin activar. Resend est? configurado, pero no se ha acreditado consentimiento/opt-out para campa?as de retenci?n.
- **Firebase Hosting**: segunda publicaci?n de 133 archivos a `pedalmap-79b3a`. Bundle construido en una copia aislada con Fuel fijado al commit remoto `f5642751ad015b43dcaae2f47140afcef7cb8a68`, configuraci?n web Firebase productiva y URL del Worker productivo. Se verific? ausencia de endpoints localhost y secretos server-side. Se excluy? `public/social/campaign-august` (22 ficheros, 48.5 MB) del artefacto publicado; los originales no se borraron del ?rbol de trabajo.
- **Firestore Rules**: desplegadas solo las reglas mediante `firebase deploy --only firestore:rules --project pedalmap-79b3a`. Las lecturas directas de producto (rutas, routeShares, perfiles, actividades, reacciones, segmentos, retos, entradas y rankings) requieren ahora identidad registrada. No se desplegaron ?ndices ni se escribieron documentos.
- **Storage Rules**: probadas en Emulator (2/2), pero no desplegadas. El bucket Storage de producci?n no est? inicializado; Firebase solicita configurarlo desde Console. No se cre? bucket ni se toc? facturaci?n.

### Evidencia de validaci?n

- Frontend: 393/393 pruebas en 67 ficheros. Worker: 301/301 pruebas en 38 ficheros, incluido el test de no env?o de emails de retenci?n por defecto. TypeScript root y Worker pasan.
- Firebase Firestore Emulator: 21/21; Storage Emulator: 2/2; routing E2E: 23/23; preflight: 11/11.
- Smoke post-deploy: Hosting responde 200 para portada, login, registro, blog y p?ginas legales; 13 rutas funcionales redirigen a login sin sesi?n; 7 rutas p?blicas siguen accesibles; Playwright no detect? errores JavaScript.
- Worker productivo: `/health` 200; `/me/entitlements`, `/me/sync-plan`, `/stripe/checkout` y `/stripe/portal` sin token devuelven 401. No se ejecutaron checkouts, pagos, reembolsos ni cambios de suscripciones.
- Oxlint: cero errores, 46 warnings. No se hizo autofix masivo; los warnings quedan en auditor?a de deuda t?cnica.
- No se realizaron escrituras en Firestore/Auth de producci?n, ni despliegues de datos, ni commits o push. La copia temporal de release fue retirada; el `node_modules` original sigue intacto.

### Auditor?a de mejoras / bugs (priorizadas)

**P1 ? Privacidad y consentimiento anal?tico**
- `CookieBanner` solo ofrece aceptar/rechazar cuando aparece por primera vez. No hay acceso persistente en Ajustes/Pie para cambiar o revocar consentimiento. `AnalyticsListener` carga Plausible/GA4 tras aceptar, pero al revocar no existe un flujo completo para detener el tracking ya cargado ni enviar el estado de consentimiento actualizado a GA. A?adir panel de preferencias accesible siempre, granularidad necesaria/opcional, revocaci?n real y tests de primera visita/aceptar/rechazar/revocar/recarga. Revisar textos y tratamiento legal antes de activar campa?as.

**P1 ? Contadores de comunidad manipulables**
- Las reglas `publicProfiles` obligan a que `followersCount` de terceros cambie junto a edges de follow at?micos. El `followingCount` del propietario a?n admite incrementos/decrementos de ?1 en una actualizaci?n individual, sin exigir creaci?n/borrado de ambos edges. Puede falsear estad?sticas de comunidad, aunque no permite elevar Premium ni acceder a datos ajenos. Un endurecimiento inmediato rompi? tres pruebas de compatibilidad de unfollow; se revirti? y no se despleg?. Dise?ar y probar una transici?n compatible o mover ambos contadores al Worker, con pruebas de follow/unfollow legado/privacidad.

**P2 ? Endpoint operativo p?blico**
- `/health/stripe` es p?blico (con rate limit) y revela modo Live, presencia de configuraci?n, nombres de precios ausentes y estado/metadata de precios. No devuelve secretos, pero no es necesario para usuarios finales. Restringirlo con `RECONCILE_OPS_TOKEN` o devolver readiness gen?rica sin metadatos ni llamadas a Stripe.

**P2 ? CSP a?n en Report-Only**
- Firebase Hosting env?a `Content-Security-Policy-Report-Only`; recopila reportes, pero no bloquea scripts/conexiones no permitidas. Correlacionar violaciones reales en navegadores, reducir excepciones y pasar a `Content-Security-Policy` enforce de forma gradual con rollback preparado.

**P2 ? L?mites de frecuencia no globales**
- `rateLimit.ts` usa Cache API distribuida por datacenter y fallback en memoria por isolate. Es una defensa aproximada, no un l?mite global estricto; varios colos/isolates pueden superar el l?mite nominal. Mantener cuotas Firestore como control de negocio y valorar Durable Objects/KV para l?mites globales donde importe el coste de ORS/Valhalla.

**P2 ? Rutas protegidas a?n se prerenderizan como indexables**
- `/route-planner`, `/explorar` y `/premium` tienen prerender con `robots=index,follow` y aparecen en sitemap, aunque en la SPA requieren sesi?n registrada. Decidir si deben ser landing pages de marketing p?blicas separadas de las rutas funcionales, o marcarlas noindex y retirarlas del sitemap. `sitemap.xml` contiene 82 URLs y el prerender 83 p?ginas; `/sorteo` se prerenderiza y no se incluye en sitemap (coherente con el c?digo actual, pero su promoci?n termin? el 23-08-2026).

**P2 ? Bundle inicial pesado**
- El build avisa de un chunk principal cercano a 1.85 MB minificado (~532 KB gzip), MapView ~1.08 MB (~292 KB gzip) y Fuel ~297 KB (~87 KB gzip). Tambi?n marca imports din?micos inefectivos de Firebase y `planSync`. Lazy-load de mapa/visualizaciones, revisar split de Firebase y Fuel y medir LCP/INP/CLS en m?vil real.

**P2 ? Consentimiento/SEO y rutas**
- `robots.txt` disallow no cubre todas las rutas ahora protegidas (`/route-planner`, `/ruta`, `/explorar`, `/premium`, `/ciclista`, `/sorteo`, `/route`, `/fuel`). Alinear robots, meta robots, canonical y sitemap con la decisi?n de landing p?blica versus funcionalidad con login. Evitar indexar contenido de producto que despu?s redirige inmediatamente a login.

**P2 ? Proveedores sin credenciales**
- En Cloudflare no se encontraron secretos Garmin, iGPSport ni Instagram. Sus endpoints/c?digo est?n publicados, pero esos conectores no pueden completar OAuth/publicaci?n hasta configurar credenciales, redirect URIs y pruebas por proveedor. Wahoo y Strava tienen credenciales; revisar cada proveedor en cuenta sandbox/test antes de anunciarlo como operativo.

**P2 ? Firebase Storage no inicializado**
- Las reglas de Storage pasan 2/2 en emulador, pero el proyecto no tiene bucket configurado y no se desplegaron. No hay llamadas de upload/read/delete a Storage desde el cliente actual, por tanto no bloquea el producto actual. Cuando se introduzca almacenamiento GPX/cloud, crear el bucket, regi?n, coste/lifecycle y deploy rules por separado.

**P2 ? Android sigue fuera de release web**
- Los cambios de Android no se desplegaron a Play Store ni se validaron aqu?. La hoja de ruta anterior marca lint Android abierto (permisos de notificaciones, OnBackPressedDispatcher, permisos de ubicaci?n, manifest, Gradle y warnings). Requiere `lintDebug`, JVM tests, APK/AAB y pruebas en dispositivo antes de otra release Android.

**P3 ? Lint / estabilidad**
- Oxlint da 0 errores pero 46 warnings: revisar hooks con dependencias faltantes/instables, exports que afectan Fast Refresh y warnings dentro de tests (duplicado de `monthKey`/variables sin uso). Corregir por m?dulos, sin autofix global.

**P3 ? Material de campa?a en `public/`**
- `public/social/campaign-august` contiene 22 ficheros y 48.5 MB. Ya se ha excluido del artefacto de Hosting de esta release, sin borrar originales. Mover el material hist?rico fuera de `public/` o archivarlo y comprobar si existen enlaces externos antes de eliminarlo del repositorio.

### Estado de release

- La regla ?cuenta registrada obligatoria? y el bloqueo de lecturas directas Firestore para invitados est?n activos en producci?n. Checkout/Portal y las rutas API protegidas rechazan peticiones sin token; cuentas Firebase an?nimas son rechazadas por el Worker.
- La Fase 3 de autenticaci?n de cuenta sigue abierta: Google Sign-In en el dominio final, logout, expiraci?n/renovaci?n y token handoff real requieren pruebas interactivas completas. El camino email/password y el token Worker/Firestore se han validado en QA.
- Storage, Android, revocaci?n de consentimiento, CSP enforce y los proveedores sin credenciales no deben marcarse como cerrados.


## Remediaciones adicionales con límite de coste cero - 22/11/2026

### Corregido y publicado

- **Consentimiento y analítica:** el panel de preferencias permanece accesible después de la primera visita. Aceptar/rechazar/revocar actualiza el estado de consentimiento y detiene la analítica cuando se revoca. Las pruebas web cubren este flujo.
- **Integridad de comunidad:** las reglas de Firestore bloquean la alteración unilateral de `followingCount`; el conjunto de reglas se verificó en emulador (21/21) y ya estaba publicado en la release anterior.
- **Diagnóstico Stripe:** `GET /health/stripe` exige `RECONCILE_OPS_TOKEN`. Worker publicado como `7bee1159-72a3-4ebe-9117-30aed8bd47a3`. Smoke en producción sin token: `/health/stripe` devuelve 404 genérico; no revela modo, presencia de secretos ni estado de precios.
- **Protección de facturación:** Checkout y Portal solo aceptan claves `sk_live_`. Una clave Test/ausente devuelve 503 antes de llamadas a Stripe o lecturas/escrituras de la cuenta de facturación. Se verificó por prueba automatizada; no se creó ningún cliente ni sesión de Stripe.
- **CSP:** Hosting entrega ahora `Content-Security-Policy` en modo bloqueante (no Report-Only). Zod arranca en modo `jitless`, sin `unsafe-eval`; AdSense está permitido y la excepción `unsafe-inline` queda limitada a atributos de estilo mediante `style-src-attr`. Comprobación real en `pedalmap.es`: 11 rutas, 0 errores JS, 0 peticiones fallidas y 0 violaciones CSP.
- **SEO y campaña:** las rutas de aplicación requieren login y se prerenderizan con
oindex`; el sitemap solo mantiene URLs públicas. La campaña antigua ya no forma parte de `public/` ni del despliegue.
- **Correcciones de estabilidad:** dependencias de efectos React y valor de fallback GPS estabilizados; pruebas de regresión añadidas.

### Validación y despliegue

- Frontend: 401/401 pruebas; TypeScript `tsc -b` correcto; build de producción completado (83 páginas prerenderizadas).
- Worker: 308/308 pruebas; TypeScript `tsc --noEmit` correcto.
- Reglas Firestore: 21/21; Storage Rules Emulator: 2/2 (estas últimas no se han desplegado porque no hay bucket).
- E2E de rutas y autenticación: 23/23; incluye dos rutas reales contra Valhalla en Worker local aislado de QA.
- Lint: 0 errores, 40 advertencias pendientes (principalmente Fast Refresh, dependencias de hooks y tests).
- Producción: Hosting y Worker publicados. `/health` devuelve 200; `/health/stripe` sin token devuelve 404; `/me/entitlements`, Checkout y Portal sin sesión devuelven 401.
- Android: lintDebug con 0 errores y 43 advertencias; testDebugUnitTest 14/14; bundleRelease firmado/verificado (8.187.492 bytes, SHA-256 68E0F77D1054F18CF6B9C86F7C04DCCA879561A496606051C35D4DCB61EC06B1, versionCode 1, versionName 1.0). El index.html dentro del AAB coincide por SHA-256 con dist y Capacitor. No se ha subido a Play Store.
- No se han creado recursos nuevos de pago, no se ha activado Blaze, no se han ejecutado pagos ni se han escrito documentos de usuarios en Firestore.

### Pendiente por restricciones de coste, credenciales o entorno

- **Stripe Live:** antes de desplegar esta protección, el diagnóstico público de producción indicaba `mode=test`. Por seguridad, Checkout y Portal quedan cerrados hasta sustituir el secreto Cloudflare `STRIPE_SECRET_KEY` por una clave Live válida y su `STRIPE_WEBHOOK_SECRET` correspondiente. No se ha leído ni cambiado ningún valor secreto y no se ha realizado ningún pago.
- **Rate limit verdaderamente global:** el limitador actual usa Cache API por datacenter y fallback por isolate; sigue siendo aproximado. Un Durable Object SQLite podría operar bajo cuotas gratuitas de Cloudflare Free, pero el plan real de esta cuenta no se ha verificado y en planes de pago el exceso puede facturarse. No se ha creado el recurso para no incumplir coste cero.
- **Firebase Storage:** no se crea ni despliega bucket. Firebase exige Blaze para provisionar/usar buckets; activar ese plan incumpliría el requisito de coste cero. No hay llamadas actuales del cliente a Storage.
- **Android:** JDK (Android Studio JBR), SDK y configuración de firma existentes. Se corrigieron 3 errores de Lint; lintDebug pasa con 0 errores y 43 advertencias. bundleRelease terminó correctamente y generó el AAB firmado android/app/build/outputs/bundle/release/app-release.aab (8.187.492 bytes); jarsigner -verify confirma la firma. El artefacto indica versionCode 1 y versionName 1.0. No se ha subido a Play Store: queda contrastar el versionCode y track actuales de Play y ejecutar pruebas en dispositivo/JVM.
- **Garmin, iGPSport e Instagram:** faltan credenciales de proveedor; no se pueden validar OAuth ni publicar con esas integraciones. No se han inventado credenciales.
- **Rendimiento/lint:** el mapa sigue siendo un chunk grande (aprox. 1.08 MB minificado, 292 KB gzip), aunque se carga bajo demanda. Quedan 40 advertencias lint; no se han ocultado elevando umbrales ni desactivando reglas.

**Estado:** las correcciones web y de seguridad del Worker que no requieren nuevos recursos ni secretos están en producción. No se declara cerrada toda la auditoría: los elementos pendientes anteriores necesitan recursos/credenciales/entorno que no pueden habilitarse garantizando coste cero.
