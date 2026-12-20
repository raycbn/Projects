# SEO & GEO — PedalMap

## Objetivo

Salir en Google (España, ciclismo) **más allá de la marca** “PedalMap”, y ser citables por motores generativos (ChatGPT, Perplexity, Gemini, AI Overviews) como planificador de rutas bici en España (mapa + desnivel + viento + superficie + GPX).

## Hecho en código

- Dominio canónico **https://pedalmap.es** (`index.html`, `robots.txt`, `sitemap.xml`, `usePageMeta`)
- OG/Twitter + `/og-default.jpg`
- JSON-LD: Organization + SoftwareApplication + FAQPage (landing) + WebPage/FAQ en guías + BlogPosting
- `noindex` en privadas + `Disallow` en robots
- Guías de intención: qué es PedalMap, crear ruta, planificador, GPX, gravel, MTB, circular, alternativa Komoot, “mejor planificador ES”
- Hubs ciudad: Madrid (+ MTB/gravel), Barcelona (+ MTB/gravel), Valencia, Sevilla, Bilbao, Zaragoza, Málaga, Granada, Alicante, Murcia, Santander, Córdoba, Valladolid, Pamplona, Palma
- Blog editorial (16+ posts) con CTAs al producto
- Prerender en `npm run build` (`scripts/prerender.ts`)
- GEO: `/llms.txt` + `/llms-full.txt` + bots IA en `robots.txt` + `docs/GEO.md`
- Cola social 90 días: `/social/calendar-90d.json` + cron Worker Instagram
- Enlaces internos: footer, Explorar (guías prácticas vs ciudades), “Sigue explorando”

## Operativa tuya (cuenta)

1. **Google Search Console** (propiedad Dominio `pedalmap.es`) → Sitemaps → `https://pedalmap.es/sitemap.xml` (reenviar tras cada lote grande)
2. **Bing Webmaster** (mismo sitemap) cuando puedas
3. Hosts legacy redirigen a `pedalmap.es` desde HTML/SW
4. **No Ads de pago** hasta ver consultas reales en GSC; si algún día Ads: landings SEO (`/crear-ruta-bicicleta`, `/alternativa-komoot`), no solo `/`
5. Pack orgánico diario: `docs/ORGANIC_GROWTH.md`

## No hacer

- Miles de páginas vacías por pueblo
- Keyword stuffing / “mejor app del mundo” vacío
- Comprar backlinks basura
- Indexar `/my-routes`, login, navegación, actividades privadas

## Siguiente fase de contenido (cuando GSC dé señales)

1. Reforzar las 5 keywords que ya estén en página 2–3 (más enlaces internos + un párrafo útil)
2. 1 ruta pública indexable `/route/{slug}` cuando haya tracks reales compartidos
3. Actualizar `sameAs` en Organization JSON-LD con IG/TikTok/Strava cuando existan
4. Más hubs solo con texto útil (nunca pueblos vacíos)

## Publicidad orgánica y gratuita (prioridad)

Ver `docs/ORGANIC_GROWTH.md` (calendario 90 días automatizado) y `docs/GEO.md` (aparecer en IAs).

### Esta semana (tú)
1. GSC: solicitar indexación de `/que-es-pedalmap` (sitemap ya enviado)
2. Activar cola social: tokens IG **o** importar `/social/calendar-90d.csv` en Buffer
3. Perfiles de marca con la misma definición de producto
4. AlternativeTo / foros (menciones externas = GEO)

### Keywords (calidad > volumen)

| Intención | URL principal |
|-----------|----------------|
| qué es PedalMap / entidad | `/que-es-pedalmap` |
| crear ruta bicicleta | `/crear-ruta-bicicleta` |
| planificador rutas bici | `/planificador-rutas-bici` |
| crear ruta GPX | `/crear-ruta-gpx` |
| gravel / MTB | `/planificador-rutas-gravel`, `/planificador-rutas-mtb` |
| ruta circular | `/ruta-circular-bicicleta` |
| alternativa Komoot | `/alternativa-komoot` |
| local | `/rutas-bicicleta-{ciudad}` |

## SEO internacional (dic-2026)

PedalMap ya no es solo para España. Reglas:

- **Idiomas del sitio**: es, ca, pt, fr, en (`src/i18n/locales.ts`). Las páginas de contenido llevan `lang` y su ruta empieza por `/en/`, `/fr/`, `/pt/` (las de es no llevan prefijo).
- **hreflang**: `src/content/hreflang.ts` agrupa las traducciones del *mismo* tema (`HREFLANG_GROUPS`). Una guía de otro destino NO es una traducción: no se agrupa. Cada grupo debe ser recíproco; `hreflang.test.ts` lo comprueba. El prerender y el sitemap (`xhtml:link`) lo emiten solos.
- **Contenido nuevo**: `src/content/seoPagesGlobal.ts` (guías para quien viaja a rodar a España/Portugal/Andorra). Sin cifras ni precios que no se puedan respaldar; lo que cambia (cierres, caza, permisos) se redacta como «compruébalo antes de salir».
- **Plantilla**: `SeoContentPage` traduce los textos fijos (botones, FAQ, relacionadas) según `lang` y muestra los enlaces a otros idiomas.
- Siguiente: guías en FR/PT de los destinos más buscados, versiones EN de las comparativas y revisión del `lastmod` del sitemap.

## IndexNow (Bing, Yandex, DuckDuckGo, Ecosia)

- Clave pública: `pedalmap/public/254c659409854ab9984aded5af94513e.txt` (se sirve en `https://pedalmap.es/254c659409854ab9984aded5af94513e.txt`; no es secreta).
- El workflow `PedalMap · avisar a Bing y otros buscadores (IndexNow)` se ejecuta tras cada despliegue correcto en master y envía solo las URLs del sitemap que han cambiado o son nuevas. A mano, con `todas = true`, envía todo el sitemap.
- Google no usa IndexNow: para Google sigue valiendo Search Console y el sitemap.
- Para ver qué ha recogido Bing hay que verificar el sitio en Bing Webmaster Tools (puede importarse desde Search Console).

## lastmod del sitemap
`scripts/sync-sitemap.ts` guarda en `scripts/sitemap-lastmod.json` una huella del contenido de cada página SEO. Si la huella no cambia, la fecha `lastmod` se conserva; si la página es nueva o cambia su contenido, la fecha es la de hoy. No hay que editar ese archivo a mano: se actualiza al ejecutar `npx vite-node scripts/sync-sitemap.ts` y se sube con el cambio de contenido. La portada no lleva `lastmod` y `/blog` usa la fecha del último artículo.
