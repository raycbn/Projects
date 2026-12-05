# PedalMap — reconciliación de estado 22/11/2026

## Alcance de esta sesión

Repositorio E:\Projects\Projects\pedalmap, rama work/mandatory-auth-20261120, HEAD a57f85cba77b6d9aaee36639f6460de33fcb07ca.

Restricciones: coste incremental 0 €, no activar Firebase Blaze, no provisionar servicios potencialmente facturables, no ejecutar pagos, no modificar datos reales de usuarios en producción, no leer ni mostrar secretos, no hacer commit ni push global. El árbol de trabajo ya tenía cambios extensos antes de esta sesión; no resetear, limpiar ni mezclar esos cambios.

## Validación ejecutada

- Frontend: npm test — 70 ficheros, 401 tests correctos.
- Frontend TypeScript: npx tsc -b — correcto.
- Cloudflare Worker: npx vitest run --config vitest.config.ts --reporter=dot desde workers/api — 40 ficheros, 308 tests correctos.
- Worker TypeScript: npx tsc --noEmit desde workers/api — correcto.
- Oxlint raíz: 0 errores, 39 advertencias. Se eliminó una propiedad monthKey duplicada de un fixture en workers/api/src/m4-quota.test.ts; los tests del Worker se repitieron y siguieron pasando 308/308.
- Android JVM: :app:testDebugUnitTest — 14 tests, 0 fallos y 0 errores.
- Android lint: :app:lintDebug — 0 errores, 41 advertencias después de los ajustes descritos abajo.
- Android Release: :app:bundleRelease — BUILD SUCCESSFUL.

## Cambios locales acotados realizados

1. android/app/src/main/AndroidManifest.xml
   - Añadidas declaraciones <queries> para el paquete Instagram y las acciones/MIME types que usa el filtrado del Sharesheet y el envío a Instagram Stories.
   - Mantenido android:allowBackup="false" y añadido android:dataExtractionRules="@xml/data_extraction_rules".

2. android/app/src/main/res/xml/data_extraction_rules.xml
   - Nuevo fichero que excluye root, files, database, shared preferences y external storage de cloud backup y device transfer.
   - Confirmado que el XML parsea, se integra en el Manifest fusionado y se empaqueta en el AAB.

3. workers/api/src/m4-quota.test.ts
   - Eliminada una propiedad monthKey duplicada en un fixture de pruebas; sin cambios en código funcional.

No se han publicado estos cambios en Hosting, Worker ni Play Store.

## Artefacto Android resultante

Ruta local: android/app/build/outputs/bundle/release/app-release.aab

- Tamaño: 8.188.547 bytes.
- SHA-256: 6347C1D96DC5ACBD75E8472FAF512067B83BF97453DF9E479CEAC62076157C4D
- Firma verificada con jarsigner.
- Los hashes SHA-256 del dist/index.html, del android/app/src/main/assets/public/index.html y del base/assets/public/index.html dentro del AAB coinciden.
- Application ID: com.pedalmap.app.
- versionCode=1, versionName=1.0, minSdk=24, targetSdk=36.
- Lint Android: 0 errores, 41 advertencias pendientes.

Este AAB no se ha subido a Google Play. No había un dispositivo Android conectado a ADB durante las comprobaciones; no se ha hecho smoke test en un móvil físico.

## Bloqueo confirmado: Android App Links

La configuración del Manifest declara App Links HTTPS para pedalmap.es y www.pedalmap.es, en paths /route/ y /ruta/, con autoVerify=true.

La comprobación HTTP directa de producción del 22/11/2026 confirma:
- https://pedalmap.es/.well-known/assetlinks.json — HTTP 200, cuerpo [].
- https://www.pedalmap.es/.well-known/assetlinks.json — HTTP 200, cuerpo [].

El estado local public/.well-known/assetlinks.json también es [].

Por tanto, los App Links no pueden verificarse todavía. No introducir a ciegas la huella del certificado local de subida: si Google Play App Signing está activo, el certificado usado para firmar la aplicación distribuida puede ser distinto. Antes de corregir assetlinks.json hay que obtener de Play Console el SHA-256 del certificado de firma de la aplicación y comprobar el estado/track actual y el versionCode ya utilizado. No inventar fingerprints ni aumentar versionCode sin consultar el historial de Play.

Siguiente secuencia:
1. Confirmar en Play Console si App Signing está activo, copiar el SHA-256 de App signing key certificate (no el Upload key certificate) y verificar el último versionCode/track.
2. Construir la declaración de Digital Asset Links con package com.pedalmap.app y el fingerprint verificado.
3. Desplegar únicamente el fichero assetlinks.json en Firebase Hosting, coste 0; comprobar ambos hosts por HTTP y verificar Android App Links.
4. Conectar un dispositivo de prueba y validar apertura de /route/{id} y /ruta/{id} desde fuera de la app.
5. Solo después decidir la publicación del AAB, incrementando versionCode si el historial de Play lo requiere.

## Smoke de producción (solo lectura) 22/11/2026

- Hosting /, /login, /register: HTTP 200; cabecera CSP presente.
- Hosting /.well-known/assetlinks.json: HTTP 200, pero cuerpo sin declaraciones ([]).
- Worker /health: HTTP 200.
- Worker /health/stripe sin token: HTTP 404 genérico.
- Worker /me/entitlements, POST /me/sync-plan, POST /stripe/checkout y POST /stripe/portal sin autenticación: HTTP 401.
- No se crearon sesiones Checkout/Portal, ni se ejecutaron pagos o reembolsos.
- No se realizaron escrituras en Auth/Firestore/Storage de producción.

## Otros pendientes históricos sujetos a coste/credenciales

Según los checkpoints anteriores del proyecto, quedan pendientes y no se deben marcar como resueltos sin volver a verificarlos:
- Stripe Live: la protección hace fail-closed si la clave no es sk_live_; los checkpoints anteriores indicaban configuración Stripe en Test. No exponer ni leer secretos.
- Firebase Storage: bucket no inicializado y rules no desplegadas; no activar Blaze bajo la condición de coste 0.
- Rate limiting global estricto: no introducir Durable Objects/KV ni recursos cuyo precio/plan/cuotas no se haya verificado.
- Garmin, iGPSport e Instagram: completar OAuth/publicación cuando existan credenciales válidas y se puedan probar sin coste.
- Fase 3 de autenticación: Google Sign-In en dominio final, logout, expiración/renovación y token handoff real.
- Lint: 39 advertencias Oxlint y 41 advertencias Android; no ocultarlas elevando umbrales ni aplicar autofix global.

## Estado de publicación y repositorio

No hubo despliegues, commits ni push durante esta sesión. El árbol de trabajo conserva sus cambios previos, además de los tres cambios locales acotados documentados arriba. No descartar ni sobrescribir esos cambios al continuar.
## Actual production release and final verification — 22/11/2026

### Billing and cost guardrail
- Cloud Billing API returned billingEnabled=false and no billing account for project pedalmap-79b3a (Spark).
- No Blaze activation, paid resource creation, new bucket, Durable Object, KV namespace, or other paid service provisioning was performed.
- No payment sessions, charges, refunds, or production user-data writes were performed.

### Tests completed
- Frontend: 70 files, 401 tests passed.
- Frontend TypeScript build: passed.
- Worker: 40 files, 308 tests passed.
- Worker TypeScript: passed.
- Playwright E2E: 23 of 23 passed after starting a local isolated QA Worker on 127.0.0.1:18787 with demo project pedalmap-e2e-qa. Madrid–Colmenar Viejo and Madrid–Chamartín returned HTTP 200 from public Valhalla. QA Worker process was stopped after tests.
- Firestore Rules Emulator: 21 of 21 passed.
- Storage Rules Emulator: 2 of 2 passed.
- Android JVM: 14 of 14 passed.
- Oxlint: 0 errors, 39 warnings.
- Android lint: 0 errors, 41 warnings.

### Production web build
The documented build:prod script requires WSL Bash, which is not installed on the Windows host. Equivalent production stages were executed directly in PowerShell using the existing public Firebase web configuration and explicit production API URL:
- Blog validation: 36 posts valid.
- Sitemap sync: 79 URLs.
- Vite build: successful.
- Prerender: 83 pages.
- dist output: 184 files, 7,065,966 bytes.
- Client bundle scan: Firebase web config present; ORS and Stripe secrets absent; personal inboxes absent.
- Chunk-size advisory remains for a JavaScript chunk larger than 500 kB.

### Firebase Hosting deployed
Command executed: firebase deploy --only hosting --project pedalmap-79b3a
- Deployment completed successfully, exit code 0.
- 184 files found; 116 new files uploaded; version finalized and released.
- Public Hosting URL: https://pedalmap-79b3a.web.app
- Post-deploy HTTP checks: pedalmap.es root, login and register return 200; www.pedalmap.es root returns 200. CSP present. New hashed bundle served and no localhost:8787 reference found in the tested HTML.
- Only Hosting was deployed by this command; Firestore rules, Storage rules, indexes and Worker were not included.

### Firestore Security Rules deployed
Command executed: firebase deploy --only firestore:rules --project pedalmap-79b3a
- Deployment completed successfully.
- Previous active ruleset ac9c62aa-ea0d-47f0-88dd-8d3a9b9ada0b was backed up to docs/firestore-rules-production-before-2026-11-22.rules before deployment.
- Active Firestore ruleset verified after deployment: 7bd2a26d-2757-4a49-82ef-cf00b6513d3b.
- Rules compiler reported no errors; four advisory warnings remain for unused functions and request variable naming.

### Cloudflare Worker
- No new deployment was made. The deployed production Worker version already contained the latest functional code from this working tree.
- Latest existing production deployment observed: 22/11/2026 08:23:37 UTC, version ID 7bee1159-72a3-4ebe-9117-30aed8bd47a3.
- Existing production smoke before release: /health returned 200; unauthenticated protected endpoints returned 401 or 404 as expected.
- No Worker secrets were read or changed.

### Firebase Storage
- Storage Rules Emulator passed 2 of 2 tests.
- The configured bucket pedalmap-79b3a.firebasestorage.app returned HTTP 404 when checked against the storage API.
- The bucket does not exist. No bucket was created and Storage rules were not deployed. Keep this pending until a supported storage/billing plan is explicitly selected; do not activate Blaze under the zero-cost constraint.

### Android AAB rebuilt from the released web bundle
- Capacitor sync completed successfully after the production dist build.
- Gradle tasks testDebugUnitTest, lintDebug and bundleRelease completed with BUILD SUCCESSFUL.
- AAB path: android/app/build/outputs/bundle/release/app-release.aab
- Size: 8,190,820 bytes.
- SHA-256: DE8CCF2CE212235E890BCEDF06A204BB1988EC8BCCA9A38007D18A0DBE7A425F
- jarsigner verification passed.
- SHA-256 of dist/index.html, Capacitor public index and the HTML embedded in the AAB matched.
- data_extraction_rules.xml and merged Android manifest are included.
- Package com.pedalmap.app, versionCode 1, versionName 1.0.
- AAB was not uploaded to Google Play. Play Console App signing key SHA-256, current release track and latest used versionCode have not been verified. ADB had no connected Android test device.

### App Links blocker still open
- https://pedalmap.es/.well-known/assetlinks.json returns HTTP 200 with body [].
- https://www.pedalmap.es/.well-known/assetlinks.json returns HTTP 200 with body [].
- Do not publish a fingerprint from the local upload certificate as a substitute for the Play App Signing certificate.
- Obtain the SHA-256 under Play Console App signing key certificate and the current track/versionCode; then update assetlinks.json and validate route links on a physical Android device.

### Other outstanding items
- Stripe Live readiness was not verified: the protected operational endpoint requires the existing operations token. Secret values were not read. No checkout or payment operation was executed.
- Garmin, iGPSport and Instagram integration credentials are not configured in the production Worker secret inventory.
- Global strict rate limiting using potentially billable Durable Objects or KV was not provisioned.
- Android lint and Oxlint advisory warnings remain.

### Git and release hygiene
- No commit or push was made.
- The working tree already contained many pre-existing modifications; these were retained. Capacitor sync also generated/updated Android integration files.
- Do not reset, clean, or stage the full repository without reviewing the existing in-progress changes.
### Final Firestore deployment readback
The active Firestore ruleset was fetched from Firebase Rules API after deployment and compared with the local UTF-8 source after normalizing line endings. The contents match exactly. Both normalized SHA-256 values are 536F8BE47B84D3EE6F8B618CF016B48B64031FAFC1E290DAF63EB78F3DC96DA0.