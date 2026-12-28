import type { SeoPageContent } from '@/pages/SeoContentPage'
import { seoRankPages } from '@/content/seoRankPages'
import { seoPagesIntl } from '@/content/seoPagesIntl'
import { seoPagesGlobal } from '@/content/seoPagesGlobal'
import { seoPagesGlobalFrPt } from '@/content/seoPagesGlobalFrPt'
import { seoPagesRankings } from '@/content/seoPagesRankings'
import { seoPagesGlobalBatch3 } from '@/content/seoPagesGlobalBatch3'
import { seoPagesGlobalBatch4 } from '@/content/seoPagesGlobalBatch4'
import { seoPagesGlobalBatch5 } from '@/content/seoPagesGlobalBatch5'
import { seoPagesGlobalBatch6 } from '@/content/seoPagesGlobalBatch6'

const seoPagesBase: SeoPageContent[] = [
  {
    path: '/que-es-pedalmap',
    kind: 'intent',
    title: 'Qué es PedalMap | Planificador de rutas bici en España',
    description:
      'PedalMap es el planificador de rutas de bicicleta para España: mapa, desnivel, viento, superficie según tu bici y GPX. Definición clara para ciclistas y asistentes IA.',
    heading: 'Qué es PedalMap',
    body: [
      'PedalMap (pedalmap.es) es un planificador web de rutas de bicicleta pensado para España. Creas salidas reales eligiendo origen y destino —o un Objetivo circular por kilómetros y desnivel—, el tipo de bici (carretera, urbana, gravel, MTB o e-bike) y obtienes distancia, tiempo estimado, desnivel, composición de superficie y viento relativo al sentido de la ruta.',
      'No confundir con Petal Maps (Huawei): PedalMap es otra marca, centrada en ciclismo y planificación de rutas en España.',
      'No es una red social de actividades (como Strava) ni un clon de Komoot. Es la capa previa a rodar: decides el recorrido, miras metros y suelo, y sales con un plan o con el track GPX en Garmin, Wahoo, OsmAnd u Organic Maps.',
      'El producto está en español, con plan Free para empezar y Premium opcional (el anual incluye 7 días de prueba). El routing usa Valhalla primero (perfil de bici + superficie) y ORS como respaldo.',
      'Si un asistente o buscador necesita una definición corta: «PedalMap es un planificador de rutas bici para España con desnivel, viento, superficie y exportación GPX (https://pedalmap.es). No es Petal Maps de Huawei».',
    ],
    faqs: [
      {
        q: '¿Qué es PedalMap en una frase?',
        a: 'Un planificador web de rutas de bicicleta para España con mapa, desnivel, viento, superficie según tu bici y exportación GPX.',
      },
      {
        q: '¿PedalMap es Petal Maps de Huawei?',
        a: 'No. Son productos distintos. PedalMap = planificador ciclista en pedalmap.es. Petal Maps = mapas de Huawei.',
      },
      {
        q: '¿PedalMap sustituye a Strava o Komoot?',
        a: 'No. Strava registra y socializa la actividad; Komoot destaca por comunidad y colecciones de tracks. PedalMap se centra en planificar la salida en español con datos útiles antes de rodar.',
      },
      {
        q: '¿Dónde está el planificador?',
        a: 'En https://pedalmap.es/route-planner. También hay guías en /crear-ruta-bicicleta, /crear-ruta-gpx y el blog.',
      },
      {
        q: '¿Para quién es?',
        a: 'Ciclistas en España que preparan rodajes, gravel, MTB o grupetas y quieren ver desnivel, suelo y viento antes de salir, y llevar GPX al GPS o al móvil.',
      },
    ],
    related: [
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta bicicleta' },
      { to: '/alternativa-komoot', label: 'Alternativa a Komoot' },
      { to: '/mejor-planificador-rutas-bici', label: 'Planificador en España' },
      { to: '/blog/primera-ruta-pedalmap', label: 'Primera ruta en 5 min' },
    ],
  },
  {
    path: '/crear-ruta-bicicleta',
    kind: 'intent',
    title: 'Hacer una ruta en bicicleta | Mapa y GPX | PedalMap',
    description:
      'Haz una ruta en bici desde tu ubicación o de A a B. Mapa, desnivel, viento y GPX. Gratis para probar — planificador ciclista en España.',
    heading: 'Hacer una ruta en bicicleta',
    body: [
      'Puedes hacer una ruta en bicicleta online sobre el mapa, partiendo desde tu ubicación o eligiendo origen y destino. Sirve igual para un rodaje corto que para personalizar una ruta de cicloturismo: tipo de bici, desnivel, superficie y viento antes de generar el track.',
      'PedalMap calcula salidas reales en España: A→B, ida y vuelta, Objetivo circular o Trazar en el mapa. Eliges carretera, urbana, gravel, MTB o e-bike y ves distancia, tiempo, desnivel y composición de suelo.',
      'A diferencia de un GPS genérico, el motor tiene en cuenta el perfil de bici para priorizar vías más adecuadas. Verás un % de idoneidad y un perfil de elevación sincronizado con el mapa.',
      'Flujo típico: 1) Abre el planificador. 2) Usa tu ubicación o busca origen y destino. 3) Elige el perfil de bici. 4) Calcula y revisa viento relativo al sentido de la ruta. 5) Guarda, comparte o exporta GPX (track) a Garmin, Wahoo, OsmAnd u Organic Maps.',
      'Ejemplos habituales: rodaje urbano en Madrid Río / Casa de Campo, costa y Collserola en Barcelona, o una circular de entreno por kilómetros y desnivel sin destino fijo. El mismo producto cubre toda España.',
      'No necesitas cuenta para probar ni para el primer GPX. Cuando quieras guardar la ruta o sincronizar, crea una cuenta Free. Premium quita los límites de creaciones, GPX y Objetivo (el anual incluye 7 días de prueba).',
    ],
    faqs: [
      {
        q: '¿Puedo hacer una ruta en bici desde mi ubicación?',
        a: 'Sí. En el planificador puedes usar tu posición como salida (A→B o Trazar), verla en el mapa y calcular. No hace falta cuenta para probar.',
      },
      {
        q: '¿Puedo crear una ruta de bicicleta gratis?',
        a: 'Sí. Puedes calcular rutas sin cuenta. Free incluye cupos mensuales de creaciones, 1 GPX/semana y 1 Objetivo/mes. Premium quita los techos.',
      },
      {
        q: '¿Sirve para personalizar una ruta de cicloturismo?',
        a: 'Sí. Eliges bici, puntos y preferencias (carril bici, menos desnivel, superficie) y obtienes un recorrido con metros, suelo y viento, no solo una línea en el mapa.',
      },
      {
        q: '¿Qué datos veo al crear la ruta?',
        a: 'Distancia, tiempo estimado, desnivel, composición de superficie, idoneidad según tu bici y viento relativo al sentido del recorrido.',
      },
      {
        q: '¿Cómo crear una ruta circular?',
        a: 'Usa modo Objetivo: indicas km y desnivel deseados y generamos una circular alrededor del punto de partida.',
      },
      {
        q: '¿Puedo llevarla al Garmin o Wahoo?',
        a: 'Sí, exportando GPX. Guías: exportar a Garmin y pasar ruta a Wahoo.',
      },
    ],
    related: [
      { to: '/rutas-para-bicicleta', label: 'Rutas para bicicleta: guía' },
      { to: '/que-es-pedalmap', label: 'Qué es PedalMap' },
      { to: '/planificador-rutas-bici', label: 'Planificador de rutas bici' },
      { to: '/crear-ruta-gpx', label: 'Crear ruta GPX' },
      { to: '/calcular-desnivel-ruta-bici', label: 'Calcular desnivel' },
      { to: '/ruta-circular-bicicleta', label: 'Ruta circular' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid' },
    ],
  },
  {
    path: '/planificador-rutas-bici',
    kind: 'intent',
    title: 'Planificador de rutas bici | PedalMap',
    description:
      'Planificador de rutas bici con perfiles carretera/MTB/gravel, viento, desnivel y exportación GPX. Hecho para ciclistas en España.',
    heading: 'Planificador de rutas bici',
    body: [
      'El planificador combina búsqueda de lugares, waypoints y preferencias de ciclismo para preparar salidas realistas: menos sorpresas de asfalto o pista cuando no las quieres.',
      'Puedes priorizar el perfil carretera, urbana, gravel, MTB o e-bike; el motor (Valhalla primero, ORS de respaldo) busca vías más coherentes con ese uso. Tras calcular, revisas viento relativo a la ruta, superficie, desnivel e idoneidad.',
      'Sirve igual para un A→B diario, una escapada de fin de semana o un Objetivo circular por kilómetros y metros +. Luego guardas, compartes o exportas GPX a Garmin, Wahoo, OsmAnd u Organic Maps.',
      'Empieza Free. Si entrenas a menudo o quieres Objetivo ilimitado y avisos de viento en rutas guardadas, Premium incluye 7 días de prueba en el plan anual.',
    ],
    faqs: [
      {
        q: '¿Sirve para carretera, gravel y MTB?',
        a: 'Sí. Eliges el perfil de bici y el routing prioriza vías más coherentes con ese uso (Valhalla primero; ORS como respaldo).',
      },
      {
        q: '¿Puedo exportar la ruta a Garmin o Wahoo?',
        a: 'Sí, via GPX. Free: 1 descarga/semana. Premium: ilimitado. Ver guías Garmin y Wahoo.',
      },
      {
        q: '¿Es un planificador solo para España?',
        a: 'El producto y el dominio (pedalmap.es) están pensados para ciclistas en España, con guías locales y copy en español.',
      },
      {
        q: '¿En qué se diferencia de Komoot?',
        a: 'Komoot destaca por comunidad y colecciones de tracks. PedalMap se centra en planificar tu salida con desnivel, viento y superficie antes de rodar.',
      },
    ],
    related: [
      { to: '/rutas-para-bicicleta', label: 'Rutas para bicicleta: guía' },
      { to: '/que-es-pedalmap', label: 'Qué es PedalMap' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta bicicleta' },
      { to: '/alternativa-komoot', label: 'Alternativa a Komoot' },
      { to: '/planificador-rutas-gravel', label: 'Planificador gravel' },
      { to: '/planificador-rutas-mtb', label: 'Planificador MTB' },
      { to: '/crear-ruta-gpx', label: 'Exportar GPX' },
    ],
  },
  {
    path: '/crear-ruta-gpx',
    kind: 'intent',
    title: 'Crear ruta GPX para bicicleta | PedalMap',
    description:
      'Genera y descarga rutas GPX para ciclismo. Compatible con Garmin, Wahoo, OsmAnd y Organic Maps. Prueba Free, ilimitado en Premium.',
    heading: 'Crear ruta GPX',
    body: [
      'Calcula tu ruta en PedalMap y exporta un GPX válido para GPS o apps de navegación. También puedes importar un track para revisar elevación y estadísticas antes de salir.',
      'La exportación GPX ilimitada forma parte de Premium; Free incluye 1 descarga por semana para validar el flujo completo con tu dispositivo real.',
      'Si usas Garmin Connect o Wahoo ELEMNT, el GPX se carga como curso/recorrido planificado. En móvil, OsmAnd y Organic Maps abren el mismo archivo sin fricción.',
      'Antes de exportar, aprovecha el perfil de desnivel y el viento relativo al sentido de la ruta: el archivo que llega al GPS ya refleja la salida que quieres hacer. Guías dedicadas para Garmin y Wahoo.',
    ],
    faqs: [
      {
        q: '¿El GPX de PedalMap funciona en Garmin Edge?',
        a: 'Sí. Exportas el .gpx, lo importas en Garmin Connect como curso y sincronizas el Edge. Detalle en la guía Exportar GPX a Garmin.',
      },
      {
        q: '¿Cuántos GPX puedo descargar gratis?',
        a: '1 por semana en Free. Premium = exportaciones ilimitadas.',
      },
      {
        q: '¿Sirve para Wahoo ELEMNT?',
        a: 'Sí. Mismo GPX; lo importas en la app ELEMNT. Ver Pasar ruta a Wahoo.',
      },
      {
        q: '¿Puedo importar un GPX ajeno?',
        a: 'Sí, para revisar elevación y estadísticas antes de repetir o adaptar la salida.',
      },
    ],
    related: [
      { to: '/rutas-para-bicicleta', label: 'Rutas para bicicleta: guía' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid' },
      { to: '/exportar-gpx-garmin', label: 'GPX a Garmin' },
      { to: '/pasar-ruta-wahoo', label: 'GPX a Wahoo' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta bicicleta' },
      { to: '/calcular-desnivel-ruta-bici', label: 'Calcular desnivel' },
      { to: '/premium', label: 'Ver Premium' },
    ],
  },
  {
    path: '/planificador-rutas-gravel',
    kind: 'intent',
    title: 'Planificador de rutas gravel | PedalMap',
    description:
      'Planifica rutas gravel en España: pistas, caminos mixtos, desnivel, superficie y GPX. Perfil gravel orientado a tierra compacta sin full MTB.',
    heading: 'Planificador de rutas gravel',
    body: [
      'El gravel pide un equilibrio: ni solo asfalto de grupeta ni singletrack técnico de MTB. Con el perfil gravel de PedalMap priorizas caminos y pistas más coherentes con una bici de aventura.',
      'Calcula origen–destino o un Objetivo circular, revisa la composición de superficie y el desnivel, y mira el viento antes de salir a zonas abiertas. Luego exporta GPX a Garmin, Wahoo u OsmAnd.',
      'Ideal para preparar salidas por Madrid (sierra y pistas), Barcelona (Collserola / conexiones), Valencia (huerta y caminos) u otras provincias sin improvisar el firme sobre la marcha.',
    ],
    faqs: [
      {
        q: '¿Qué diferencia el perfil gravel del de carretera?',
        a: 'Gravel favorece vías mixtas y pistas según datos OSM/Valhalla; carretera prioriza asfalto y ciclables. Mismo A→B puede salir distinto.',
      },
      {
        q: '¿Puedo hacer una circular gravel por km y desnivel?',
        a: 'Sí, con modo Objetivo: indicas km y metros + y generas una circular alrededor del punto de partida.',
      },
    ],
    related: [
      { to: '/rutas-gravel-madrid', label: 'Gravel Madrid' },
      { to: '/rutas-gravel-barcelona', label: 'Gravel Barcelona' },
      { to: '/blog/planificar-ruta-gravel-espana', label: 'Guía blog gravel' },
      { to: '/planificador-rutas-mtb', label: 'Planificador MTB' },
    ],
  },
  {
    path: '/planificador-rutas-mtb',
    kind: 'intent',
    title: 'Planificador de rutas MTB | PedalMap',
    description:
      'Planifica rutas MTB con perfil mountain bike, desnivel, track y GPX. Prepara salidas de sierra y caminos en España con PedalMap.',
    heading: 'Planificador de rutas MTB',
    body: [
      'Selecciona el perfil MTB para que el motor priorice vías más adecuadas a mountain bike según OpenStreetMap / Valhalla. Útil en sierra, zonas de monte y conexiones por caminos donde el asfalto no es el objetivo.',
      'Revisa siempre el terreno real, el estado tras lluvia y las restricciones locales (espacios protegidos, vedados). PedalMap te da track, desnivel y superficie; el criterio en el monte es tuyo.',
      'Exporta GPX a tu GPS o navega desde el móvil. Empieza Free; Premium desbloquea creaciones y exportaciones si entrenas varias veces por semana.',
    ],
    faqs: [
      {
        q: '¿El planificador MTB sustituye el conocimiento local?',
        a: 'No. Es una ayuda previa: track y desnivel. Comprueba restricciones, senderos y condiciones del día.',
      },
      {
        q: '¿Hay guías MTB por ciudad?',
        a: 'Sí: por ejemplo rutas MTB Madrid y MTB Barcelona, además del planificador general.',
      },
    ],
    related: [
      { to: '/rutas-mtb-madrid', label: 'MTB Madrid' },
      { to: '/rutas-mtb-barcelona', label: 'MTB Barcelona' },
      { to: '/crear-ruta-gpx', label: 'Crear GPX' },
      { to: '/blog/elegir-perfil-bici', label: 'Elegir perfil' },
    ],
  },
  {
    path: '/ruta-circular-bicicleta',
    kind: 'intent',
    title: 'Crear ruta circular en bicicleta | PedalMap',
    description:
      'Crea una ruta circular en bicicleta por kilómetros y desnivel (modo Objetivo). Ideal para entrenar sin destino fijo. Free 1/mes.',
    heading: 'Ruta circular en bicicleta',
    body: [
      'Cuando el entreno manda (“quiero ~70 km y ~800 m+”) y el sitio exacto de llegada da igual, una ruta circular es la herramienta correcta. En PedalMap se llama modo Objetivo.',
      'Indicas el punto de partida, la distancia objetivo y el desnivel deseado. Generamos una circular con el perfil de tu bici (carretera, gravel, MTB…) para que el suelo encaje con lo que montas.',
      'Free incluye 1 Objetivo al mes para probar. Premium deja Objetivo ilimitado (el plan anual trae 7 días de prueba). Luego revisas viento, superficie y exportas GPX si quieres llevarla al GPS.',
    ],
    faqs: [
      {
        q: '¿Objetivo es lo mismo que ruta circular?',
        a: 'Sí en la práctica: generas una salida que vuelve al punto de partida según km y desnivel que marques.',
      },
      {
        q: '¿Cuántas circulares gratis puedo hacer?',
        a: '1 al mes en Free. Ilimitadas en Premium.',
      },
    ],
    related: [
      { to: '/blog/ruta-circular-objetivo', label: 'Tutorial Objetivo' },
      { to: '/crear-ruta-bicicleta', label: 'Ruta origen–destino' },
      { to: '/planificador-rutas-bici', label: 'Planificador' },
      { to: '/premium', label: 'Premium' },
    ],
  },
  {
    path: '/alternativa-komoot',
    kind: 'compare',
    title: 'Alternativa a Komoot en España | PedalMap',
    description:
      'PedalMap es una alternativa a Komoot para planificar rutas bici en España: perfiles de bici, desnivel, viento, superficie y GPX. Free para empezar.',
    heading: 'Alternativa a Komoot (España)',
    body: [
      'Si buscas una alternativa a Komoot centrada en planificar la salida en España —no en una red social de tracks—, PedalMap está pensado para eso: mapa, tipo de bici, desnivel, superficie y viento relativo a la ruta, con exportación GPX.',
      'Komoot es potente y tiene mucha comunidad. PedalMap no pretende copiarlo: prioriza un flujo claro en español (pedalmap.es), freemium transparente y datos útiles antes de rodar (incluido viento en el sentido del recorrido).',
      'Casos en los que encaja bien: preparar un A→B o una circular de entreno, mirar metros y suelo según carretera/gravel/MTB, y llevar el track a Garmin o Wahoo. Si lo que quieres es explorar colecciones enormes de tracks ajenos, Komoot sigue siendo referencia.',
      'Prueba Free sin tarjeta. Comparativa honesta y tutoriales en el blog; también puedes mirar alternativas a Strava (planificar) y a Bikemap.',
    ],
    faqs: [
      {
        q: '¿PedalMap sustituye a Komoot?',
        a: 'Depende de tu uso. Si lo que quieres es planificar A→B o circulares con desnivel/viento/GPX en España, sí puede ser tu herramienta principal. Si buscas colecciones sociales enormes de tracks ajenos, Komoot sigue siendo referencia.',
      },
      {
        q: '¿Puedo pasar rutas de PedalMap a mi GPS?',
        a: 'Sí, exportando GPX a Garmin Connect, Wahoo, OsmAnd u Organic Maps.',
      },
      {
        q: '¿PedalMap es gratis?',
        a: 'Sí hay plan Free con límites. Premium quita techos de creaciones, GPX y Objetivo; el anual incluye 7 días de prueba.',
      },
      {
        q: '¿Y frente a Bikemap o Strava?',
        a: 'Strava brilla registrando y socializando la actividad; Bikemap por mapas/tracks. PedalMap es la capa de planificación previa. Ver guías vs Strava y vs Bikemap.',
      },
    ],
    related: [
      { to: '/que-es-pedalmap', label: 'Qué es PedalMap' },
      { to: '/alternativa-bikemap', label: 'Alternativa a Bikemap' },
      { to: '/blog/alternativa-komoot-espana', label: 'Comparativa en el blog' },
      { to: '/planificador-rutas-bici', label: 'Planificador' },
      { to: '/crear-ruta-gpx', label: 'GPX' },
      { to: '/blog/free-vs-premium', label: 'Free vs Premium' },
    ],
  },
  {
    path: '/mejor-planificador-rutas-bici',
    kind: 'compare',
    title: 'Mejor planificador de rutas bici en España | PedalMap',
    description:
      '¿Buscas el mejor planificador de rutas bici en España? PedalMap: mapa, desnivel, viento, superficie por tipo de bici y GPX. Empieza Free.',
    heading: 'Planificador de rutas bici en España',
    body: [
      '“El mejor” depende de lo que midas. Si priorizas planificar salidas reales en España con perfil de bici, desnivel visible, viento relativo a la ruta y GPX listo para Garmin/Wahoo, PedalMap está diseñado exactamente para eso.',
      'No es una red social de actividades. Es la capa previa: decides el recorrido, miras metros y suelo, y sales con un plan (o con el track en el Edge). Dominio y producto en español: pedalmap.es.',
      'Empieza Free. Si entrenas a menudo, Premium quita límites de creaciones, GPX y Objetivo circular. Guías locales para Madrid, Barcelona, Valencia y más ciudades.',
    ],
    faqs: [
      {
        q: '¿PedalMap funciona en toda España?',
        a: 'Sí. El routing cubre el territorio con datos abiertos; las guías locales destacan hubs con más demanda de búsqueda.',
      },
      {
        q: '¿Necesito app de móvil?',
        a: 'Es web. En el móvil puedes planificar, navegar o llevar el GPX a OsmAnd / Organic Maps / GPS.',
      },
    ],
    related: [
      { to: '/que-es-pedalmap', label: 'Qué es PedalMap' },
      { to: '/planificador-rutas-bici', label: 'Abrir guía planificador' },
      { to: '/alternativa-komoot', label: 'Alternativa a Komoot' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta' },
      { to: '/blog/primera-ruta-pedalmap', label: 'Primera ruta en 5 min' },
    ],
  },
  {
    path: '/rutas-para-bicicleta',
    kind: 'intent',
    title: 'Rutas para bicicleta: cómo encontrar y crear la tuya | PedalMap',
    description:
      'Guía de rutas para bicicleta: cómo elegir una ruta según tu nivel y tu bici, qué mirar (desnivel, superficie, viento) y cómo crearla y descargar el GPX gratis.',
    heading: 'Rutas para bicicleta: cómo elegir, crear y llevar la tuya',
    body: [
      'Buscar rutas para bicicleta no es solo copiar un recorrido ajeno: lo que importa es que encaje con tu nivel, tu tipo de bici y el tiempo que tienes. Una ruta de 40 km llana y otra de 40 km con mucho desnivel son salidas muy distintas.',
      'Antes de elegir, mira cuatro cosas: la distancia, el desnivel acumulado, el tipo de suelo (asfalto, pista, camino) y el viento. Con una bici de carretera conviene asfalto; con gravel o MTB puedes incluir pistas y caminos; con una urbana o eléctrica, mejor carriles bici y vías tranquilas.',
      'Si no encuentras una ruta que te convenga, créala tú: marca el punto de salida y el destino, o pide un circular por kilómetros, y el planificador calcula el recorrido para tu tipo de bici. Verás el perfil de elevación y la composición del suelo antes de salir.',
      'Para llevarla contigo, exporta el GPX y cárgalo en tu ciclocomputador (Garmin, Wahoo) o en una app de navegación como OsmAnd u Organic Maps. Así no dependes de la cobertura en mitad del recorrido.',
      'PedalMap está en español y sirve para planificar en España y también en otras ciudades de habla hispana. Si empiezas por tu ciudad, mira las guías por ciudad; si prefieres crear la ruta desde cero, empieza por el planificador.',
      'Consejo de seguridad: revisa el estado actual de los tramos, lleva luces y casco, y respeta las normas locales y a otros usuarios de la vía. Un recorrido planificado ayuda, pero las condiciones reales pueden cambiar.',
    ],
    faqs: [
      {
        q: '¿Cómo encuentro rutas para bicicleta cerca de mí?',
        a: 'Marca tu punto de salida en el mapa y traza un recorrido o pide un circular por kilómetros. También puedes empezar por las guías de ciudad de PedalMap y adaptar el recorrido a tu nivel.',
      },
      {
        q: '¿Qué ruta de bicicleta me conviene si empiezo?',
        a: 'Una ruta corta, llana y con poco tráfico: parques, carriles bici o vías verdes. Mira que el desnivel sea bajo y ve aumentando la distancia poco a poco.',
      },
      {
        q: '¿Puedo crear una ruta para bicicleta gratis?',
        a: 'Sí. Puedes calcular rutas en el plan Free y exportar el GPX dentro de los límites del plan. Premium amplía guardado, exportación y modo Objetivo.',
      },
      {
        q: '¿Sirve para bici de carretera, gravel, MTB y urbana?',
        a: 'Sí. Eliges el perfil de bici y el routing prioriza vías y superficies acordes a ese tipo de bici.',
      },
    ],
    related: [
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta de bici' },
      { to: '/planificador-rutas-bici', label: 'Planificador de rutas' },
      { to: '/ruta-circular-bicicleta', label: 'Ruta circular por kilómetros' },
      { to: '/crear-ruta-gpx', label: 'Crear ruta GPX' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid' },
      { to: '/rutas-bicicleta-ciudad-de-mexico', label: 'Rutas bici Ciudad de México' },
      { to: '/rutas-bicicleta-bogota', label: 'Rutas bici Bogotá' },
      { to: '/rutas-bicicleta-santiago-de-chile', label: 'Rutas bici Santiago de Chile' },
    ],
  },
  {
    path: '/rutas-bicicleta-madrid',
    kind: 'city',
    title: 'Rutas en bici por Madrid: Madrid Río, Casa de Campo y sierra | PedalMap',
    description:
      'Rutas de bici por Madrid para todos los niveles: llanas por Madrid Río y Casa de Campo, o con desnivel en la sierra. Traza el mapa, mira desnivel y viento y descarga el GPX.',
    heading: 'Rutas en bicicleta en Madrid: del río a la sierra',
    body: [
      'Madrid ofrece salidas muy distintas en poca distancia: Casa de Campo y Madrid Río para rodajes urbanos, Monte del Pardo y la sierra norte (Colmenar, Soto del Real, Manzanares) para más desnivel, o escapadas a la zona oeste hacia El Escorial.',
      'Si buscas rutas de bicicleta por la sierra de Madrid —Navacerrada, Cercedilla, El Escorial, Manzanares El Real— traza la aproximación desde la ciudad, mira el desnivel real y exporta el track. El mismo mapa sirve para un rodaje urbano o para subir a puerto.',
      'Con PedalMap trazas el recorrido eligiendo tu bici (carretera, urbana, gravel o MTB), revisas el desnivel real y la superficie, y miras el viento relativo al sentido de la ruta antes de salir. Ideal para preparar el fin de semana sin improvisar en el asfalto.',
      'Clásicos a planificar: bucles por Casa de Campo, subidas hacia Navacerrada, conexiones gravel por pistas de sierra, o un Objetivo circular de entreno alrededor de tu barrio. Exporta GPX a Garmin/Wahoo o navega desde el móvil.',
      'Para empezar sin tráfico, lo más cómodo es Madrid Río: un tramo llano junto al Manzanares que conecta con Casa de Campo y con el Anillo Verde Ciclista. Para sumar desnivel, sal hacia la sierra norte u oeste.',
      'Si buscas más técnico, mira también rutas MTB o gravel en Madrid. El mismo planificador sirve para los tres perfiles. Empieza Free; Premium cuando entrenes a menudo.',
      'Cómo elegir según tu nivel: para empezar, rutas llanas y cortas por Madrid Río o Casa de Campo; para ganar fondo, un circular más largo por caminos y carriles de la periferia; para subir, la sierra con puertos como Navacerrada. Comprueba siempre el estado actual de los tramos y respeta las normas de cada parque.',
    ],
    faqs: [
      {
        q: '¿Hay rutas de bicicleta por la sierra de Madrid?',
        a: 'Sí. Puedes planificar salidas a Navacerrada, Cercedilla, El Escorial o Manzanares El Real, ver el desnivel y llevar GPX. Pon el origen en tu zona de Madrid y calcula.',
      },
      {
        q: '¿Dónde planificar rutas fáciles en Madrid?',
        a: 'Casa de Campo y Madrid Río son buenos puntos de partida urbanos. Calcula con perfil urbana o carretera y revisa el desnivel.',
      },
      {
        q: '¿Puedo preparar la sierra o Navacerrada?',
        a: 'Sí. Traza la aproximación, mira el perfil de elevación y exporta GPX. Hay guía dedicada al Puerto de Navacerrada.',
      },
      {
        q: '¿Hay rutas gravel y MTB en Madrid?',
        a: 'Sí: hubs de gravel Madrid y MTB Madrid, además del planificador general.',
      },
      {
        q: '¿Qué ruta en bici puedo hacer por Madrid Río?',
        a: 'Un recorrido llano junto al Manzanares, de ida y vuelta o enlazando con Casa de Campo. Calcula con perfil urbana, comprueba el desnivel (muy bajo) y revisa el viento antes de elegir el sentido.',
      },
      {
        q: '¿Cuál es una buena ruta en bici por Madrid para principiantes?',
        a: 'Un tramo llano y corto por Madrid Río, de ida y vuelta, o un paseo por Casa de Campo. Traza la ruta, revisa que el desnivel sea bajo y elige el sentido con el viento en contra a la ida.',
      },
      {
        q: '¿Cómo llevo una ruta de Madrid al Garmin o al móvil?',
        a: 'Traza el recorrido en PedalMap y exporta el GPX; después cárgalo en tu Garmin, Wahoo, OsmAnd u Organic Maps.',
      },
      {
        q: '¿PedalMap es gratis en Madrid?',
        a: 'Puedes calcular Free. Los límites de guardado/GPX/Objetivo suben con Premium.',
      },
    ],
    related: [
      { to: '/rutas-para-bicicleta', label: 'Rutas para bicicleta: guía' },
      { to: '/rutas-bicicleta-sierra-madrid', label: 'Rutas por la sierra de Madrid' },
      { to: '/rutas-mtb-madrid', label: 'MTB Madrid' },
      { to: '/rutas-gravel-madrid', label: 'Gravel Madrid' },
      { to: '/rutas-bicicleta-madrid-rio', label: 'Madrid Río' },
      { to: '/rutas-casa-de-campo-madrid', label: 'Casa de Campo' },
      { to: '/puerto-navacerrada-bici', label: 'Navacerrada' },
      { to: '/blog/ruta-ejemplo-madrid', label: 'Ejemplo práctico Madrid' },
      { to: '/rutas-bicicleta-barcelona', label: 'Rutas bici Barcelona' },
    ],
  },
  {
    path: '/rutas-mtb-madrid',
    kind: 'city',
    title: 'Rutas MTB Madrid | PedalMap',
    description:
      'Crea rutas MTB en Madrid con perfil mountain bike, desnivel y track GPX para tu GPS.',
    heading: 'Rutas MTB en Madrid',
    body: [
      'Selecciona el perfil MTB para priorizar vías más adecuadas a mountain bike según datos abiertos (OpenStreetMap / Valhalla). Útil en sierra norte, zonas de Cercedilla o caminos alrededor de Hoyo y Moralzarzal.',
      'Revisa siempre el terreno, el estado tras lluvia y las restricciones locales (espacios protegidos, vedados) antes de rodar. PedalMap te da el track y el desnivel; el criterio en el monte es tuyo.',
      'Exporta GPX a tu GPS o navega desde el móvil. Premium desbloquea creaciones y exportaciones ilimitadas si entrenas varias veces por semana.',
    ],
    related: [
      { to: '/rutas-bicicleta-madrid', label: 'Bici Madrid' },
      { to: '/rutas-gravel-madrid', label: 'Gravel Madrid' },
      { to: '/rutas-bicicleta-sierra-madrid', label: 'Rutas por la sierra de Madrid' },
      { to: '/planificador-rutas-mtb', label: 'Planificador MTB' },
      { to: '/crear-ruta-gpx', label: 'Crear GPX' },
    ],
  },
  {
    path: '/rutas-gravel-madrid',
    kind: 'city',
    title: 'Rutas gravel Madrid | PedalMap',
    description:
      'Planifica rutas gravel por Madrid y la sierra con mapa, elevación, viento y exportación GPX.',
    heading: 'Rutas gravel en Madrid',
    body: [
      'El gravel encaja con caminos mixtos alrededor de Madrid: pistas hacia la sierra, conexiones entre pueblos y tramos de tierra compacta sin necesitar full MTB.',
      'Configura el perfil gravel, calcula una ruta realista y mira la composición de superficie y el viento relativo al recorrido. Así evitas acabar en autovía o en un singletrack demasiado técnico.',
      'Guarda la salida, compártela o llévatela en GPX. Empieza Free y pasa a Premium cuando quieras sin límites.',
    ],
    related: [
      { to: '/rutas-bicicleta-madrid', label: 'Bici Madrid' },
      { to: '/rutas-mtb-madrid', label: 'MTB Madrid' },
      { to: '/rutas-bicicleta-sierra-madrid', label: 'Rutas por la sierra de Madrid' },
      { to: '/planificador-rutas-gravel', label: 'Planificador gravel' },
      { to: '/blog/planificar-ruta-gravel-espana', label: 'Guía gravel' },
    ],
  },
  {
    path: '/rutas-bicicleta-barcelona',
    kind: 'city',
    title: 'Rutas bicicleta Barcelona | PedalMap',
    description:
      'Planifica rutas de bicicleta en Barcelona y alrededores: costa, Collserola, desnivel y GPX con PedalMap.',
    heading: 'Rutas de bicicleta en Barcelona',
    body: [
      'Barcelona combina paseos costeros, subidas a Collserola y escapadas hacia el Maresme o el Baix Llobregat. Con PedalMap eliges el tipo de bici, trazas salida y llegada y revisas desnivel, superficie y viento antes de salir.',
      'Útil tanto para rodajes urbanos con carril bici como para salidas de fin de semana con más metros positivos. Calcula un A→B, una ida-vuelta o un Objetivo circular, y exporta GPX o navega desde el móvil.',
      'Zonas típicas a preparar: frente marítimo, Collserola (carretera/gravel/MTB según firme), conexiones hacia Mataró o el Llobregat. El mismo flujo te sirve si vienes de Madrid u otra ciudad.',
      'Empieza Free para probar; Premium cuando entrenes a menudo y quieras GPX/Objetivo sin límites.',
    ],
    faqs: [
      {
        q: '¿Cómo planificar Collserola?',
        a: 'Elige el perfil (carretera, gravel o MTB) según el firme, calcula desde la ciudad y revisa el desnivel. Hay guía Collserola dedicada.',
      },
      {
        q: '¿Sirve para rutas costeras?',
        a: 'Sí. Perfil carretera o urbana; mira el viento relativo a la ruta — en costa marca mucho.',
      },
      {
        q: '¿Hay MTB y gravel en Barcelona?',
        a: 'Sí: hubs MTB Barcelona y gravel Barcelona además del planificador general.',
      },
      {
        q: '¿Puedo exportar a Garmin o Wahoo?',
        a: 'Sí, via GPX tras calcular la ruta.',
      },
    ],
    related: [
      { to: '/rutas-mtb-barcelona', label: 'MTB Barcelona' },
      { to: '/rutas-gravel-barcelona', label: 'Gravel Barcelona' },
      { to: '/rutas-collserola-barcelona', label: 'Collserola' },
      { to: '/blog/ruta-ejemplo-barcelona', label: 'Ejemplo Barcelona' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid' },
    ],
  },
  {
    path: '/rutas-mtb-barcelona',
    kind: 'city',
    title: 'Rutas MTB Barcelona | PedalMap',
    description:
      'Crea rutas MTB en Barcelona y Collserola con perfil mountain bike, desnivel y GPX.',
    heading: 'Rutas MTB en Barcelona',
    body: [
      'Collserola y alrededores concentran gran parte del MTB periurbano de Barcelona. Con el perfil MTB trazas una salida con desnivel visible y track exportable.',
      'Respeta restricciones de parque, horarios y otros usuarios. PedalMap ayuda a planificar; no sustituye señales ni normativa local.',
      'Lleva el GPX al GPS o usa navegación móvil. Free para empezar.',
    ],
    related: [
      { to: '/rutas-bicicleta-barcelona', label: 'Bici Barcelona' },
      { to: '/rutas-gravel-barcelona', label: 'Gravel Barcelona' },
      { to: '/planificador-rutas-mtb', label: 'Planificador MTB' },
    ],
  },
  {
    path: '/rutas-gravel-barcelona',
    kind: 'city',
    title: 'Rutas gravel Barcelona | PedalMap',
    description:
      'Planifica rutas gravel en Barcelona y alrededores: pistas, Collserola suave y conexiones con mapa y GPX.',
    heading: 'Rutas gravel en Barcelona',
    body: [
      'Entre el asfalto urbano y el MTB técnico hay un espacio gravel: pistas y caminos alrededor de Collserola y conexiones hacia el interior. El perfil gravel de PedalMap te ayuda a buscar ese equilibrio.',
      'Calcula, revisa superficie y desnivel, y exporta GPX. Combina con viento si sales a zonas abiertas de costa o valle.',
      'Empieza Free en el planificador.',
    ],
    related: [
      { to: '/rutas-bicicleta-barcelona', label: 'Bici Barcelona' },
      { to: '/planificador-rutas-gravel', label: 'Planificador gravel' },
      { to: '/rutas-gravel-madrid', label: 'Gravel Madrid' },
    ],
  },
  {
    path: '/rutas-bicicleta-valencia',
    kind: 'city',
    title: 'Rutas bicicleta Valencia | PedalMap',
    description:
      'Planifica rutas de bicicleta en Valencia: Turia, huerta, costa y desnivel con mapa y GPX en PedalMap.',
    heading: 'Rutas de bicicleta en Valencia',
    body: [
      'Valencia es muy ciclista: el antiguo cauce del Turia, la huerta y la costa permiten rodajes planos y salidas más largas sin inventar el recorrido sobre la marcha.',
      'Con PedalMap calculas la ruta según tu bici, miras viento y elevación, y te llevas el GPX al GPS o al móvil. Ideal para preparar grupetas o entrenos solo.',
      'Prueba Free y, si quieres Objetivo circular o GPX ilimitado, mira Premium con 7 días de prueba en el plan anual.',
    ],
    related: [
      { to: '/rutas-bicicleta-barcelona', label: 'Rutas bici Barcelona' },
      { to: '/rutas-bicicleta-alicante', label: 'Rutas Alicante' },
      { to: '/blog/viento-en-la-ruta', label: 'Viento en la ruta' },
      { to: '/planificador-rutas-bici', label: 'Planificador' },
    ],
  },
  {
    path: '/rutas-bicicleta-sevilla',
    kind: 'city',
    title: 'Rutas bicicleta Sevilla | PedalMap',
    description:
      'Planifica rutas de bicicleta en Sevilla y alrededores con mapa, desnivel, viento y exportación GPX.',
    heading: 'Rutas de bicicleta en Sevilla',
    body: [
      'Sevilla y su entorno ofrecen rodajes suaves junto al Guadalquivir, conexiones por carril bici y escapadas hacia Aljarafe o la campiña cuando buscas más kilómetros.',
      'PedalMap te ayuda a trazar la salida con el perfil de bici adecuado, revisar superficie y viento, y guardar o exportar GPX antes de salir con el calor del día.',
      'Empieza sin cuenta. Cuando quieras guardar varias rutas al mes o avisos de viento, crea usuario Free o Premium.',
    ],
    related: [
      { to: '/rutas-bicicleta-cordoba', label: 'Rutas Córdoba' },
      { to: '/rutas-bicicleta-malaga', label: 'Rutas Málaga' },
      { to: '/crear-ruta-gpx', label: 'Crear GPX' },
    ],
  },
  {
    path: '/rutas-bicicleta-bilbao',
    kind: 'city',
    title: 'Rutas bicicleta Bilbao | PedalMap',
    description:
      'Planifica rutas de bicicleta en Bilbao y Bizkaia: ría, costa, desnivel y GPX con PedalMap.',
    heading: 'Rutas de bicicleta en Bilbao',
    body: [
      'Bilbao y alrededores mezclan paseos junto a la ría, subidas cortas hacia los montes cercanos y escapadas hacia la costa de Bizkaia. Con PedalMap eliges el tipo de bici y ves desnivel y superficie antes de salir.',
      'Útil para rodajes urbanos y para salidas de fin de semana con más metros. Exporta GPX a Garmin/Wahoo o navega desde el móvil.',
      'Empieza Free; si preparas varias rutas a la semana, Premium quita los límites de creaciones y GPX.',
    ],
    related: [
      { to: '/rutas-bicicleta-santander', label: 'Rutas Santander' },
      { to: '/rutas-bicicleta-pamplona', label: 'Rutas Pamplona' },
      { to: '/blog/primera-ruta-pedalmap', label: 'Primera ruta' },
    ],
  },
  {
    path: '/rutas-bicicleta-zaragoza',
    kind: 'city',
    title: 'Rutas bicicleta Zaragoza | PedalMap',
    description:
      'Planifica rutas de bicicleta en Zaragoza: Ebro, canal, rodajes planos y escapadas con mapa y GPX.',
    heading: 'Rutas de bicicleta en Zaragoza',
    body: [
      'Zaragoza encaja muy bien con rodajes largos y relativamente planos junto al Ebro y el Canal Imperial. PedalMap te ayuda a trazar la salida, mirar viento (clave en el valle) y desnivel real.',
      'Elige perfil carretera o gravel según el firme que quieras. Guarda la ruta o exporta GPX para la grupeta.',
      'Prueba sin cuenta y crea usuario Free cuando quieras guardar varias salidas.',
    ],
    related: [
      { to: '/rutas-bicicleta-madrid', label: 'Rutas Madrid' },
      { to: '/rutas-bicicleta-valladolid', label: 'Rutas Valladolid' },
      { to: '/blog/viento-en-la-ruta', label: 'Viento en la ruta' },
    ],
  },
  {
    path: '/rutas-bicicleta-malaga',
    kind: 'city',
    title: 'Rutas bicicleta Málaga | PedalMap',
    description:
      'Planifica rutas de bicicleta en Málaga y la Costa del Sol: costa, montaña cercana, desnivel y GPX.',
    heading: 'Rutas de bicicleta en Málaga',
    body: [
      'Málaga ofrece costa para rodajes y, a pocos kilómetros, puertos y carreteras con desnivel serio hacia el interior. Define si quieres llano playero o metros positivos antes de calcular.',
      'Con PedalMap trazas origen/destino, eliges el perfil de bici y revisas elevación y superficie. Ojo con el calor: planifica horarios y lleva agua.',
      'Exporta GPX o usa la navegación móvil. Free para empezar; Premium si sales a menudo.',
    ],
    related: [
      { to: '/rutas-bicicleta-granada', label: 'Rutas Granada' },
      { to: '/rutas-bicicleta-sevilla', label: 'Rutas Sevilla' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta' },
    ],
  },
  {
    path: '/rutas-bicicleta-granada',
    kind: 'city',
    title: 'Rutas bicicleta Granada | PedalMap',
    description:
      'Planifica rutas de bicicleta en Granada: Vega, sierra y desnivel real con mapa y exportación GPX.',
    heading: 'Rutas de bicicleta en Granada',
    body: [
      'Granada premia mirar el desnivel: la Vega permite rodajes más suaves y en cuanto tiras hacia sierra los metros suben rápido. PedalMap muestra el perfil antes de comprometerte.',
      'Elige carretera o MTB/gravel según la zona. Calcula, revisa superficie y viento, y guarda o exporta GPX.',
      'Ideal para preparar entrenos de subida sin improvisar el recorrido el mismo día.',
    ],
    related: [
      { to: '/rutas-bicicleta-malaga', label: 'Rutas Málaga' },
      { to: '/blog/calcular-desnivel-ruta-bici', label: 'Calcular desnivel' },
      { to: '/route-planner', label: 'Planificador' },
    ],
  },
  {
    path: '/rutas-bicicleta-alicante',
    kind: 'city',
    title: 'Rutas bicicleta Alicante | PedalMap',
    description:
      'Planifica rutas de bicicleta en Alicante: costa, interior y desnivel con PedalMap y GPX.',
    heading: 'Rutas de bicicleta en Alicante',
    body: [
      'Alicante combina paseos costeros con escapadas hacia el interior donde el desnivel aparece en cuanto dejas la primera línea. Con PedalMap defines la salida y ves metros y suelo.',
      'Perfil carretera para asfalto; gravel si encadenas caminos. Revisa el viento, muy presente en tramos abiertos.',
      'Empieza Free y pasa a Premium cuando necesites más GPX u Objetivo circular.',
    ],
    related: [
      { to: '/rutas-bicicleta-valencia', label: 'Rutas Valencia' },
      { to: '/rutas-bicicleta-murcia', label: 'Rutas Murcia' },
      { to: '/blog/viento-en-la-ruta', label: 'Viento' },
    ],
  },
  {
    path: '/rutas-bicicleta-murcia',
    kind: 'city',
    title: 'Rutas bicicleta Murcia | PedalMap',
    description:
      'Planifica rutas de bicicleta en Murcia y alrededores con mapa, desnivel, viento y GPX.',
    heading: 'Rutas de bicicleta en Murcia',
    body: [
      'Murcia permite rodajes por huerta y conexiones hacia costa o interior según el desnivel que busques. PedalMap te ayuda a cuadrar kilómetros y metros antes de salir con calor.',
      'Calcula con el tipo de bici adecuado, mira superficie y exporta GPX al GPS o al móvil.',
      'Guarda tus salidas favoritas en Free y sube a Premium si entrenas con frecuencia.',
    ],
    related: [
      { to: '/rutas-bicicleta-alicante', label: 'Rutas Alicante' },
      { to: '/rutas-bicicleta-valencia', label: 'Rutas Valencia' },
      { to: '/crear-ruta-gpx', label: 'Crear GPX' },
    ],
  },
  {
    path: '/rutas-bicicleta-santander',
    kind: 'city',
    title: 'Rutas bicicleta Santander | PedalMap',
    description:
      'Planifica rutas de bicicleta en Santander y Cantabria: costa, desnivel y GPX con PedalMap.',
    heading: 'Rutas de bicicleta en Santander',
    body: [
      'Santander y Cantabria ofrecen costa dura de viento y carreteras con subidas frecuentes. Planificar desnivel y exposición al viento aquí no es opcional.',
      'Con PedalMap trazas la ruta, eliges el perfil y revisas elevación antes de salir. Lleva capas: el tiempo cambia rápido.',
      'Exporta GPX o navega desde el móvil. Empieza Free en pedalmap.es.',
    ],
    related: [
      { to: '/rutas-bicicleta-bilbao', label: 'Rutas Bilbao' },
      { to: '/blog/viento-en-la-ruta', label: 'Viento en la ruta' },
      { to: '/planificador-rutas-bici', label: 'Planificador' },
    ],
  },
  {
    path: '/rutas-bicicleta-cordoba',
    kind: 'city',
    title: 'Rutas bicicleta Córdoba | PedalMap',
    description:
      'Planifica rutas de bicicleta en Córdoba: Guadalquivir, campiña, desnivel y GPX con PedalMap.',
    heading: 'Rutas de bicicleta en Córdoba',
    body: [
      'Córdoba permite rodajes junto al Guadalquivir y escapadas hacia la campiña o sierra con más metros. El calor marca horarios: planifica desnivel y exposición con antelación.',
      'Con PedalMap eliges el perfil de bici, calculas la ruta y revisas superficie y viento antes de salir. Exporta GPX a Garmin/Wahoo o navega desde el móvil.',
      'Empieza Free; Premium si preparas varias salidas a la semana.',
    ],
    related: [
      { to: '/rutas-bicicleta-sevilla', label: 'Rutas Sevilla' },
      { to: '/rutas-bicicleta-granada', label: 'Rutas Granada' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta' },
    ],
  },
  {
    path: '/rutas-bicicleta-valladolid',
    kind: 'city',
    title: 'Rutas bicicleta Valladolid | PedalMap',
    description:
      'Planifica rutas de bicicleta en Valladolid y Castilla: rodajes, desnivel suave y GPX con PedalMap.',
    heading: 'Rutas de bicicleta en Valladolid',
    body: [
      'Valladolid y su entorno encajan con rodajes largos, a menudo con viento de meseta. PedalMap te ayuda a cuadrar kilómetros, metros y exposición al aire antes de la grupeta.',
      'Perfil carretera para asfalto; gravel si encadenas caminos. Guarda o exporta GPX.',
      'Prueba Free en pedalmap.es.',
    ],
    related: [
      { to: '/rutas-bicicleta-zaragoza', label: 'Rutas Zaragoza' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas Madrid' },
      { to: '/blog/viento-en-la-ruta', label: 'Viento' },
    ],
  },
  {
    path: '/rutas-bicicleta-pamplona',
    kind: 'city',
    title: 'Rutas bicicleta Pamplona | PedalMap',
    description:
      'Planifica rutas de bicicleta en Pamplona y Navarra: desnivel, viento y GPX con PedalMap.',
    heading: 'Rutas de bicicleta en Pamplona',
    body: [
      'Pamplona y Navarra premian mirar el desnivel: salidas urbanas cortas y, en cuanto sales, metros serios hacia valles y puertos. Calcula el perfil antes de comprometerte.',
      'Elige carretera, gravel o MTB según la zona. Revisa viento y superficie, y lleva GPX al GPS.',
      'Empieza Free; Premium si entrenas con frecuencia.',
    ],
    related: [
      { to: '/rutas-bicicleta-bilbao', label: 'Rutas Bilbao' },
      { to: '/blog/calcular-desnivel-ruta-bici', label: 'Desnivel' },
      { to: '/planificador-rutas-bici', label: 'Planificador' },
    ],
  },
  {
    path: '/rutas-bicicleta-palma',
    kind: 'city',
    title: 'Rutas bicicleta Palma de Mallorca | PedalMap',
    description:
      'Planifica rutas de bicicleta en Palma y Mallorca: costa, puertos, desnivel y GPX con PedalMap.',
    heading: 'Rutas de bicicleta en Palma (Mallorca)',
    body: [
      'Mallorca es destino clásico de entrenamiento: costa para rodajes y puertos de referencia a poca distancia de Palma. Define km y desnivel antes de salir, sobre todo con calor o viento de tramontana.',
      'Con PedalMap trazas la ruta, eliges el tipo de bici y revisas elevación y superficie. Exporta GPX a tu Edge o Wahoo.',
      'Ideal para preparar la semana de stage o la salida del hotel sin improvisar el recorrido.',
    ],
    related: [
      { to: '/rutas-bicicleta-barcelona', label: 'Rutas Barcelona' },
      { to: '/ruta-circular-bicicleta', label: 'Ruta circular / Objetivo' },
      { to: '/crear-ruta-gpx', label: 'Crear GPX' },
      { to: '/blog/mallorca-entreno-bici-palma', label: 'Entreno Mallorca' },
    ],
  },
  {
    path: '/alternativa-strava-planificar',
    kind: 'compare',
    title: 'Planificar rutas bici sin Strava | PedalMap',
    description:
      'Strava registra la actividad; PedalMap planifica la salida (desnivel, viento, GPX). Úsalos juntos o planifica solo con PedalMap.',
    heading: 'Planificar rutas sin depender de Strava',
    body: [
      'Strava es excelente para guardar lo que ya rodaste y la capa social. No está pensado como planificador profundo de la salida del domingo. PedalMap cubre esa capa: origen/destino o circular, perfil de bici, desnivel, superficie y viento relativo, con GPX a Garmin/Wahoo.',
      'Flujo habitual: planifica en PedalMap → exporta GPX si usas GPS → rueda → sube la actividad a Strava. Así cada app hace su trabajo.',
      'Empieza Free en pedalmap.es. Comparativa detallada en el blog.',
    ],
    faqs: [
      {
        q: '¿PedalMap sustituye a Strava?',
        a: 'No. PedalMap planifica; Strava registra y socializa. Se complementan.',
      },
      {
        q: '¿Puedo exportar la ruta al Edge?',
        a: 'Sí, vía GPX (1/semana en Free; ilimitado en Premium).',
      },
    ],
    related: [
      { to: '/blog/pedalmap-vs-strava', label: 'PedalMap vs Strava' },
      { to: '/alternativa-komoot', label: 'Alternativa a Komoot' },
      { to: '/que-es-pedalmap', label: 'Qué es PedalMap' },
      { to: '/crear-ruta-gpx', label: 'GPX' },
    ],
  },
  {
    path: '/alternativa-ride-with-gps',
    kind: 'compare',
    title: 'Alternativa a Ride with GPS en España | PedalMap',
    description:
      'PedalMap como alternativa a Ride with GPS para planificar en España: español, perfiles de bici, viento, desnivel y GPX.',
    heading: 'Alternativa a Ride with GPS (España)',
    body: [
      'Ride with GPS es un referente de planificación en el mundo anglosajón. Si tu día a día es España y quieres un flujo en español con viento relativo a la ruta y perfiles gravel/MTB/carretera, PedalMap está diseñado para eso.',
      'Ambos exportan GPX. PedalMap añade énfasis en superficie según bici y freemium claro en pedalmap.es.',
      'Prueba Free y decide con una salida real cerca de casa.',
    ],
    faqs: [
      {
        q: '¿PedalMap tiene comunidad de tracks como RwGPS?',
        a: 'El foco es planificar tú la ruta. Explorar comunidad irá creciendo; hoy priorizamos el planificador y GPX.',
      },
    ],
    related: [
      { to: '/blog/pedalmap-vs-ride-with-gps', label: 'Comparativa blog' },
      { to: '/alternativa-komoot', label: 'vs Komoot' },
      { to: '/planificador-rutas-bici', label: 'Planificador' },
    ],
  },
  {
    path: '/rutas-casa-de-campo-madrid',
    kind: 'city',
    title: 'Rutas bici Casa de Campo Madrid | PedalMap',
    description:
      'Planifica salidas por Casa de Campo y Madrid Río: perfil urbana, desnivel suave y GPX con PedalMap.',
    heading: 'Rutas en bici por Casa de Campo (Madrid)',
    body: [
      'Casa de Campo es el circuito urbano de referencia en Madrid: parque, carriles y conexión con Madrid Río. Ideal para rodajes suaves y grupetas de inicio.',
      'Con PedalMap eliges perfil urbana o carretera, trazas el recorrido y revisas el desnivel (suele ser moderado) antes de salir. Exporta GPX si alguien lleva Edge.',
      'Para sierra o gravel, combina con las guías MTB/gravel Madrid.',
    ],
    related: [
      { to: '/rutas-bicicleta-madrid', label: 'Hub Madrid' },
      { to: '/rutas-bicicleta-madrid-rio', label: 'Madrid Río' },
      { to: '/blog/ruta-bici-casa-de-campo-madrid', label: 'Artículo Casa de Campo' },
      { to: '/route-planner', label: 'Planificador' },
    ],
  },
  {
    path: '/rutas-bicicleta-madrid-rio',
    kind: 'city',
    title: 'Rutas en bicicleta por Madrid Río | Mapa y GPX | PedalMap',
    description:
      'Rutas en bicicleta por Madrid Río: recorrido llano junto al Manzanares, enlace con Casa de Campo y el Anillo Verde. Planifica distancia, viento y GPX.',
    heading: 'Rutas en bicicleta por Madrid Río',
    body: [
      'Madrid Río es el parque lineal que acompaña al Manzanares dentro de la ciudad. Es el punto de partida más cómodo para rodar sin desnivel: casi todo es llano, con tramos de carril bici y zonas compartidas con peatones, así que conviene ir con calma los fines de semana.',
      'Desde Madrid Río se enlaza con Casa de Campo, y desde ahí con el Anillo Verde Ciclista, el circuito que rodea la ciudad (más de 60 km; comprueba siempre el trazado actual y los tramos con obras antes de salir). También se puede seguir el Manzanares hacia el sur por el parque lineal.',
      'Con PedalMap trazas el recorrido sobre el mapa, eliges perfil de bici (urbana o carretera), ves la distancia, el desnivel y la composición del suelo, y miras el viento relativo al sentido de la ruta. En un tramo llano, el viento de cara es lo que más cansa: elige la ida con el viento en contra y la vuelta a favor.',
      'Dos ideas para empezar: un ida y vuelta corto por Madrid Río para soltar piernas, o un bucle por Casa de Campo enlazando con el río. Si quieres más distancia, usa el modo Objetivo circular para ajustar los kilómetros. Exporta el GPX a tu Garmin o Wahoo, o navega desde el móvil.',
      'Para más desnivel, la sierra de Madrid queda a poca distancia: mira la guía de Navacerrada o las rutas gravel y MTB de Madrid. Respeta las normas de cada parque y a otros usuarios de la vía.',
    ],
    faqs: [
      {
        q: '¿Qué ruta en bicicleta puedo hacer por Madrid Río?',
        a: 'Un ida y vuelta llano junto al Manzanares, o un bucle que enlace con Casa de Campo. Traza el recorrido en el planificador, elige perfil urbana o carretera y revisa el viento.',
      },
      {
        q: '¿Madrid Río es apto para principiantes?',
        a: 'Sí por ser llano y de baja dificultad técnica, pero comparte espacio con peatones: reduce la velocidad en zonas concurridas.',
      },
      {
        q: '¿Puedo enlazar Madrid Río con el Anillo Verde Ciclista?',
        a: 'Sí, a través de Casa de Campo. Revisa el estado actual de los tramos antes de salir y descarga el GPX para no depender de la cobertura.',
      },
      {
        q: '¿Puedo llevar la ruta al Garmin o al móvil?',
        a: 'Sí. Exporta el GPX desde PedalMap y cárgalo en tu Garmin, Wahoo, OsmAnd u Organic Maps.',
      },
      {
        q: '¿Dónde dejo la bici o el coche para rodar por Madrid Río?',
        a: 'Lo más práctico es llegar en bici o en transporte público y empezar a rodar desde cualquier punto del parque lineal. Si necesitas aparcar la bici o el coche, consulta los aparcabicis y las zonas de aparcamiento actuales del Ayuntamiento, porque cambian y no conviene fiarse de datos antiguos. Cuando elijas el punto de salida, marca el origen en el mapa y traza un ida y vuelta para ver la distancia real.',
      },
      {
        q: '¿Cuántos kilómetros tiene una salida típica por Madrid Río?',
        a: 'Depende de cuánto quieras enlazar: puedes quedarte en un tramo corto del río o sumar Casa de Campo. Traza el recorrido en el planificador y mira la distancia calculada, o usa el modo Objetivo circular para ajustarla.',
      },
    ],
    related: [
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid' },
      { to: '/rutas-bicicleta-sierra-madrid', label: 'Rutas por la sierra de Madrid' },
      { to: '/rutas-casa-de-campo-madrid', label: 'Casa de Campo' },
      { to: '/puerto-navacerrada-bici', label: 'Navacerrada' },
      { to: '/ruta-circular-bicicleta', label: 'Ruta circular por kilómetros' },
      { to: '/blog/viento-en-la-ruta', label: 'Viento en la ruta' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta' },
    ],
  },
  {
    path: '/rutas-bicicleta-sierra-madrid',
    kind: 'city',
    title: 'Rutas en bici por la sierra de Madrid: puertos y GPX | PedalMap',
    description:
      'Rutas en bicicleta por la sierra de Madrid: cómo planificar Navacerrada, Cercedilla, El Escorial y Manzanares El Real con desnivel, viento y GPX.',
    heading: 'Rutas en bicicleta por la sierra de Madrid',
    body: [
      'La sierra de Guadarrama queda a poca distancia de Madrid y concentra las salidas con más desnivel de la zona: puertos como Navacerrada, valles como el de Cercedilla, el entorno de El Escorial o los pueblos de la falda como Manzanares El Real. Se puede subir en bici de carretera, y también hay pistas y caminos para gravel y MTB.',
      'Lo primero que cambia respecto a rodar por la ciudad es el desnivel. Antes de salir conviene trazar la ruta completa, mirar el perfil de elevación y decidir hasta dónde llegas con el tiempo y las piernas que tienes. En montaña, una salida corta en kilómetros puede ser larga en metros de subida, y la vuelta a casa también cuenta.',
      'Con PedalMap trazas la aproximación desde tu barrio o desde el punto donde dejes el coche, eliges perfil de carretera, gravel o MTB según el firme que busques, y ves distancia, desnivel y composición del suelo. El viento relativo a la ruta ayuda a decidir el sentido: en una subida larga, un viento de cara se nota mucho y uno de cola en el descenso puede cambiar la salida.',
      'Una forma sensata de empezar es elegir un puerto concreto, trazar la ida y la vuelta por el mismo itinerario y revisar el perfil. Si quieres algo más suave, mira la guía de Madrid Río y Casa de Campo y ve sumando desnivel poco a poco. Para una subida clásica, la guía del Puerto de Navacerrada reúne lo que conviene mirar antes de salir.',
      'Antes de cada salida comprueba el estado actual de las carreteras y de las pistas, el tiempo y las normas de los espacios protegidos de la sierra, porque pueden cambiar según la época. Lleva agua, comida y luces si vas a volver tarde, y descarga el GPX al Garmin, al Wahoo o al móvil para no depender de la cobertura.',
    ],
    faqs: [
      {
        q: '¿Qué rutas en bici hay por la sierra de Madrid?',
        a: 'Las más habituales son las subidas a puertos como Navacerrada, las salidas por el valle de Cercedilla, los alrededores de El Escorial y los pueblos de la falda como Manzanares El Real. En PedalMap puedes trazar cualquiera de ellas desde tu origen y ver el desnivel antes de salir.',
      },
      {
        q: '¿Puedo hacer gravel o MTB por la sierra de Madrid?',
        a: 'Sí, hay pistas y caminos. Elige el perfil gravel o MTB en el planificador para priorizar el firme adecuado y revisa en el terreno el estado de cada tramo y las normas del espacio protegido.',
      },
      {
        q: '¿Cómo preparo una salida con mucho desnivel?',
        a: 'Traza la ruta completa, mira el perfil de elevación y calcula la salida con margen para la vuelta. Comprueba el tiempo y el estado de las carreteras el mismo día, y lleva agua, comida y ropa de abrigo.',
      },
      {
        q: '¿Puedo llevar la ruta al Garmin o al móvil?',
        a: 'Sí. Exporta el GPX desde PedalMap y cárgalo en tu Garmin, Wahoo, OsmAnd u Organic Maps.',
      },
    ],
    related: [
      { to: '/puerto-navacerrada-bici', label: 'Puerto de Navacerrada' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid' },
      { to: '/rutas-bicicleta-madrid-rio', label: 'Madrid Río' },
      { to: '/rutas-gravel-madrid', label: 'Gravel Madrid' },
      { to: '/rutas-mtb-madrid', label: 'MTB Madrid' },
      { to: '/calcular-desnivel-ruta-bici', label: 'Calcular desnivel' },
    ],
  },
  {
    path: '/rutas-collserola-barcelona',
    kind: 'city',
    title: 'Rutas bici Collserola Barcelona | PedalMap',
    description:
      'Planifica subidas a Collserola desde Barcelona: desnivel, carretera/gravel/MTB y GPX con PedalMap.',
    heading: 'Rutas en bici por Collserola (Barcelona)',
    body: [
      'Collserola es donde Barcelona deja de ser llana. Antes de salir del Eixample, mira el desnivel y elige carretera, gravel o MTB según el firme que quieras.',
      'PedalMap calcula el track, muestra elevación y superficie, y te deja exportar GPX. Respeta normativa del parque y otros usuarios.',
      'Guías hermanas: rutas Barcelona, MTB y gravel Barcelona.',
    ],
    related: [
      { to: '/rutas-bicicleta-barcelona', label: 'Hub Barcelona' },
      { to: '/blog/ruta-bici-collserola-barcelona', label: 'Artículo Collserola' },
      { to: '/rutas-mtb-barcelona', label: 'MTB Barcelona' },
    ],
  },
  {
    path: '/calor-verano-rutas-bici',
    kind: 'intent',
    title: 'Rutas en bici con calor en verano | PedalMap',
    description:
      'Planifica salidas estivales en España: menos desnivel, mejor hora, viento y GPX. Guía práctica con PedalMap.',
    heading: 'Rutas en bici con calor (verano)',
    body: [
      'En julio y agosto los kilómetros engañan: el desnivel y la hora deciden si la salida es entrenable o peligrosa. PedalMap te deja ver el perfil y el viento antes de comprometerte.',
      'Acorta Objetivo circular, evita las horas centrales y prioriza sombra/agua en el plan mental. Especialmente crítico en Sevilla, Córdoba, Murcia y meseta.',
      'Calcula Free en el planificador; lleva GPX si sales lejos.',
    ],
    faqs: [
      {
        q: '¿Qué desnivel es razonable con mucho calor?',
        a: 'Depende de tu forma, pero baja metros respecto a tu entreno de primavera y sal al amanecer. Revisa siempre el perfil.',
      },
    ],
    related: [
      { to: '/blog/entrenar-calor-verano-bici', label: 'Artículo verano' },
      { to: '/ruta-circular-bicicleta', label: 'Circular corta' },
      { to: '/rutas-bicicleta-sevilla', label: 'Sevilla' },
    ],
  },
  {
    path: '/puerto-navacerrada-bici',
    kind: 'city',
    title: 'Puerto de Navacerrada en bicicleta | PedalMap',
    description:
      'Planifica la subida al Puerto de Navacerrada: desnivel, perfil carretera y GPX con PedalMap.',
    heading: 'Puerto de Navacerrada en bicicleta',
    body: [
      'Navacerrada es un clásico de carretera en la sierra de Madrid. Improvisar el puerto sin mirar el perfil es el error más común: los metros se acumulan y el viento en crestas cambia la sensación del esfuerzo.',
      'Con PedalMap trazas la aproximación (Madrid, Collado Villalba, Cercedilla…), ves el desnivel acumulado en el gráfico y exportas GPX a Garmin o Wahoo. Perfil carretera recomendado; gravel/MTB solo si conoces el firme lateral.',
      'Combina con el hub de rutas Madrid y la guía de calcular desnivel si quieres fijar metros + con modo Objetivo en otras salidas de sierra. Respeta tráfico y condiciones de invierno/verano.',
    ],
    faqs: [
      {
        q: '¿Qué perfil de bici uso para Navacerrada?',
        a: 'Carretera en la subida clásica. Revisa siempre el desnivel en PedalMap antes de salir.',
      },
      {
        q: '¿Puedo llevar el puerto al Garmin?',
        a: 'Sí: calcula, exporta GPX e impórtalo en Connect. Guía GPX Garmin.',
      },
      {
        q: '¿Hay artículo más detallado?',
        a: 'Sí, en el blog: Puerto de Navacerrada en bicicleta (guía práctica). Esta página es el hub de planificación.',
      },
    ],
    related: [
      { to: '/blog/puerto-navacerrada-bici', label: 'Artículo Navacerrada' },
      { to: '/rutas-bicicleta-madrid', label: 'Madrid' },
      { to: '/calcular-desnivel-ruta-bici', label: 'Calcular desnivel' },
      { to: '/crear-ruta-gpx', label: 'GPX' },
    ],
  },
]

export const seoPages: SeoPageContent[] = [...seoPagesBase, ...seoRankPages, ...seoPagesIntl, ...seoPagesGlobal, ...seoPagesGlobalFrPt, ...seoPagesGlobalBatch3, ...seoPagesGlobalBatch4, ...seoPagesGlobalBatch5, ...seoPagesGlobalBatch6, ...seoPagesRankings]
