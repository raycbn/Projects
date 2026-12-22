# Auditoría · Curiosidades y ciencia: «Tu amigo que nunca da un relevo te debe un 30 %»

Fecha prevista: miércoles 16-dic-2026, 21:00 (Madrid) · Reel IG + TikTok + YouTube Short (@pedalmap) · audiencia España.
Estado: **guion_listo_sin_voz** (tarea de producción, 14-dic 03:23). Hechas A, B, C, D y G (versión sin sonido).
Falta la autoauditoría E, que solo vale sobre el MP4 final.

## Por qué esta pieza
- `queue.json` y `publer_pendientes.json`: el 15-dic (martes) ya tiene el Ventoux; el próximo día de vídeo con voz
  (lunes, miércoles, domingo) a partir de mañana es el **miércoles 16-dic**, libre y a 2 días → toca producir.
- No hay borradores `guion_listo_sin_voz` con fecha libre: Alpe d'Huez y Angliru ya están en Publer (`en_publer`).
- Miércoles = «Curiosidades y ciencia». Del banco (`ideas.md` y `virales.md`) se elige «Cuánto ahorra ir a rueda»:
  tiene destinatario clarísimo (el que va a tu rueda), datos sólidos de estudios y un giro poco conocido.

## Voz (bloqueo)
- 21-dic 03:23: `tools/tts.py --check` → HTTP 403 PERMISSION_DENIED (12.º día seguido). Ninguna clave de voz en la sesión. Toca el miércoles 23-dic (a 2 días) y este es el borrador pendiente: el guion ya se escribió con el sistema de calidad (A–D y G el 14-dic), así que no se rehace. Sin voz no se produce; si el 22-dic tampoco hay voz, pasa al miércoles 30-dic.
- 16-dic 03:23: `tools/tts.py --check` → HTTP 403 (6.º día seguido). Sin claves de reserva en el entorno; edge-tts no instalado y speech.platform.bing.com bloqueado por el proxy (CONNECT 403). No se produce; el guion pasa al **miércoles 23-dic** (libre en queue.json y publer_pendientes.json). Domingo 20-dic está a 4 días: no toca hoy.
- 15-dic 03:23: `tools/tts.py --check` → mismo HTTP 403 (5.º día seguido). Ninguna variable de voz en el entorno (GEMINI_API_KEY, GEMINI_API_KEY_2, GOOGLE_TTS_API_KEY, AZURE_SPEECH_KEY). edge-tts se instala pero no resuelve speech.platform.bing.com (red bloqueada). Kokoro descartado (otro timbre). El guion no se toca: ya pasó A–D y G el 14-dic.
- `python3 tools/tts.py --check` → HTTP 403 «Permission denied on the service»: GEMINI_API_KEY no llega a la sesión
  (4.º día seguido: 11, 12, 13 y 14-dic).
- En el entorno no hay GEMINI_API_KEY_2, GOOGLE_TTS_API_KEY ni AZURE_SPEECH_KEY; edge-tts no está instalado ni hay red
  para él; Kokoro tendría otro timbre → «Voz y audio» < 7 → no se produce con él.

## A. Investigación (11 búsquedas/lecturas)
1. **Qué funciona:** los buscadores no indexan Reels ni TikToks por vistas, así que no se pudo sacar una muestra fiable de
   3–5 virales del tema desde esta sesión (se apunta como límite, no se inventa). Lo que sí está documentado: el estudio
   de Blocken de 2018 se viralizó en prensa con una sola imagen (Fast Company: «cómo ganar el Tour en una imagen», el
   mapa de calor del pelotón) y con la comparación «vas a 54 pero notas 12–15 km/h». Mecánica a copiar: **una cifra
   contraintuitiva + una imagen que se entiende sin sonido** (mapa de calor). En `virales.md` (referencias del usuario):
   lo que más se envía habla de algo TUYO con destinatario («Envíaselo a ese amigo…»).
2. **Qué dice la gente:** en grupetas el tema recurrente es el que «chupa rueda» y no da relevos (welovecycling sobre
   entrenamiento en grupeta, blogthinkbig «El poder invisible de los gregarios», hilos de r/peloton). Pregunta típica:
   «¿cuánto me ahorro de verdad yendo a rueda?» → gancho y pregunta A/B final.
3. **Hueco:** todo el mundo repite «a rueda se ahorra un 30–40 %»; casi nadie cuenta que **el de delante también gana
   (2–3 %)** gracias al de detrás. Eso da la ruptura de creencia y el bucle.
4. **Datos** (2 fuentes cada uno):
   - **Dato comprobado** · Hasta ~30 % menos de esfuerzo a rueda de un solo ciclista: Liv Cycling («hasta un 30 %»),
     Velo/Outside citando a Blocken (~35,6 % menos de arrastre), SportAragón (32–38 % a 0,3–1 m). Se dice «hasta un 30 %»
     (la cifra más prudente: esfuerzo total, no solo arrastre).
   - **Dato comprobado** · El aire es ~90 % de la resistencia a ritmo de carrera: Blocken et al., Europhysics News 44/1
     (2013) («about 90% of the total resistance», a unos 54 km/h); AIP Inside Science («about 90 percent»). Se dice
     «a ritmo fuerte, casi el 90 %» (no se aplica a ir de paseo).
   - **Dato comprobado** · Pelotón de 121 ciclistas (túnel de viento con maquetas + CFD), en medio y detrás 5–7 % del
     arrastre de ir solo; «como ir a 12–15 km/h en un pelotón que va a 54»: TU Eindhoven (Cursor, jun-2018),
     ScienceDaily (jul-2018), ficha del artículo «Aerodynamic drag in cycling pelotons: new insights by CFD simulation and
     wind tunnel testing» (research.tue.nl). Ojo: todo sale de **un mismo estudio** (dos medios + la ficha del artículo);
     por eso se dice «simularon», no «está demostrado que».
   - **Dato comprobado** · El de delante gana ~2–3 % con uno pegado detrás: Blocken et al., Europhysics News 2013
     (2,6 %), AIP Inside Science (hasta 2,5 %), Liv (3 %), Velo (2–2,5 %).
   - **Ficción nuestra (se nota que es broma)** · «te debe un 30 %»: es la forma de decir que se ahorra hasta un 30 %
     gracias a ti; no es una deuda real.
   - **Descartado:** «el de delante gana hasta un 5 %» (SportAragón, una sola fuente y por encima del resto); cifras de
     coches y motos detrás del ciclista (otro tema); posición ideal del pelotón «85 %» (lectura confusa en Velo).
5. **Nuestros datos:** esta tarea no tiene Metricool; `ideas.md` → «Qué funciona» sigue vacío. Las piezas con voz han
   ido de 49–55 s; se apunta ~50 s.
6. **pedalmap.es:** la web marca el viento de cara y a favor a lo largo de la ruta («Viento de cara relevante»,
   `windCaraRatio` en el código), así que el reto final se resuelve allí de verdad.

Ángulo: no «a rueda se ahorra mucho» (muy visto), sino «quién le debe qué a quién»: el de detrás se ahorra un 30 %,
pero el de delante también gana algo. Destinatario: el que va toda la salida a tu rueda.

## B. Laboratorio de 5 ganchos (curiosidad · claridad · relevancia · credibilidad · retención)
| # | Mecanismo | Texto en pantalla / primera frase | Notas | Media |
|---|---|---|---|---|
| 1 | Golpe directo (tú) + número | «Te debe un 30 %» / «Tu amigo que nunca da un relevo te debe un 30 %.» | 9·9·9·8·8 | **8,6 ✅** |
| 2 | Ruptura de creencia | «El que TIRA también gana» / «Ir delante también te ahorra fuerzas. Poco, pero sí.» | 8·7·8·8·8 | 7,8 → segundo gancho (bucle abierto) |
| 3 | Número concreto | «Vas a 54… y notas 12 km/h» / «En el pelotón vas a 54 por hora y notas el aire de ir a 12.» | 8·6·7·9·8 | 7,6 → clímax del medio |
| 4 | Identidad | «Si eres de los que van a rueda…» / «Si eres de los que siempre van a rueda, esto te va a gustar.» | 6·8·8·8·6 | 7,2 |
| 5 | Pregunta | «¿Cuánto te ahorras a rueda?» / «¿Cuánto te ahorras de verdad yendo a rueda?» | 6·9·8·8·6 | 7,4 → título de YouTube |

Gancho por capas (0–3 s): dos siluetas en fila + factura que cae (imagen) + «Te debe un 30 %» (texto) + misma frase
hablada. Segundo gancho (s. 3–5): «el que tira también se lleva algo» → se cierra en el s. 34–41.
Promesa cumplida: se explica de dónde sale el 30 % y qué gana el de delante.

## C. Guion con retención
- Algo nuevo cada 4–6 s: deuda del 30 % → bucle abierto → –30 % → 90 % es aire → burbuja → pelotón de 121 → 5–7 % →
  54 frente a 12–15 km/h → cierre del bucle (+2–3 %) → CTA de envío → A/B → reto de pedalmap.es + bucle.
- Microhistoria: tú y tu amigo en fila (abre y cierra el vídeo); el pelotón es el escalón grande del medio.
- Final: elección fácil A/B + envío al que va a tu rueda + reto que se resuelve en pedalmap.es (dónde te da el viento de
  cara en tu ruta). Una sola mención hablada a pedalmap.es.
- Bucle: «…y quién te debe un 30 %» enlaza con la primera frase «Tu amigo… te debe un 30 %» y la factura vuelve a caer.
- Dato de cierre de la web: en esta curiosidad no es una cifra de un puerto, sino lo que la web enseña de tu ruta
  (tramos de viento de cara). Se apunta como excepción razonable del formato.
- **Prueba de corte** (borrador de 223 palabras → 195): fuera «Ahora verás por qué» (relleno), fuera «unos ingenieros»
  (se junta con el pelotón), fuera «Y ahora lo raro:» (transición de teletienda), fuera «¿A, de los que tiran, o B, de
  los de rueda?» repetido; fuera también coches/motos detrás del ciclista (otro tema) y la posición ideal del pelotón
  (dato confuso). Cada frase que queda engancha, enseña o prepara el final.

## D. Filtro de voz humana
- Frases de 8 a 19 palabras, con alguna corta («Pero gratis.», «Poquito»). Registro de grupeta: «relevo», «tirar»,
  «a rueda», «de risa», «echar una mano».
- Sin palabras prohibidas ni señales de IA: sin «no es X, es Y», sin tríos de adjetivos, sin «¿el truco?» ni «aquí viene
  lo bueno», sin «Sin X. Sin Y.». Una sola pregunta-gancho («¿Por qué?»), seguida de respuesta concreta.
- Concreto: 121 ciclistas, 54 por hora, 12 o 15 por hora, 2 o 3 %.
- Textos de redes distintos en IG, TikTok y YouTube; 1–2 emojis por bloque; 4–5 hashtags.
- Lectura en voz alta: todas se dicen de un tirón; los números van escritos en letra en `SPOKEN`.

## G. Versión sin sonido
Tabla de planos en el borrador: solo con texto en pantalla + imágenes se entiende la idea (factura del 30 % → –30 % →
90 % aire → 121 puntos → 5–7 % → 54 vs 12–15 → +2–3 % → A/B → viento en pedalmap.es).

## E. Autoauditoría
Pendiente: se hace sobre el MP4 final (fotogramas sin sonido + guion), media ≥ 8 y ningún criterio < 7.
Estimación editorial del guion (no sustituye a E): Gancho 9 · Claridad 8 · Originalidad 8 · Retención 8 ·
Utilidad 8 · Credibilidad 8 · Compartidos 9 · Guardados 7 · Plataforma 8 · Voz y audio — (sin voz).

## Fuentes
- Liv Cycling, «Cómo draftear en una bici de ruta»: https://www.liv-cycling.com/global/campaigns/como-draftear-en-una-bici-de-ruta/21873
- Velo/Outside, «The best and most surprising places to get a draft in a bike race»: https://velo.outsideonline.com/road/road-racing/these-are-the-best-and-most-surprising-places-to-get-a-draft-in-a-bike-race/
- SportAragón, «Bicicleta: escóndete del viento»: https://www.sportaragon.com/bicicleta-escondete-del-viento
- Blocken et al., Europhysics News 44/1 (2013): https://www.europhysicsnews.org/articles/epn/pdf/2013/01/epn2013-44-1p20.pdf
- AIP Inside Science, support cars and time trials: https://www.aip.org/inside-science/do-tour-de-france-cyclists-get-unfair-boosts-from-support-cars
- TU Eindhoven (Cursor, 2018): https://cursor.tue.nl/en/news/2018/juni/week-4/a-cyclist-in-a-peloton-experiences-considerably-less-air-resistance-than-assumed
- ScienceDaily (2018): https://www.sciencedaily.com/releases/2018/07/180711105539.htm
- Ficha del artículo: https://research.tue.nl/nl/publications/aerodynamic-drag-in-cycling-pelotons-new-insights-by-cfd-simulati/
- Cycling Weekly (Swiss Side, distancias de rebufo; contexto): https://cyclingweekly.com/news/product-news/close-need-benefit-drafting-349941


## E. Autoauditoría (22-dic, sobre el MP4 final de 43 s)
Voz: AI Studio, Gemini 2.5 Flash TTS, Sadaltager, a 1,2x (grabada a mano; no se llamó al TTS). Voz comprobada por transcripción automática del MP4 final, no de oído. La grabación coincide con el guion. −13,9 LUFS. Fotogramas revisados. Sale el miércoles 30-dic.

| Criterio | Nota |
|---|---|
| Gancho | 9 |
| Claridad | 8 |
| Originalidad | 8 |
| Retención | 8 |
| Utilidad / emoción | 8 |
| Credibilidad | 8 |
| Compartidos | 8 |
| Guardados | 7 |
| Plataforma | 8 |
| Voz y audio | 8 |
**Media: 8,0** · programable. Debilidad: varios planos repiten la pareja de ciclistas.
