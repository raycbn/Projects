# Domingo 27-dic-2026 (antes 20-dic, movido por falta de voz) · 21:00 · Puertos con historia nº 4: el Stelvio y por qué el techo del Giro tiene nombre de persona

Estado: `listo_para_publer` (22-dic: voz grabada en AI Studio, vídeo montado para el 27-dic; lo de abajo es el historial). Antes: `guion_listo_sin_voz` (18-dic, tarea de producción). `tools/tts.py --check` → HTTP 403 «Permission denied on the
service»: GEMINI_API_KEY no llega a esta sesión (8.º día seguido, 11–18-dic) y no hay claves de reserva. No se
produce con Kokoro (otro timbre: «Voz y audio» < 7).
Si alguien genera la voz (AI Studio, como el 11 y el 13-dic, u otra sesión con la clave), producir ESTE el 19 o el 20-dic;
si el 20 ya pasó, vale para el siguiente domingo libre (guion atemporal).

Audiencia: España (21:00). Destinatario: el de la grupeta que siempre dice «vamos sobrados» antes del último puerto.
Investigación, 5 ganchos, prueba de corte y filtro de voz: `content/auditorias/2026-12-20_stelvio-cima-coppi.md`.

## Versión sin sonido (se hace PRIMERO; tiene que contar la historia sola)

| s | Plano (estilo «Curiosidades ilustradas») | Texto en pantalla |
|---|---|---|
| 0–3 | Fondo cielo. Montaña ilustrada con nieve y, en la cumbre, una placa de calle «CIMA ___» que se rellena con rotulador: «COPPI». Pegatina «¿Sabías que…?» | «La cima del Giro tiene **NOMBRE**» |
| 3–6 | Calendario de cuaderno «1953» con la última hoja arrancándose; reloj de arena | «y es por lo que pasó aquí… **a un día del final**» |
| 6–12 | Fondo menta. Mapa sencillo de Italia con chincheta en los Alpes; cartel «STELVIO 2.757 m»; carretera en zigzag | «**STELVIO** · Italia» · «**2.757 m**» |
| 12–18 | Dos siluetas sin cara: una con maillot rosa (cartel «KOBLET») y otra azul (cartel «COPPI»); marcador entre ellas | «el líder: Koblet» · «Coppi, a **casi 2 min**» |
| 18–24 | Paredes de nieve dibujadas a los lados de la carretera; la silueta azul se levanta del sillín y se va (líneas de velocidad) | «primera vez del Giro en el Stelvio» · «Coppi **ataca**» |
| 24–29 | Silueta rosa pequeña al fondo; la azul cruza una pancarta; corona de laurel que cae con «pop» | «gana en Bormio» · «y **gana el Giro**» |
| 29–35 | Fondo crema. Calendario salta de 1960 a 1965; la placa «CIMA COPPI» vuelve a la cumbre (eco del plano 1) | «desde **1965**» · «el punto más alto = **Cima Coppi**» |
| 35–42 | Perfil de desnivel dibujándose (estilo pedalmap.es) con contador de curvas; tres números que caen | «**48 curvas**» · «**24 km**» · «**+1.800 m**» · «**7,5 %**» |
| 42–46 | Dos amigos-silueta; bocadillo «Vamos sobrados» tachado con rotulador | «Mándaselo al del **"vamos sobrados"**» |
| 46–51 | Buscador «Tu ruta…» → «punto más alto: ¿?» y la placa «CIMA ___» del plano 1 con hueco en blanco (bucle) | «¿Cuál es **tu** Cima Coppi?» · «🚴 Lo subo / 😅 Ni loco» · «pedalmap.es» |

Números en pantalla (deben coincidir con el guion): 1953 · 2.757 m · casi 2 min · 1965 · 48 · 24 km · +1.800 m · 7,5 %.
Arte sugerido: partir de `examples/puerto_tourmalet_v2/` (v.html + prep.py + rec.js + mix.py); subtítulos cinéticos de
1–3 palabras con la palabra clave en caja amarilla `#FFD23F`; cifras gigantes que rebotan; «pop» en cada cambio de plano.
Siluetas sin cara (nada de retratos de Coppi ni de Koblet): solo color del maillot y cartel con el nombre.

## Variación (distinta del Ventoux, Covadonga y Farellones)
- Apertura: una placa con un nombre que se escribe a mano (ni cifra gigante ni zigzag de curvas, que se usó en Farellones).
- Bucle abierto en el s. 0–6 («¿por qué tiene nombre?» / «a un día del final») que se cierra en el s. 24–35.
- Las 48 curvas salen solo como dato del perfil, no como gancho (Alpe d'Huez y Farellones ya abrieron con curvas).
- Duración objetivo: ~50 s. Movimiento: hoja de calendario que se arranca, siluetas que se separan, placa que vuelve.

## lines.py

```python
T={"t1":[
 "El punto más alto del Giro tiene nombre de persona.",
 "Y es por lo que pasó en este puerto, a un día del final.",
 "Es el Stelvio, en Italia. Dos mil setecientos y pico metros.",
 "Giro de 1953. El líder es Koblet, un suizo, y Coppi va a casi dos minutos.",
 "Esa carrera sube el Stelvio por primera vez. Hay paredes de nieve.",
 "Y en plena subida, Coppi ataca. Koblet no puede seguirle.",
 "Coppi gana en Bormio… y se lleva el Giro.",
 "Coppi murió en 1960. Y desde 1965, el punto más alto de cada Giro se llama Cima Coppi.",
 "Lo he mirado: cuarenta y ocho curvas, unos veinticuatro kilómetros y más de mil ochocientos metros de desnivel.",
 "Mándaselo al de tu grupeta que siempre dice vamos sobrados.",
 "Y tú: mete tu ruta en pedalmap.es y dime cuál es tu Cima Coppi.",
]}
SPOKEN={"t1":{
 2:"Es el Stélvio, en Italia. Dos mil setecientos y pico metros.",
 3:"Giro de mil novecientos cincuenta y tres. El líder es Kóblet, un suizo, y Coppi va a casi dos minutos.",
 4:"Esa carrera sube el Stélvio por primera vez. Hay paredes de nieve.",
 5:"Y en plena subida, Coppi ataca. Kóblet no puede seguirle.",
 7:"Coppi murió en mil novecientos sesenta. Y desde mil novecientos sesenta y cinco, el punto más alto de cada Giro se llama Cima Coppi.",
 10:"Y tú: mete tu ruta en pedal map punto es y dime cuál es tu Cima Coppi.",
}}
```

Una sola mención hablada a pedalmap.es (la última frase). `TTS_KIND=curio`. ~120 palabras habladas → ~48–52 s a 1,2x.
Nota para el montaje: la frase 5 («paredes de nieve») tiene una sola fuente (bikeraceinfo); si al producir no se
encuentra una segunda, cambiarla por «Esa carrera sube el Stelvio por primera vez.» y quitar las paredes de nieve del plano.

## Textos

Instagram:
```
El punto más alto del Giro tiene nombre de persona 🏔️
En 1953, Coppi iba a casi 2 minutos del líder a un día del final… y en la primera subida del Giro al Stelvio le dio la vuelta a la carrera. Desde 1965 la cima más alta de cada Giro se llama «Cima Coppi».
Mándaselo al de tu grupeta que siempre dice «vamos sobrados».
¿Tú lo subirías? 🚴 Lo subo / 😅 Ni loco
Mete tu ruta en pedalmap.es (link en la bio) y dime cuál es tu Cima Coppi.
#ciclismo #stelvio #giroditalia #puertos #historiadelciclismo
```

TikTok: `Por qué el techo del Giro se llama Cima Coppi: lo que pasó en el Stelvio en 1953 🏔️ ¿Cuál es la tuya? Míralo en pedalmap.es (link en la bio) #ciclismo #stelvio #giro #puertos`
TikTok title: `Stelvio: la cima con nombre de persona`

YouTube (Short, canal @pedalmap, audiencia España), variantes:
1. «Por qué la cima más alta del Giro se llama Cima Coppi | Puertos con historia» ← elegido (claro, concreto, se busca)
2. «Stelvio 1953: el ataque que le dio la vuelta al Giro a un día del final»
3. «48 curvas y 2.757 m: el puerto donde Coppi ganó el Giro»
Descripción: «El Stelvio (2.757 m) entró en el Giro en 1953: Coppi iba a casi dos minutos de Koblet a un día del final, atacó
en la subida y ganó la carrera. Desde 1965 el punto más alto de cada Giro se llama Cima Coppi. Desde Prato: 48 curvas,
unos 24 km y más de 1.800 m de desnivel. Planifica tu ruta en https://pedalmap.es #ciclismo #stelvio #giroditalia»

Etiqueta de contenido IA: sí (voz sintética).

## Fuentes (2 por dato) — detalle en la auditoría
- 1953, primera vez del Giro en el Stelvio: Wikipedia (Giro 1953 y Stelvio Pass) · Cyclingnews («What is the Cima Coppi» y «The Stelvio: the sacred mountain»).
- Koblet líder, Coppi a casi 2 min antes de la etapa: bikeraceinfo (1'59") · Cyclingnews («almost 2-minute deficit»). Penúltima etapa: Wikipedia Giro 1953 · bikeraceinfo (etapa 20 de 21).
- Coppi ataca en la subida, gana en Bormio y el Giro: Wikipedia Giro 1953 · bikeraceinfo · Cyclingnews.
- Cima Coppi desde 1965, en honor a Coppi (muerto en 1960): Cyclingnews · Wikipedia (Cima Coppi).
- 2.757 m: Wikipedia (Stelvio Pass) · Cyclingnews (2.758 m en algunas tablas; parque nacional: 2.758 m) → en pantalla 2.757 m, hablado «dos mil setecientos y pico».
- 48 curvas por Prato: Wikipedia · Parco Nazionale dello Stelvio · Cyclingnews · Pirelli · PJAMM.
- 24 km / +1.800 m / 7,5 %: PJAMM (24,3 km, +1.808 m → 7,4 %) · Pirelli (~25 km, +1.851 m, 7,5 %).
