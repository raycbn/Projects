# Sync oficial multi-GPS (auto-upload)

Objetivo: cuando el ciclista termina una salida en **iGPSPORT / Wahoo / Garmin**, la actividad llega sola a PedalMap (webhook → Worker → Firestore), con análisis Free enriquecido. **Sin Strava en la UX.**

```
Ciclocomputador → App del fabricante → Cloud oficial
                                      │  webhook / OAuth
                                      ▼
                              PedalMap Worker `/gps/:provider/*`
                                      │
                                      ▼
                              Firestore `activities`
```

## Estado por marca

| Marca | API oficial | Coste tipico | Auto-upload | Estado en PedalMap |
|-------|-------------|--------------|-------------|--------------------|
| **Polar** | [AccessLink v3](https://www.polar.com/accesslink-api/) OAuth2 + webhook `EXERCISE` + GPX | Gratis (autoservicio) | Sí | **Código listo (dic 2026)** — crear cliente en admin.polaraccesslink.com y poner `POLAR_CLIENT_ID`/`POLAR_CLIENT_SECRET`; el webhook lo crea el cron |
| **Strava (puente)** | Push subscription (webhook) por actividad del propio usuario | Strava exige suscripción al desarrollador Standard desde jun-2026 | Sí | **Código listo (dic 2026)** — el cron crea la suscripción; los datos de Strava solo se muestran a su dueño (las salidas importadas no pueden ser públicas, reglas Firestore) |
| **Wahoo** | [Cloud API](https://cloud-api.wahooligan.com/) OAuth2 + `workout_summary` webhooks | Sandbox gratis; Production con review | Sí (`offline_data`) | **Código + secrets en Worker** — verificar redirect/webhook en portal y probar conectar |
| **iGPSPORT** | OpenAPI partner (`global@igpsport.com`) + `callback_url` | Gratis tras aprobación | Sí (callback) | **Scaffold + webhook** — falta aprobación |
| **Garmin** (revisión de nuevas solicitudes pausada por Garmin en 2026) | [Connect Developer Program](https://developerportal.garmin.com/) OAuth2 PKCE + Activity Export | Gratis para partners aprobados* | Sí (webhooks) | **Scaffold OAuth/webhook** — falta aprobación |
| Magene / Bryton / Coros | Sin API self-serve pública estable | — | — | Fuera de alcance hasta partner |

\*Garmin: uso comercial puede requerir licencia según caso; el programa base es gratuito tras review.

## Endpoints Worker

| Método | Ruta | Auth |
|--------|------|------|
| GET | `/gps/status` | Firebase Bearer |
| POST | `/gps/:provider/oauth/start` | Firebase Bearer |
| GET | `/gps/:provider/oauth/callback` | state HMAC (redirect) |
| POST | `/gps/:provider/disconnect` | Firebase Bearer |
| POST | `/gps/:provider/sync` | Firebase Bearer (pull) |
| POST | `/gps/:provider/webhook` | token fabricante |

Providers: `wahoo` \| `igpsport` \| `garmin`

Callback URLs a registrar en cada portal:

```
https://pedalmap-api.broken-dietician.workers.dev/gps/wahoo/oauth/callback
https://pedalmap-api.broken-dietician.workers.dev/gps/igpsport/oauth/callback
https://pedalmap-api.broken-dietician.workers.dev/gps/garmin/oauth/callback
```

Webhooks:

```
https://pedalmap-api.broken-dietician.workers.dev/gps/wahoo/webhook
https://pedalmap-api.broken-dietician.workers.dev/gps/igpsport/webhook
https://pedalmap-api.broken-dietician.workers.dev/gps/garmin/webhook
```

## Secrets (tú)

```bash
cd pedalmap/workers/api

# Wahoo — https://developers.wahooligan.com
npx wrangler secret put WAHOO_CLIENT_ID
npx wrangler secret put WAHOO_CLIENT_SECRET
npx wrangler secret put WAHOO_WEBHOOK_TOKEN   # el que configures en el portal

# iGPSPORT — tras aprobación OpenAPI
npx wrangler secret put IGPSPORT_CLIENT_ID
npx wrangler secret put IGPSPORT_CLIENT_SECRET
npx wrangler secret put IGPSPORT_WEBHOOK_TOKEN

# Garmin — tras Developer Program
npx wrangler secret put GARMIN_CLIENT_ID
npx wrangler secret put GARMIN_CLIENT_SECRET
npx wrangler secret put GARMIN_WEBHOOK_TOKEN

npm run deploy
firebase deploy --only firestore:rules --project pedalmap-79b3a
```

## Email iGPSPORT (copiar/pegar)

**To:** global@igpsport.com  
**Subject:** PedalMap OpenAPI developer application

```
Application Name: PedalMap
App Introduction: Cycling route planner and ride logger. We sync finished rides from iGPSPORT into PedalMap so athletes get automatic activity upload and free training analytics (moving time, estimated power, VAM, km splits).
redirect_url: https://pedalmap-api.broken-dietician.workers.dev/gps/igpsport/oauth/callback
callback_url: https://pedalmap-api.broken-dietician.workers.dev/gps/igpsport/webhook
Company name: [TU RAZÓN SOCIAL / NOMBRE]
Official website: https://pedalmap-79b3a.web.app
Application Logo: [adjuntar PNG 120x120]
```

## Wahoo (checklist)

Secrets ya en Cloudflare Worker: `WAHOO_CLIENT_ID`, `WAHOO_CLIENT_SECRET`, `WAHOO_WEBHOOK_TOKEN`.

1. Abrir https://developers.wahooligan.com → app PedalMap  
2. Redirect URI exacta:  
   `https://pedalmap-api.broken-dietician.workers.dev/gps/wahoo/oauth/callback`  
3. Webhook URL:  
   `https://pedalmap-api.broken-dietician.workers.dev/gps/wahoo/webhook`  
4. Webhook token = mismo valor que `WAHOO_WEBHOOK_TOKEN`  
5. Scopes: `user_read`, `workouts_read`, `offline_data`  
6. Probar en https://pedalmap.es/actividades → **Conectar Wahoo**  
   (tras OAuth, PedalMap hace un sync automático de salidas recientes)  
7. Pedir Production review cuando Sandbox esté estable  

**Limitación actual:** importamos summary (km, m+, FC, potencia…). El mapa del track queda vacío hasta parsear el FIT (`file.url`).

## Garmin (checklist)

1. Aplicar a Garmin Connect Developer Program  
2. Solicitar Activity Export + user permission webhooks  
3. OAuth redirect = callback Garmin arriba  
4. Secrets + deploy  

## También en PedalMap (ya vivo)

- Grabación nativa `/actividad` → auto-guarda + análisis Free (`docs/NATIVE_ACTIVITY.md`)
- UI `/actividades` → “Conectar tu GPS” (sin Strava)

## Siguiente mejora técnica

- Parsear FIT de Wahoo/Garmin para track GPS completo (hoy importamos summary rico; mapa vacío hasta FIT)
- Completar pull sync iGPSPORT/Garmin cuando den contratos de API


## Dic 2026 · cambios

- **Polar**: `/gps/polar/*` (OAuth, sync de 30 días, webhook). Redirect a registrar en el cliente de AccessLink:
  `https://pedalmap-api.broken-dietician.workers.dev/gps/polar/oauth/callback`.
- **Strava automático**: `GET/POST /strava/webhook`. Token de verificación derivado de `STRAVA_CLIENT_SECRET` (sin secreto nuevo).
  Índice atleta→usuario en `gpsProviderIndex` (se rellena al conectar o al abrir Actividades).
- **Red ciclista**: Waymarked Trails limita sus teselas/API a apps no comerciales y open source; la capa se sirve desde
  OSM con `/osm/cycle-routes/cell` (Overpass, caché 7 días). «Cerca de ti» usa `/osm/cycle-routes/nearby` y `/:id/geometry`.
- **Health Connect** (app Android): siguiente fase; lectura de rutas de ejercicio solo en primer plano salvo permiso de lectura en segundo plano.
