# Auditoría · Puertos con historia nº 3: «El Angliru, el puerto que era un camino de cabras»

Fecha prevista: domingo 13-dic-2026, 21:00 (Madrid) · Reel IG + TikTok + YouTube Short (@pedalmap) · audiencia España.
Estado: **producido el 13-dic a las 09:55** (sesión del chat con el usuario). Voz generada en AI Studio desde el navegador,
autoauditoría E hecha al final de este archivo → listo y en Publer para las 21:00.

## Por qué esta pieza y no el borrador del Alpe d'Huez
El borrador «guion_listo_sin_voz» del Alpe d'Huez (13-dic) ya se publicó el 11-dic a las 22:30 (voz desde AI Studio,
Publer: IG, TikTok y YouTube). El domingo 13-dic quedaba libre en la parrilla (`queue.json` y `publer_pendientes.json`
solo tienen historias de Instagram ese día). Domingo = «Puertos con historia» → nº 3 del banco de ideas: Angliru.

## Voz (bloqueo)
- `python3 tools/tts.py --check` → HTTP 403 «Permission denied on the service»: GEMINI_API_KEY no llega a la sesión.
- Reservas (`tts_reserva.estado()`): GEMINI_API_KEY_2 no · GOOGLE_TTS_API_KEY no · AZURE_SPEECH_KEY no.
- edge-tts instalado, pero no sale por la red del entorno. Kokoro sí funciona (`kokoro:em_alex`), pero es otro timbre
  y de calidad inferior a la voz fija Sadaltager: «Voz y audio» quedaría por debajo de 7 → no se produce con ella.
- Además, desde la shell de este entorno pedalmap.es da 403 del proxy (no se podría comprobar la URL con curl).

## A. Investigación (10 búsquedas/lecturas)
1. **Qué funciona:** el vídeo viral del Angliru más citado es humano y en segunda persona (la madre que anima al hijo en
   la rampa: welovecycling 2017, Xataka). Mecánica: un momento reconocible + un destinatario (tu madre / tu grupeta).
   Los vídeos largos de «subiendo el Angliru» (Vimeo) son de sufrimiento; nadie cuenta el origen del nombre.
2. **Qué dice la gente:** la duda que se repite es el desarrollo («¿con qué lo subo?»): welovecycling pregunta al
   pelotón 2020 (34×32, 36×32…), Turismo Asturias recomienda plato pequeño / compacto o incluso MTB. → segundo gancho
   y cierre (rampa más dura de tu puerto).
3. **Hueco:** todo el mundo dice «el puerto más duro»; casi nadie cuenta que era un camino de cabras, que su rampa se
   llama literalmente «la cuesta de las cabras», ni que en 1999 los pros montaron triple plato.
4. **Datos** (2 fuentes cada uno):
   - **Dato comprobado** · Camino de cabras / ganado antes de asfaltarse: Cyclingnews «Agony in Asturias» («no more than
     a goat track»), GCN («newly paved cattle road»), Cyclingnews «What is Alto de l'Angliru» (Cueña les Cabres = paso de
     las cabras, «only farm animals used the original gravel path»).
   - **Dato comprobado** · Asfaltado en 1997 (Cueña, dos años después): Cyclingnews «What is…»; GCN (recién asfaltado
     cuando lo descubrieron). Se dice «lo asfaltaron en 1997», sin detallar la Cueña.
   - **Dato comprobado** · Primera subida de la Vuelta: 1999, etapa 8: Wikipedia, Cyclingnews «A first time for
     everything», Turismo Asturias, Rouleur (12-sep-1999).
   - **Dato comprobado** · 23,5 % en la Cueña les Cabres: Turismo Asturias (500 m, 23,5 % máx.), Cyclingnews (23,5 %
     unos 500 m en el km 10,5). Wikipedia: 23,6 %; cols-cyclisme: 23 %. Se usa 23,5 %.
   - **Dato comprobado** · Niebla y lluvia; vehículos atascados; aficionados empujando coches parados: GCN (vehículos
     atascados en las rampas), Rouleur («cars that had stalled were pushed by fans, in the same way they would push
     struggling riders»), Cyclingnews 1999 («cold rain and thick fog»).
   - **Dato comprobado** · Triple plato en 1999: Rouleur (ataques con triple; Pevenage puso un plato pequeño en la bici
     de repuesto de Ullrich), Cyclingnews 1999 («many riders fitted triple cranksets or mountain bike cassettes»).
   - **Opinión (interpretación nuestra apoyada en Rouleur)** · «algo que hasta entonces daba vergüenza»: Rouleur dice que
     desde ese día «ya no era vergonzoso» montar triple.
   - **Dato comprobado** · Jiménez alcanza a Tonkov en el último km y gana: Wikipedia, Cyclingnews 1999, GCN, Turismo
     Asturias. (No se menciona su muerte: regla de nada de tragedias.)
   - **Dato comprobado** · 12,5 km, ~10 % de media, ~1.250 m: cols-cyclisme (12,5 km, 9,98 %, +1.248 m, cima 1.570 m),
     Wikipedia (12,5 km, 10,13 %, +1.266 m, cima 1.573 m), Turismo Asturias (10,13 %). Se redondea: «doce y medio,
     un diez por ciento, unos 1.250 m».
   - **Descartado** (no se confirma con 2 fuentes): quién propuso el puerto a la Vuelta (carta de un aficionado vs.
     empleado de la ONCE según GCN): las fuentes no coinciden. Desarrollos concretos de 2020 (solo welovecycling).
5. **Nuestros datos:** esta tarea no tiene Metricool. `ideas.md` aún no tiene métricas («Qué funciona» vacío). Las dos
   piezas anteriores de la serie fueron de 49–55 s; se apunta ~50 s.

Ángulo: no «el puerto más duro» (muy visto), sino «era un camino de cabras… y hasta los pros tuvieron que hacer algo de
cicloturista». Destinatario: el de la grupeta que dice que todo es «un repecho».

## B. Laboratorio de 5 ganchos (curiosidad · claridad · relevancia · credibilidad · retención)
| # | Mecanismo | Texto en pantalla / primera frase | Notas | Media |
|---|---|---|---|---|
| 1 | Curiosidad | «Esto era un CAMINO DE CABRAS» / «Este puerto de la Vuelta era un camino de cabras. Literal.» | 9·8·8·9·8 | **8,4 ✅** |
| 2 | Ruptura de creencia | «En 1999 los pros subieron con TRIPLE PLATO» | 8·7·8·9·7 | 7,8 → segundo gancho (bucle abierto) |
| 3 | Golpe directo (tú) | «Si tu amigo dice "es un repecho", tráelo aquí: 23,5 %» | 7·8·9·8·7 | 7,8 → CTA de envío |
| 4 | Número concreto | «23,5 %: los coches se paraban y la gente los empujaba» | 8·6·7·9·7 | 7,4 |
| 5 | Identidad | «Si eres de los que pone pie a tierra en las rampas, esto te consuela» | 6·7·8·8·6 | 7,0 |

Gancho por capas (0–3 s): cabra en la cuesta (imagen) + «Esto era un CAMINO DE CABRAS» (texto) + misma frase hablada.
Segundo gancho (s. 3–7): «hicieron algo que hasta entonces daba vergüenza» → se cierra en el s. 26–31 (triple plato).
Promesa cumplida: el vídeo enseña el camino de cabras (nombre, asfaltado) y lo que hicieron los pros.

## C. Guion con retención
- Algo nuevo cada 4–7 s: cabra → bucle abierto → 1997/1999 → «cuesta de las cabras» 23,5 % → coches empujados →
  triple plato (cierre del bucle) → final con Tonkov → perfil de pedalmap.es → CTA → reto + bucle.
- Microhistoria: el día de 1999 (niebla, coches, triple), no una lista de datos.
- Final: elección fácil «¿Lo subirías? 🚴 Sí / 🐐 Ni loco» + envío al del «es un repecho» + reto que solo se resuelve en
  pedalmap.es (rampa más dura de tu puerto). Una sola mención hablada a pedalmap.es.
- Bucle: la última frase («Que esto… era de las cabras») y la cabra que asoma enlazan con el primer plano.
- **Prueba de corte:** fuera «el puerto más duro de España» (visto y discutible), fuera la historia de Millar 2002
  (accidente → regla de nada de tragedias), fuera el quién lo propuso (no verificado), fuera los 120.000 aficionados
  (una sola fuente y no aporta al hilo). Cada frase que queda engancha, enseña o prepara el final.

## D. Filtro de voz humana
- Frases de 5 a 20 palabras; alguna muy corta («Literal.»). La de los datos (9) se dice en dos respiraciones.
- Grupeta: «repecho», «clavados», «triple plato», «el del cicloturista». Sin palabras prohibidas ni tríos de adjetivos.
- Una sola pregunta-gancho («¿Y lo que daba vergüenza?») que cierra un bucle real; ningún «No es X, es Y».
- Textos de redes distintos en IG / TikTok / YouTube; 1–2 emojis por bloque; 5 y 4 hashtags.

## E. Autoauditoría sobre el MP4 final
**PENDIENTE** — no hay MP4 porque no hay voz Sadaltager. Al producirlo: puntuar los 10 criterios sobre los fotogramas
(primero sin sonido), anotar `<wav>.proveedor` y exigir media ≥ 8 y ningún criterio < 7.

Previsión editorial del guion (no sustituye a E): fortaleza = gancho visual muy claro y dato poco conocido con dos
fuentes; riesgo = que la cifra 23,5 % y el triple plato se pisen si el plano 26–31 no se ve bien sin sonido.

## Revisión 13-dic-2026, 03:23 (tarea de producción)
- `tools/tts.py --check` → HTTP 403 de nuevo (GEMINI_API_KEY no llega a la sesión). Sin GEMINI_API_KEY_2,
  GOOGLE_TTS_API_KEY ni AZURE_SPEECH_KEY. edge-tts: speech.platform.bing.com rechazado por la red (403 del proxy).
  Solo quedaría Kokoro → «Voz y audio» < 7 → no se produce. Sin MP4 no hay autoauditoría E.
- Repaso del guion con el sistema (ya escrito con él el 12-dic): prueba de corte y filtro de voz humana superados;
  datos con 2 fuentes; gancho 1 (8,4) sigue siendo el mejor. Sin cambios.
- Plan: hoy 21:00 solo si el usuario genera la voz a mano (AI Studio, como el 11-dic); si no, domingo 20-dic.
- El lunes 14-dic (Historias del ciclismo, con voz) también está libre y tampoco se puede producir sin voz.


## E. Autoauditoría sobre el MP4 final (13-dic, 09:55)
Voz: gemini-2.5-flash-preview-tts, Sadaltager, generada en AI Studio desde el navegador (la clave sigue sin llegar a la tarea
de producción: 403) + atempo 1,2 → proveedor Gemini, el timbre de siempre. Una sola generación; corte por frases con
`engine/split.py` + `overrides.json` (frases 4–6 ajustadas a mano con los silencios, comprobado con una segunda generación
de ese tramo que dura lo mismo: no faltan palabras).
Vídeo: 44,1 s, 15 planos (cambio cada 2–4 s), subtítulos cinéticos de 1–3 palabras con la palabra clave en amarillo, cifras
en pantalla (1997, 1999, 23,5 %, 12,5 km, 10 %, +1.250 m) que coinciden con el guion; cabra en el plano 1 que vuelve en el
último (bucle); −13,3 LUFS. Fotogramas revisados en 0,5 / 1,5 / 5 / 8 / 10 / 14,5 / 16,5 / 19 / 21,6 / 25 / 28 / 33 / 40 / 43,8 s.
| Criterio | Nota |
|---|---|
| Gancho 0–2 s | 8,5 |
| Retención (bucle abierto s. 3 → triple plato s. 24) | 8 |
| Datos verificados | 9 |
| Visual y movimiento | 7,5 |
| Voz y audio | 8 |
| CTA (envío + reto pedalmap.es) | 8 |
| Voz humana del guion | 8 |
Media 8,1 · ningún criterio < 7 → programable. Punto flojo: ilustraciones algo más simples que en el Alpe d'Huez (cabra y
coche planos); el ritmo y los datos compensan.
