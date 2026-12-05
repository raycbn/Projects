# DEPLOY — PedalMap (0 € infra / Spark + Cloudflare Workers free)

## Principio

- Firebase **Spark** (sin Blaze, sin Cloud Functions de pago)
- API en **Cloudflare Workers** (free tier): proxy ORS + Stripe checkout/webhook/portal
- Stripe **Live en producción, por decisión intencionada del propietario**; mantener el modo Live sin cambios como parte de esta auditoría
- Stripe **Test** se reserva para QA aislado con worker, claves y datos de prueba separados; no lanzar operaciones financieras desde pruebas contra producción
- La API key de ORS y los secretos privados **solo** viven en el Worker (`ORS_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), nunca en Vite

## Precios Premium (históricos de Stripe Test; solo QA aislado)

| Plan | Producto | Price id | Importe |
|------|----------|----------|---------|
| Mensual | `prod_V2neg03A0x2bBl` | `price_1U2i2oDRDu30ohSLy0PIHXtJ` | 4,99 € |
| Anual | `prod_V2nhZxNNGpZOar` | `price_1U2i69DRDu30ohSLo5EoU9ed` | 39,99 € |

## 1. Worker local

```bash
cd pedalmap/workers/api
cp .dev.vars.example .dev.vars
# Rellena ORS_API_KEY, STRIPE_SECRET_KEY, (opcional) STRIPE_WEBHOOK_SECRET, FIREBASE_SERVICE_ACCOUNT
npm install
npm run dev   # http://127.0.0.1:8787
```

App (`.env.local`):

```
VITE_PEDALMAP_API_URL=http://127.0.0.1:8787
VITE_USE_ROUTING_PROXY=true
# Solo QA local con Worker/credenciales Stripe Test separados; nunca sustituir Live de producción
VITE_STRIPE_ENABLED=true
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
# NO pongas VITE_ORS_API_KEY
```

## 2. Service account (gratis, Spark)

Para que el webhook escriba `users.plan` / `subscriptions/{uid}`:

1. Firebase Console → Project settings → Service accounts  
2. Generate new private key (JSON)  
3. `npx wrangler secret put FIREBASE_SERVICE_ACCOUNT` (pega el JSON completo)  
4. Rol: Firebase Admin SDK o Cloud Datastore User es suficiente para Firestore REST

Sin este secret, el checkout de QA puede funcionar, pero **no** se actualiza Premium en Firestore. Validar este camino solo en el entorno de prueba aislado.

## 3. Deploy Worker (Cloudflare free)

```bash
cd pedalmap/workers/api
npx wrangler login
npx wrangler secret put ORS_API_KEY
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT
# Ajusta APP_URL / ALLOWED_ORIGINS en wrangler.toml
npm run deploy
```

URL típica: `https://pedalmap-api.<subdomain>.workers.dev`

## 4. Stripe Dashboard (manual)

1. Modo **Test**, solo en la cuenta/entorno aislado de QA; no cambiar el modo Live de producción
2. Webhooks → Add endpoint → `https://<worker-qa>.<subdomain>.workers.dev/stripe/webhook` (endpoint de QA, nunca el Worker productivo)
3. Eventos: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
4. Copia el signing secret de Test al `STRIPE_WEBHOOK_SECRET` del Worker de QA, nunca al secreto Live de producción
5. Customer Portal activado en el entorno de QA (test)

## 5. Firebase Hosting (Spark OK)

Producción actual:
- App: https://pedalmap-79b3a.web.app
- Worker: https://pedalmap-api.broken-dietician.workers.dev

```bash
cd pedalmap
./scripts/build-production.sh
# Hosting (también funciona con la service account Admin SDK):
npx firebase-tools deploy --only hosting --project pedalmap-79b3a
# Rules / indexes / storage (cuenta owner; la SA suele dar 403 en Service Usage):
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes,storage --project pedalmap-79b3a
```

Tras el primer Hosting, **redeploy del Worker** con `APP_URL` =
`https://pedalmap-79b3a.web.app` (ver `docs/PRODUCTION_CHECKLIST.md`).

## 6. NO hacer

- Subir a Blaze
- `firebase deploy --only functions`
- Poner `VITE_ORS_API_KEY` / `sk_live` / `sk_test` en el frontend
- Cambiar Stripe Live a Test o reemplazar secretos Live como parte de esta auditoría
- Probar pagos con tarjetas Live o provocar cargos, reembolsos o cambios de suscripción productivos
