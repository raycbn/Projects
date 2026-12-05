# Plan de crecimiento — ejecución por sesiones

**Fuente de verdad del avance.** Cada sesión programada (lunes, miércoles y viernes, ~10:00 Madrid)
toma la **primera sesión sin marcar** de la lista, la implementa y la marca aquí.
Documento estratégico: «PedalMap + Fuel — Plan de crecimiento y monetización» (Claude Docs).

## Reglas de cada sesión

1. Una sesión = un bloque cerrado = **una rama `growth/sNN-<tema>` y un PR** (en `raycbn/Projects` o `raycbn/SportFuel`).
2. Cambios pequeños y con tests. Correr localmente los tests afectados antes de abrir el PR.
3. **Merge automático (squash) solo si el CI está en verde.** Si sigue en rojo tras 2 intentos de arreglo,
   dejar el PR abierto, marcar la sesión como `⚠️ bloqueada` con el motivo y pasar a la siguiente en la próxima ejecución.
4. Nunca: subir secretos, borrar o archivar precios de Stripe existentes, crear cargos reales,
   cambiar precios publicados sin que el usuario lo haya pedido, relajar Firestore Rules.
5. Funciones nuevas con riesgo de negocio van detrás de un flag (`VITE_FLAG_*` o var del Worker) apagado por defecto
   cuando dependan de algo que el usuario aún no ha configurado.
6. Al terminar: marcar `[x]`, añadir fecha, enlace al PR y 1 línea de resultado. Si algo requiere al usuario,
   añadirlo a «Pendiente del usuario».
7. Si falta acceso o configuración para una sesión, hacer la parte de código detrás de flag y anotar qué falta.

## Pendiente del usuario (una vez)

- [ ] GitHub `raycbn/Projects` → Settings → Secrets and variables → Actions → **Variables**: copiar de `.env.local`
      `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
      `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`
      (y `VITE_PLAUSIBLE_DOMAIN` / `VITE_GA_MEASUREMENT_ID` si se usan). Sin ellas el deploy web se omite.
- [ ] GitHub → **Secrets**: `CLOUDFLARE_API_TOKEN` (plantilla «Edit Cloudflare Workers»). Sin él el deploy del Worker se omite.
- [ ] Confirmar que la service account del secret `FIREBASE_SERVICE_ACCOUNT` tiene los roles
      «Firebase Hosting Admin» y «Firebase Rules Admin» (para desplegar web y reglas).
- [ ] Cloudflare Worker: `RESEND_API_KEY` y `MAIL_FROM` (emails de regalo, prueba y retención).
- [ ] Google Play Console: cuenta de desarrollador y subir el primer AAB (sesión S11 deja el build y la ficha listos).
- [ ] Routing con SLA: decidir Stadia (≈20 $/mes) o VPS propio y poner `STADIA_API_KEY` / `VALHALLA_URL` (S06 lo deja preparado).
- [ ] Afiliación: alta en Amazon Afiliados / Awin (Decathlon) y pasar los IDs (S10 deja la estructura).

## Sesiones

### Semana 1 · 7–11 dic — Navidad y medición
- [ ] **S01** (L 7) Fecha de fin de Premium (`premiumUntil`) en `evaluatePlan` + backend tarjeta regalo: `/gift/checkout` (Stripe Checkout pago único 39,99 €, `price_data` inline), webhook genera código, `/gift/redeem`.
- [ ] **S02** (X 9) Página `/regalo`, canje de código en `/premium`, email con el código (Resend) y banner de Navidad en portada.
- [ ] **S03** (V 11) Eventos de negocio en servidor (colección `businessEvents` desde el webhook: checkout, prueba, alta, baja, pago fallido, regalo) + propiedad `reason` en `paywall_shown` + códigos promo en Grupeta.

### Semana 2 · 14–18 dic — Retención y rendimiento
- [ ] **S04** (L 14) Secuencias de email en `retentionCron`: bienvenida, día 3, fin de prueba mañana, win-back 30 días.
- [ ] **S05** (X 16) Dividir bundle: `manualChunks` (maplibre, firebase), carga diferida de `MapView` y Fuel. Objetivo <300 KB JS inicial en landing/blog.
- [ ] **S06** (V 18) Caché de rutas en el Worker (Cache API por hash) + proveedor Valhalla configurable (Stadia/VPS) listo para activar.

### Semana 3 · 21–25 dic — Conversión
- [ ] **S07** (L 21) Prueba inversa de 14 días al registrarse (sobre `premiumUntil`), detrás de flag.
- [ ] **S08** (X 23) Paywall contextual: mensajes con el valor concreto de la ruta (tierra, viento, GPX) por motivo.
- [ ] **S09** (V 25) Página de precios: «ahorra 33 %», «Premium incluye Fuel», tabla Free vs Premium revisada.

### Semana 4 · 28 dic–1 ene — Fuel y Android
- [ ] **S10** (L 28) Fuel: Premium de PedalMap desbloquea todo Fuel (copy y UI) + estructura de afiliación lista para IDs.
- [ ] **S11** (X 30) Android: workflow que genera el AAB de release + textos de ficha Play (ASO) en `docs/PLAY_LISTING.md`.
- [ ] **S12** (V 1) QA general, arreglar lo que haya salido en S01–S11, revisar eventos.

### Semana 5 · 4–8 ene — SEO programático I
- [ ] **S13** (L 4) Rutas públicas indexables (opt-in): página prerenderizada con mapa estático, altimetría, superficie, agua, JSON-LD.
- [ ] **S14** (X 6) Sitemap con rutas públicas + enlace corto `/r/:id` con UTM.
- [ ] **S15** (V 8) Páginas provincia × tipo de bici: plantilla + primeras 10 provincias (mínimo 3 rutas reales cada una).

### Semana 6 · 11–15 ene — SEO programático II
- [ ] **S16** (L 11) Resto de provincias con datos suficientes + enlazado interno.
- [ ] **S17** (X 13) Páginas de puertos (15 primeros): perfil, mejor hora según viento, enlace a Fuel.
- [ ] **S18** (V 15) Perfiles públicos con opt-in, slug legible e indexables.

### Semana 7 · 18–22 ene — Herramientas imán
- [ ] **S19** (L 18) Herramienta «¿viento en contra mañana en mi ruta?» con landing propia.
- [ ] **S20** (X 20) Herramienta GPX: convertir GPX↔TCX, invertir y recortar.
- [ ] **S21** (V 22) Fuel: 10 páginas por evento (marchas y maratones) con plan precargado.

### Semana 8 · 25–29 ene — Referidos
- [ ] **S22** (L 25) Referidos backend: código por usuario, 1 mes Premium para ambos al registrarse el invitado (con límites antiabuso).
- [ ] **S23** (X 27) Referidos UI en perfil y tras compartir.
- [ ] **S24** (V 29) Share card y GPX exportado con marca y enlace corto de vuelta.

### Semana 9 · 1–5 feb — Salidas de grupo
- [ ] **S25** (L 1) Modelo de salida de grupo + Firestore Rules + tests de reglas.
- [ ] **S26** (X 3) UI crear salida (ruta + hora + punto de encuentro) y «me apunto».
- [ ] **S27** (V 5) Recordatorio y aviso de viento la víspera a los apuntados.

### Semana 10 · 8–12 feb — Fricción de entrada
- [ ] **S28** (L 8) Importar ruta por enlace (fuentes con GPX público) — backend en Worker.
- [ ] **S29** (X 10) Importar por enlace — UI y errores.
- [ ] **S30** (V 12) Plan Fuel generado desde la ruta (temperatura prevista + fuentes de agua).

### Semana 11 · 15–19 feb — Inglés
- [ ] **S31** (L 15) Infraestructura i18n + UI núcleo en inglés.
- [ ] **S32** (X 17) Landings en inglés: Mallorca, Girona, Calpe, Gran Canaria.
- [ ] **S33** (V 19) Planner, Premium y legales en inglés + `hreflang` + sitemap.

### Semana 12 · 22–26 feb — Offline y revisión
- [ ] **S34** (L 22) Offline: cachear tiles y ruta del área (service worker), Premium.
- [ ] **S35** (X 24) Offline: UI de descarga, límites y gestión de espacio.
- [ ] **S36** (V 26) Revisión de métricas de `businessEvents` y Search Console; proponer el siguiente trimestre.

## Registro

- 2026-12-05 · S00 · CI en PRs, deploy automático (Hosting, Worker, Rules) y este tracker.
