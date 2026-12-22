# Auditoría · Puertos con historia nº 4: «Por qué la cima más alta del Giro se llama Cima Coppi» (Stelvio)

Fecha prevista: domingo 20-dic-2026, 21:00 (Madrid) · Reel IG + TikTok + YouTube Short (@pedalmap) · audiencia España.
Estado: **guion_listo_sin_voz** (tarea de producción, 18-dic 03:23). Falta: voz, arte, render y autoauditoría E sobre el MP4.
Borrador: `content/borradores/2026-12-20_stelvio-cima-coppi.md`.

## Por qué esta pieza
- Parrilla: domingo = «Puertos con historia». El 20-dic está libre (`queue.json` → programadas/pendientes y
  `publer_pendientes.json` solo tienen historias de Instagram hasta el 19) y está a 2 días.
- Borrador pendiente: «rueda-te-debe-30» (curiosidad de miércoles) ya pasó A–D el 16-dic y está fechado el 23-dic, libre;
  sin voz no se puede producir, así que se mantiene para el 23 y no se mueve.
- Banco de ideas (domingo): Angliru, Tourmalet, Alpe d'Huez ya usados; Lagos de Covadonga salió en el reto del 17-dic
  (se descarta por repetición); Mortirolo se descarta porque su historia más conocida lleva al dopaje (regla de CLAUDE.md).
  Se elige el **Stelvio**: puerto europeo (cuenta como pieza internacional) con una historia limpia y verificable.

## Voz (bloqueo)
- `python3 tools/tts.py --check` → HTTP 403 «Permission denied on the service»; «la variable GEMINI_API_KEY NO llega a
  esta sesión». 8.º día seguido (11–18-dic). No hay GEMINI_API_KEY_2, GOOGLE_TTS_API_KEY ni AZURE_SPEECH_KEY en el entorno.
- Kokoro tendría otro timbre (no Sadaltager) → «Voz y audio» < 7 → no se usa.

## A. Investigación (9 búsquedas/lecturas)
1. **Qué funciona / qué hay ya:** en español, casi todo lo que hay del Stelvio es de motor o de viajes (Diariomotor,
   Porsche, rove.me, notas tipo «48 curvas numeradas, 2.757 m»). La mecánica que se repite es la cifra (curvas, altitud).
   Nosotros ya abrimos con curvas en Alpe d'Huez (11-dic) y Farellones (19-dic) → aquí las curvas van solo como dato.
2. **Qué dice la gente:** las dudas de ciclistas son «por qué lado subir» (Prato o Bormio) y si se aguanta la altura
   (komoot, italia.it, Pirelli). Sirve para el reto: «¿cuál es tu Cima Coppi?» = el punto más alto de TU ruta, que se ve
   en pedalmap.es.
3. **Hueco:** nadie cuenta en un vídeo corto en español **por qué** la cima más alta del Giro se llama Cima Coppi ni que
   viene del Stelvio de 1953. Es una curiosidad con nombre propio que se entiende sin saber de ciclismo.
4. **Datos** (2 fuentes cada uno):
   - **Dato comprobado** · 1953, primera vez del Giro en el Stelvio: Wikipedia «1953 Giro d'Italia» («included in the Giro
     for the first time») · Wikipedia «Stelvio Pass» · Cyclingnews «The Stelvio: the sacred mountain» y «What is the Cima Coppi».
   - **Dato comprobado** · Koblet de rosa y Coppi a casi 2 min antes de la etapa: bikeraceinfo (1'59") · Cyclingnews
     («almost 2-minute deficit») · Wikipedia (Koblet de rosa hasta la penúltima etapa).
   - **Dato comprobado** · penúltima etapa (20 de 21, Bolzano–Bormio; la 21 fue Bormio–Milán): Wikipedia · bikeraceinfo.
   - **Dato comprobado** · Coppi ataca en la subida, Koblet no puede seguirle, gana en Bormio y el Giro: Wikipedia ·
     bikeraceinfo · Cyclingnews (ataque a 11 km de la cima; esa cifra solo en Cyclingnews → no se dice).
   - **Una sola fuente** · paredes de nieve y hielo: bikeraceinfo («walls of snow and ice that lined the road»). Se deja
     marcado en el borrador: si al producir no aparece segunda fuente, se quita esa frase.
   - **Dato comprobado** · Cima Coppi desde 1965, en honor a Coppi, muerto en 1960: Cyclingnews · Wikipedia «Cima Coppi».
   - **Dato comprobado** · 2.757 m: Wikipedia · Cyclingnews (otras tablas y el parque nacional dan 2.758 m; se dice
     «dos mil setecientos y pico» y en pantalla 2.757 m).
   - **Dato comprobado** · 48 curvas por Prato: Wikipedia · Parco Nazionale dello Stelvio · Cyclingnews · Pirelli · PJAMM.
   - **Dato comprobado** · subida desde Prato: PJAMM 24,3 km y +1.808 m (→ 7,4 %) · Pirelli ~25 km, +1.851 m, 7,5 % →
     en pantalla «24 km · +1.800 m · 7,5 %».
   - **Descartado** · margen final del Giro (Wikipedia 1'26" frente a bikeraceinfo 1'29"): no coinciden → no se dice.
   - **Descartado** · número exacto de veces que el Stelvio ha sido Cima Coppi (Cyclingnews 10, Wikipedia 9 + 1965): no se dice.
   - **Descartado** · anécdotas de anfetaminas o de la vida privada de Coppi (bikeraceinfo): fuera por la regla de tono.
5. **Nuestros datos:** esta tarea no tiene Metricool. Por `queue.json`, las piezas con voz de puertos (Tourmalet,
   Alpe d'Huez, Angliru) tiran de 45–55 s y de bucle con el primer plano; se mantiene.

## B. Laboratorio de 5 ganchos (curiosidad · claridad · relevancia · credibilidad · retención = /50)

| # | Mecanismo | Texto en pantalla + primera frase | Cu | Cl | Re | Cr | Rt | Total |
|---|---|---|---|---|---|---|---|---|
| 1 | Brecha de curiosidad | «La cima del Giro tiene NOMBRE» · «El punto más alto del Giro tiene nombre de persona.» | 9 | 9 | 7 | 9 | 9 | **43** |
| 2 | Ruptura de creencia | «2 min de ventaja a un día del final… no sirven» · «Llevar casi dos minutos a un día del final no sirve de nada.» | 8 | 7 | 7 | 8 | 8 | 38 |
| 3 | Golpe en 2.ª persona | «Si aflojas antes del último puerto…» · «Si vas sobrado y aflojas antes del último puerto, te pasa esto.» | 7 | 7 | 9 | 7 | 7 | 37 |
| 4 | Número concreto | «48 curvas. 27 más que el Alpe d'Huez» · «Este puerto tiene 27 curvas más que el Alpe d'Huez.» | 7 | 9 | 6 | 9 | 6 | 37 |
| 5 | Lo que está en juego | «Un Giro entero en una subida» · «Un Giro entero se decidió en esta subida.» | 7 | 8 | 6 | 8 | 7 | 36 |

Se queda el **1** (y el 2 pasa a segundo gancho en el s. 3–6: «a un día del final»). El 3 se usa como destinatario del CTA.
Promesa cumplida: el vídeo explica el nombre (s. 29–35) y enseña la cima.

## C. Guion con retención y prueba de corte
- 0–3 s gancho por capas (placa «CIMA COPPI» que se escribe + texto + primera frase) · 3–6 s segundo gancho («a un día del final»).
- Cada 6–8 s algo nuevo: lugar (Stelvio) → rivales y marcador → ataque → victoria → nombre de la cima → datos del perfil → CTA/reto.
- Bucle abierto: «¿por qué tiene nombre?» se cierra en el s. 29–35; el último plano vuelve a la placa del primero con hueco en blanco («tu Cima Coppi»).
- Prueba de corte: se quitaron «Coppi pensó que se moría» (una fuente, y suena a sufrimiento), «27 curvas más que el
  Alpe d'Huez» (enseña poco, ya hubo curvas en dos piezas) y el compañero que marcó el ritmo (Carrea; un nombre más que
  no prepara el final). Cada frase restante engancha, enseña o prepara el cierre.
- Duración ~50 s (rango del formato 45–75 s): no se alarga.

## D. Filtro de voz humana
- Frases de 3 a 17 palabras; varias cortas («Hay paredes de nieve.», «Coppi ataca.»).
- Sin ninguna palabra de la lista prohibida; sin «no es X, es Y»; sin tríos de adjetivos; sin transiciones de teletienda.
- Detalles concretos: 1953, casi dos minutos, Bormio, 1960/1965, 48 curvas.
- Una sola mención hablada a pedalmap.es, al final. Textos de IG, TikTok y YouTube distintos entre sí, 1–2 emojis, 4–5 hashtags.
- Pronunciación preparada en SPOKEN (Stélvio, Kóblet, años en letra, «pedal map punto es»).

## G. Versión sin sonido
Hecha primero (tabla del borrador). Leída solo con los textos en pantalla: se entiende quién iba líder, que Coppi
remonta, por qué la cima se llama así y el reto final. Sin caras: siluetas con maillot y cartel con el nombre.

## E. Autoauditoría
Pendiente: se hace sobre el MP4 final cuando haya voz (media ≥ 8 y ningún criterio < 7). No se puede puntuar la voz ni
los fotogramas sin render; no está listo para programar.

## Fuentes
- https://en.wikipedia.org/wiki/1953_Giro_d%27Italia
- https://bikeraceinfo.com/giro/giro1953.html
- https://en.wikipedia.org/wiki/Stelvio_Pass
- https://www.cyclingnews.com/features/what-is-the-cima-coppi-the-story-of-the-giro-ditalias-highest-climb
- https://www.cyclingnews.com/features/the-stelvio-the-sacred-mountain-of-the-giro-ditalia
- https://en.wikipedia.org/wiki/Cima_Coppi
- https://www.parconazionale-stelvio.it/en/the-national-park/stilfserjoch-pass-road.html
- https://www.pirelli.com/global/en-ww/road/bicycles/king-stelvio-the-climb-from-prato-122161/
- https://pjammcycling.com/climb/26.Passo dello Stelvio Prato Allo Stelvio

## 19-dic 03:23 · tarea de producción
- `python3 tools/tts.py --check` → HTTP 403 (9.º día seguido, 11–19-dic): GEMINI_API_KEY no llega a la sesión.
- Reservas: no hay GEMINI_API_KEY_2, GOOGLE_TTS_API_KEY ni AZURE_SPEECH_KEY; el proxy de la nube rechaza
  texttospeech.googleapis.com (Chirp 3 HD) y speech.platform.bing.com (edge-tts); Kokoro tiene otro timbre.
- El guion ya se escribió con el sistema de calidad (A–D, G y versión sin sonido del 18-dic): no hace falta rehacerlo.
- Sin voz no hay MP4 ni autoauditoría E → sigue en `guion_listo_sin_voz`. Si la ejecución del 20-dic tampoco tiene
  voz, pasa al domingo 27-dic.

## 19-dic 09:52 · tarea de producción (segunda ejecución del día)
- `python3 tools/tts.py --check` → mismo HTTP 403: GEMINI_API_KEY no llega a la sesión (10.ª comprobación fallida, 11–19-dic).
- El proxy sigue rechazando texttospeech.googleapis.com y speech.platform.bing.com (connect_rejected 403); sin claves de reserva.
- Sin cambios: Stelvio sigue `guion_listo_sin_voz` para el 20-dic; rueda-te-debe-30 para el 23-dic. El lunes 21-dic
  (historias del ciclismo) queda sin guion: no se escribe un tercer borrador sin voz mientras haya dos en cola.

## 19-dic ~10:00 · ejecución manual («Ray ya ha puesto la clave»)
- 1 sola petición de prueba: `python3 tools/tts.py --check` → HTTP 403 «Permission denied on the service»; GEMINI_API_KEY
  **no está** en el entorno de esta sesión (ninguna variable GEMINI_*/GOOGLE_TTS_*/AZURE_* llega).
- Probable causa: esta ejecución reutiliza una sesión abierta antes del cambio, así que no recoge las variables nuevas del
  entorno; hace falta una sesión nueva (la de las 03:23 de mañana, o lanzar la tarea en una sesión nueva).
- No se produce nada: Stelvio y rueda-te-debe-30 siguen `guion_listo_sin_voz`; nada nuevo en publer_pendientes.json.

## 19-dic · tarea de producción (sesión nueva)
- `python3 tools/tts.py --check` → HTTP 403 «Permission denied on the service»; GEMINI_API_KEY sigue sin llegar
  (tampoco GEMINI_API_KEY_2, GOOGLE_TTS_API_KEY ni AZURE_SPEECH_KEY). Ocurre también en una sesión recién abierta, así
  que no es por reutilizar sesión: la clave no está en el entorno de nube que usa esta tarea programada.
- Sin voz no hay MP4 ni autoauditoría E: Stelvio sigue `guion_listo_sin_voz`. La próxima ejecución (20-dic) ya buscará
  a partir del 21, así que si no hay voz hoy el Stelvio pasa al domingo 27-dic; rueda-te-debe-30 sigue para el 23-dic.

## 19-dic 09:59 · ejecución manual (diagnóstico tras añadir dominio y clave al entorno «Pedalmap»)
- (a) `GEMINI_API_KEY` **no existe** en el entorno de esta sesión (longitud 0; ninguna variable GEMINI_* presente).
- (b) Petición de prueba (`tools/tts.py --check`, sin clave porque no llega) → **HTTP 403**. Cuerpo (200 primeros
  caracteres): `{ "error": { "code": 403, "message": "Permission denied on the service.", "status": "PERMISSION_DENIED",
  "details": [ { "@type": "type.googleapis.com/google.rpc.ErrorInfo", "reason": "ACCESS_DENIED", "domain": "googleapis.com"`.
- El 403 **viene de Google, no del proxy**: la respuesta es JSON de googleapis.com, sin líneas [agent-proxy]. Una petición
  a `generativelanguage.googleapis.com/v1beta/models` con clave falsa devuelve 400 `API_KEY_INVALID` de Google → el
  dominio ya pasa por el proxy. Lo que falta es la clave: Google rechaza la petición porque llega sin `x-goog-api-key`.
- Causa probable: esta sesión no corre en el entorno «Pedalmap» (o arrancó antes de guardar la variable), así que no
  recoge GEMINI_API_KEY. No se produce nada; Stelvio y rueda-te-debe-30 siguen `guion_listo_sin_voz`; no se toca
  publer_pendientes.json.

## 20-dic 03:23 · tarea de producción
- `python3 tools/tts.py --check` → HTTP 403 «Permission denied on the service»; GEMINI_API_KEY sigue sin llegar a la
  sesión (longitud 0) aun siendo una sesión nueva. El proxy sigue rechazando texttospeech.googleapis.com y
  speech.platform.bing.com (connect_rejected 403). Sin claves de reserva.
- Como estaba previsto, el Stelvio pasa al **domingo 27-dic, 21:00** (mismo formato «Puertos con historia»); el guion
  (A–D, G y versión sin sonido) no cambia. rueda-te-debe-30 sigue para el miércoles 23-dic.
- Lunes 21-dic (historias del ciclismo): sin pieza; no se escribe un tercer borrador sin voz con dos en cola.


## E. Autoauditoría (22-dic, sobre el MP4 final de 40,6 s)
Voz: AI Studio, Gemini 2.5 Flash TTS, Sadaltager, a 1,2x (grabada a mano; no se llamó al TTS). Voz comprobada por transcripción automática del MP4 final, no de oído. La grabación coincide con el guion. −14,4 LUFS. «Paredes de nieve»: segunda fuente encontrada (italia.it), se mantiene. Fotogramas revisados.

| Criterio | Nota |
|---|---|
| Gancho | 8 |
| Claridad | 8 |
| Originalidad | 8 |
| Retención | 8 |
| Utilidad / emoción | 8 |
| Credibilidad | 8 |
| Compartidos | 8 |
| Guardados | 7 |
| Plataforma | 8 |
| Voz y audio | 8 |
**Media: 7,9** · programable. Debilidad: ilustración sencilla y algún tramo de 3 s con poco movimiento.
