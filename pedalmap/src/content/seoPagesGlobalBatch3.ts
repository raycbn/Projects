import type { SeoPageContent } from '@/pages/SeoContentPage'

/**
 * Tanda 3 de páginas internacionales: alternativas a otras apps y guías de GPX/gravel
 * en inglés, más la alternativa a Komoot en francés y portugués. Mismas reglas que
 * seoPagesGlobal.ts: sin cifras ni precios que no se puedan respaldar; lo que cambia
 * (funciones y planes de otras apps) se redacta como «compruébalo en su web».
 */
export const seoPagesGlobalBatch3: SeoPageContent[] = [
  // ───────────────────────────── English ─────────────────────────────
  {
    path: '/en/strava-route-planner-alternative',
    lang: 'en',
    kind: 'compare',
    title: 'Plan cycling routes without relying on Strava | PedalMap',
    description:
      'Strava records and shares what you rode; PedalMap plans the ride before you leave: elevation, surface, wind and GPX for Garmin or Wahoo. Use them together.',
    heading: 'Plan cycling routes without relying on Strava',
    body: [
      'Strava is very good at keeping a record of what you already rode and at the social side of cycling. PedalMap covers a different moment: the planning before you leave, with the route built for your bike, the climbs shown with their gradient and the wind read against your direction of travel.',
      'A common routine is simple. Plan the ride in PedalMap, export the GPX if you use a bike computer, ride it, then upload the activity to Strava. Each app does its own job and neither replaces the other.',
      'In PedalMap you pick road, gravel, MTB, city or e-bike and the router favours the roads that suit that bike. You see distance, elevation, the share of tarmac and unpaved surface, and you can ask Target mode for a loop from your door with a distance and an elevation in mind.',
      'What each app offers changes over time, so check their current features and plans on their own sites before you decide.',
    ],
    faqs: [
      {
        q: 'Does PedalMap replace Strava?',
        a: 'No. PedalMap plans the ride; Strava records it and adds the social layer. Many people use both.',
      },
      {
        q: 'Can I send the route to my bike computer?',
        a: 'Yes, by exporting a GPX file and loading it on Garmin, Wahoo or another device. The free plan includes one GPX export per week; Premium removes that limit.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/en/komoot-alternative', label: 'Komoot alternative' },
    ],
  },
  {
    path: '/en/ride-with-gps-alternative',
    lang: 'en',
    kind: 'compare',
    title: 'A Ride with GPS alternative for cycling in Spain | PedalMap',
    description:
      'PedalMap as an alternative to Ride with GPS when you ride in Spain or Portugal: bike profiles, elevation, surface, wind and GPX export.',
    heading: 'A Ride with GPS alternative for riding in Spain',
    body: [
      'Ride with GPS is a well-known route planner in the English-speaking world. If you are planning rides in Spain or Portugal and want a planner that reads surface by bike type and shows the wind against your route, PedalMap is built for that.',
      'Both tools export GPX, so the route can end up on your Garmin or Wahoo either way. PedalMap puts the weight on what matters before the ride: climbs with their gradient per kilometre, tarmac versus unpaved share, and a wind forecast relative to your direction.',
      'PedalMap is focused on planning your own route. It does not try to be a large library of other people’s tracks, so if that is what you need, check what the other tool offers today.',
      'The simplest test is a real ride near home: plan it in the free plan, export the GPX and see which tool you prefer.',
    ],
    faqs: [
      {
        q: 'Does PedalMap have a community track library?',
        a: 'The focus is planning your own route. Exploring other people’s routes is growing, but the planner and GPX export come first.',
      },
      {
        q: 'Where does PedalMap work?',
        a: 'Across Spain, Portugal, Andorra, France and much of Latin America.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/komoot-alternative', label: 'Komoot alternative' },
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
    ],
  },
  {
    path: '/en/send-route-to-wahoo',
    lang: 'en',
    kind: 'intent',
    title: 'Send a planned route to your Wahoo ELEMNT | PedalMap',
    description:
      'Plan a route in PedalMap, export the GPX, import it in the Wahoo app and sync it to your ELEMNT. Check distance and elevation before you ride.',
    heading: 'Send a planned route to your Wahoo ELEMNT',
    body: [
      'The route travels as a GPX file. You plan it in PedalMap, export the GPX and import it in the Wahoo app, then sync it to your ELEMNT so you can follow it with navigation prompts on the device.',
      'Menus change between app versions, so if a step looks different, follow Wahoo’s own help for importing routes. The idea is always the same: file out of PedalMap, into the Wahoo app, then onto the device.',
      'Before you set off, open the route on the ELEMNT and check that the distance and the elevation match what you planned. If a track is very long, simplify it before exporting.',
      'In areas without mobile coverage, rely on the GPX on the device rather than on a live connection.',
    ],
    faqs: [
      {
        q: 'Which file format does the Wahoo app need?',
        a: 'GPX, the same file you would use for Garmin and most other apps.',
      },
      {
        q: 'Is exporting GPX free?',
        a: 'The free plan includes one GPX export per week. Premium removes the limit.',
      },
    ],
    related: [
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/pasar-ruta-wahoo', label: 'Pasar ruta a Wahoo (ES)' },
    ],
  },
  {
    path: '/en/gravel-route-planner',
    lang: 'en',
    kind: 'intent',
    title: 'Gravel route planner: surface, elevation and wind | PedalMap',
    description:
      'Plan gravel rides with a profile built for mixed tracks: surface mix, elevation, wind and GPX export to Garmin or Wahoo. Start free in your browser.',
    heading: 'Gravel route planner',
    body: [
      'Gravel sits between road and MTB: not only tarmac, not technical singletrack. The gravel profile in PedalMap favours tracks and mixed roads that make sense for an adventure bike.',
      'Plan from A to B or ask Target mode for a loop by distance and elevation. Then check the surface mix and the climbs, and look at the wind before you head into open country.',
      'Export the GPX to Garmin, Wahoo or an offline map app. Surface data comes from open map data, so it is a guide: tracks can be washed out, closed or private, and hunting seasons and heat affect some areas. Check local conditions before you go.',
    ],
    faqs: [
      {
        q: 'How is the gravel profile different from road?',
        a: 'Gravel favours mixed roads and tracks, road favours tarmac. The same A to B can come out differently.',
      },
      {
        q: 'Can I get a gravel loop by distance and elevation?',
        a: 'Yes. Target mode takes a distance and an elevation gain and generates a loop around your start point.',
      },
    ],
    related: [
      { to: '/en/gravel-routes-spain', label: 'Gravel routes in Spain' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
    ],
  },
  {
    path: '/en/create-gpx-route',
    lang: 'en',
    kind: 'intent',
    title: 'Create a GPX route for cycling | PedalMap',
    description:
      'Build a cycling route and download it as GPX for Garmin, Wahoo, OsmAnd or Organic Maps. Review elevation and wind first, or import a GPX to check it.',
    heading: 'Create a GPX route for your bike',
    body: [
      'Plan the route in PedalMap and export a GPX file that works on a bike computer or a navigation app. You can also import a track to review its elevation and statistics before you ride it.',
      'On Garmin, the GPX is loaded as a course through Garmin Connect; on Wahoo, through the ELEMNT app. On a phone, apps such as OsmAnd and Organic Maps open the same file.',
      'Before exporting, look at the elevation profile and at the wind against your direction of travel, so the file that reaches your device already matches the ride you want.',
      'The free plan includes one GPX export per week to test the full flow with your own device; Premium removes the limit.',
    ],
    faqs: [
      {
        q: 'Does the GPX work on a Garmin Edge?',
        a: 'Yes. Import it in Garmin Connect as a course and sync your device.',
      },
      {
        q: 'Can I import someone else’s GPX?',
        a: 'Yes, to review its elevation and statistics before you repeat or adapt the ride.',
      },
    ],
    related: [
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/en/send-route-to-wahoo', label: 'Send a route to Wahoo' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
    ],
  },

  // ───────────────────────────── Français ─────────────────────────────
  {
    path: '/fr/alternative-komoot',
    lang: 'fr',
    kind: 'compare',
    title: 'Une alternative à Komoot pour planifier ses sorties vélo | PedalMap',
    description:
      'PedalMap face à Komoot : un planificateur centré sur le dénivelé, le revêtement et le vent pour rouler en Espagne, au Portugal et au-delà. Ce que fait chacun.',
    heading: 'Une alternative à Komoot pour les cyclistes',
    body: [
      'Komoot est connu pour sa communauté, ses points d’intérêt enregistrés et sa navigation. PedalMap est un outil différent : un planificateur centré sur ce qui compte avant de partir, c’est-à-dire le dénivelé, le revêtement et le vent, avec un itinéraire construit autour de votre vélo.',
      'Vous choisissez route, gravel, VTT, ville ou vélo électrique, et le calcul favorise les routes adaptées. Chaque itinéraire affiche la distance, le dénivelé, les montées détectées avec leur pente kilomètre par kilomètre et la part de bitume et de chemin.',
      'Le mode Objectif propose aussi une boucle depuis votre porte à partir d’une distance et d’un dénivelé. Exportez ensuite le GPX vers Garmin, Wahoo ou votre téléphone.',
      'Les deux ne s’excluent pas : beaucoup de cyclistes planifient dans un outil et naviguent ou enregistrent dans un autre. Les fonctions et les offres changent, comparez donc les offres actuelles sur chaque site.',
    ],
    faqs: [
      {
        q: 'PedalMap est-il gratuit ?',
        a: 'Vous pouvez créer et enregistrer des itinéraires gratuitement. Premium supprime les limites.',
      },
      {
        q: 'Où PedalMap fonctionne-t-il ?',
        a: 'En Espagne, au Portugal, en Andorre, en France et dans une grande partie de l’Amérique latine.',
      },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur vélo' },
      { to: '/fr/exporter-gpx-garmin', label: 'Exporter le GPX vers Garmin' },
      { to: '/fr/itineraires-velo-espagne', label: 'Vélo en Espagne' },
    ],
  },

  // ───────────────────────────── Português ─────────────────────────────
  {
    path: '/pt/alternativa-komoot',
    lang: 'pt',
    kind: 'compare',
    title: 'Uma alternativa ao Komoot para planear rotas de bicicleta | PedalMap',
    description:
      'PedalMap face ao Komoot: um planeador centrado em desnível, piso e vento para pedalar em Espanha, Portugal e mais longe. O que cada um faz bem.',
    heading: 'Uma alternativa ao Komoot para ciclistas',
    body: [
      'O Komoot é conhecido pela comunidade, pelos destaques guardados e pela navegação. O PedalMap é uma ferramenta diferente: um planeador centrado no que importa antes de sair, ou seja, desnível, piso e vento, com a rota construída à volta da sua bicicleta.',
      'Escolhe estrada, gravel, BTT, cidade ou bicicleta elétrica e o cálculo favorece as estradas adequadas. Cada rota mostra a distância, o desnível, as subidas detetadas com a inclinação quilómetro a quilómetro e a parte de asfalto e de terra.',
      'O modo Objetivo propõe ainda um circuito a partir da sua porta, dados uma distância e um desnível. Depois exporta o GPX para Garmin, Wahoo ou telemóvel.',
      'Não se excluem: muita gente planeia numa ferramenta e navega ou grava noutra. As funções e os planos mudam, por isso compare as ofertas atuais em cada site.',
    ],
    faqs: [
      {
        q: 'O PedalMap é gratuito?',
        a: 'Pode criar e guardar rotas gratuitamente. O Premium remove os limites.',
      },
      {
        q: 'Onde funciona o PedalMap?',
        a: 'Em Espanha, Portugal, Andorra, França e grande parte da América Latina.',
      },
    ],
    related: [
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas' },
      { to: '/pt/exportar-gpx-garmin', label: 'Exportar GPX para Garmin' },
      { to: '/pt/rotas-bicicleta-espanha', label: 'Ciclismo em Espanha' },
    ],
  },
]
