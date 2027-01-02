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
  {
    slug: "regalos-para-ciclistas",
    title: "Regalos para ciclistas: 10 ideas útiles que se usan de verdad (Navidad y Reyes)",
    description:
      "10 regalos para ciclistas ordenados por utilidad: luces, herramientas, bidón, guantes y más. Qué comprar a quien sale en bici, con enlaces a Amazon.",
    date: '2026-12-22',
    readMinutes: 5,
    tags: ["Equipamiento", "Regalos"],
    socialHook: "10 regalos para ciclistas que se usan de verdad",
    socialCaption: "10 regalos para ciclistas que se usan de verdad\npedalmap.es/blog/regalos-para-ciclistas\n#ciclismo #pedalmap",
    lead:
      "Si regalas a alguien que sale en bici, acierta con lo que **se gasta, se pierde o se echa en falta**. Este ranking ordena las ideas por utilidad práctica para quien pedalea con frecuencia.",
    primaryCta: {"to": "/route-planner", "label": "Preparar una ruta"},
    blocks: [
      { type: 'p', text: "El orden no depende de marcas ni de comisiones: puntúa cuánto se usa en cada salida y qué problema evita. Antes de comprar, confirma la talla y el tipo de bici (carretera, gravel, montaña o ciudad), porque algunos accesorios no son intercambiables." },
      { type: 'h2', text: "El ranking" },
      {
        type: 'ranking',
        items: [
          { name: "Luces delantera y trasera recargables", why: "Se usan en cualquier salida con poca luz y son un regalo que casi nadie compra para sí mismo. Mira que sean recargables por USB y que cuenten con varios modos.", query: "luces bicicleta recargables USB delantera trasera", icon: 'light' },
          { name: "Kit de reparación de pinchazos con multiherramienta", why: "Resuelve el imprevisto más común. Una multiherramienta que incluya llaves allen y destornillador evita llevar varias piezas sueltas.", query: "multiherramienta bicicleta kit reparacion pinchazos", icon: 'repair' },
          { name: "Bomba portátil o cartuchos de CO₂ con inflador", why: "Sin aire no hay salida. Comprueba que la válvula sea compatible con las cámaras de su bici (presta o schrader).", query: "bomba bicicleta portatil mini", icon: 'pump' },
          { name: "Guantes de ciclismo", why: "Se notan en las salidas largas y en las caídas. La talla es lo importante: si dudas, mejor una tarjeta regalo de talla abierta o preguntar discretamente.", query: "guantes ciclismo", icon: 'gloves' },
          { name: "Bidón o botella para bicicleta", why: "Fácil de acertar y de uso diario. Un modelo de 750 ml cubre más salidas; comprueba que encaje en el portabidones.", query: "bidon bicicleta 750 ml", icon: 'bottle' },
          { name: "Soporte o funda para el móvil en el manillar", why: "Útil si navega con el móvil. Verifica el diámetro del manillar y el tamaño de su teléfono.", query: "soporte movil bicicleta manillar", icon: 'phone' },
          { name: "Candado de calidad", why: "Imprescindible si deja la bici en la calle. Un candado de U o de cadena resistente es mejor que uno ligero para el día a día.", query: "candado bicicleta antirrobo", icon: 'lock' },
          { name: "Calcetines y manguitos térmicos", why: "Pasan desapercibidos y se agradecen en invierno. Elige tejidos transpirables y tallas estándar.", query: "calcetines ciclismo manguitos termicos", icon: 'thermal' },
          { name: "Mochila de hidratación o riñonera ligera", why: "Para quien lleva comida, cortavientos y herramientas. Depende de cómo le guste cargar: pregunta antes.", query: "mochila hidratacion ciclismo", icon: 'backpack' },
          { name: "Geles y barritas para probar", why: "Un pequeño surtido le permite descubrir qué tolera. Pregunta si tiene alergias o intolerancias antes de comprar.", query: "geles barritas energeticas ciclismo surtido", icon: 'bar' },
        ],
      },
      { type: 'h2', text: "Cómo acertar sin conocer su equipo" },
      { type: 'p', text: "Si no sabes qué le falta, regala consumibles o accesorios universales (luces, bidón, geles) y evita ropa técnica sin saber su talla. Una tarjeta regalo de una tienda de ciclismo también es una opción segura." },
      { type: 'h2', text: "Y para completar el regalo" },
      { type: 'p', text: "Un buen complemento es una ruta preparada: puedes [crear una ruta circular](/crear-ruta-bicicleta) con el planificador de PedalMap y regalarle el plan de una salida nueva cerca de casa." },
    ],
    relatedPaths: [{"to": "/blog/que-llevar-ruta-larga-bici", "label": "Qué llevar en una ruta larga"}, {"to": "/blog/material-gravel-primera-ruta", "label": "Material para gravel"}, {"to": "/crear-ruta-bicicleta", "label": "Crear ruta"}],
  },
  {
    slug: "accesorios-bicicleta-imprescindibles",
    title: "Accesorios para bicicleta imprescindibles: 10 que debes comprar primero",
    description:
      "Los 10 accesorios de bicicleta imprescindibles ordenados por prioridad: casco, luces, kit de pinchazos y más, con enlaces a Amazon.",
    date: '2026-12-22',
    readMinutes: 5,
    tags: ["Equipamiento", "Accesorios"],
    socialHook: "Accesorios de bici imprescindibles: qué comprar primero",
    socialCaption: "Accesorios de bici imprescindibles: qué comprar primero\npedalmap.es/blog/accesorios-bicicleta-imprescindibles\n#ciclismo #pedalmap",
    lead:
      "No todo el material pesa igual en tu presupuesto. Este ranking ordena los accesorios por **prioridad de compra**: lo que evita quedarte tirado o te hace más visible va primero.",
    primaryCta: {"to": "/route-planner", "label": "Preparar la ruta"},
    blocks: [
      { type: 'p', text: "El criterio es la seguridad y la autonomía. Lo de abajo es útil pero puede esperar a que sepas qué tipo de salidas haces." },
      { type: 'h2', text: "Ranking por prioridad" },
      {
        type: 'ranking',
        items: [
          { name: "Casco homologado", why: "Es lo primero. Elige que ajuste bien y que esté homologado; cámbialo tras un golpe fuerte o cuando el fabricante lo indique.", query: "casco ciclismo homologado", icon: 'helmet' },
          { name: "Luz trasera", why: "Te hace visible a los coches. Una trasera pequeña, recargable, es suficiente para empezar.", query: "luz trasera bicicleta recargable", icon: 'rearlight' },
          { name: "Luz delantera", why: "Imprescindible si pedaleas con poca luz. Mejor que tenga varios modos y batería suficiente para tu salida.", query: "luz delantera bicicleta recargable", icon: 'light' },
          { name: "Kit de pinchazos y desmontables", why: "El imprevisto más frecuente. Aprende a usarlo en casa antes de necesitarlo.", query: "kit pinchazos bicicleta desmontables parches", icon: 'repair' },
          { name: "Bomba portátil", why: "Para recuperar presión en ruta. Verifica la compatibilidad con tus válvulas.", query: "mini bomba bicicleta portatil", icon: 'pump' },
          { name: "Multiherramienta", why: "Cubre ajustes básicos de manillar, sillín y frenos.", query: "multiherramienta bicicleta", icon: 'tools' },
          { name: "Bidón y portabidones", why: "Hidratarte con regularidad mejora la experiencia. Revisa el tamaño del portabidones.", query: "portabidones bidon bicicleta", icon: 'bottle' },
          { name: "Candado", why: "Si la dejas en la calle, no ahorres aquí. El tipo depende de dónde la aparques.", query: "candado bicicleta", icon: 'lock' },
          { name: "Cortavientos plegable", why: "Ocupa poco y mejora una bajada fría o un cambio de tiempo.", query: "cortavientos ciclismo plegable", icon: 'jacket' },
          { name: "Soporte para el móvil o ciclocomputador", why: "Cómodo para seguir la ruta sin sacar el móvil del bolsillo.", query: "soporte ciclocomputador manillar bicicleta", icon: 'phone' },
        ],
      },
      { type: 'h2', text: "Qué puede esperar" },
      { type: 'p', text: "Ropa técnica avanzada, pedales de sistema o un ciclocomputador de gama alta pueden esperar a que sepas qué salidas disfrutas. Lo que sí merece la pena es preparar bien cada ruta: con el [planificador](/route-planner) ves el desnivel y el viento antes de salir." },
    ],
    relatedPaths: [{"to": "/blog/que-llevar-ruta-larga-bici", "label": "Qué llevar en una ruta larga"}, {"to": "/blog/hidratacion-nutricion-ruta-bici", "label": "Hidratación y comida"}, {"to": "/crear-ruta-bicicleta", "label": "Crear ruta"}],
  },
  {
    slug: "accesorios-repuestos-gravel",
    title: "Accesorios y repuestos para gravel: 8 imprescindibles por prioridad",
    description:
      "Accesorios y repuestos para gravel ordenados por prioridad: kit tubeless, bomba, multiherramienta, bolsas y navegación, con enlaces a Amazon.",
    date: '2026-12-22',
    readMinutes: 5,
    tags: ["Gravel", "Equipamiento"],
    socialHook: "Accesorios y repuestos para gravel: los 8 imprescindibles",
    socialCaption: "Accesorios y repuestos para gravel: los 8 imprescindibles\npedalmap.es/blog/accesorios-repuestos-gravel\n#ciclismo #pedalmap",
    lead:
      "El gravel pide algo más de autonomía que la carretera: pistas, tramos sin cobertura y más pinchazos posibles. Este ranking pone primero lo que **más evita problemas** en ruta.",
    primaryCta: {"to": "/route-planner", "label": "Preparar la ruta"},
    blocks: [
      { type: 'p', text: "Ajusta el orden a tu zona: si vas por pistas muy pedregosas, los neumáticos y los repuestos suben; si haces rutas cortas cerca de casa, puedes empezar con menos." },
      { type: 'h2', text: "Ranking por prioridad" },
      {
        type: 'ranking',
        items: [
          { name: "Kit de reparación para tubeless o cámara", why: "El imprevisto más probable. Si llevas tubeless, añade mechas y una cámara de repuesto.", query: "kit reparacion tubeless bicicleta mechas", icon: 'repair' },
          { name: "Bomba o CO₂ compatible", why: "Con presión adecuada rindes mejor y pinchas menos. Verifica la válvula.", query: "bomba bicicleta portatil gravel", icon: 'pump' },
          { name: "Multiherramienta con eslabón rápido", why: "En tramos aislados, un eslabón rápido y las llaves correctas valen mucho.", query: "multiherramienta bicicleta eslabon rapido cadena", icon: 'tools' },
          { name: "Bolsa de sillín o bolsa de cuadro", why: "Para llevar herramientas y comida sin mochila. Comprueba que no roce con el neumático.", query: "bolsa sillin bicicleta gravel", icon: 'bag' },
          { name: "Bidones o mochila de hidratación", why: "En pista puede no haber fuentes. Lleva más agua de la que crees.", query: "bidon bicicleta mochila hidratacion ciclismo", icon: 'bottle' },
          { name: "Luces de seguridad", why: "Si el día se alarga o hay túneles, se agradecen. Recargables y con buena batería.", query: "luces bicicleta recargables", icon: 'light' },
          { name: "Soporte de manillar para navegación", why: "Descargar el track y verlo en el manillar facilita las bifurcaciones.", query: "soporte movil manillar bicicleta", icon: 'phone' },
          { name: "Cortavientos y guantes", why: "La temperatura cambia en cuanto subes o bajas. Elige prendas plegables.", query: "guantes ciclismo cortavientos plegable", icon: 'gloves' },
        ],
      },
      { type: 'h2', text: "Y antes de salir" },
      { type: 'p', text: "Prepara la ruta con el [planificador de gravel](/blog/planificar-ruta-gravel-espana), descarga el track y comprueba el viento y el desnivel. Para repartir comida y agua, revisa la guía de [hidratación y nutrición](/blog/hidratacion-nutricion-ruta-bici)." },
    ],
    relatedPaths: [{"to": "/blog/material-gravel-primera-ruta", "label": "Material para tu primera ruta de gravel"}, {"to": "/blog/planificar-ruta-gravel-espana", "label": "Gravel en España"}, {"to": "/crear-ruta-bicicleta", "label": "Crear ruta"}],
  },
  {
    slug: "que-comer-y-beber-en-ruta-bici",
    title: "Qué comer y beber en una ruta en bici: 7 opciones según la salida",
    description:
      "Qué comer y beber en una ruta en bici: bidón, barritas, geles, isotónica y más, ordenado por utilidad, con enlaces a Amazon.",
    date: '2026-12-22',
    readMinutes: 5,
    tags: ["Nutrición", "Equipamiento"],
    socialHook: "Qué comer y beber en una ruta en bici: 7 opciones",
    socialCaption: "Qué comer y beber en una ruta en bici: 7 opciones\npedalmap.es/blog/que-comer-y-beber-en-ruta-bici\n#ciclismo #pedalmap",
    lead:
      "La comida que llevas depende de **cuánto dura la salida y cómo te sienta**. Este ranking ordena lo más práctico para llevar en el bolsillo o en el cuadro.",
    primaryCta: {"to": "/route-planner", "label": "Preparar la ruta"},
    blocks: [
      { type: 'p', text: "No hay un producto obligatorio. Lo importante es probar antes de la salida importante y repartir los carbohidratos y el agua durante el recorrido. Para ajustar las cantidades, usa el [planificador de nutrición Fuel](https://fuel.pedalmap.es/planner)." },
      { type: 'h2', text: "Ranking por utilidad en ruta" },
      {
        type: 'ranking',
        items: [
          { name: "Bidón con agua", why: "Es la base de cualquier salida. En salidas largas o con calor, lleva dos o planea fuentes en la ruta.", query: "bidon bicicleta 750 ml", icon: 'bottle' },
          { name: "Barritas energéticas", why: "Fáciles de llevar y de comer pedaleando. Mira los carbohidratos por barrita y evita las muy densas en fibra y grasa durante el esfuerzo.", query: "barritas energeticas ciclismo", icon: 'bar' },
          { name: "Geles de carbohidratos", why: "Dosis compacta para salidas largas o intensas. Pruébalos antes y bebe agua con ellos.", query: "geles energeticos ciclismo", icon: 'gel' },
          { name: "Bebida isotónica o de carbohidratos en polvo", why: "Combina líquido y energía en la botella. Útil con calor y en rutas largas.", query: "bebida isotonica polvo ciclismo", icon: 'drink' },
          { name: "Electrolitos en sobres o tabletas", why: "Pueden interesar con calor o mucha sudoración. No son necesarios en salidas cortas y frescas.", query: "electrolitos sobres tabletas deporte", icon: 'drink' },
          { name: "Frutos secos y dátiles", why: "Opción de comida real fácil de llevar. Revisa alergias propias antes de comprarlos.", query: "datiles frutos secos deporte", icon: 'seed' },
          { name: "Bolsa o riñonera de cuadro para comida", why: "Evita revolver bolsillos en marcha y mantiene la comida a mano.", query: "bolsa cuadro bicicleta comida", icon: 'bag' },
        ],
      },
      { type: 'h2', text: "Cómo repartirlo" },
      { type: 'p', text: "Empieza a comer pronto en lugar de esperar al hambre y reparte pequeñas cantidades. Si tu salida pasa de unas dos horas, calcula tu plan en Fuel y lleva un poco más de lo previsto por si te alargas." },
    ],
    relatedPaths: [{"to": "/blog/hidratacion-nutricion-ruta-bici", "label": "Hidratación y nutrición"}, {"to": "/blog/que-llevar-ruta-larga-bici", "label": "Qué llevar en una ruta larga"}, {"to": "/crear-ruta-bicicleta", "label": "Crear ruta"}],
  },
  {
    slug: "cafeina-ruta-bici-cuando-tiene-sentido",
    title: "Cafeína en una salida en bici: cuándo tiene sentido y cómo probarla",
    description:
      "Cuándo puede tener sentido tomar cafeína en una ruta en bici (café, gel o chicle), qué criterios mirar y cómo probarla en entrenamientos sin estropear el sueño ni el estómago.",
    date: "2026-12-26",
    readMinutes: 5,
    tags: ["Nutrición", "Equipamiento"],
    socialHook: "Cafeína en la bici: cuándo sí y cómo probarla",
    socialCaption:
      "Cafeína en la bici: cuándo tiene sentido y cómo probarla en entrenamientos.\npedalmap.es/blog/cafeina-ruta-bici-cuando-tiene-sentido\n#ciclismo #nutricion #pedalmap",
    lead:
      "La cafeína puede ayudar a algunas personas en salidas largas o exigentes, pero **no a todas** y no siempre se tolera bien. Aquí van los criterios para decidir si te interesa y cómo probarla sin sorpresas.",
    primaryCta: { to: "/route-planner", label: "Planificar la salida" },
    secondaryCtas: [
      { to: "/blog/hidratacion-nutricion-ruta-bici", label: "Hidratación y nutrición" },
    ],
    affiliateTopics: ["cafeina"],
    blocks: [
      { type: "h2", text: "Qué dice la evidencia, en pocas palabras" },
      {
        type: "p",
        text: "La [posición de la Sociedad Internacional de Nutrición Deportiva (ISSN)](https://jissn.biomedcentral.com/articles/10.1186/s12970-020-00383-4) sobre cafeína recoge que puede mejorar el rendimiento en ejercicio, que los efectos secundarios aumentan con la dosis y que la respuesta varía mucho de una persona a otra, por genética y por lo acostumbrada que esté al café. Su conclusión práctica es probarla antes en entrenamiento para ver cómo respondes. Esto no es consejo médico: si tienes problemas de corazón, ansiedad, hipertensión o estás embarazada, consúltalo con un profesional.",
      },
      { type: "h2", text: "Cuándo puede tener sentido" },
      {
        type: "p",
        text: "Suele interesar en salidas largas, en la última parte de una [marcha cicloturista](/blog/preparar-marcha-cicloturista) o cuando llevas muchas horas y notas bajón de concentración. En una salida corta y tranquila rara vez aporta algo que compense. Si ya tomas café antes de salir, piensa cuánta cafeína llevas encima antes de añadir más.",
      },
      { type: "h2", text: "Café, gel, chicle: qué elegir" },
      {
        type: "p",
        text: "El café de la mañana es la opción más sencilla y la que ya conoces. Un gel con cafeína es cómodo de llevar en el bolsillo y suma carbohidratos a la vez, pero entonces cuenta como parte de tu plan de comida: revisa en la etiqueta cuánta cafeína y cuántos carbohidratos trae. Si tu estómago es sensible, empieza por la opción más suave y en cantidad pequeña.",
      },
      { type: "h2", text: "Cuatro criterios antes de comprar" },
      {
        type: "p",
        text: "1) **Etiqueta clara**: cafeína por unidad indicada. 2) **Sabor y textura** que toleres pedaleando. 3) **Carbohidratos** que aporta, para encajarlos en tu plan de [hidratación y comida](/blog/hidratacion-nutricion-ruta-bici). 4) **Hora de la salida**: la cafeína tarde puede empeorar el sueño de esa noche, así que piensa a qué hora la tomarías.",
      },
      { type: "h2", text: "Cómo probarla sin riesgos" },
      {
        type: "p",
        text: "Pruébala en un entrenamiento, nunca el día importante, y empieza por una cantidad pequeña. Anota cómo te sientes: nervios, taquicardia, molestias de estómago o sueño peor esa noche son señales para dejarla o reducirla. Combínala con agua y con el resto de tu comida; para repartirlo, mira [qué comer y beber en ruta](/blog/que-comer-y-beber-en-ruta-bici) y calcula tu plan en [Fuel](https://fuel.pedalmap.es/planner).",
      },
      { type: "h2", text: "Y con calor, cuidado" },
      {
        type: "p",
        text: "En días de mucho calor la prioridad es el agua y las sales, no la cafeína. Si dudas, empieza por lo básico que explicamos en [entrenar con calor](/blog/entrenar-calor-verano-bici).",
      },
    ],
    relatedPaths: [
      { to: "/blog/que-comer-y-beber-en-ruta-bici", label: "Qué comer y beber en ruta" },
      { to: "/blog/hidratacion-nutricion-ruta-bici", label: "Hidratación y nutrición" },
      { to: "/crear-ruta-bicicleta", label: "Crear ruta" },
    ],
  },
  {
    slug: "electrolitos-ruta-bici-cuando-hacen-falta",
    title: "Electrolitos en la bici: cuándo hacen falta y cómo elegirlos",
    description:
      "Cuándo pueden tener sentido los electrolitos en una salida en bici, por qué depende de cuánto sudas y cómo elegir sales, tabletas o bebida sin pasarte.",
    date: "2026-12-28",
    readMinutes: 5,
    tags: ["Nutrición", "Equipamiento"],
    socialHook: "Electrolitos en la bici: cuándo hacen falta y cuándo no",
    socialCaption:
      "Electrolitos en la bici: cuándo hacen falta, cómo elegirlos y por qué más no es mejor.\npedalmap.es/blog/electrolitos-ruta-bici-cuando-hacen-falta\n#ciclismo #nutricion #pedalmap",
    lead:
      "Los electrolitos no son obligatorios en cada salida. Pueden ayudar cuando **sudas mucho o la ruta es larga**, y sobran en un paseo corto y fresco. Aquí van los criterios para decidir sin pasarte.",
    primaryCta: { to: "/route-planner", label: "Planificar la salida" },
    secondaryCtas: [
      { to: "/blog/hidratacion-nutricion-ruta-bici", label: "Hidratación y nutrición" },
    ],
    affiliateTopics: ["electrolitos"],
    blocks: [
      { type: "h2", text: "Qué dice la evidencia, en pocas palabras" },
      {
        type: "p",
        text: "La [declaración de posición de la NATA sobre reposición de líquidos](https://pmc.ncbi.nlm.nih.gov/articles/PMC5634236) (2017) insiste en que cada persona suda una cantidad distinta y pierde una cantidad distinta de sodio, así que las recomendaciones deberían basarse en datos individuales y no en promedios. Añade que el sodio durante el ejercicio ayuda a algunas personas y tiene un efecto limitado en otras, y que conviene practicarlo antes. También recuerda que el riesgo principal está en beber más de lo que se suda, no en quedarse corto de sales. Esto no es consejo médico: si tienes problemas de corazón, de riñón o tensión alta, consúltalo con un profesional antes de tomar sales.",
      },
      { type: "h2", text: "Cuándo puede tener sentido" },
      {
        type: "p",
        text: "Suele interesar en salidas largas, con calor o cuando sudas mucho (ropa con marcas blancas de sal, sabor salado en la cara). En una salida corta y tranquila, el agua y una comida normal bastan. Si ya tomas bebida isotónica o geles con sodio, mira la etiqueta antes de sumar más. Para el contexto general, repasa [hidratación y nutrición en ruta](/blog/hidratacion-nutricion-ruta-bici) y [entrenar con calor](/blog/entrenar-calor-verano-bici).",
      },
      { type: "h2", text: "Sobres, tabletas o bebida lista: qué elegir" },
      {
        type: "p",
        text: "Los **sobres o sales en polvo** se mezclan en el bidón y permiten ajustar la cantidad. Las **tabletas efervescentes** son cómodas de llevar, pero revisa que no sean solo sabor. La **bebida isotónica con carbohidratos** resuelve líquido, energía y sales a la vez, a costa de menos control sobre cada parte. No hay una opción mejor para todos: elige la que puedas beber a gusto durante horas.",
      },
      { type: "h2", text: "Cuatro criterios antes de comprar" },
      {
        type: "p",
        text: "1) **Etiqueta clara**: sodio por dosis indicado, no solo «electrolitos». 2) **Sabor** que aguantes en el bidón con calor. 3) **Carbohidratos o no**: si ya llevas geles o barritas, quizá prefieras sales sin azúcar; si no, una bebida con carbohidratos te ahorra otro producto. 4) **Dosis ajustable**: empezar con poco y subir es más seguro que pasarse. Si además quieres repartir la comida, mira [qué comer y beber en ruta](/blog/que-comer-y-beber-en-ruta-bici).",
      },
      { type: "h2", text: "Cómo probarlos sin sorpresas" },
      {
        type: "p",
        text: "Pruébalos en un entrenamiento, nunca el día importante, y empieza por la dosis más baja de la etiqueta. Notar el estómago revuelto, mucha sed o hinchazón es motivo para reducir. No sustituyen al agua: la regla de fondo es no beber más de lo que sudas. Para ajustar los tiempos y las cantidades de tu salida, calcula tu plan en [Fuel](https://fuel.pedalmap.es/planner).",
      },
      { type: "h2", text: "Y antes de salir" },
      {
        type: "p",
        text: "Prepara la ruta con el [planificador](/crear-ruta-bicicleta), mira dónde hay fuentes y comprueba el viento y el desnivel, que también cambian cuánto vas a sudar.",
      },
    ],
    relatedPaths: [
      { to: "/blog/hidratacion-nutricion-ruta-bici", label: "Hidratación y nutrición" },
      { to: "/blog/entrenar-calor-verano-bici", label: "Entrenar con calor" },
      { to: "/crear-ruta-bicicleta", label: "Crear ruta" },
    ],
  },
  {
    slug: "geles-ciclismo-como-elegirlos-y-probarlos",
    title: "Geles para ir en bici: cómo elegirlos, cuándo tomarlos y cómo probarlos",
    description:
      "Qué mirar al elegir geles de carbohidratos para una salida en bici: etiqueta, textura, cuándo tomarlos, cuánta agua y cómo probarlos en entrenamientos para no arriesgar el estómago.",
    date: "2026-12-30",
    readMinutes: 5,
    tags: ["Nutrición", "Equipamiento"],
    socialHook: "Geles en la bici: cómo elegirlos y probarlos",
    socialCaption:
      "Geles en la bici: qué mirar en la etiqueta, cuándo tomarlos y cómo probarlos sin sorpresas.\npedalmap.es/blog/geles-ciclismo-como-elegirlos-y-probarlos\n#ciclismo #nutricion #pedalmap",
    lead:
      "Un gel es una forma compacta de llevar carbohidratos, útil en salidas largas o intensas. **No es obligatorio** y no todos los estómagos lo llevan igual: aquí van los criterios para elegirlo y probarlo.",
    primaryCta: { to: "/route-planner", label: "Planificar la salida" },
    secondaryCtas: [
      { to: "/blog/que-comer-y-beber-en-ruta-bici", label: "Qué comer y beber en ruta" },
    ],
    affiliateTopics: ["geles"],
    blocks: [
      { type: "h2", text: "Qué dice la evidencia, en pocas palabras" },
      {
        type: "p",
        text: "La revisión de [Jeukendrup (2014) sobre carbohidratos durante el ejercicio](https://pmc.ncbi.nlm.nih.gov/articles/PMC4008807) plantea que la cantidad útil depende de la duración: en esfuerzos de una hora bastan cantidades pequeñas, en salidas de dos o tres horas se habla de hasta unos 60 g por hora y solo en ultrarresistencia se sube hacia unos 90 g por hora, con mezclas de varios tipos de azúcar. También advierte de que algunas personas notan molestias digestivas con cantidades grandes y recomienda practicar la estrategia en entrenamientos. (El autor trabaja en un instituto de una marca de bebidas deportivas, así que conviene leerlo como una referencia más, no como una norma.) Esto no es consejo médico: si tienes diabetes o problemas digestivos, consúltalo con un profesional.",
      },
      { type: "h2", text: "Cuándo tiene sentido un gel" },
      {
        type: "p",
        text: "Suele interesar en salidas de más de una hora y media o dos, en tramos intensos o cuando te cuesta masticar algo sólido. En un paseo corto, el desayuno y el agua suelen bastar. Si ya llevas barritas o comida real, el gel puede ser un recurso para los momentos de más esfuerzo; el reparto general lo tienes en [qué comer y beber en ruta](/blog/que-comer-y-beber-en-ruta-bici) y en [hidratación y nutrición](/blog/hidratacion-nutricion-ruta-bici).",
      },
      { type: "h2", text: "Cuatro criterios antes de comprar" },
      {
        type: "p",
        text: "1) **Carbohidratos por unidad**: la etiqueta debe indicarlos, para que puedas sumar tu plan. 2) **Textura y sabor**: algunos son muy densos o dulces y cuesta tragarlos con esfuerzo; si es tu caso, busca algo más líquido. 3) **Con o sin cafeína**: si no sabes cómo te sienta, empieza sin ella; si luego te interesa, mira la [guía de cafeína en ruta](/blog/cafeina-ruta-bici-cuando-tiene-sentido). 4) **Formato**: que puedas abrirlo con una mano y guardarlo sin ensuciar el bolsillo.",
      },
      { type: "h2", text: "Cómo tomarlos" },
      {
        type: "p",
        text: "Acompáñalos con agua, porque un gel concentrado sin líquido puede sentarte peor. Reparte la toma en el tiempo en lugar de tomar varios seguidos, y no esperes a quedarte sin fuerzas para empezar a comer. Si usas también bebida con carbohidratos o sales, cuéntalo en el total: el [artículo sobre electrolitos](/blog/electrolitos-ruta-bici-cuando-hacen-falta) explica cuándo sumarlas.",
      },
      { type: "h2", text: "Cómo probarlos sin sorpresas" },
      {
        type: "p",
        text: "Pruébalos en entrenamientos, nunca el día importante, y empieza con pocos. Anota cómo te sienta el estómago, si notas hinchazón, náuseas o prisas por parar, y ajusta la cantidad o cambia de producto. Para calcular los tiempos y las cantidades de tu salida, usa [Fuel](https://fuel.pedalmap.es/planner).",
      },
      { type: "h2", text: "Y antes de salir" },
      {
        type: "p",
        text: "Prepara la ruta con el [planificador](/crear-ruta-bicicleta), mira dónde puedes rellenar el bidón y calcula cuántas horas vas a estar fuera: de ahí sale cuánto llevar.",
      },
    ],
    relatedPaths: [
      { to: "/blog/que-comer-y-beber-en-ruta-bici", label: "Qué comer y beber en ruta" },
      { to: "/blog/cafeina-ruta-bici-cuando-tiene-sentido", label: "Cafeína en ruta" },
      { to: "/crear-ruta-bicicleta", label: "Crear ruta" },
    ],
  },
  {
    slug: "ropa-bici-invierno-capas-frio",
    title: "Ropa para ir en bici con frío: capas, manos y pies sin pasarte",
    description:
      "Cómo vestirte para salir en bici en invierno: capas que evacuan el sudor, cómo proteger cabeza, manos y pies, y qué material merece la pena según tus salidas.",
    date: "2027-01-02",
    readMinutes: 5,
    tags: ["Equipamiento", "Invierno"],
    socialHook: "Salir en bici con frío: capas, manos y pies",
    socialCaption:
      "Salir en bici con frío: cómo vestirte por capas, qué proteger primero y qué material merece la pena.\npedalmap.es/blog/ropa-bici-invierno-capas-frio\n#ciclismo #invierno #pedalmap",
    lead:
      "En invierno no se trata de abrigarse más, sino de **abrigarse bien**: capas que dejen salir el sudor y que puedas quitar o poner sobre la marcha. Estos son los criterios, ordenados por lo que más se nota.",
    primaryCta: { to: "/route-planner", label: "Planificar la salida" },
    secondaryCtas: [
      { to: "/blog/que-llevar-ruta-larga-bici", label: "Qué llevar en una ruta larga" },
    ],
    affiliateTopics: ["frio"],
    blocks: [
      { type: "h2", text: "La idea de fondo: capas que regulan" },
      {
        type: "p",
        text: "Según la [guía de We Love Cycling para el frío en bicicleta](https://www.welovecycling.com/es/2023/12/14/frio-bicicleta/), lo importante es elegir capas que te mantengan caliente y te dejen regular la temperatura: que evacuen el sudor y conserven el calor aunque se mojen. Sudar algo es inevitable, así que la clave no es evitarlo sino que la ropa lo gestione. La lana merino se cita como opción porque abriga mojada y se seca rápido, aunque no es la única válida. Esto es una guía general, no consejo médico: si notas entumecimiento o molestias fuertes por el frío, para y abrígate.",
      },
      { type: "h2", text: "Qué proteger primero" },
      {
        type: "p",
        text: "**Manos y pies** son lo que antes se enfría. Los guantes y calcetines no deben apretar, porque la presión también enfría; si tus zapatillas van justas, piensa antes en cubrezapatillas que en calcetines más gruesos. **Orejas y cuello** se tapan con poco material (gorro fino bajo el casco, braga o protector de cuello). En días muy fríos hay quien usa calentadores desechables para manos o pies, una opción puntual, no imprescindible.",
      },
      { type: "h2", text: "Cómo montar las capas" },
      {
        type: "p",
        text: "Una **capa base** pegada al cuerpo que evacue el sudor, una **capa intermedia** que abrigue y una **capa exterior** que corte el viento o la lluvia. Una prenda exterior cortavientos abriga rápido, así que conviene que la capa de debajo no sea demasiado gruesa. Las cremalleras largas o bidireccionales ayudan a ventilar en las subidas. Y que la ropa no limite el pedaleo ni roce con la cadena. Si tu salida incluye un puerto, puedes ver cómo preparar una subida en la guía del [puerto de Navacerrada en bici](/blog/puerto-navacerrada-bici).",
      },
      { type: "h2", text: "Material que suele merecer la pena" },
      {
        type: "p",
        text: "Este listado está ordenado por utilidad práctica y no por comisión. Los enlaces llevan a búsquedas en Amazon por tipo de producto: compara etiquetas y tallas antes de decidir.",
      },
      {
        type: "ranking",
        items: [
          { name: "Capa base térmica", why: "Es la que está en contacto con la piel y decide si el sudor se queda contigo o sale. Mira que sea transpirable y que no apriete.", query: "camiseta termica ciclismo manga larga", icon: "thermal" },
          { name: "Guantes de invierno", why: "Las manos se enfrían antes que nada. Que no aprieten, que permitan manejar frenos y cambios y que aíslen del viento.", query: "guantes ciclismo invierno", icon: "gloves" },
          { name: "Cubrezapatillas o calcetines térmicos", why: "Protegen los pies del viento y la humedad. Comprueba que encajan con tus zapatillas y tus calas.", query: "cubrezapatillas ciclismo invierno", icon: "thermal" },
          { name: "Cortavientos o chaqueta ligera", why: "La capa exterior que corta el viento. Mejor con cremallera larga para regular y que no limite el pedaleo.", query: "chaqueta cortavientos ciclismo", icon: "jacket" },
          { name: "Braga o protector de cuello y gorro fino", why: "Tapan cuello y orejas con poco volumen y caben bajo el casco.", query: "braga cuello gorro ciclismo invierno", icon: "thermal" },
          { name: "Luces delantera y trasera", why: "Con lluvia o poca luz conviene ir visible; la guía recomienda luces en esos casos.", query: "luces bicicleta recargables delantera trasera", icon: "light" },
        ],
      },
      { type: "h2", text: "Cómo probar sin pasar frío" },
      {
        type: "p",
        text: "Prueba la ropa en una salida corta y cerca de casa. Las capas sirven justo para eso: lleva algo que puedas quitarte o ponerte y ajusta según lo que notes. Si además vas a salir con poca luz, el resto del equipo básico está en [qué llevar en una ruta larga](/blog/que-llevar-ruta-larga-bici) y en [accesorios imprescindibles](/blog/accesorios-bicicleta-imprescindibles).",
      },
      { type: "h2", text: "Y antes de salir" },
      {
        type: "p",
        text: "Prepara la ruta con el [planificador](/crear-ruta-bicicleta), revisa el viento con la guía de [viento en la ruta](/blog/viento-en-la-ruta) y elige un tramo con posibilidad de atajar si el tiempo empeora.",
      },
    ],
    relatedPaths: [
      { to: "/blog/que-llevar-ruta-larga-bici", label: "Qué llevar en una ruta larga" },
      { to: "/blog/viento-en-la-ruta", label: "Viento en la ruta" },
      { to: "/crear-ruta-bicicleta", label: "Crear ruta" },
    ],
  },
]
