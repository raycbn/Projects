# PedalMap: vídeos y publicación automática

Cuentas: Instagram **@pedalmap.es**, TikTok **PedalMap** (y YouTube cuando se conecte). Vídeos verticales 1080x1920,
en español de España. Mismo motor que yestopaso (`engine/`, `tools/`, voz Gemini TTS), con temática de **ciclismo**
y marca PedalMap. El objetivo es atraer ciclistas a **pedalmap.es** (planificador de rutas: desnivel, viento,
superficie, GPX, modo Objetivo).

## Marca (obligatorio)
- Colores: verde `#0d3b2b` (fondo), verde profundo `#082a1e`, lima `#d6ff4b` (acento), blanco `#f3fbf6`, gris verde `#7fa892`.
- Tipografías: **Syne 800** (titulares) y **DM Sans** (texto). Se instalan con `npm i @fontsource/syne @fontsource/dm-sans`.
- Logo: `templates/brand/final-round.svg` (P-rueda). Arriba a la izquierda en cada plano y en la tarjeta final.
- Nada de fotos de IA genéricas. Estilo editorial: mapas, perfiles de desnivel, diagramas, tipografía grande.
- Narrador fijo: **«el Gregario de PedalMap»**, abre o cierra con una frase propia («Esto te lo cuenta el Gregario…»).

## Formatos (definición completa en `content/formats.json`)

| Día | Formato | Duración |
|---|---|---|
| Lunes 20:00 | Historias del ciclismo (hechos reales verificados) | 60–120 s |
| Miércoles 20:00 | Curiosidades y ciencia del ciclismo (final en bucle) | 30–75 s |
| Viernes 19:30 | Carrusel (sin voz, `templates/carousel.html`) | 7 slides |
| Domingo 20:00 | Puertos y rutas con historia, con datos (km, % medio, máx.) y cierre «Planifícala en pedalmap.es» | 60–120 s |

Reglas:
- **Datos reales, siempre verificados con 2 fuentes fiables** (apuntarlas en `content/ideas.md`). Si no se confirma, se descarta.
  Se pueden nombrar ciclistas y carreras reales, pero sin caras (ni fotos ni dibujos realistas de personas reales):
  usar siluetas, mapas, números y objetos. Nada de tragedias, accidentes, dopaje morboso ni consejos de salud o entrenamiento.
- Gancho en los primeros 2 s; la palabra clave («ciclismo», el puerto, la carrera…) dicha en las 2 primeras frases.
- Cierre con pregunta para comentar + mención natural a PedalMap (no anuncio): «¿Te atreves? Planifícala en pedalmap.es».
- **Romper la plantilla** como en yestopaso: rotar voz (nunca la misma que la pieza anterior), apertura, duración y
  movimiento (cambio de plano cada 2–4 s). Apuntar lo usado en `content/queue.json` → `variacion`.
- Etiqueta de contenido IA activada en los vídeos con voz.


## Reparto entre dos tareas programadas (importante)

La voz (GEMINI_API_KEY) solo está en el entorno de nube «Default» y Metricool solo en la otra tarea, así que el trabajo se reparte:

- **Producción (03:23, entorno Default, con voz, SIN Metricool).** Decide qué toca con la parrilla y `content/queue.json`
  (en `queue.json` → `programadas` están las fechas ya ocupadas en Metricool; no hace falta consultarlo).
  Si el próximo día de vídeo (lunes, miércoles, domingo) a partir de mañana está libre y a ≤ 2 días, produce el vídeo
  (pasos 2–4), lo sube a pedalmap.es y lo apunta en `queue.json` → `pendientes` con estado `listo_para_programar`,
  fecha, hora, rutas públicas (mp4 y portada), textos de Instagram y TikTok, título y si lleva IA. No programa nada.
  Los viernes de carrusel no los produce esta tarea.
- **Publicación (04:13, con Metricool, sin voz).** Lee `queue.json` → `pendientes`: programa en Metricool (paso 5) cada
  pieza `listo_para_programar` cuya URL responda 200, la pasa a `programadas` y avisa. Además produce y programa el
  carrusel del viernes si está a ≤ 2 días y libre (no necesita voz). Nunca genera voz.

## Rutina (la ejecuta la tarea programada; una producción por ejecución)

1. **Estado.** Leer `content/queue.json`. En Metricool (`getScheduledPosts`, brand `8550910`, zona `Europe/Madrid`)
   ver lo programado. Buscar el próximo día de la parrilla (lunes, miércoles, viernes, domingo) a partir de mañana
   que esté libre. Si está a más de 2 días, no producir nada y cerrar.
   **Límite del plan gratis de Metricool: ~20 publicaciones al mes.** La parrilla da ~17; no añadir extras.
2. **Comprobar la voz** (solo vídeos): `python3 tools/tts.py --check`. Si falla, dejar el guion en
   `content/borradores/<fecha>_<slug>.md`, marcarlo `guion_listo_sin_voz` en `queue.json`, avisar al usuario con
   PushNotification y no programar nada. Si hay un borrador pendiente con fecha libre, producir ese primero.
3. **Producir.**
   - Vídeos: igual que yestopaso (`tools/new_project.sh <slug>`, `lines.py`, `tts.py`, `split.py`, arte propio con la
     paleta y tipografías de la marca, `t1.py`, revisar fotogramas, `build.py`, comprimir < 50 MB).
     Los ejemplos de `examples/curiosidad_*` sirven de estructura; el arte se rehace con la marca PedalMap.
     Para curiosidades: `TTS_KIND=curio`.
     Para puertos: animar la ruta y el perfil de desnivel como en `templates/reel1.html` (+ `templates/rec.py`).
   - Carrusel: copiar `templates/carousel.html`, cambiar contenido (7 slides: portada con gancho, 5 de valor, CTA
     «Guárdalo» + pedalmap.es), renderizar con `templates/render.py` y revisar la vista previa.
4. **Subir.** Copiar los finales a `pedalmap/public/social/YYYY-MM-DD/` de este mismo repo (`raycbn/Projects`), commit
   y push a `master`. El Action «PedalMap · publicar archivos estáticos» los publica en `https://pedalmap.es/social/...`
   sin recompilar la web. Esperar a que termine (`gh run list`) y comprobar que la URL responde 200.
   Conservar en `social/` solo los últimos 30 días.
5. **Programar en Metricool** (`createScheduledPost`, blogId `8550910`, `autoPublish: true`):
   - Vídeo: providers instagram + tiktok (+ youtube si aparece conectado en `getBrandSettings`);
     `instagramData {type: "REEL", showReelOnFeed: true, isAiGenerated: true}`, `tiktokData {title, isAigc: true}`
     (no usar `autoAddMusic` en vídeos), `videoThumbnailUrl` con un fotograma del gancho.
     YouTube: `youtubeData {type: "short", title, madeForKids: false, isAiGeneratedContent: true, category: "SPORTS"}`.
   - Carrusel: instagram POST + tiktok (fotos) con `autoAddMusic: true`.
   - Texto: Instagram 2–3 líneas + pregunta + «Guárdalo / Mándaselo a tu grupeta» + 8 hashtags; TikTok una línea + 4 hashtags.
6. **Cerrar.** Actualizar `content/queue.json`, commit + push (sin `work/`), y resumen corto al usuario.

## Cosas que solo puede hacer el usuario
- Responder comentarios la primera hora.
- Stories diarias con encuestas (no pasan por Metricool).
- Poner audio en tendencia a mano si quiere más alcance en un reel concreto.
