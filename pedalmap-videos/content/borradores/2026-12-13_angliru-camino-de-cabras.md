# Domingo 13-dic-2026 · 21:00 · Puertos con historia nº 3: el Angliru, el puerto que era un camino de cabras

Estado: `guion_listo_sin_voz` (12-dic, tarea de producción). `tools/tts.py --check` → HTTP 403 («GEMINI_API_KEY no
llega a esta sesión») y en el entorno no hay ninguna clave de reserva (GEMINI_API_KEY_2, GOOGLE_TTS_API_KEY,
AZURE_SPEECH_KEY: no). edge-tts no sale por la red; la única voz que funciona es Kokoro (`em_alex`), con otro timbre
distinto de la voz fija Sadaltager → «Voz y audio» no llegaría al 7, así que no se produce con esa voz.
La próxima ejecución con voz (o el usuario desde AI Studio, como el 11-dic) produce ESTE primero si el 13-dic sigue
libre; si ya pasó, al siguiente domingo libre (guion atemporal).

Audiencia: España (21:00). Destinatario: el de la grupeta que dice que todo es «un repecho».
Investigación, ganchos y filtro de voz: `content/auditorias/2026-12-13_angliru-camino-de-cabras.md`.

## Versión sin sonido (se hace PRIMERO; tiene que contar la historia sola)

| s | Plano (estilo «Curiosidades ilustradas») | Texto en pantalla |
|---|---|---|
| 0–3 | Fondo menta. Cabra ilustrada subiendo una cuesta muy empinada de tierra, pegatina «¿Sabías que…?» | «Esto era un **CAMINO DE CABRAS**» |
| 3–7 | Ciclista-silueta (sin cara) que se tapa la bici con la mano; pegatina «🤫» | «Y los pros hicieron algo que **daba vergüenza**» |
| 7–13 | Fondo cielo. Mapa simple de Asturias con chincheta + apisonadora que asfalta: «1997» → calendario salta a «1999» | «**ANGLIRU** · Asturias» · «asfaltado: 1997» · «la Vuelta: 1999» |
| 13–19 | Cartel de carretera «Cueña les Cabres» con traducción en rotulador; cifra gigante que rebota | «la cuesta de las cabras» · «**23,5 %**» |
| 19–26 | Fondo crema. Niebla dibujada, coche de equipo atascado en la rampa, siluetas de aficionados empujándolo | «niebla 🌫️» · «coches **clavados**» · «¡y la gente los empujaba!» |
| 26–31 | Bielas en primer plano: 1 plato → aparece un 3.º plato pequeño con «pop»; pegatina «Spoiler» | «**TRIPLE PLATO**» · «como un cicloturista 😅» |
| 31–36 | Dos siluetas en la niebla, cartel «1 km», una adelanta a la otra; banderita en la meta | «último km» · «Chava Jiménez **gana**» |
| 36–44 | Perfil de desnivel dibujándose (estilo pedalmap.es), tres números que caen | «**12,5 km**» · «**10 %** de media» · «**+1.250 m**» |
| 44–47 | Dos amigos-silueta; bocadillo «Bah, es un repecho» tachado con rotulador | «Mándaselo al del **"es un repecho"**» |
| 47–52 | Buscador «Tu puerto…» → «rampa máx.: ¿?» y la cabra del plano 1 asoma por arriba (bucle) | «¿Lo subirías? 🚴 Sí / 🐐 Ni loco» · «pedalmap.es» |

Números en pantalla (deben coincidir con el guion): 1997 · 1999 · 23,5 % · 12,5 km · 10 % · +1.250 m.
Arte sugerido: partir de `examples/puerto_tourmalet_v2/` (v.html + prep.py + rec.js + mix.py), subtítulos cinéticos de
1–3 palabras con la palabra clave en caja amarilla `#FFD23F`, cifras gigantes que rebotan, «pop» en cada cambio de plano.

## Variación (distinta del Tourmalet y del Alpe d'Huez)
- Apertura: un animal (cabra) en vez de carretera o cartel; primer plano sin bici.
- Bucle abierto en el s. 3–7 («algo que daba vergüenza») que se cierra en el s. 26–31 (triple plato).
- Duración objetivo: ~50 s. Movimiento: niebla que entra y sale, plato que «crece», perfil que se dibuja.

## lines.py

```python
T={"t1":[
 "Este puerto de la Vuelta era un camino de cabras. Literal.",
 "Y el día que llegaron los profesionales, hicieron algo que hasta entonces daba vergüenza.",
 "Es el Angliru, en Asturias. Lo asfaltaron en 1997… y en 1999 subió la Vuelta por primera vez.",
 "Su rampa más dura se llama Cueña les Cabres. La cuesta de las cabras: un 23,5 %.",
 "Aquel día había niebla y lluvia. Los coches se quedaban clavados en las rampas…",
 "y la gente los empujaba, igual que a los ciclistas.",
 "¿Y lo que daba vergüenza? Muchos montaron triple plato. Sí, el del cicloturista.",
 "En el último kilómetro, el Chava Jiménez alcanzó a Tonkov y ganó arriba.",
 "Lo he mirado: doce kilómetros y medio, un diez por ciento de media y unos mil doscientos cincuenta metros de desnivel.",
 "Mándaselo al de tu grupeta que dice que todo es un repecho.",
 "Y tú: busca tu puerto en pedalmap.es y dime su rampa más dura. Que esto… era de las cabras.",
]}
SPOKEN={"t1":{
 2:"Es el Anglíru, en Asturias. Lo asfaltaron en mil novecientos noventa y siete… y en mil novecientos noventa y nueve subió la Vuelta por primera vez.",
 3:"Su rampa más dura se llama Cueña les Cabres. La cuesta de las cabras: un veintitrés y medio por ciento.",
 7:"En el último kilómetro, el Chava Jiménez alcanzó a Tónkov y ganó arriba.",
 10:"Y tú: busca tu puerto en pedal map punto es y dime su rampa más dura. Que esto… era de las cabras.",
}}
```

Una sola mención hablada a pedalmap.es (la última frase). Para curiosidades/puertos: `TTS_KIND=curio`.

## Textos

Instagram:
```
Este puerto de la Vuelta era un camino de cabras. Literal 🐐
Su rampa más dura se llama Cueña les Cabres (23,5 %), y en 1999 hasta los profesionales montaron triple plato para subirla.
Mándaselo al de tu grupeta que dice que todo es «un repecho».
¿Tú lo subirías? 🚴 Sí / 🐐 Ni loco
Busca tu puerto en pedalmap.es (link en la bio) y dime su rampa más dura 👇
#ciclismo #angliru #puertos #lavuelta #curiosidades
```

TikTok: `El Angliru era un camino de cabras: su rampa se llama «la cuesta de las cabras» 🐐 ¿Cuál es la rampa más dura de tu puerto? Míralo en pedalmap.es (link en la bio) #ciclismo #angliru #puertos #curiosidades`
TikTok title: `Angliru: el puerto de las cabras 🐐`

YouTube (Short, canal @pedalmap, audiencia España), variantes:
1. «El puerto de la Vuelta que era un camino de cabras | Puertos con historia» ← elegido (el más claro y concreto)
2. «Angliru: por qué los profesionales montaron triple plato»
3. «23,5 %: la rampa del Angliru que paraba hasta los coches»
Descripción: «El Angliru (Asturias) se asfaltó en 1997 y la Vuelta lo subió por primera vez en 1999: niebla, coches
atascados y profesionales con triple plato. 12,5 km al 10 % de media. Busca tu puerto en https://pedalmap.es #ciclismo #angliru #lavuelta»

Etiqueta de contenido IA: sí (voz sintética).

## Fuentes (2 por dato) — detalle en la auditoría
- Camino de cabras / «Cueña les Cabres» = paso de cabras: Cyclingnews («no more than a goat track», 2008) · Cyclingnews (qué es el Angliru) · GCN («newly paved cattle road»).
- Asfaltado 1997 (la Cueña, dos años después): Cyclingnews (qué es el Angliru) · GCN (camino de ganado recién asfaltado).
- 1999, etapa 8, primera vez: Wikipedia · Cyclingnews (look back 1999) · Turismo Asturias.
- 23,5 % en la Cueña les Cabres: Turismo Asturias (500 m, 23,5 % máx.) · Cyclingnews (23,5 % ~500 m en el km 10,5). Wikipedia da 23,6 %.
- Niebla y lluvia; coches atascados; aficionados empujando coches: GCN · Rouleur · Cyclingnews 1999 (lluvia fría y niebla espesa).
- Triple plato en 1999: Rouleur (triples; «ya no daba vergüenza») · Cyclingnews 1999 («many riders fitted triple cranksets or mountain bike cassettes»).
- Jiménez alcanza a Tonkov en el último km y gana: Wikipedia · Cyclingnews 1999 · GCN (últimos 500 m) · Turismo Asturias.
- 12,5 km · ~10 % · ~1.250 m: cols-cyclisme (12,5 km, 9,98 %, +1.248 m, cima 1.570 m) · Wikipedia (12,5 km, 10,13 %, +1.266 m) · Turismo Asturias (10,13 %).
