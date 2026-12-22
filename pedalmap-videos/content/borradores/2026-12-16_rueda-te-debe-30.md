# Miércoles 16-dic-2026 · 21:00 · Curiosidades y ciencia: «Tu amigo que nunca da un relevo te debe un 30 %»

Estado: `listo_para_publer` (22-dic: voz grabada en AI Studio, vídeo montado para el 30-dic; lo de abajo es el historial). Antes: `guion_listo_sin_voz` · **nueva fecha: miércoles 23-dic-2026, 21:00** (16-dic 03:23: la voz sigue con el mismo 403, 6.º día; el 16-dic se queda sin vídeo). Historial: (14-dic 03:23, tarea de producción; 15-dic 03:23: la voz sigue sin funcionar, mismo 403, edge-tts sin red → el miércoles 16-dic se queda sin vídeo con voz; candidato al 23-dic). `tools/tts.py --check` → HTTP 403 «Permission denied
on the service» (GEMINI_API_KEY no llega a la sesión) y no hay ninguna clave de reserva en el entorno
(GEMINI_API_KEY_2, GOOGLE_TTS_API_KEY, AZURE_SPEECH_KEY: no; edge-tts ni siquiera instalado y sin red; Kokoro tendría otro
timbre → «Voz y audio» < 7). Guion ya pasado por el sistema de calidad (A–D); falta voz, arte, render y la autoauditoría E
sobre el MP4. Si el 16-dic ya pasó cuando haya voz, vale para el siguiente miércoles libre (guion atemporal).

Audiencia: España (21:00) · Reel IG + TikTok + YouTube Short (@pedalmap). `TTS_KIND=curio`.
Destinatario: el de la grupeta que se pasa la salida a tu rueda (y, de rebote, el que siempre tira).
Investigación, ganchos, prueba de corte y filtro de voz: `content/auditorias/2026-12-16_rueda-te-debe-30.md`.

## Versión sin sonido (se hace PRIMERO; tiene que contar la historia sola)

| s | Plano (estilo «Curiosidades ilustradas») | Texto en pantalla |
|---|---|---|
| 0–3 | Fondo crema. Dos ciclistas-silueta en fila; el de atrás con cara de pillo (emoji 😏 encima, sin rasgos). Factura de papel girada que cae: «Le debes:» | «Te debe un **30 %**» |
| 3–5 | El de delante resopla 💨; pegatina «Spoiler» medio tapada | «el que tira… **también gana**» |
| 5–10 | Fondo cielo. Barra de esfuerzo «solo» 100 → «a rueda» baja con rebote | «a rueda: **–30 %**» |
| 10–15 | Ciclista con flechas de aire que le chocan; tarta: porción enorme «AIRE» | «AIRE ≈ **90 %**» · (pequeño) «a ritmo fuerte» |
| 15–19 | Burbuja dibujada con rotulador detrás del primero; el segundo dentro, tranquilo | «su **burbuja**» |
| 19–24 | Fondo menta. Pelotón visto desde arriba: 121 puntitos que aparecen en cascada | «**121** ciclistas» · «simulación» |
| 24–29 | Mapa de calor sencillo: delante coral, en medio azul claro; cifra gigante | «solo **5–7 %** del aire» |
| 29–34 | Dos velocímetros: grupo 54 · «lo que notas» 12–15 | «notas **12–15 km/h**» · «vas a **54**» |
| 34–41 | Fondo rosa. Vuelta a los dos de fila: el de atrás «tapa» el remolino de detrás del primero (espiral que se encoge) | «tú **también le ayudas**» · «**+2–3 %**» · «gratis» |
| 41–45 | Móvil con chat de grupeta; mensaje «👀» reenviado | «Mándaselo al que va **a tu rueda**» |
| 45–48 | Dos pegatinas grandes A / B | «A 💪 tiro yo · B 😏 a rueda» |
| 48–53 | Mapa de una ruta en estilo PedalMap: tramos con flechas de viento de cara en coral; el par de siluetas reaparece y la factura «Te debe un 30 %» vuelve a caer (bucle) | «¿Dónde te da el **viento de cara**?» · «pedalmap.es» |

Números en pantalla (deben coincidir con el guion): 30 % · 90 % · 121 · 5–7 % · 12–15 km/h · 54 · 2–3 %.
Arte sugerido: estructura de `examples/curiosidad_*` y movimiento de `examples/desnivel_v2/`; subtítulos cinéticos de
1–3 palabras con la palabra clave en caja amarilla `#FFD23F`, cifras gigantes que rebotan, «pop» en cada cambio de plano.

## Variación (distinta del Ventoux, Angliru y Alpe d'Huez)
- Apertura: una factura que cae (objeto cotidiano + humor), no un puerto ni un animal.
- Tema de ciencia, no de puerto: primera curiosidad de física de la serie de miércoles.
- Bucle abierto en el s. 3–5 («el que tira también gana») que se cierra en el s. 34–41; última frase enlaza con la primera.
- Duración objetivo: ~50 s. Movimiento: aire que fluye, burbuja, cascada de puntos, mapa de calor.

## lines.py

```python
T={"t1":[
 "Tu amigo que nunca da un relevo te debe un 30 %.",
 "Pero ojo: el que tira también se lleva algo.",
 "Ir pegado a una rueda te quita hasta un 30 % del esfuerzo.",
 "¿Por qué? A ritmo fuerte, casi el 90 % de lo que te frena es aire.",
 "El de delante abre el hueco. Y tú vas metido en su burbuja.",
 "En un pelotón ya es de risa: simularon uno de 121 ciclistas.",
 "Los de en medio notaban solo un 5 o un 7 % del aire de ir solos.",
 "Como ir a 12 o 15 por hora… mientras el grupo va a 54.",
 "Y tú, ahí detrás, también ayudas al de delante.",
 "Le rellenas el hueco de aire de su espalda. Poquito, un 2 o 3 %. Pero gratis.",
 "Mándaselo al que lleva toda la salida a tu rueda.",
 "¿Tú qué eres: A, de los que tiran, o B, de rueda?",
 "Y antes del domingo, mira en pedalmap.es dónde te da el viento de cara en tu ruta.",
 "Ahí se decide quién tira… y quién te debe un 30 %.",
]}
SPOKEN={"t1":{
 0:"Tu amigo que nunca da un relevo te debe un treinta por ciento.",
 2:"Ir pegado a una rueda te quita hasta un treinta por ciento del esfuerzo.",
 3:"¿Por qué? A ritmo fuerte, casi el noventa por ciento de lo que te frena es aire.",
 5:"En un pelotón ya es de risa: simularon uno de ciento veintiún ciclistas.",
 6:"Los de en medio notaban solo un cinco o un siete por ciento del aire de ir solos.",
 7:"Como ir a doce o quince por hora… mientras el grupo va a cincuenta y cuatro.",
 9:"Le rellenas el hueco de aire de su espalda. Poquito, un dos o tres por ciento. Pero gratis.",
 12:"Y antes del domingo, mira en pedal map punto es dónde te da el viento de cara en tu ruta.",
 13:"Ahí se decide quién tira… y quién te debe un treinta por ciento.",
}}
```

Una sola mención hablada a pedalmap.es (frase 12). 195 palabras habladas ≈ 50–54 s a x1,2 (el Angliru, ~190, dio 52 s).

## Textos

Instagram:
```
Tu amigo que nunca da un relevo te debe un 30 % 😏
En una simulación de un pelotón de 121 ciclistas, los de en medio notaban solo un 5–7 % del aire. Y el que tira también gana algo: un 2–3 % gracias al de detrás.
Mándaselo al que se pasa la salida a tu rueda.
¿Tú qué eres? A 💪 tiro yo / B a rueda
Mira dónde te da el viento de cara en tu ruta en pedalmap.es (link en la bio)
#ciclismo #grupeta #ciclismoderuta #sabiasque #curiosidades
```

TikTok: `El que va a tu rueda se ahorra hasta un 30 %… y tú también ganas algo. ¿A (tiras) o B (a rueda)? Mira el viento de tu ruta en pedalmap.es, link en la bio #ciclismo #grupeta #sabiasque #bici`
TikTok title: `Ir a rueda: quién le debe qué a quién 😏`

YouTube (Short, canal @pedalmap, audiencia España), variantes:
1. «¿Cuánto te ahorras yendo a rueda? (y por qué el de delante también gana) | Curiosidades del ciclismo» ← elegido (promesa más clara y concreta, encaja con el formato «¿Por qué…?»)
2. «Tu amigo que nunca da un relevo te debe un 30 %»
3. «En el pelotón vas a 54 pero notas 12 km/h»
Descripción: «Ir pegado a una rueda ahorra hasta un 30 % del esfuerzo; en mitad de un pelotón de 121 ciclistas solo notas
un 5–7 % del aire, y el que tira gana un 2–3 % gracias al de detrás (estudios de Bert Blocken, TU Eindhoven). Mira dónde
te da el viento de cara en tu ruta: https://pedalmap.es #ciclismo #grupeta #curiosidades»

Etiqueta de contenido IA: sí (voz sintética).

## Fuentes (2 por dato) — detalle en la auditoría
- Hasta ~30 % menos esfuerzo a rueda de uno: Liv Cycling («hasta un 30 %») · Velo/Outside (Blocken: ~35,6 % menos arrastre) · SportAragón (32–38 % a 0,3–1 m).
- Aire ≈ 90 % de la resistencia a ritmo de carrera: Blocken et al., Europhysics News 2013 · AIP Inside Science.
- Pelotón de 121, en medio y detrás 5–7 % del arrastre de ir solo; «como ir a 12–15 km/h en un pelotón a 54»: TU Eindhoven (Cursor, 2018) · ScienceDaily (2018) · artículo «Aerodynamic drag in cycling pelotons» (research.tue.nl).
- El de delante gana ~2–3 % con uno detrás: Blocken et al., Europhysics News 2013 (2,6 %) · AIP Inside Science (hasta 2,5 %) · Liv (3 %) · Velo (2–2,5 %).
