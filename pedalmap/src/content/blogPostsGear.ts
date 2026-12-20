import type { BlogPost } from './blogTypes'

/**
 * Guías de material y avituallamiento. Los enlaces de afiliado (si los hay) salen
 * de affiliateOffers.ts y solo aparecen cuando una oferta está activada.
 */
export const blogPostsGear: BlogPost[] = [
  {
    slug: 'que-llevar-ruta-larga-bici',
    title: 'Qué llevar en una ruta larga en bici: el kit mínimo que sí usas',
    description:
      'Lista práctica de lo que conviene llevar en una salida larga en bici: herramientas, comida, agua, luces y cómo dejar la ruta preparada antes de salir.',
    date: '2026-12-20',
    readMinutes: 5,
    tags: ['Equipamiento', 'Rutas largas', 'Preparación'],
    socialHook: 'El kit mínimo para una ruta larga (sin cargar de más)',
    socialCaption:
      'Qué llevar en una ruta larga en bici, sin cargar peso de más.\npedalmap.es/blog/que-llevar-ruta-larga-bici\n#ciclismo #rutasenbici #pedalmap',
    lead:
      'En una ruta larga lo que pesa no es lo que llevas, sino lo que te falta cuando algo falla. Este es el **kit mínimo** y cómo dejar la ruta lista antes de salir.',
    primaryCta: { to: '/route-planner', label: 'Preparar la ruta' },
    secondaryCtas: [
      { to: '/blog/exportar-gpx-garmin', label: 'Llevar el GPX al ciclocomputador' },
      { to: '/blog/viento-en-la-ruta', label: 'Mirar el viento' },
    ],
    affiliateTopics: ['equipamiento'],
    blocks: [
      { type: 'h2', text: 'Para no quedarte tirado' },
      {
        type: 'p',
        text: 'Una cámara de repuesto o kit de parches, desmontables, bomba o cartuchos de CO₂ y una multiherramienta. Si vas a tramos aislados, añade un eslabón rápido de cadena. Ensaya el cambio de cámara en casa una vez: en la carretera con prisa todo cuesta el doble.',
      },
      { type: 'h2', text: 'Comida y agua' },
      {
        type: 'p',
        text: 'Lleva más agua de la que crees si no hay fuentes en el recorrido y comida que ya hayas probado en entrenamientos. Para calcular cuánto necesitas según distancia y tiempo, usa el [planificador de nutrición Fuel](https://fuel.pedalmap.es/) con los datos de tu ruta.',
      },
      { type: 'h2', text: 'Ver y que te vean' },
      {
        type: 'p',
        text: 'Una luz trasera pequeña, aunque salgas de día: un túnel, una tormenta o un retraso te pueden pillar con poca luz. Un chaleco cortavientos plegable ocupa muy poco y cambia una bajada fría.',
      },
      { type: 'h2', text: 'Ruta y navegación' },
      {
        type: 'p',
        text: 'Revisa el perfil de desnivel y el sentido del viento antes de salir con el [planificador](/route-planner), y descarga el track para llevarlo sin depender de la cobertura. Si la ruta es circular, [Objetivo](/ruta-circular-bicicleta) te ayuda a ajustar los kilómetros.',
      },
      { type: 'h2', text: 'Antes de salir' },
      {
        type: 'p',
        text: 'Comprueba presión de neumáticos, frenos y batería de luces y ciclocomputador. Avisa a alguien de por dónde vas y a qué hora esperas volver. Si vas en grupo, [comparte la ruta con la grupeta](/blog/compartir-ruta-grupeta).',
      },
    ],
    relatedPaths: [
      { to: '/blog/hidratacion-nutricion-ruta-bici', label: 'Hidratación y comida' },
      { to: '/blog/material-gravel-primera-ruta', label: 'Material para gravel' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta' },
    ],
  },
  {
    slug: 'hidratacion-nutricion-ruta-bici',
    title: 'Hidratación y comida en la bici: cómo calcular lo que necesitas',
    description:
      'Cómo estimar agua y carbohidratos para una salida en bici según duración, calor y esfuerzo, y cómo planificarlo con Fuel antes de salir.',
    date: '2026-12-20',
    readMinutes: 5,
    tags: ['Nutrición', 'Hidratación', 'Entrenamiento'],
    socialHook: 'Cuánto beber y comer en una salida en bici',
    socialCaption:
      'Agua y comida para tu salida en bici, calculadas antes de salir.\npedalmap.es/blog/hidratacion-nutricion-ruta-bici\n#nutricion #ciclismo #pedalmap',
    lead:
      'Beber y comer a tiempo evita más pájaras que cualquier entrenamiento. Esto es **orientativo**: depende del calor, la intensidad y de cada persona.',
    primaryCta: { to: '/route-planner', label: 'Planificar la salida' },
    secondaryCtas: [
      { to: '/blog/entrenar-calor-verano-bici', label: 'Entrenar con calor' },
    ],
    affiliateTopics: ['hidratacion'],
    blocks: [
      { type: 'h2', text: 'Empieza por la duración y el desnivel' },
      {
        type: 'p',
        text: 'Una salida de 1 hora llana casi no necesita comida; una de 4 horas con puertos, sí. El [desnivel acumulado](/blog/calcular-desnivel-ruta-bici) y el viento cambian el esfuerzo real más que los kilómetros.',
      },
      { type: 'h2', text: 'Agua: no esperes a tener sed' },
      {
        type: 'p',
        text: 'Bebe a sorbos regulares desde el principio y ajusta según el calor y cuánto sudes. Si el recorrido tiene pocas fuentes, planifica dónde rellenar antes de salir y no confíes en encontrarlas.',
      },
      { type: 'h2', text: 'Comida: carbohidratos a tiempo' },
      {
        type: 'p',
        text: 'En salidas largas se suele recomendar tomar carbohidratos de forma regular en lugar de esperar al hambre. Las cantidades concretas dependen de tu peso, ritmo y entrenamiento; para una estimación para tu salida, usa [Fuel](https://fuel.pedalmap.es/), que parte de la duración y la intensidad. Si tienes dudas de salud o alergias, consulta a un profesional.',
      },
      { type: 'h2', text: 'Prueba antes de la salida importante' },
      {
        type: 'p',
        text: 'Nunca estrenes geles, barritas o bebidas el día de la marcha. Pruébalos en entrenamientos para saber cómo los tolera tu estómago, también si es la preparación de una [marcha cicloturista](/blog/preparar-marcha-cicloturista).',
      },
    ],
    relatedPaths: [
      { to: '/blog/que-llevar-ruta-larga-bici', label: 'Qué llevar en una ruta larga' },
      { to: '/blog/entrenar-calor-verano-bici', label: 'Calor y agua' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta' },
    ],
  },
  {
    slug: 'material-gravel-primera-ruta',
    title: 'Material para tu primera ruta de gravel: lo imprescindible',
    description:
      'Qué necesitas de verdad para empezar con gravel en España: neumáticos, repuestos, presión, navegación y cómo elegir una primera ruta adecuada.',
    date: '2026-12-20',
    readMinutes: 5,
    tags: ['Gravel', 'Equipamiento', 'Principiantes'],
    socialHook: 'Tu primera ruta de gravel: lo imprescindible',
    socialCaption:
      'Qué necesitas para empezar con gravel.\npedalmap.es/blog/material-gravel-primera-ruta\n#gravel #ciclismo #pedalmap',
    lead:
      'Para empezar con gravel no necesitas una bici nueva: necesitas **neumáticos adecuados**, repuestos y una ruta que no te sobrepase.',
    primaryCta: { to: '/planificador-rutas-gravel', label: 'Planificar ruta gravel' },
    secondaryCtas: [
      { to: '/blog/planificar-ruta-gravel-espana', label: 'Planificar gravel en España' },
    ],
    affiliateTopics: ['equipamiento', 'gravel'],
    blocks: [
      { type: 'h2', text: 'Neumáticos y presión' },
      {
        type: 'p',
        text: 'Lo que más cambia el comportamiento en pista es el neumático y la presión. Más anchura y menos presión dan agarre y confort en tierra; ajusta según tu peso y el terreno, y prueba en un tramo corto antes de comprometerte con una ruta larga.',
      },
      { type: 'h2', text: 'Repuestos para pistas' },
      {
        type: 'p',
        text: 'En pistas hay más pinchazos y menos ayuda cerca: lleva cámara o kit tubeless, bomba y multiherramienta. El [kit mínimo para rutas largas](/blog/que-llevar-ruta-larga-bici) sirve también aquí.',
      },
      { type: 'h2', text: 'Elige bien la primera ruta' },
      {
        type: 'p',
        text: 'Empieza con tramos de pista compactada y poco desnivel. En el [planificador](/planificador-rutas-gravel) puedes ver la superficie y evitar carretera o tramos técnicos, y consultar [gravel en la sierra de Guadarrama](/blog/gravel-sierra-guadarrama) como ejemplo.',
      },
      { type: 'h2', text: 'Navegación sin cobertura' },
      {
        type: 'p',
        text: 'En el campo la cobertura falla: descarga el track antes de salir ([GPX en Garmin](/blog/exportar-gpx-garmin) o [en OsmAnd](/blog/gpx-osmand-organic-maps)) y no dependas de recargar el mapa en ruta.',
      },
    ],
    relatedPaths: [
      { to: '/planificador-rutas-gravel', label: 'Planificador gravel' },
      { to: '/blog/planificar-ruta-gravel-espana', label: 'Gravel en España' },
      { to: '/blog/hidratacion-nutricion-ruta-bici', label: 'Hidratación y comida' },
    ],
  },
]
