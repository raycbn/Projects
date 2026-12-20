# Registro de SEO

Lo lee la tarea semanal antes de decidir qué hacer. Una entrada por ejecución, la más reciente arriba. Qué se hizo, por qué (dato de Search Console) y qué mirar la próxima vez.

## 2026-12-20 · Tandas 4, 5 y 6: intenciones y destinos en EN, FR y PT
- **Hecho**: tanda 4 (`seoPagesGlobalBatch4.ts`, 6 páginas EN: alternativa a Bikemap, desnivel, circulares, crear ruta, MTB, mejor planificador), tanda 5 (`seoPagesGlobalBatch5.ts`, 8 páginas: desnivel, circulares, crear ruta y gravel en FR y PT) y tanda 6 (`seoPagesGlobalBatch6.ts`, 7 páginas: Madrid, Barcelona, Portugal y Andorra/Pirineos en FR y PT). Todo con grupos hreflang reciprocos. Sitemap en 213 URLs; IndexNow avisó tras cada despliegue.
- **Por qué**: cubrir en cada idioma las mismas intenciones que ya existen en español mientras Search Console no da datos suficientes.
- **Mirar la próxima vez**: indexacion de las nuevas URLs, impresiones por pais e idioma y que paginas reciben consultas reales antes de crear mas.
- **Pendiente**: español neutro para Latinoamerica; `lastmod` real en el sitemap; las nuevas URLs no estan en la tarea diaria de indexacion de Search Console (cambiar su texto exige aprobacion del usuario en su ordenador).

## 2026-12-20 · Tanda 3, IndexNow y fichas externas
- **Hecho**: 7 páginas nuevas en `seoPagesGlobalBatch3.ts` (EN: alternativa a Strava, alternativa a Ride with GPS, enviar ruta a Wahoo, planificador gravel, crear ruta GPX; FR y PT: alternativa a Komoot) con grupos hreflang (es/en y es/en/fr/pt para Komoot). IndexNow en marcha: clave pública en `public/`, workflow que avisa tras cada despliegue con las URLs nuevas del sitemap (ya enviadas las 192 actuales; Bing respondió 202). Fichas gratuitas en AlternativeTo y SaaSHub (pendientes de aprobación). El borrador de textos para foros y el kit de Product Hunt están en el documento de Docs «PedalMap: kit de lanzamiento y respuestas para foros».
- **Por qué**: aún no hay datos suficientes de Search Console; se cubren intenciones comparativas y de GPX que ya existen en español y una vía de indexación alternativa (Bing y buscadores que usan su índice).
- **Mirar la próxima vez**: si Bing Webmaster Tools (si el usuario lo ha verificado) muestra las URLs recibidas; si las páginas de alternativas (`/en/…-alternative`, `/fr/alternative-komoot`, `/pt/alternativa-komoot`) reciben impresiones; no crear páginas masivas por ruta, solo guías útiles.
- **Pendiente**: versión EN de la alternativa a Bikemap; Latinoamérica en español neutro; `lastmod` real en el sitemap.

## 2026-12-20 · Segunda tanda: FR y PT
- **Hecho**: 9 páginas nuevas (4 FR, 5 PT) en `seoPagesGlobalFrPt.ts`: Mallorca, Girona, Tenerife/Teide, gravel y hub de España en portugués. Grupos hreflang en/fr/pt para cada destino. `llms.txt` actualizado.
- **Por qué**: las páginas EN de la tanda anterior no tenían equivalente en francés ni portugués; son mercados con ciclismo de viaje a España.
- **Mirar la próxima vez**: impresiones por país y por idioma; si Google indexa y respeta el hreflang; qué destino rinde más.

## 2026-12-20 · Arranque internacional
- **Hecho**: hreflang entre idiomas (head, prerender y sitemap), plantilla de contenido traducida, 12 páginas nuevas (9 EN, 2 FR, 1 PT) en `seoPagesGlobal.ts`, sección internacional en `llms.txt`.
- **Por qué**: Search Console (28 días): 14 clics, 170 impresiones, posición media 55; casi todo son búsquedas de marca. Hacen falta más páginas indexadas y una versión clara por idioma.
- **Mirar la próxima vez**: si las páginas `/en/` y `/fr/` aparecen indexadas; consultas en inglés y francés y de qué países vienen; qué destino (Mallorca, Girona, Tenerife, gravel) recibe impresiones y merece una segunda guía.
- **Pendiente**: guías FR/PT de destinos; grupos hreflang nuevos si se traducen más páginas; `lastmod` real en el sitemap.
