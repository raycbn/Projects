# Reconciliación de versiones — 20/11/2026

## Base de trabajo fijada

Se trabaja sobre los dos árboles locales existentes, sin sobrescribir sus cambios:

- PedalMap: repositorio raíz `C:\\Users\\rayvf\\Documents\\Projects`, subproyecto `pedalmap/`, rama local `work/mandatory-auth-20261120`, base Git `a57f85cba77b6d9aaee36639f6460de33fcb07ca`. Al fijar la rama había 70 ficheros modificados y 28 nuevos sin seguimiento; 0 commits de diferencia con `origin/master`.
- Fuel: `C:\\Users\\rayvf\\Documents\\PedalMapFuel`, rama local `work/mandatory-auth-20261120`, base Git `802f5fe09c2a8ccf559e95cc1f49783c426c4ae8`. Al fijar la rama había 27 ficheros modificados y 11 nuevos; `origin/main` estaba 6 commits por delante y el HEAD local 1 commit por delante.
- Hotfix de PedalMap: `C:\\Users\\rayvf\\Documents\\pedalmap-hotfix-worktree`, detached HEAD `a57f85c`, con dos cambios locales en sitemap y script de build. Se mantiene intacto.
- Snapshot de recuperación: `C:\\Users\\rayvf\\Documents\\_pedalmap_auth_release_20261024c\\pedalmap`. Es una copia sin metadatos Git (`.git` ausente); queda preservada como referencia, no como árbol de trabajo.

## Evidencia de PedalMap del 24/10

El bundle `dist/assets/index-D3UnRwq-.js` del snapshot y del hotfix tiene SHA-256:

`10525376502fe2cb258bd84484c1c193abb99b2e9630c728146816260b2a6a24`

La descarga en vivo de `https://pedalmap.es/assets/index-D3UnRwq-.js` respondió HTTP 200 y tuvo el mismo tamaño (1.838.700 bytes) y SHA-256. También coinciden en nombre los bundles CSS, Fuel, MapView y los chunks inspeccionados. `src/app/AuthContext.tsx` y `vite.config.ts` del snapshot y hotfix son idénticos byte a byte. El `AuthContext.tsx` de la copia principal es distinto: contiene trabajo posterior.

No hay SHA Git recuperable para el snapshot: no contiene `.git`. Se identifica de forma reproducible por su artefacto publicado, no por commit.

## Evidencia de Fuel

- Referencia del 24/10: commit `13dcc248156ddce6dc4d577702635b7fd21ad85f`, rama `fix/google-login-20261024`, habilita Google Sign-In con Firebase compartido.
- `origin/main` posterior llega a `d5f7d028a423c085467a749e158cf8d2de98bcf5` (26/10), con cambios posteriores de configuración Firebase, Netlify y refresco de entitlements.
- El árbol local de Fuel tiene integración compartida aún no consolidada (incluye `src/fuel-app.tsx`, `src/fuel-route-context.tsx`, `src/lib/billing.ts`, `src/lib/shared-account.ts`). Son ficheros nuevos sin seguimiento en la referencia local.
- La procedencia exacta del bundle actualmente servido por Netlify no queda acreditada por SHA Git. No se afirma que coincida con `13dcc248` ni con el HEAD local.

## Selección y riesgos

La base de trabajo para esta tarea es el par local PedalMap + Fuel, fijado en las ramas anteriores, porque contiene la integración que la copia recuperada de producción no incluye. Todos los cambios preexistentes quedan preservados; no se copian encima archivos del snapshot ni se eliminan modificaciones.

Riesgo de reproducibilidad pendiente: `pedalmap/vite.config.ts` resuelve `@fuel` hacia el directorio hermano `../../PedalMapFuel/src`. Esos fuentes no están versionados dentro del repositorio PedalMap y parte de la integración local de Fuel aún no está en un commit de `SportFuel`. Un clon limpio de PedalMap no tiene garantizada la compilación integrada hasta que Fuel se convierta en una dependencia versionada (submódulo/subtree/paquete) o se defina un mecanismo de checkout con SHA fijado.

## Despliegue y límites

La evidencia de DNS/HTTP identifica Firebase Hosting para `pedalmap.es`, Cloudflare Workers para la API `pedalmap-api`, y Netlify para `fuel.pedalmap.es`. Wrangler despliega la API, no el frontend PedalMap. En esta ejecución se actualizó el Worker de Cloudflare y se creó un canal temporal de Firebase Hosting; no se cambió DNS, el canal Firebase `live`, el hosting de producción PedalMap, Cloudflare Pages, IDs Stripe ni secretos. Fuel Netlify permanece sin desplegar.

## Decisión de alcance

Se inicia la modificación de autenticación sobre las ramas locales fijadas, preservando los cambios anteriores. Las ramas sólo existen localmente; no se publican.

## Cierre de validación — 20/11/2026

### Fase 1: trazabilidad y reproducibilidad

- PedalMap en producción responde HTTP 200. El bundle principal publicado `index-D3UnRwq-.js` (1.838.700 bytes) tiene SHA-256 `10525376502fe2cb258bd84484c1c193abb99b2e9630c728146816260b2a6a24`; coincide exactamente con el bundle del snapshot de release y con el de `pedalmap-hotfix-worktree`. El snapshot no conserva metadatos Git, por lo que la coincidencia identifica el artefacto, no una procedencia Git criptográficamente verificable.
- Fuel en producción responde HTTP 200. Su bundle `index-ngI2kTYb.js` (496.916 bytes) tiene SHA-256 `727a63328af81f570706392733c6bb95ee1afd25f2670eed079d52c588f69600`. No coincide con el build local final de Fuel. Las cadenas de la nueva pantalla de cuenta compartida están en local y ausentes del bundle publicado: la fase de autenticación compartida todavía no está activa en Fuel público.
- El Worker público `pedalmap-api` se actualizó el 20/11/2026. La versión activa es `08a1aa64-8cb4-40dc-850c-8d5ace825aa0`, desplegada al 100 % del tráfico a las 13:00:23 UTC. La versión anterior `16084a71-5b47-4c0b-865c-c7928652916b` devolvía 500 en checkout y portal sin credenciales.
- La nueva versión se subió primero como URL de versión de Cloudflare y se probó antes de promoverla. En la URL de prueba, `/health` y `/health/stripe` respondieron 200; `/auth/custom-token`, `/me/entitlements`, `/stripe/checkout` y `/stripe/portal` respondieron 401 `auth_required` sin credenciales. Tras promoverla, se repitieron las seis pruebas en `https://pedalmap-api.broken-dietician.workers.dev` y las respuestas fueron iguales. Stripe readiness sigue informando modo Live, secretos, cuatro precios válidos y webhook válido.
- La causa era que el handler Stripe publicado propagaba la excepción de token ausente al catch global, que devolvía 500. La implementación actual incorpora `requireBillingIdentity`, que captura credenciales ausentes/inválidas y devuelve 401 antes de ejecutar operaciones Stripe. No se generó ningún cliente, sesión Checkout ni portal durante las comprobaciones.
- PedalMap se publicó solo en el canal temporal Firebase `pedalmap-phase2-20261120`: `https://pedalmap-79b3a--pedalmap-phase2-20261120-39rsdq5j.web.app`, expiración 27/11/2026 14:10:52 (hora mostrada por Firebase CLI). El canal recibió 154 archivos. Las rutas `/`, `/fuel`, `/login`, `/auth/bridge` y `/premium` responden 200. El bundle principal y el chunk Fuel responden 200; el host contiene URL del Worker y Firebase, y el chunk Fuel contiene los textos de cuenta compartida, cambio de cuenta y autorización.
- El preview se desplegó con `--no-authorized-domains`; el Worker sigue permitiendo orígenes de producción `pedalmap.es` y `fuel.pedalmap.es`, no el host temporal. Por tanto, el preview acredita build, assets y rutas estáticas, no una prueba completa de login ni de llamadas autenticadas desde ese origen. El hosting de producción `pedalmap.es` y `pedalmap-79b3a.web.app` no se ha modificado.
- Fuel en producción sigue sirviendo el bundle anterior; las nuevas pantallas de cuenta compartida aún no están activas en `fuel.pedalmap.es`.
- La rama local de PedalMap conserva HEAD `a57f85cba77b6d9aaee36639f6460de33fcb07ca`, igual que `origin/master`, aunque el árbol de trabajo tiene un número elevado de cambios previos y nuevos.
- Fuel se reconcilió en la rama `work/mandatory-auth-20261120`: se integraron los seis commits de `origin/main` hasta `d5f7d02` y se conservó el commit local `802f5fe`. El merge commit es `9806e5d` y la implementación quedó en `30b8f0f` (`feat: shared PedalMap identity and Premium in Fuel`), publicado en `origin/cursor/sportfuel-mvp-4dfc`; la rama está 2 commits por delante y 0 por detrás de `origin/main`. Los cambios de trabajo se guardaron temporalmente en un stash de seguridad y se reaplicaron; hubo conflictos en cinco archivos de autenticación/configuración y se resolvieron combinando Firebase compartido, Google/email login, verificación de UID y CORS/configuración Netlify. El stash sigue conservado por seguridad. En esta continuación no se ha hecho ningún push adicional.
- Sigue abierto un problema estructural: Vite de PedalMap importa Fuel desde el repositorio hermano `../../PedalMapFuel/src`. Esa integración no está fijada como dependencia versionada, por lo que un clon limpio no reproduce de forma autónoma el build combinado.

### Fase 2: cuenta compartida y Premium

La implementación local mantiene productos separados con una identidad Firebase compartida:

- Fuel standalone permite email/contraseña y Google con la cuenta PedalMap; las cuentas locales heredadas no autentican ni autorizan acciones.
- Las rutas privadas de Fuel exigen sesión Firebase no anónima. Las páginas públicas de marketing, contenido y legales siguen siendo accesibles.
- PedalMap emite un custom token de un solo uso mediante el Worker; Fuel lo consume desde el fragmento URL y lo elimina del historial del navegador. El modo embebido recibe auth y contexto de ruta desde PedalMap.
- Fuel consulta entitlements del usuario al Worker y verifica que el UID de respuesta coincide con el Firebase UID autenticado. Una consulta no disponible queda sin verificar; no concede Premium.
- El checkout y el portal de facturación usan los endpoints Stripe de PedalMap. El diseño impide crear una suscripción Fuel paralela cuando ya hay suscripción asociada al usuario.
- Endurecimiento añadido en esta ejecución: si falla el handoff se cierra la sesión Fuel previa; el fragmento con token se limpia aunque Firebase no esté configurado; una URL Worker ausente hace fallar la consulta de entitlements en vez de simular Free; se retiraron logs que imprimían datos del contexto de ruta; y el modo embebido no clasifica usuarios anónimos como cuenta compartida.

### Validación local

- PedalMap frontend: 392 tests pasaron en 67 archivos tras añadir tres tests para la clasificación de usuarios registrados/anónimos (exit code 0). TypeScript correcto.
- Fuel tras reconciliar `origin/main`: 170 tests pasaron en 20 archivos (incluidos Google sign-in, sesión compartida, cambio de UID, handoff y guards), exit code 0. `npm run build` completó TypeScript y Vite; generó `index-DdSFF5-O.js` (~574 KB) y `404.html`. `git diff --check` no informa errores.
- Seguimiento CI de Fuel (21/11): el workflow #17 para `30b8f0f` falló en `npm ci` por el peer de React de `react-helmet-async@2.0.5`. La corrección se confirmó en el commit `a6083347e7b61a298c627050ed8d6cda8ea7380c` (solo `package.json` y `package-lock.json`) y se publicó en `origin/cursor/sportfuel-mvp-4dfc`. Instalación limpia local y GitHub Actions #18: `npm ci`, `npm test` (170/170) y `npm run build` correctos. `npm audit fix` aplicó solo actualizaciones compatibles y redujo las vulnerabilidades totales de 12 a 9; siguen 2 críticas en herramientas de test y 6 en dependencias de producción (4 altas, 2 moderadas). No se aplicó `--force`.
- La configuración pública del proyecto Firebase compartido queda fijada para builds de producción. `VITE_PEDALMAP_API_URL` se fija en `netlify.toml` y en GitHub Actions. Tras el merge de `origin/main`, un build de producción simulado con esa variable confirmó que tanto `pedalmap-79b3a.firebaseapp.com` como la URL del Worker quedan embebidos en el bundle (`index-C_UACHZ-.js`, ~576,23 KB). El directorio `dist` previo se respaldó y restauró al terminar.
- Cloudflare Worker: 297 tests pasaron en 37 archivos. TypeScript correcto.
- PedalMap build completo para Firebase preview: validación de 36 artículos, sitemap de 82 URL, TypeScript, Vite y prerender de 83 páginas, exit code 0. El bundle incluye Firebase Web config y Worker URL; el análisis recursivo de los artefactos no encontró `ORS_API_KEY` ni `STRIPE_SECRET_KEY`. Los builds se ejecutaron con el directorio y sitemap previos respaldados y restaurados después de cada intento.
- El bundle principal del build local final de PedalMap (`index-BM8yLodd.js`, 1.840.958 bytes; SHA-256 `4f8a412d2e6807bf4ceb18cb25f79bda1294aa4d49f3bbca9151e5078a42a254`) difiere del publicado en producción.
- Las builds de Fuel y PedalMap advierten de chunks superiores a 500 KB. En PedalMap destacan MapView (~1,08 MB) y el bundle principal (~1,84 MB); en Fuel, el JS principal (~574 KB).
- Ejecutar Vitest usando los alias de carpeta de Windows bajo `C:\Users\rayvf\Documents\...` provoca errores al resolver `src/test/setup.ts`. Ejecutando desde las rutas físicas `E:\Projects\...` se ejecutan las suites correctamente.

### Alcance de despliegue y pruebas no ejecutadas

- Sí se hizo un merge de `origin/main` en `work/mandatory-auth-20261120` (commit `9806e5d`), se publicó la implementación de identidad compartida/Premium como `30b8f0f` y, después, la corrección de CI como `a608334`. Este último commit incluye exclusivamente `package.json` y `package-lock.json`, y `origin/cursor/sportfuel-mvp-4dfc` apunta al SHA `a6083347e7b61a298c627050ed8d6cda8ea7380c`. Permanecen sin commit las modificaciones locales de `PROJECT_AUDIT.md`, `ROADMAP.md` y `src/features/nutrition-engine/calculators/build-plan.ts`. El stash de seguridad permanece.
- Sí se desplegó el Worker Cloudflare `08a1aa64-8cb4-40dc-850c-8d5ace825aa0` al 100 % en producción y se verificaron sus endpoints sin credenciales.
- Sí se desplegó PedalMap al canal Firebase temporal `pedalmap-phase2-20261120` (expira 27/11/2026). No se actualizó `pedalmap.es` ni el canal `live`.
- GitHub Actions #18 terminó `success`: `npm ci`, 170 tests y build correctos. Netlify publicó 9 archivos al alias de preview `https://fuel-shared-auth-preview-20261120--tranquil-basbousa-7fec55.netlify.app` (deploy ID `6b01fecc4796e408f5827969`; log: `https://app.netlify.com/projects/tranquil-basbousa-7fec55/deploys/6b01fecc4796e408f5827969`). El GET de `/`, el permalink inmutable del deploy y la descarga directa del JS responden 401 con la página de login de Netlify Edge Access; la protección está delante del contenido y no es un error del bundle. La configuración de visibilidad/protección de preview se gestiona desde la UI de Netlify, no desde `netlify.toml`. El deploy está live, pero no se pudo inspeccionar anónimamente el HTML/chunk ni realizar smoke test funcional. `fuel.pedalmap.es` sigue respondiendo 200 y sirve el bundle anterior `index-ngI2kTYb.js` (~495 KB), sin los textos de login compartido. No se modificó el deploy de producción.
- El Worker `pedalmap-api` tiene `ALLOWED_ORIGINS` configurado para dominios de producción y localhost; no incluye el hostname Netlify del preview. Para E2E desde ese host hace falta una ruta de Worker de pruebas con allowlist limitada al preview o una configuración de staging controlada. No se debe ampliar CORS de producción ni subir el árbol Worker local completo sin aislarlo: `workers/api/src` tiene cambios locales no relacionados y no comprometidos.
- No se modificaron secretos Cloudflare/Firebase/Stripe, ni reglas de Firestore; no hubo escrituras de negocio en Firestore ni transacciones/sesiones reales de Stripe.
- No se han probado login Google/email, cambio de cuenta, custom-token handoff y Premium end-to-end con cuentas reales Free/Premium. Tampoco se ha ejecutado un ciclo Stripe Checkout/portal/webhook con cuentas de prueba controladas.

### Pendiente antes de release completo

1. El acceso al preview de Netlify ya está resuelto: el alias `fuel-shared-auth-preview-20261120` responde 200 y sirve el bundle de la rama de validación. Falta probar login real Google/email y los flujos de usuario Free/Premium; no desactivar controles ni usar Stripe Live.
2. Confirmar el commit del repositorio contenedor que incorpora `.gitmodules`, el gitlink `pedalmap/fuel` y el alias Vite local; después validar un clon nuevo con `git clone --recurse-submodules`. La fijación local ya existe, pero aún no está publicada en el repositorio contenedor.
3. Preparar staging end-to-end con origen autorizado tanto en Firebase Auth como en CORS del Worker. El preview Firebase actual se desplegó con `--no-authorized-domains`; su origen no está en `ALLOWED_ORIGINS` del Worker, por lo que solo se verificaron rutas y assets estáticos, no autenticación desde ese dominio.
4. Probar con cuentas de test Free y Premium: login email/Google, logout/cambio de UID, token handoff, entitlements, checkout, portal y webhook Stripe. No usar Live Checkout para estas pruebas.
5. Antes de producción, revisar el diff de los 50 archivos incluidos en `30b8f0f` y separar la integración de identidad/Premium de los cambios de producto y presentación. En el árbol local quedan tres archivos modificados sin commit (`PROJECT_AUDIT.md`, `ROADMAP.md` y `src/features/nutrition-engine/calculators/build-plan.ts`); no desplegarlos sin revisión.
6. Coordinar release final de PedalMap Firebase Hosting + Fuel Netlify y validar los hashes de los bundles servidos en los dominios de producción.

**Criterio de salida:** La incidencia de autenticación Stripe del Worker está corregida y comprobada en producción. La Fase 2 está implementada; CI (170 tests + build) pasa y Fuel tiene un deploy Netlify de preview publicado. La integración completa aún no se considera liberada porque falta la prueba end-to-end autenticada con cuentas controladas. La dependencia Fuel ya está fijada localmente por SHA mediante submódulo y ha pasado build/tests, pero el cambio del repositorio contenedor sigue sin commit/push; la reproducción desde un clon limpio se verificará tras publicarlo.

## Continuación técnica — 21/11/2026

### Dependencia PedalMap–Fuel

- Se incorporó `raycbn/SportFuel` como submódulo `pedalmap/fuel`, con branch de seguimiento `cursor/sportfuel-mvp-4dfc` y gitlink fijado exactamente al SHA `f5642751ad015b43dcaae2f47140afcef7cb8a68`. El `.gitmodules` y el gitlink están staged en el repositorio contenedor; todavía no se ha hecho commit ni push de ese repositorio.
- Se actualizó el alias Vite `@fuel` para resolver `./fuel/src`; el transform que adapta los imports `@/` solo actúa sobre ficheros del submódulo. Se actualizó el comentario de integración en `src/App.tsx`.
- El host declara ahora `firebase: ^12.19.0` (compatible con el mínimo `^12.18.0` de Fuel) y `react-helmet-async: ^3.1.0`. React y React Router se deduplican desde el host para que la integración embebida use una sola instancia de React y el router del host.
- La suite Vitest de PedalMap excluye `fuel/**`; Fuel mantiene su suite independiente, ejecutada en su propio workflow. Esto evita mezclar los runners y versiones de test de ambos proyectos.

### Validación local

- PedalMap: `npm test` — **67 archivos, 392/392 tests**, exit code 0. Incluye 5 tests de Fuel embebido, contexto de ruta y autenticación compartida.
- Build completo `npm run build` — validación de 36 artículos, sitemap de 82 URLs, TypeScript correcto, Vite transformó 932 módulos y prerenderizó 83 páginas. El chunk de Fuel resultante es `fuel-app` (~191 KB minificado); el bundle principal es ~1,848 KB y MapView ~1,081 KB. Build correcto, pero siguen los avisos de chunks mayores de 500 KB y de imports dinámicos inefectivos para Firebase/planSync.
- Oxlint focalizado en `vite.config.ts` y `src/App.tsx`: 0 errores y 0 advertencias. `git diff --check` y `npm ci --dry-run` correctos.
- La validación se hizo restaurando después los artefactos originales. Los 154 archivos de `dist` coinciden por SHA-256 con la copia previa y el hash de `public/sitemap.xml` quedó restaurado. No se publicó Hosting ni se tocó la web de producción.
- Fuel: GitHub Actions **#20**, commit `f564275`, terminó en `success`; el workflow ejecuta `npm ci`, los 170 tests de Fuel y build. El preview Netlify responde 200 en las rutas públicas y sirve el bundle con el Worker aislado de validación, no con el Worker de producción.

### Estado de autenticación y despliegue

- El preview Netlify está accesible y su bundle contiene la UI de cuenta compartida. El Worker de preview permite CORS desde ese origen, `/health` responde 200 y `GET /me/entitlements` sin token responde 401. `/health/stripe` responde 503 en ese Worker porque sus credenciales Stripe están deliberadamente deshabilitadas; la readiness Live del Worker de producción sigue respondiendo 200 y no se ha alterado.
- Esto todavía no es un E2E autenticado. Faltan cuentas controladas Free/Premium para probar login Google/email, logout/cambio de UID, token handoff, lectura real de entitlements y el flujo Stripe de prueba.
- `fuel.pedalmap.es` sigue sirviendo el bundle anterior. PedalMap Hosting de producción sigue sin cambios. No se han realizado pagos ni escrituras de negocio en Firestore.
- Próximo paso seguro: preparar cuentas y dominio de staging autorizado para Firebase Auth/Worker y completar las pruebas autenticadas. No promover el Worker de preview ni desplegar Fuel/PedalMap a producción como parte de esta validación.

### Estado Git tras esta continuación

- Staged: `.gitmodules` y gitlink `pedalmap/fuel`.
- Modificados localmente: `pedalmap/package.json`, `pedalmap/package-lock.json`, `pedalmap/vite.config.ts` y `pedalmap/src/App.tsx`.
- Se han preservado el resto de los cambios locales ya existentes. Sin commit ni push del repositorio contenedor.

## Continuación técnica — cuenta registrada obligatoria — 21/11/2026

### Criterio funcional

Se toma como regla de producto que **cualquier función de PedalMap requiere una cuenta creada y una identidad Firebase no anónima**. Se mantienen públicas la portada informativa, blog y artículos/SEO estáticos, legales y páginas necesarias para iniciar sesión o registrarse. Los CTA desde páginas públicas conducen a rutas de producto que vuelven a comprobar la sesión.

- `RequireAuth` protege ahora todas las rutas de producto: `route-planner`, `ruta`, `my-routes`, `gpx-import`, actividades y conexión GPS, navegación, explorar, Premium, perfil, perfiles de ciclistas, sorteo, enlaces compartidos y Fuel embebido. Las rutas de acceso/registro y contenido permanecen públicas.
- Se retiraron `AuthService.signInGuest` y `AuthContext.signInGuest`; no existe flujo cliente que cree una sesión anónima por defecto. El enlace de una sesión anónima heredada a una cuenta registrada sigue disponible como conversión, pero no da acceso a funciones antes de finalizarla.
- `routingAuthHeaders` ahora falla de forma cerrada cuando Firebase está configurado y no hay un usuario registrado o el usuario actual es anónimo. Ya no llama a `signInAnonymously`; devuelve el error controlado `registration_required`.
- El Worker conserva la segunda barrera: token ausente/inválido devuelve 401 `auth_required`; identidad anónima válida devuelve 403 `registration_required`. Las operaciones de producto protegidas siguen requiriendo identidad registrada.
- El harness E2E `pm_dev_auth` solo funciona en Vite DEV/local; es una cuenta sintética de pruebas, no registra usuario ni llama a Firebase. En producción `import.meta.env.DEV` es falso. No utilizar este fixture para simular una prueba de alta o login real.

### Pruebas realizadas

- Frontend Vitest: **393/393 tests, 67 archivos**, exit code 0. Incluye tests para impedir la creación implícita de invitados, rechazar sesiones anónimas en routing y comprobar la identidad registrada.
- Worker Vitest: **300/300 tests, 37 archivos**, exit code 0; `npm run typecheck` correcto. Incluye pruebas de registro obligatorio y del aislamiento del bypass de routing.
- E2E negativo: **17/17 tests**. Cada ruta funcional cubierta redirige a `/login?return=...` sin sesión; login, registro y blog siguen accesibles.
- E2E completo: **23/23 tests**. Dos rutas reales Valhalla (Madrid–Colmenar Viejo y Madrid–Chamartín) reciben HTTP 200 y pasan la validación de métricas/mapa/recomendación; también pasan la matriz de cuenta obligatoria y los smoke UI. Preflight de QA **11/11**.
- El Worker local QA usa puerto `18787`, proyecto sintético `pedalmap-e2e-qa`, flag `E2E_LOCAL_TEST_MODE=true`, `POST /valhalla/bike-route` y origen exacto `http://127.0.0.1:5174`. Se eligió ese puerto porque 8787 estaba ocupado por un Uvicorn ajeno; no se detuvo ni modificó ese proceso. El runner inició y detuvo su propio Worker, y comprobó que 18787 quedó libre.
- Las peticiones auxiliares de meteo/agua emitidas sin token real durante el E2E devolvieron 401. Es el fail-closed esperado y no invalida el test de routing real; no se usan datos de negocio ni Firestore.
- Oxlint focalizado: cero errores y una advertencia de Fast Refresh `react/only-export-components` ya existente en `AuthContext`. `git diff --check` debe repetirse antes de cualquier commit.

### Pendiente real para cerrar Fase 3

- El proyecto Firebase `pedalmap-qa` ya esta creado, con app web, Auth email/password y Google habilitados, Firestore Standard en `europe-west3`, reglas e indices del repositorio. Sigue pendiente crear/usar cuentas Free/Premium de prueba y validar registro email, Google Sign-In, escritura/lectura de perfil, logout/token expirado, custom-token handoff y `/me/sync-plan`/`/me/entitlements` autenticados.
- No se ha añadido Auth Emulator: el Worker valida tokens Firebase mediante claves públicas oficiales; aceptar tokens de un emulador requeriría una ruta de validación local estrechamente aislada. No se debe introducir un bypass de token genérico ni reutilizar Firebase/Firestore/Stripe de producción.
- Aunque el proyecto Firebase QA ya esta provisionado, Fase 3 permanece abierta hasta ejecutar los E2E autenticados y configurar credenciales administrativas separadas para el Worker. No se debe liberar esta politica en Hosting de produccion. No se han hecho commit, push ni despliegues de produccion, ni escrituras en Firestore de produccion u operaciones Stripe.

## Aprovisionamiento Firebase QA aislado - 21/11/2026

- Proyecto creado con autorizacion expresa: `pedalmap-qa` (independiente de `pedalmap-79b3a`). App web `PedalMap QA Web`, App ID `1:879557903803:web:42708230fc0e2fb876709e`.
- Firebase Authentication: proveedores email/password y Google habilitados; autenticacion anonima deshabilitada en la configuracion QA. Redirect URIs de Google registradas para los dominios Firebase QA. El flujo OAuth interactivo sigue sin probarse con un usuario real.
- Cloud Firestore `(default)`: Standard, Free Tier, region `europe-west3`, delete protection activada. Reglas `firebase/firestore.rules` compiladas y publicadas; indices `firebase/firestore.indexes.json` publicados (12 definiciones). No se copiaron datos de produccion.
- Configuracion local ignorada por Git: `.env.qa.local`. Configuracion de despliegue de Auth: `firebase.qa.json`. No incluir valores de SDK o credenciales en documentos compartidos.
- Worker local aislado: `workers/api/qa/wrangler.toml`, `FIREBASE_PROJECT_ID=pedalmap-qa`, CORS limitado a localhost, sin precios ni secretos de Stripe de produccion. Escucha en `http://127.0.0.1:18788`; `/health` = 200, `/me/entitlements` sin token = 401 `auth_required`, preflight localhost = 204.
- Frontend local QA iniciado con Vite modo `qa` en `http://localhost:5173`, usando `.env.qa.local` y el Worker aislado. Los dos procesos son locales; no hay despliegue Cloudflare ni Hosting.
- Pendiente: registro/login real desde el formulario, perfil y public profile en Firestore, logout/renovacion/handoff y endpoints `/me/*` autenticados. El Worker aun no tiene una cuenta de servicio QA `FIREBASE_SERVICE_ACCOUNT`; tampoco se ha configurado Stripe Test. No reutilizar `.dev.vars` ni claves de produccion.
- No se creo usuario de prueba en esta provision. No se escribieron documentos Firestore, no se ejecutaron operaciones Stripe y no se modifico Firebase de produccion.
- Firebase CLI y sus credenciales siguen locales al equipo; no se expusieron tokens ni claves privadas en chat ni en Git. Sin commit ni push.

## Estado inicial de cuenta QA real - 21/11/2026 (incidencia resuelta en cierre del 22/11)

- El usuario complet? el alta en la interfaz `http://localhost:5173/register` con email/password. Firebase Auth devuelve una cuenta activa, habilitada y con proveedor `password`; correo `emailVerified=false`.
- Verificados mediante lectura de metadatos los documentos Firestore `users/{uid}` y `publicProfiles/{uid}`: ambos existen, con los campos esperados; `users.uid` coincide con el UID de Auth y el plan inicial es `free`. No se exponen email ni UID en este registro.
- Estado inicial anterior a crear la cuenta de servicio: `/me/sync-plan` validaba correctamente el token, pero devolvia 500 por ausencia de `FIREBASE_SERVICE_ACCOUNT`. Resuelto el 22/11; ver seccion de cierre al final.
- El Worker sin token devuelve 401 `auth_required`. Tras configurar la cuenta de servicio QA, ambas rutas `/me/*` autenticadas responden 200; ver validacion final al final del documento.
- El email no est? verificado y el flujo actual de registro no invoca `sendEmailVerification`; no se ha exigido verificaci?n para crear la cuenta ni para la regla general de cuenta registrada. Revisar como mejora independiente si el producto debe exigir correo verificado a determinadas operaciones.
- No se ha configurado Stripe Test; la b?squeda de cliente Stripe falla y queda capturada como fallback. No es necesaria para validar el perfil Free cuando el acceso a Firestore Admin est? configurado; no se realiza ni se ha realizado ninguna operaci?n financiera.
- Incidencia resuelta el 22/11: cuenta de servicio QA creada, rol `roles/datastore.user` verificado y clave guardada localmente en `workers/api/qa/.dev.vars`, ignorada por Git y con ACL restringida. No se reutilizo la cuenta de servicio de produccion.

## Cierre de validacion autenticada Worker QA - 22/11/2026

- Cuenta de servicio `pedalmap-qa-worker` creada en el proyecto `pedalmap-qa`; el rol `roles/datastore.user` se asigno a nivel de ese proyecto. La politica IAM restante se conservo.
- Clave de servicio generada para la prueba, cargada por Wrangler y guardada localmente con ACL restringida; tras validar ambos endpoints fue revocada en IAM. La consulta posterior de claves gestionadas devuelve `{}` y el archivo `workers/api/qa/.dev.vars` fue eliminado. La cuenta `pedalmap-qa-worker` se conserva sin claves y el rol sigue limitado a `pedalmap-qa`.
- Con un usuario temporal QA y un Firebase ID token real, `GET /me/entitlements` devolvio HTTP 200, `ok=true`, plan `free`, GPX disponible y limite de cinco rutas guardadas. `POST /me/sync-plan` devolvio HTTP 200, `ok=true`, plan `free` y una exportacion GPX restante.
- El Worker sin token continua respondiendo 401 `auth_required`; con token real acepta la identidad y completa la lectura Firestore y sincronizacion de plan. El fallo previo 500 por ausencia de cuenta de servicio queda resuelto en el Worker local QA.
- La cuenta real creada desde `/register` sigue activa, con proveedor email/password y correo sin verificar. `users/{uid}` y `publicProfiles/{uid}` existen y el UID coincide; plan inicial `free`.
- La cuenta temporal del smoke se cre? solo en `pedalmap-qa`; el documento `users/{uid}` se elimin? (HTTP 200). Firebase Auth devolvi? `USER_NOT_FOUND` al consultar el token temporal, confirmando que la cuenta ya estaba eliminada; tambi?n se borr? `.env.qa-smoke.local`, que conten?a el token.
- Stripe no se configuro ni consulto con credenciales reales: los precios siguen `qa-disabled`, la busqueda de cliente Stripe falla de forma controlada y las pruebas validan exclusivamente el camino Free. Sin checkout, pagos o webhooks.
- Tras las pruebas se detuvo el Worker local QA; `http://127.0.0.1:18788/health` ya no responde. El archivo con clave de servicio y el archivo de token de smoke est?n eliminados; no quedan claves gestionadas para `pedalmap-qa-worker`. No se despleg? Worker, Firebase Hosting ni frontend. No hubo escrituras en Firebase de producci?n, ni commits ni push. La Fase 3 permanece abierta para Google Sign-In, logout, expiraci?n/renovaci?n, handoff y pruebas Premium con Stripe Test independiente.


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
- Android: lintDebug con 0 errores y 43 advertencias; bundleRelease firmado y verificado (versionCode 1, versionName 1.0). No se ha subido a Play Store.
- No se han creado recursos nuevos de pago, no se ha activado Blaze, no se han ejecutado pagos ni se han escrito documentos de usuarios en Firestore.

### Pendiente por restricciones de coste, credenciales o entorno

- **Stripe Live:** antes de desplegar esta protección, el diagnóstico público de producción indicaba `mode=test`. Por seguridad, Checkout y Portal quedan cerrados hasta sustituir el secreto Cloudflare `STRIPE_SECRET_KEY` por una clave Live válida y su `STRIPE_WEBHOOK_SECRET` correspondiente. No se ha leído ni cambiado ningún valor secreto y no se ha realizado ningún pago.
- **Rate limit verdaderamente global:** el limitador actual usa Cache API por datacenter y fallback por isolate; sigue siendo aproximado. Un Durable Object SQLite podría operar bajo cuotas gratuitas de Cloudflare Free, pero el plan real de esta cuenta no se ha verificado y en planes de pago el exceso puede facturarse. No se ha creado el recurso para no incumplir coste cero.
- **Firebase Storage:** no se crea ni despliega bucket. Firebase exige Blaze para provisionar/usar buckets; activar ese plan incumpliría el requisito de coste cero. No hay llamadas actuales del cliente a Storage.
- **Android:** JDK (Android Studio JBR), SDK y configuración de firma existentes. Se corrigieron 3 errores de Lint; lintDebug pasa con 0 errores y 43 advertencias. bundleRelease terminó correctamente y generó el AAB firmado android/app/build/outputs/bundle/release/app-release.aab (8.187.492 bytes); jarsigner -verify confirma la firma. El artefacto indica versionCode 1 y versionName 1.0. No se ha subido a Play Store: queda contrastar el versionCode y track actuales de Play y ejecutar pruebas en dispositivo/JVM.
- **Garmin, iGPSport e Instagram:** faltan credenciales de proveedor; no se pueden validar OAuth ni publicar con esas integraciones. No se han inventado credenciales.
- **Rendimiento/lint:** el mapa sigue siendo un chunk grande (aprox. 1.08 MB minificado, 292 KB gzip), aunque se carga bajo demanda. Quedan 40 advertencias lint; no se han ocultado elevando umbrales ni desactivando reglas.

**Estado:** las correcciones web y de seguridad del Worker que no requieren nuevos recursos ni secretos están en producción. No se declara cerrada toda la auditoría: los elementos pendientes anteriores necesitan recursos/credenciales/entorno que no pueden habilitarse garantizando coste cero.
