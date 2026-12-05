# PRODUCTION_CHECKLIST — PedalMap

Base histórica: 2026-08-10; estado de Stripe actualizado el 2026-10-14:

| Pieza | URL / estado |
|-------|----------------|
| App Hosting | ✅ https://pedalmap-79b3a.web.app |
| Mirror | ✅ https://pedalmap-79b3a.firebaseapp.com |
| Worker API | ✅ https://pedalmap-api.broken-dietician.workers.dev |
| Health | ✅ ORS + Stripe + Firestore admin |
| Google Auth (`web.app` OAuth redirect) | ✅ login Google OK en producción |
| Worker `APP_URL` → Hosting | ✅ |
| Legales | ✅ `/privacidad` `/cookies` `/terminos` + footer |
| Consentimiento analítica | ✅ banner + `pedalmap_consent` |
| Rate limit Worker | ✅ 40 req/min ORS · 20/min Stripe (Cache API) |
| Superficie por modalidad | ✅ scoring + multi-strategy ORS |
| Explorar vacío | ✅ demos Madrid/Sierra |
| Stripe | ✅ **Live intencionado**; mantener modo Live. Health consultado en solo lectura: 4 precios válidos y ningún precio faltante; validar el flujo con tests seguros, sin operaciones financieras reales. |
| Dominio propio | ✅ pedalmap.es (Hosting + Worker CORS) |
| Correos marca en UI | ✅ hola@ / soporte@ / aviso@ (sin Gmail en bundle) |
| Resend + DNS envío | ⏳ ver `docs/EMAIL_SETUP.md` |
| OAuth/Firebase support email | ⏳ crear cuenta Google `soporte@` + miembro proyecto |
| Rules/indexes deploy owner | ✅ publicadas por owner (2026-08-10) |

## Soft-launch gate

1. QA embudo en entorno separado: Google → ruta → paywall → Stripe Test con claves/datos de prueba aislados → `users.plan=premium` → portal. No ejecutar este flujo contra Stripe Live ni escribir suscripciones productivas.
2. Owner deploy rules/indexes/storage si aún no:
```bash
cd pedalmap
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes,storage --project pedalmap-79b3a
```
3. Hard-refresh Hosting tras cada release
4. Dominio custom cuando exista: Auth authorized domains + Worker `APP_URL`/`ALLOWED_ORIGINS` + OAuth client
5. Stripe Live se mantiene intencionadamente activo; no cambiar a sandbox. Antes de dar por validado un nuevo release, revisar configuración de precios, checkout y webhook con pruebas seguras que no creen cargos ni alteren suscripciones productivas.

## Rebuild + redeploy

```bash
cd pedalmap
./scripts/build-production.sh
npx firebase deploy --only hosting --project pedalmap-79b3a
cd workers/api && npm run deploy
```

## No hacer

- Blaze / Cloud Functions
- No usar tarjetas Live ni provocar cargos, reembolsos o cambios de suscripción productivos durante las pruebas
- Meter `ORS_API_KEY` / `sk_*` en Vite
