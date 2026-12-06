# DEPLOY — PedalMap (actualizado el 6/12/2026, tras S00–S10)

**Producción = GitHub `master`.** Todo se despliega solo desde GitHub Actions al hacer merge.
No hay que ejecutar nada a mano ni desplegar desde el PC. Coste incremental 0 €:
Firebase Spark, Cloudflare Workers free, Resend free y Stripe Live.

## Qué hay en producción

| Pieza | Dónde | Cómo se despliega |
|-------|-------|-------------------|
| Web/PWA | https://pedalmap.es (Firebase Hosting `pedalmap-79b3a`) | Workflow «PedalMap · tests y despliegue» |
| API | Worker `pedalmap-api` → https://pedalmap-api.broken-dietician.workers.dev | El mismo workflow (`wrangler deploy`) |
| Firestore Rules e índices | `firebase/firestore.rules`, `firebase/firestore.indexes.json` | El mismo workflow (service account) |
| Fuel | https://fuel.pedalmap.es (repo `raycbn/SportFuel`, rama `main`) | Netlify al hacer merge en `main`; en PedalMap entra como submódulo `pedalmap/fuel` |
| Imágenes de `public/` (social, marca) | Hosting | «PedalMap · publicar archivos estáticos», sin recompilar |

## Flujo de un cambio

1. Rama (`growth/sNN-<tema>` para las sesiones del plan) y PR a `master` por la API REST.
2. CI del PR (job `test`): Worker (`tsc` + vitest), web (`tsc -b` + vitest), tests de Firestore Rules con el emulador, ruta de demo (BRouter) y build.
3. Merge squash solo con CI en verde.
4. El push a `master` lanza el job `deploy`, que solo despliega lo que ha cambiado:
   - **Web:** build → canal de preview `ci` → smoke contra la preview → `hosting:clone` a live. En el log, «Publicado en live.».
   - **Worker** (si cambia `pedalmap/workers/api/`): `wrangler deploy` y `GET /health`. En el log, «Deployed pedalmap-api».
   - **Reglas** (si cambia `pedalmap/firebase/`): `firebase deploy --only firestore:rules,firestore:indexes`. El paso es `continue-on-error`; revisa «released rules».
   - `pedalmap/docs/`, `android/` y `e2e/` no redespliegan la web.
5. Al terminar, «PedalMap · humo de producción» pasa Playwright contra pedalmap.es (13 comprobaciones sin cuenta). También corre cada día a las 06:17 UTC.

Para forzar un despliegue completo, lanza «PedalMap · tests y despliegue» a mano (`workflow_dispatch`).

## Workflows

| Workflow | Cuándo | Qué hace |
|----------|--------|----------|
| `pedalmap.yml` · tests y despliegue | PR y push a `master` en `pedalmap/**` | Tests y despliegue (arriba) |
| `pedalmap-prod-smoke.yml` · humo de producción | Tras cada despliegue, a diario y a mano | Playwright contra pedalmap.es |
| `pedalmap-static-patch.yml` · archivos estáticos | Push en `pedalmap/public/**` | Sube a Hosting solo esos archivos |
| `pedalmap-metrics.yml` · métricas semanales | Lunes 07:23 UTC | Escribe `docs/metrics/AAAA-Www.md` (embudo de `businessEvents`) leyendo el Worker con OIDC |

## Secretos y configuración

**GitHub (repo `raycbn/Projects`):** `FIREBASE_SERVICE_ACCOUNT` (Hosting, reglas y estáticos) y `CLOUDFLARE_API_TOKEN` (Worker).
La service account tiene «Firebase Rules Admin», «Cloud Datastore Index Admin» y «Service Usage Consumer».

**Secretos del Worker** (Cloudflare → `pedalmap-api` → Settings → Variables and Secrets; `wrangler deploy` no los borra):
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FIREBASE_SERVICE_ACCOUNT`, `ORS_API_KEY`, `RESEND_API_KEY`,
`RECONCILE_OPS_TOKEN`, y además `GUEST_QUOTA_HMAC_SECRET`, `PREMIUM_ALLOWLIST` y los de GPS e Instagram según la lista de `wrangler.toml`.
Nunca van en el repo ni en Vite.

**Variables del Worker** (`workers/api/wrangler.toml`; el deploy las sobrescribe, así que se cambian ahí, no en Cloudflare):

| Variable | Valor | Para qué |
|----------|-------|----------|
| `GIFT_CARDS_ENABLED` | `true` | Tarjeta regalo 39,99 € (S08–S09) |
| `LIFECYCLE_EMAILS_ENABLED` | `true` | Emails de ciclo de vida (S10) |
| `SOCIAL_SCHEDULE_ENABLED` | `false` | Publicación de Instagram desde el Worker |
| `WEATHER_OPEN_METEO_ENABLED` | sin poner | Solo con permiso comercial de Open-Meteo; por defecto MET Norway (S07) |
| `RETENTION_EMAILS_ENABLED` | sin poner | Correos antiguos de `retentionCron` (sustituidos por S10) |
| `MAIL_FROM` | `PedalMap <aviso@pedalmap.es>` | Remitente de Resend (dominio `pedalmap.es` verificado) |
| `STRIPE_PRICE_*` | precios Live | Mensual, anual y Pack Grupeta. No se tocan |

Cron del Worker: `0 8 * * *` (limpieza de cuotas de invitados, retención, «primera ruta» de S10 y redes si está activo).

**Web:** las `VITE_*` están en `env` de `pedalmap.yml` (URL del Worker, proxy de routing, estilo de mapa). Son públicas.

## Stripe (Live)

- Webhook `we_1UTj8fD9NwIvrlQEgQzEfFnS` → `https://pedalmap-api.broken-dietician.workers.dev/stripe/webhook`. Reactivado el 6/12; estaba `disabled`.
- Eventos: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created|updated|deleted|trial_will_end`, `invoice.paid`, `invoice.payment_succeeded`, `invoice.payment_failed`.
- El Worker deduplica cada evento (`webhookEvents`) y, sin romper la entrega, escribe `businessEvents` (S06) y manda los emails de ciclo de vida (S10).
- Si los envíos salen en rojo en Stripe → Webhooks, casi siempre es que `STRIPE_WEBHOOK_SECRET` no coincide con el signing secret del endpoint.
- QA de pagos solo en el sandbox de Stripe con un Worker aparte. Nunca tarjetas reales ni cargos de prueba contra producción.

## Correo (Resend)

Diez correos desde `aviso@pedalmap.es`: bienvenida, primera ruta, fin de prueba, win-back, pago fallido (S10), código de tarjeta regalo, aviso de viento, «te sigue», Cheers y ruta guardada.
Los de S10 se registran en `lifecycleEmails/{uid}_{tipo}_{clave}` para no duplicarse. La baja está en Perfil (`notifications.lifecycleEmails`).
Sin `RESEND_API_KEY`, nada falla: simplemente no se envía.

## Firestore Rules

- Colecciones solo del Worker (lectura y escritura cerradas a clientes): `businessEvents`, `giftCards`, `giftCheckoutSessions`, `lifecycleEmails` y `webhookEvents` (este último, por la denegación por defecto).
- Lectura pública solo de lo marcado público (rutas, perfiles y actividades `isPublic`, S04).
- Cualquier cambio de reglas va con su test en `tests/firestore-rules/firestore.rules.test.ts`.

## Emergencias

- **Volver atrás:** revierte el commit en `master` (PR de revert). El workflow redespliega la versión anterior. La web también se puede devolver desde Firebase Console → Hosting → historial de versiones.
- **Respaldo desde el PC (PCRAY), solo si GitHub Actions no puede:** `powershell -NoProfile -ExecutionPolicy Bypass -File E:\Projects\_deploy\deploy-from-pc.ps1 -Target rules|worker`. Descarga antes el script actualizado de `pedalmap/scripts/deploy-from-pc.ps1`.

## Worker en local (desarrollo)

```bash
cd pedalmap/workers/api
cp .dev.vars.example .dev.vars   # claves de Test, nunca las Live
npm ci && npm run dev            # http://127.0.0.1:8787
```

En la web (`.env.local`): `VITE_PEDALMAP_API_URL=http://127.0.0.1:8787`. Nunca pongas `VITE_ORS_API_KEY`, `sk_live` ni `sk_test` en Vite.

## No hacer

- Subir a Blaze, usar Cloud Functions, KV, Durable Objects, Stadia/VPS o cualquier API de pago.
- Desplegar desde el PC salvo emergencia, ni cambiar variables del Worker en Cloudflare: se pierden en el siguiente deploy (ponlas en `wrangler.toml`).
- Borrar o archivar precios de Stripe, cambiar precios publicados o lanzar cargos reales para probar.
- Relajar reglas de Firestore sin test.
