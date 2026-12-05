# PedalMap: vídeos y publicación automática

Cuentas: Instagram **@pedalmap.es**, TikTok **PedalMap** (y YouTube cuando se conecte). Vídeos verticales 1080x1920,
en español de España. Mismo motor que yestopaso (`engine/`, `tools/`, voz Gemini TTS), con temática de **ciclismo**
y marca PedalMap. El objetivo es atraer ciclistas a **pedalmap.es** (planificador de rutas: desnivel, viento,
superficie, GPX, modo Objetivo).

## Estilo «Curiosidades ilustradas» (obligatorio desde el 5-dic-2026, elegido por el usuario)
El tono es ALEGRE y de CURIOSIDADES, nunca de misterio ni de suspense. Nada de «publicidad de PedalMap».
- Fondos claros y vivos que cambian por plano: crema `#FFF4D6`, azul cielo `#E3F1FF`, rosa `#FFE3EC`, menta `#DDF5EA`;
  acentos amarillo `#FFD23F`, azul `#2E7CF6`, coral `#FF6B4A`; texto oscuro `#1E1E1E`. NADA del verde/lima de la marca.
- Ilustración plana tipo cuaderno/cómic: objetos, mapas sencillos, perfiles de desnivel, bicis, siluetas sin cara,
  pegatinas («¿Sabías que…?», «Spoiler», «Dato»), emojis grandes, subrayados de rotulador, papel ligeramente girado.
- Tipografía redonda y amable (Baloo 2 / Nunito, `npm i @fontsource/baloo-2 @fontsource/nunito`), titulares grandes.
- Ritmo rápido: cambio de plano cada 1,5–3 s, rebotes y zooms suaves, humor ligero. Sin plano oscuro ni «noche y nieve».
- Marca discreta: solo una marca de agua pequeña «pedalmap.es» abajo. Sin logo grande ni tarjeta final corporativa.
- Narrador: voz FIJA (ver «Voz»), tono de amigo que te cuenta algo sorprendente. Sin «el Gregario».

## Voz (fija)
- Voz: **Sadaltager** (elegida por el usuario el 5-dic-2026), versión «rápida»: `TTS_VOICE=Sadaltager`, `TTS_SPEED=1.2`
  (son los valores por defecto de `tools/tts.py`, no hace falta ponerlos).
- Siempre la misma voz en todos los vídeos (ya NO se rota la voz).
- Estilo TTS por defecto (en `tools/tts.py`): rápido, alegre y cercano. Velocidad extra con `TTS_SPEED` (por defecto 1.2,
  se aplica con ffmpeg atempo al wav).

## Llevar tráfico a pedalmap.es (sin que parezca un anuncio)
- El dato de cierre SIEMPRE sale de la web: «Lo he mirado en pedalmap.es: 19 km, 7,4 % de media…» con el perfil de
  desnivel o el mapa dibujado en el estilo del vídeo (el producto es la fuente, no el protagonista).
- Reto final al espectador que solo se resuelve en la web: «Busca tu puerto en pedalmap.es y dime en comentarios
  cuánto desnivel tiene» / «¿Te pilla viento de cara? Míralo en pedalmap.es».
- Texto de Instagram y TikTok: «Link en la bio» + el reto. Una sola mención hablada a pedalmap.es, al final.
- Series que enganchan (p. ej. «Puertos con historia nº 1, 2, 3…») para que sigan la cuenta.

## Formatos (definición completa en `content/formats.json`)

| Día | Formato | Duración |
|---|---|---|
| Lunes 20:00 | Historias del ciclismo contadas como curiosidad (hechos reales verificados) | 45–75 s |
| Miércoles 20:00 | Curiosidades y ciencia del ciclismo (final en bucle) | 30–60 s |
| Viernes 19:30 | Carrusel (sin voz, `templates/carousel.html`, mismo estilo claro) | 7 slides |
| Domingo 20:00 | Puertos con historia: curiosidad + datos (km, % medio, máx.) sacados de pedalmap.es | 45–75 s |

Reglas:
- **Datos reales, siempre verificados con 2 fuentes fiables** (apuntarlas en `content/ideas.md`). Si no se confirma, se descarta.
  Los números que salen en pantalla deben coincidir con el guion (revisar fotogramas: % medio, km, desnivel).
  Se pueden nombrar ciclistas y carreras reales, pero sin caras (ni fotos ni dibujos realistas de personas reales):
  usar siluetas, mapas, números y objetos. Nada de tragedias, accidentes, dopaje morboso ni consejos de salud o entrenamiento.
- Gancho en los primeros 2 s con un «¿Sabías que…?» o dato sorprendente; la palabra clave en las 2 primeras frases.
- Cierre con pregunta o reto para comentar + la mención a pedalmap.es descrita arriba.
- Variar apertura, duración y movimiento entre piezas (la voz NO cambia). Apuntarlo en `content/queue.json` → `variacion`.
- Etiqueta de contenido IA activada en los vídeos con voz.


## Historias de Instagram (diarias, desde el 6-dic-2026)
Las hace la tarea «PedalMap: historias diarias de Instagram». Solo Instagram (@pedalmap.es), tipo STORY en Metricool.
- **Mínimo 3 historias al día** a las **09:00, 14:00 y 21:30** (hora de Madrid), de temas que NO tienen que ver con el post del día.
- **Además**, los días con reel o post: **1 historia extra 15 min después** de publicarse, anunciándolo
  («Nuevo reel 👀», portada o un fotograma + «Lo tienes en el perfil»). Instagram no deja poner por API el sticker
  de enlace ni compartir el reel en la historia: se indica con texto y flecha hacia el perfil.
- **Interactivas sin stickers** (la API no permite encuestas ni cuestionarios nativos): pedir respuesta por mensaje
  con un emoji, «¿Esto o aquello?», «Adivina el puerto» con la solución en la historia siguiente, «Puntúa de 1 a 5»,
  «Etiqueta a tu grupeta». Las respuestas por mensaje directo dan mucho alcance.
- Tipos para rotar (no repetir el mismo tipo dos veces seguidas en el día): encuesta por emoji; «Adivina el puerto»
  (pregunta y, en la siguiente, la respuesta con sus datos); montaña o puerto famoso ilustrado con datos (km, % medio,
  altitud, verificados); «¿Sabías que…?»; truco rápido; «esto o aquello»; plan del finde (viernes y sábado:
  «¿Ya tienes ruta? Míralo en pedalmap.es»); fecha señalada (Navidad, Reyes, carreras…).
- Fotos: nada de fotos de otros (derechos) ni fotos de IA realistas. Montañas y puertos **ilustrados** en el estilo
  del vídeo (perfil, silueta de la montaña, cumbre con bandera, nieve), con su nombre y datos reales.
- **Tarjeta regalo de Navidad**: cuando en `pedalmap/docs/GROWTH_PLAN.md` la sesión S09 (página `/regalo`) esté marcada
  `[x]` y pedalmap.es/regalo responda, meter 1 historia al día sobre la tarjeta regalo (además de las 3) hasta el 6 de enero:
  «¿No sabes qué regalarle a tu ciclista? → pedalmap.es/regalo». Antes de eso, no anunciarla.
- Como mucho 1 mención a pedalmap.es por historia y no en todas: que la mayoría sean de entretenimiento.
- Plantilla `templates/story.html` (1080x1920, deja libres ~250 px arriba y ~280 px abajo) y render con
  `templates/render_story.py`. Imágenes en `pedalmap/public/social/historias/h-AAAA-MM-DD-HHMM.jpg`; en Metricool se usa la URL
  raw de GitHub fijada al commit (https://raw.githubusercontent.com/raycbn/Projects/<commit>/pedalmap/public/social/historias/…),
  que no depende del despliegue de la web.
- Registro en `content/historias.json` (fecha, hora, tipo, tema, metricool_id) para no repetir temas en 30 días.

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
     paleta y tipografías del estilo «Curiosidades ilustradas», `t1.py`, revisar fotogramas, `build.py`, comprimir < 50 MB).
     Los ejemplos de `examples/curiosidad_*` sirven de estructura; el arte se rehace con el estilo «Curiosidades ilustradas».
     Para curiosidades: `TTS_KIND=curio`.
     Para puertos: ruta y perfil de desnivel animados en el estilo claro (se puede partir de `templates/reel1.html` + `templates/rec.py`, cambiando colores y tipografías).
   - Carrusel: copiar `templates/carousel.html`, cambiar contenido (7 slides: portada con gancho, 5 de valor, CTA
     «Guárdalo» + pedalmap.es), renderizar con `python3 templates/render.py <html> <prefijo>` y revisar la vista previa.
     Post de imagen única: `templates/post1.html` + `python3 templates/shot.py <html> <salida.jpg>`. Reel corto sin voz: `templates/reel1.html` + `templates/rec.py`.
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
