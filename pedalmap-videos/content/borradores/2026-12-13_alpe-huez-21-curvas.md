# Domingo 13-dic-2026 · 20:00 · Puertos con historia nº 2: Alpe d'Huez y sus 21 curvas

Estado: `guion_listo_sin_voz` (11-dic, tarea de producción: `tools/tts.py --check` → HTTP 403, GEMINI_API_KEY no llega
a la sesión). La próxima ejecución con voz debe producir ESTE primero si el 13-dic sigue libre; si ya pasó, moverlo al
siguiente domingo libre.

Destinatario: el de la grupeta que siempre pregunta «¿cuánto queda?» / el que cuenta las curvas.
Arte sugerido: partir de `examples/puerto_tourmalet_v2/` (v.html + prep.py + rec.js + mix.py), estilo «Curiosidades
ilustradas», subtítulos cinéticos 1–3 palabras con palabra clave en caja amarilla, números gigantes que rebotan.

## Variación (distinta del Tourmalet)
- Apertura: carretera en zigzag dibujada con un cartel gigante «21» que va bajando 21 → 20 → 19 (cuenta atrás).
- Planos: placa azul y blanca de curva con nombre; papel «1952» + silueta (sin cara) de ciclista con maillot amarillo;
  camino de tierra; pila de placas con «2 nombres» (pegatina «¡No caben!»); curva 7 con banderitas naranjas y
  tiendas de campaña; trofeo «8 victorias»; perfil de desnivel (14 km · 8 % · +1.100 m); cima ~1.850 m con confeti;
  buscador «Tu puerto…» y «¿Cuántas curvas tiene?».
- Duración objetivo: ~50 s. Música: pulsos alegres + «pops» en cada cambio de plano.

## lines.py

```python
T={"t1":[
 "Si algún día subes el Alpe d'Huez, vas a contar al revés: de la curva veintiuno… a la uno.",
 "Son veintiuna curvas de herradura, y los carteles van bajando según subes. Cuenta atrás, literal.",
 "Y en las curvas no hay publicidad: hay placas con los nombres de los que han ganado arriba en el Tour.",
 "El primero fue Fausto Coppi, en 1952: la primera llegada en alto de la historia del Tour… y por un camino de tierra.",
 "Desde entonces han ganado tantos que ya no caben: algunas curvas llevan dos nombres.",
 "¿Y la curva siete? Esa es la curva de los holandeses.",
 "Miles de aficionados acampan días antes, todo de naranja. Holanda es el país que más veces ha ganado ahí arriba.",
 "Lo he mirado: desde Bourg-d'Oisans son unos catorce kilómetros.",
 "Con un ocho por ciento de media y más de mil cien metros de desnivel.",
 "Y arriba, casi mil ochocientos cincuenta metros de altura.",
 "Mándaselo al de tu grupeta que siempre pregunta cuánto queda: aquí se lo dicen en cada curva.",
 "Y tú: busca tu puerto en pedalmap.es y dime cuántas curvas tiene.",
]}
SPOKEN={"t1":{
 0:"Si algún día subes el Alp dués, vas a contar al revés: de la curva veintiuno… a la uno.",
 3:"El primero fue Fausto Copi, en mil novecientos cincuenta y dos: la primera llegada en alto de la historia del Tur… y por un camino de tierra.",
 6:"Miles de aficionados acampan días antes, todo de naranja. Holanda es el país que más veces ha ganado ahí arriba.",
 7:"Lo he mirado: desde Bur dUasán son unos catorce kilómetros.",
 11:"Y tú: busca tu puerto en pedal map punto es y dime cuántas curvas tiene.",
}}
```

Números en pantalla (deben coincidir): 21 curvas · 1952 · curva 7 · 14 km · 8 % · +1.100 m · 1.850 m.

## Textos

Instagram:
```
¿Sabías que en el Alpe d'Huez se sube contando AL REVÉS? De la curva 21 a la 1 🔢🚴
Cada curva lleva una placa con un ganador del Tour… y ya hay tantos que algunas tienen dos nombres. La 7 es «la curva de los holandeses» 🧡
Mándaselo al de tu grupeta que siempre pregunta «¿cuánto queda?».
¿Tú lo subirías? 🚴 Sí / 😅 Ni loco
Busca tu puerto en pedalmap.es (link en la bio) y dime cuántas curvas tiene 👇
#ciclismo #alpedhuez #puertos #tourdefrancia #curiosidades
```

TikTok: `En el Alpe d'Huez se sube contando al revés: de la curva 21 a la 1 🔢 Busca tu puerto en pedalmap.es (link en la bio) 👇 #ciclismo #alpedhuez #curiosidades #puertos`
TikTok title: `Alpe d'Huez: cuenta atrás de 21 curvas 🔢`

## Fuentes (2 por dato)
- 21 curvas numeradas de 21 (abajo) a 1 (arriba): [procyclinguk, las 21 curvas](https://procyclinguk.com/?p=33424277451) ·
  [tour-magazin.de](https://www.tour-magazin.de/fr/professionnel-cyclisme/tour-de-france/alpe-d-huez-la-reine-des-virages-dans-les-alpes/) ·
  [bluewin](https://www.bluewin.ch/en/sport/by-fausto-coppi-beat-breu-and-21-legendary-hairpin-turns-li.3539808)
- Placas con los ganadores de etapa; algunas curvas con dos nombres (p. ej. curva 14 Breu/Pinot): procyclinguk · tour-magazin.de · bluewin
- Coppi 1952, primera llegada en alto de la historia del Tour, camino sin asfaltar:
  [Cyclingnews](https://www.cyclingnews.com/features/alpe-dhuez-a-history-of-the-most-famous-21-turns-of-the-tour-de-france/) ·
  tour-magazin.de · [BikeRadar](https://www.bikeradar.com/news/alpe-d-huez-tour-de-france-in-numbers)
- Curva 7 = «Dutch Corner»; Holanda, país con más victorias (8): BikeRadar · bluewin · Cyclingnews
- Datos de la subida desde Bourg-d'Oisans: 13,8 km al 8,1 % (BikeRadar, bluewin, [alpedhuez.com](https://www.alpedhuez.com/en/alpe-dhuez-the-mythical-climb));
  14,6 km, +1.112 m, 7,6 %, cima 1.840 m ([cols-cyclisme.com](https://www.cols-cyclisme.com/arves-et-grandes-rousses/france/station-de-l-alpe-d-huez-depuis-bourg-d-oisans-c1.htm));
  cima 1.850 m (BikeRadar, bluewin). Por eso el guion redondea: «unos 14 km, 8 % de media, más de 1.100 m, casi 1.850 m».
