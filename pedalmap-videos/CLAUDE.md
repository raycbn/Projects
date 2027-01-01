# PedalMap: vídeos y publicación automática

Cuentas: Instagram **@pedalmap.es**, TikTok **PedalMap** (y YouTube cuando se conecte). Vídeos verticales 1080x1920,
en español de España. Mismo motor que yestopaso (`engine/`, `tools/`, voz Gemini TTS), con temática de **ciclismo**
y marca PedalMap. El objetivo es atraer ciclistas a **pedalmap.es** (planificador de rutas: desnivel, viento,
superficie, GPX, modo Objetivo).

## Estilo 3D (obligatorio en todos los vídeos nuevos desde el 26-dic-2026, decisión del usuario)

Todos los reels y Shorts, también los de martes, jueves y sábado que antes iban sin voz, son **animación 3D con acabado de película
infantil, con ciclistas humanos** además de animales. Referencias aprobadas: «Te debe un 30 %» (28-dic) y «Piernas depiladas» (29-dic).
**Si algo de este archivo choca con esta sección, manda esta sección.**
- **Motor y guía:** están en el repo privado `raycbn/yestopaso-videos`, carpeta `motor3d/` (este repo es público: no copiar aquí el motor ni las
  voces). Clonarlo con acceso de lectura, leer `motor3d/GUIA.md` y el código de `motor3d/pi_.py` y `motor3d/pm.py`, y trabajar en su
  `work3d/<slug>/`. No modificar ni subir nada a ese repo desde las tareas de PedalMap.
- **Se mantiene** el tono de «Curiosidades ilustradas»: alegre, fondos crema, azul, rosa y menta, Baloo 2 y Nunito, marca de agua discreta,
  nada del verde de la marca, tráfico a pedalmap.es sin parecer un anuncio. Lo que cambia es el dibujo: 3D en vez de ilustración plana.
- **Voz fija Sadaltager** con `motor3d/voz.py` (clon de nuestro narrador sintético, sin cuota ni clave) y `SP=1.16`. Que falle
  `tools/tts.py --check` ya NO impide producir; Gemini queda de reserva. Puerto exprés y reto llevan ahora voz corta (20–35 s).
  En las piezas para Europa en inglés, `IDIOMA='en'`.
- Puertos: perfil o relieve 3D con las cifras reales y un ciclista subiéndolo. Sin parecido a ciclistas reales.
- Los carruseles (viernes) y las historias de Instagram siguen como hasta ahora.
- Si el motor no se instala o el render no termina, no volver al 2D ni dejar piezas a medias: guardar guion y código, avisar con
  PushNotification y reintentarlo en la siguiente ejecución.
- Código de cada pieza (`guion.py`, `pieza.py`, `voz.json`) en `work_src/<slug>/`.

### Reparto desde el 26-dic-2026
- **Producción** hace TODOS los vídeos de la parrilla: lunes, miércoles y domingo, y también martes, jueves y sábado. Una pieza por
  ejecución: la del primer día de vídeo libre dentro de los próximos **15 días** (colchón pedido por el usuario el 1-ene-2027; manda sobre
  cualquier «≤ 2 días» de este archivo). La hace la **v4 (03:23, 11:23 y 19:23)**; las v1, v2 y v3 están apagadas desde el 1-ene-2027 porque no
  tenían acceso al motor. Cerrojo en `content/en_curso.json`; cada ejecución se apunta en `content/estado_produccion.md`.
- **«La URL responde 200» no basta:** mientras despliega, pedalmap.es responde 200 con una página HTML. Comprobar también el `content-type`
  (`video/mp4` o `image/jpeg`) antes de programar en Metricool o Publer; si no lo es, esperar 5 minutos y volver a mirar.
- **Publicación** ya no crea reels: programa lo que deja producción y hace el carrusel del viernes.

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

- **Voces de reserva (desde el 11-dic-2026):** si Gemini falla o se acaba su cuota, `tools/tts.py` usa
  `tools/tts_reserva.py`: otros modelos TTS de Gemini, `GEMINI_API_KEY_2`, Google Chirp 3 HD (misma voz Sadaltager,
  `GOOGLE_TTS_API_KEY`), Azure (`AZURE_SPEECH_KEY`), edge-tts y Kokoro local. Cada WAV deja `<archivo>.proveedor`:
  apuntarlo en la autoauditoría. Si no es Gemini ni Chirp 3 HD, la voz cambia de timbre: valorarlo en «Voz y audio» y,
  si no llega al 7, no dar la pieza por buena.

## Llevar tráfico a pedalmap.es (sin que parezca un anuncio)
- El dato de cierre SIEMPRE sale de la web: «Lo he mirado en pedalmap.es: 19 km, 7,4 % de media…» con el perfil de
  desnivel o el mapa dibujado en el estilo del vídeo (el producto es la fuente, no el protagonista).
- Reto final al espectador que solo se resuelve en la web: «Busca tu puerto en pedalmap.es y dime en comentarios
  cuánto desnivel tiene» / «¿Te pilla viento de cara? Míralo en pedalmap.es».
- Texto de Instagram y TikTok: «Link en la bio» + el reto. Una sola mención hablada a pedalmap.es, al final.
- **Canal de Telegram (desde el 28-dic-2026):** en los textos de Instagram y TikTok de los reels de puertos y rutas para España, la única llamada es
  «Cada viernes, una ruta con su GPX en nuestro Telegram: enlace en la bio», en lugar de «Link en la bio». No prometer el GPX del puerto del vídeo
  salvo que salga en el canal. Rutas de enero de 2027 (viernes): 1 Jaizkibel, 8 Coll de Rates, 15 Coll de Sóller, 22 Montserrat, 29 Mirador del Fito.
  El «puerto exprés» del martes anterior trata del mismo puerto si ese martes sigue libre. En YouTube, `https://pedalmap.es/telegram`. En los demás reels no cambia nada, y la voz tampoco.
- Series que enganchan (p. ej. «Puertos con historia nº 1, 2, 3…») para que sigan la cuenta.

## Un canal para todos, con publicaciones por público (desde el 11-dic-2026)

PedalMap ya está en 5 idiomas (es, ca, pt, fr, en), con páginas por país, pago en moneda local y ficha de Play en 7
idiomas. Las redes pasan a ser **un canal general de PedalMap** (las mismas cuentas de Instagram y TikTok) con piezas
pensadas para cada público y publicadas a su hora:

| Público | Idioma | Hora (Madrid) | Por qué |
|---|---|---|---|
| España | español de España | **21:00** | máxima audiencia de tarde-noche en España |
| LATAM | español neutro (sin jerga de España) | **02:30** | 19:30 en México, 20:30 en Colombia y Perú, 22:30 en Argentina y Chile |
| Resto de Europa | inglés (y algún francés/portugués cuando el tema sea de allí) | **19:00** | 18:00 en Reino Unido y Portugal, 19:00 en Francia, Alemania e Italia |

Reglas:
- **Nunca el mismo vídeo dos veces en la misma cuenta** (aunque cambie el idioma de los textos): cada franja lleva su
  propia pieza. Una versión traducida de un vídeo solo va a un canal distinto (p. ej. el YouTube en inglés).
- Ritmo: 1 pieza al día para España (parrilla de abajo), 3–4 a la semana para LATAM y 3 a la semana para Europa
  (en inglés), empezando por reels sin voz (puerto exprés, reto, carrusel) y subiendo cuando haya voz de sobra.
- Temas por público: LATAM → Colombia, México, Costa Rica, Argentina, Chile, Perú; Europa → Alpes, Pirineos, Mallorca,
  Girona, Calpe, Portugal, Andorra (enlazando a las páginas por país de la web).
- **YouTube: un solo canal, «PedalMap» (@pedalmap, creado el 11-dic-2026),** para España, LATAM y Europa en inglés,
  decisión del usuario. Conectado en Publer (3.ª cuenta del plan gratis). Cada Short lleva título y descripción en el
  idioma de su público y se publica a la hora de ese público; si la pieza es en inglés, título y descripción en inglés.
  Nunca la misma pieza en dos idiomas en el canal: la versión traducida solo si es otra pieza distinta.
- En `publer_pendientes.json` y `queue.json` cada pieza lleva `audiencia` (espana | latam | europa) y, si es de YouTube,
  `cuenta_youtube`.

## Formatos (definición completa en `content/formats.json`)

| Día | Formato | Duración | Voz |
|---|---|---|---|
| Lunes 21:00 | Historias del ciclismo contadas como curiosidad (hechos reales verificados) | 45–75 s | sí |
| Martes 21:00 | Puerto exprés: perfil animado + 3 datos de pedalmap.es | 12–20 s | no |
| Miércoles 21:00 | Curiosidades y ciencia del ciclismo (final en bucle) | 30–60 s | sí |
| Jueves 21:00 | Reto o dilema ciclista (A/B, adivina el puerto) | 8–15 s | no |
| Viernes 19:30 | Carrusel (sin voz, `templates/carousel.html`, mismo estilo claro) | 7 slides | no |
| Sábado 02:30 | Puerto exprés internacional (pensado para LATAM: 19:30–20:30 en México y Colombia) | 12–20 s | no |
| Domingo 21:00 | Puertos con historia: curiosidad + datos (km, % medio, máx.) sacados de pedalmap.es | 45–75 s | sí |

**Una pieza al día desde el 11-dic-2026** (antes 4 a la semana). Los vídeos con voz siguen siendo 3 a la semana para no
gastar más cuota de voz (compartida con yestopasó); los nuevos reels sin voz se hacen con `templates/reel1.html` +
`templates/rec.py` y los produce la tarea de publicación, igual que el carrusel.

**Internacional (desde el 11-dic-2026):** PedalMap ya está abierto a más países. Al menos 2 piezas por semana de fuera
de España (Pirineo y Andorra, Francia, Portugal, Colombia, México, Costa Rica, Chile, Argentina…), con datos de
pedalmap.es y en un español que se entienda en LATAM. Ver `content/formats.json` → `internacional`.

Reglas:
- **Datos reales, siempre verificados con 2 fuentes fiables** (apuntarlas en `content/ideas.md`). Si no se confirma, se descarta.
  Los números que salen en pantalla deben coincidir con el guion (revisar fotogramas: % medio, km, desnivel).
  Se pueden nombrar ciclistas y carreras reales, pero sin caras (ni fotos ni dibujos realistas de personas reales):
  usar siluetas, mapas, números y objetos. Nada de tragedias, accidentes, dopaje morboso ni consejos de salud o entrenamiento.
- Gancho en los primeros 2 s con un «¿Sabías que…?» o dato sorprendente; la palabra clave en las 2 primeras frases.
- Cierre con pregunta o reto para comentar + la mención a pedalmap.es descrita arriba.
- Variar apertura, duración y movimiento entre piezas (la voz NO cambia). Apuntarlo en `content/queue.json` → `variacion`.
- Etiqueta de contenido IA activada en los vídeos con voz.
- **Sistema de calidad (obligatorio desde el 11-dic-2026): seguir `content/sistema.md` en cada vídeo, carrusel e
  historia.** Investigación a fondo → 5 ganchos puntuados → guion con retención → filtro de voz humana → autoauditoría
  de 1 a 10 sobre el resultado final (media ≥ 8 y ningún criterio < 7 para darlo por bueno), apuntada en
  `content/auditorias/`. Hay uso de Claude de sobra (plan Max): mejor tardar más y que salga bien.
- **Fórmula viral (obligatoria desde el 7-dic-2026): leer `content/virales.md` antes de escribir cada guion o carrusel.**
  Gancho en segunda persona («Esto le pasa a tu ___», «Si tu grupeta ___, no es casualidad»), un destinatario claro
  para enviarlo, CTA de envío con persona concreta, subtítulos cinéticos de 1–3 palabras con la palabra clave en caja
  de color y cifras gigantes. Tirar primero de su banco de ideas (marcar ✅ al usar).


## Historias de Instagram (diarias, desde el 6-dic-2026)
Las hace la tarea «PedalMap: historias diarias de Instagram». Solo Instagram (@pedalmap.es), tipo STORY en Metricool.
**Cada mañana deja preparadas las historias de MAÑANA y PASADO MAÑANA** (si un día falla, el siguiente ya está cubierto).
Antes de crear, mira en Metricool lo que ya hay esos días y solo añade lo que falte (nunca duplicar).

Horario de cada día:
- **3 historias fijas** a las **09:00, 14:00 y 21:30**, de temas que NO tienen que ver con el post del día.
- **Días con reel, post o carrusel: 3 historias MÁS** alrededor de la publicación (hora H):
  1. **12:30 · aviso**: «Hoy a las H nuevo reel/post 👀 ¿Adivinas de qué va?» (con un detalle de la portada o una pista).
  2. **H + 15 min · ya está**: portada o primer slide + «Nuevo reel/post 👀 — lo tienes en el perfil 👆».
  3. **H + 2 h · reacción**: «¿Lo has visto? Puntúalo: 🔥 / 😐 / 😴» o una pregunta sobre el tema; si coincide con las 21:30,
     esa fija pasa a las 22:45.
- **Excepción: reel de madrugada** (sábado 02:30, pensado para LATAM): sin aviso de las 12:30 ni «ya está»; solo una historia «Nuevo reel en el perfil 👆» a las 10:00 del sábado.
- **Novedades de la web y promociones**: 1 historia al día a las **11:00** mientras dure la promo o durante 3 días si es una novedad
  sin fecha de fin (ver «Novedades y promos» abajo).
- Ninguna historia a menos de 30 min de otra; si chocan, la de menor prioridad se mueve 30 min (prioridad: publicación > promo > fijas).

Contenido:
- **Interactivas sin stickers** (la API no permite encuestas ni cuestionarios nativos): pedir respuesta por mensaje
  con un emoji, «¿Esto o aquello?», «Adivina el puerto» con la solución en la historia siguiente del mismo día, «Puntúa de 1 a 5»,
  «Etiqueta a tu grupeta». Las respuestas por mensaje directo dan mucho alcance.
- Tipos para rotar (no repetir el mismo tipo dos veces seguidas en el día): encuesta por emoji; «Adivina el puerto»;
  montaña o puerto famoso ilustrado con datos (km, % medio, altitud, verificados con 2 fuentes); «¿Sabías que…?»; truco rápido;
  «esto o aquello»; plan del finde (viernes y sábado: «¿Ya tienes ruta? Míralo en pedalmap.es»); fecha señalada (Navidad, Reyes, carreras…).
- Fotos: nada de fotos de otros (derechos) ni fotos de IA realistas. Montañas y puertos **ilustrados** en el estilo
  del vídeo (perfil, silueta de la montaña, cumbre con bandera, nieve), con su nombre y datos reales.
- Las fijas mencionan pedalmap.es como mucho una vez al día: que sean sobre todo de entretenimiento.

### Novedades y promos (ir de la mano con los despliegues de la web)
La web se mejora en otras sesiones (plan de crecimiento y despliegues). Para enterarse, cada día la tarea de historias lee:
1. `pedalmap-videos/content/novedades.json` → lo que las sesiones de la web apuntan al desplegar algo visible para el usuario
   (título, URL, para quién, promo y fechas `desde`/`hasta`).
2. `pedalmap/docs/GROWTH_PLAN.md` → sesiones marcadas `[x]` en los últimos 3 días.
3. `git log` de master de los últimos 3 días (commits de la web `pedalmap/` que no sean de social ni de vídeos).
Solo se anuncia lo que **ya está en producción** (la URL responde y se ve). Nunca se anuncia algo que aún no está.
**Tarjeta regalo de invierno/Navidad**: en cuanto esté publicada (S08–S09 o entrada en novedades.json), 1 historia diaria a las 11:00
hasta que se acabe la promo (`hasta` en novedades.json; si no hay fecha, hasta el 6 de enero, Reyes): «¿No sabes qué regalarle a tu
ciclista? → pedalmap.es/regalo», variando el diseño y el gancho cada día.

- Plantilla `templates/story.html` (1080x1920, deja libres ~250 px arriba y ~280 px abajo) y render con
  `templates/render_story.py`. Imágenes en `pedalmap/public/social/historias/h-AAAA-MM-DD-HHMM.jpg`; en Metricool se usa la URL
  raw de GitHub fijada al commit (https://raw.githubusercontent.com/raycbn/Projects/<commit>/pedalmap/public/social/historias/…),
  que no depende del despliegue de la web.
- Registro en `content/historias.json` (fecha, hora, tipo, tema, metricool_id) para no repetir temas en 30 días.

## Reparto entre dos tareas programadas (importante)

(Histórico, anterior al 26-dic-2026: horarios y voz los fija ahora «Reparto desde el 26-dic-2026»; la voz ya no necesita GEMINI_API_KEY.)

- **Producción (03:23, entorno Default, con voz, SIN Metricool).** Decide qué toca con la parrilla y `content/queue.json`
  (en `queue.json` → `programadas` están las fechas ya ocupadas en Metricool; no hace falta consultarlo).
  Si el próximo día de vídeo (lunes, miércoles, domingo) a partir de mañana está libre y a ≤ 2 días, produce el vídeo
  (pasos 2–4), lo sube a pedalmap.es y lo apunta en `queue.json` → `pendientes` con estado `listo_para_programar`,
  fecha, hora, rutas públicas (mp4 y portada), textos de Instagram y TikTok, título y si lleva IA. No programa nada.
  Los viernes de carrusel no los produce esta tarea.
- **Publicación (04:13, con Metricool, sin voz).** Produce además los reels sin voz (martes y sábado «puerto exprés», jueves «reto») cuando estén a ≤ 2 días y libres, con el sistema de calidad, y los programa como los demás. Lee `queue.json` → `pendientes`: programa en Metricool (paso 5) cada
  pieza `listo_para_programar` cuya URL responda 200, la pasa a `programadas` y avisa. Además produce y programa el
  carrusel del viernes si está a ≤ 2 días y libre (no necesita voz). Nunca genera voz.

## Rutina (la ejecuta la tarea programada; una producción por ejecución)

1. **Estado.** Leer `content/queue.json`. En Metricool (`getScheduledPosts`, brand `8550910`, zona `Europe/Madrid`)
   ver lo programado. Buscar el próximo día de la parrilla (lunes, miércoles, viernes, domingo) a partir de mañana
   que esté libre. Si está a más de 2 días, no producir nada y cerrar.
   **Límite del plan gratis de Metricool: ~20 publicaciones al mes.** Con una pieza diaria se gastan pronto: lo que no quepa va a Publer (`publer_pendientes.json`), como ya se hace.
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
     Post de imagen única: `templates/post1.html` + `python3 templates/shot.py <html> <salida.jpg>`. Reel corto sin voz: `templates/reel1.html` + `templates/rec.py` y SIEMPRE después `python3 tools/musica_reel.py <in.mp4> <out.mp4> [t:efecto[:dur]…]` (música propia sintetizada + efectos, −14 LUFS). Nunca subir un reel con la pista muda: Publer no añade música y Metricool no usa `autoAddMusic` en vídeos (comprobar con `ffmpeg -af volumedetect` que max_volume > −20 dB).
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
   - Texto (ver `content/virales.md`): Instagram = gancho con 1 emoji + 1–2 líneas con un dato extra + CTA de envío con
     persona concreta («Mándaselo al de tu grupeta que siempre dice “es llano”») + pregunta de elección fácil + «Link en la bio»
     + 4–5 hashtags; TikTok una línea + 4 hashtags.
6. **Cerrar.** Actualizar `content/queue.json`, commit + push (sin `work/`), y resumen corto al usuario.

## Cosas que solo puede hacer el usuario
- Responder comentarios la primera hora.
- Stories diarias con encuestas (no pasan por Metricool).
- Poner audio en tendencia a mano si quiere más alcance en un reel concreto.
