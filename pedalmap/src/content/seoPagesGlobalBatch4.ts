import type { SeoPageContent } from '@/pages/SeoContentPage'

/**
 * Tanda 4 de páginas internacionales (inglés): versiones de páginas españolas que ya
 * posicionan o tienen búsquedas claras (Bikemap, desnivel, circulares, crear ruta, MTB y
 * comparativa de planificadores). Mismas reglas que seoPagesGlobal.ts: sin cifras ni
 * precios que no se puedan respaldar; lo que cambia en otras apps se redacta como
 * «compruébalo en su web».
 */
export const seoPagesGlobalBatch4: SeoPageContent[] = [
  {
    path: '/en/bikemap-alternative',
    lang: 'en',
    kind: 'compare',
    title: 'A Bikemap alternative for planning your own rides | PedalMap',
    description:
      'Bikemap is known for shared tracks; PedalMap plans your own ride with elevation, surface by bike type, wind and GPX for Garmin or Wahoo. Try it free.',
    heading: 'A Bikemap alternative for planning your own rides',
    body: [
      'Bikemap is known for its maps and the tracks other riders share. If what you want is to plan your own ride, with a bike profile, a clear elevation profile, the wind read against your direction and a GPX for your bike computer, PedalMap is built for that moment before you leave.',
      'It is not a copy of a track-sharing network. It is a planner: you choose road, gravel, MTB, city or e-bike, and you see the distance, the climbs, the share of tarmac and unpaved surface and the wind. You can start free in your browser.',
      'If you also compare other apps, remember that each one fills a different gap. Many riders keep one app for finding ideas and another for planning the details.',
      'What each app offers changes over time, so check their current features and plans on their own sites before you decide.',
    ],
    faqs: [
      {
        q: 'Does PedalMap replace Bikemap?',
        a: 'If you mostly want to build your own A to B routes or loops with elevation, surface and GPX, it can be your main tool. If you mostly browse other people’s tracks, a track-sharing app may still suit you better.',
      },
      {
        q: 'Can I export to my bike computer?',
        a: 'Yes. You export a GPX and use it on Garmin, Wahoo or an offline map app.',
      },
      {
        q: 'Where does PedalMap work?',
        a: 'Across Spain, Portugal, Andorra, France and much of Latin America.',
      },
    ],
    related: [
      { to: '/en/komoot-alternative', label: 'Komoot alternative' },
      { to: '/en/ride-with-gps-alternative', label: 'Ride with GPS alternative' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/alternativa-bikemap', label: 'Alternativa a Bikemap (ES)' },
    ],
  },
  {
    path: '/en/calculate-cycling-route-elevation',
    lang: 'en',
    kind: 'intent',
    title: 'Calculate the elevation of a cycling route | PedalMap',
    description:
      'Check the total climbing and the elevation profile of a bike route before you leave. Plan in your browser, see the gradient by kilometre and export GPX.',
    heading: 'Calculate the elevation of a cycling route',
    body: [
      'Elevation decides whether a ride is easy, hard or too much for the day. PedalMap shows the climbing and descending of your route and an elevation profile linked to the map, so you can plan without needing a bike computer.',
      'Open the planner, set a start and an end, or ask Target mode for a loop by distance and climbing. Pick your bike type, calculate, and look at the total climb, the profile and the surface mix. It helps you avoid surprises on long climbs.',
      'If you already have a track, you can import a GPX to check its elevation and statistics before you repeat it. Then export it again for Garmin, Wahoo or an offline map app.',
      'Elevation comes from map and terrain data, so treat the numbers as a planning guide and expect small differences with your own device.',
    ],
    faqs: [
      {
        q: 'Can I set a target climb without a fixed destination?',
        a: 'Yes. Target mode builds a loop from your start point around the distance and the climbing you want.',
      },
      {
        q: 'Do I need a bike computer to see the elevation?',
        a: 'No. You see the profile in PedalMap while planning. The bike computer is only for following the route later.',
      },
      {
        q: 'Will my device show exactly the same figure?',
        a: 'Not always. Different devices and data sources give slightly different totals, so use it as a guide.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/create-gpx-route', label: 'Create a GPX route' },
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/calcular-desnivel-ruta-bici', label: 'Calcular desnivel (ES)' },
    ],
  },
  {
    path: '/en/cycling-loop-route-planner',
    lang: 'en',
    kind: 'intent',
    title: 'Plan a cycling loop from your door by distance | PedalMap',
    description:
      'Ask for a round-trip bike route from your start point by distance and climbing, then check surface and wind and export the GPX. Free to try in your browser.',
    heading: 'Plan a cycling loop from your door',
    body: [
      'A loop is the easiest way to ride when you know how long you have but not where to go. Tell PedalMap your start point, the distance and the climbing you want, and Target mode builds a round trip around those numbers.',
      'Pick road, gravel, MTB, city or e-bike first, because the router favours roads that suit that bike. Then look at the climbs, the surface mix and the wind, and decide which direction to ride the loop.',
      'When you like the result, export the GPX for your bike computer or an offline map app. You can also adjust the route by hand if a section does not suit you.',
      'Loops are generated from map data, so check closures and local conditions before you go, especially on unpaved sections.',
    ],
    faqs: [
      {
        q: 'Can I choose how much climbing the loop has?',
        a: 'Yes. You set a distance and an approximate climbing target and the planner builds a loop around them.',
      },
      {
        q: 'Which way should I ride the loop?',
        a: 'PedalMap shows the wind against your direction of travel, which helps you decide whether to start into the wind or finish with it.',
      },
      {
        q: 'Can I use it for gravel loops?',
        a: 'Yes. Choose the gravel profile and check the surface mix before you go.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/gravel-route-planner', label: 'Gravel route planner' },
      { to: '/en/calculate-cycling-route-elevation', label: 'Calculate route elevation' },
      { to: '/ruta-circular-bicicleta', label: 'Ruta circular en bici (ES)' },
    ],
  },
  {
    path: '/en/create-cycling-route',
    lang: 'en',
    kind: 'intent',
    title: 'Create a cycling route online, step by step | PedalMap',
    description:
      'Create a bike route in your browser: pick your bike type, set start and end, check climbs, surface and wind, then export the GPX for your device.',
    heading: 'Create a cycling route online',
    body: [
      'Creating a route takes a few steps. Open the planner, choose your bike type, mark the start and the end, and let the router suggest a route that suits that bike. You can add intermediate points to shape it.',
      'Before you save it, check the distance, the total climbing, the elevation profile and the share of tarmac and unpaved surface. The wind forecast read against your direction helps you choose when to go.',
      'Finish by exporting the GPX to Garmin, Wahoo or an offline map app. If you start from a track you already have, import the GPX and adjust it instead of drawing it again.',
      'The planner uses open map data, so always check closures, private land and local rules on the day.',
    ],
    faqs: [
      {
        q: 'Do I need an account to try it?',
        a: 'You can start in your browser. Some features and limits depend on your plan, so check the app for the current details.',
      },
      {
        q: 'Which bike types are supported?',
        a: 'Road, gravel, MTB, city and e-bike.',
      },
      {
        q: 'Can I import my own GPX?',
        a: 'Yes. You can import a track to review its elevation and statistics and then export it again.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/create-gpx-route', label: 'Create a GPX route' },
      { to: '/en/cycling-loop-route-planner', label: 'Plan a cycling loop' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta en bici (ES)' },
    ],
  },
  {
    path: '/en/mtb-route-planner',
    lang: 'en',
    kind: 'intent',
    title: 'MTB route planner: climbs, surface and GPX | PedalMap',
    description:
      'Plan mountain bike rides with a profile for off-road: surface mix, climbs with gradient, wind and GPX export to Garmin or Wahoo. Start free in your browser.',
    heading: 'MTB route planner',
    body: [
      'Mountain bike routes depend on the terrain more than on the distance. The MTB profile in PedalMap favours tracks and paths suited to a mountain bike, and shows you the surface mix and the climbs before you leave.',
      'Plan from A to B or ask Target mode for a loop by distance and climbing. Check the gradient of the long climbs, look at the weather and the wind, and export the GPX for your bike computer or an offline map app.',
      'This is a route planner, not a database of trail conditions. Tracks can be closed, private, washed out or too technical for your level, so check local sources and ride within your ability.',
    ],
    faqs: [
      {
        q: 'Is PedalMap a trail database?',
        a: 'No. It plans routes on open map data. For trail conditions and local rules, check local sources.',
      },
      {
        q: 'Can I export the route to my device?',
        a: 'Yes. Export a GPX and use it on Garmin, Wahoo or an offline map app.',
      },
      {
        q: 'Does it work outside Spain?',
        a: 'Yes. It works in Spain, Portugal, Andorra, France and much of Latin America.',
      },
    ],
    related: [
      { to: '/en/gravel-route-planner', label: 'Gravel route planner' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/planificador-rutas-mtb', label: 'Planificador de rutas MTB (ES)' },
    ],
  },
  {
    path: '/en/best-cycling-route-planner',
    lang: 'en',
    kind: 'compare',
    title: 'Best cycling route planner: what to look for | PedalMap',
    description:
      'How to choose a cycling route planner: bike profiles, elevation, surface, wind and GPX export. A short checklist and how PedalMap fits.',
    heading: 'Best cycling route planner: what to look for',
    body: [
      'There is no single best planner for everyone. It depends on how you ride. A short checklist helps: does it have a profile for your bike type, does it show elevation and surface, does it export a GPX for your device, and is it easy to use on the browser and on the phone.',
      'PedalMap is built for planning before you ride. You choose road, gravel, MTB, city or e-bike, see the climbs with their gradient and the surface mix, read the wind against your direction and export a GPX for Garmin or Wahoo.',
      'Other apps are strong at other things, such as large communities of shared routes or recording and social features. Many riders combine two tools instead of looking for one that does everything.',
      'What each app offers changes over time, so check their current features and plans on their own sites before you decide.',
    ],
    faqs: [
      {
        q: 'Do I need to pay to try PedalMap?',
        a: 'You can start free in your browser. Premium removes limits for people who plan often.',
      },
      {
        q: 'Which features matter most for road cyclists?',
        a: 'Elevation with gradient, surface, wind and an easy GPX export are the usual priorities.',
      },
      {
        q: 'Can I use it with a bike computer?',
        a: 'Yes. Export a GPX and import it on Garmin, Wahoo or an offline map app.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/komoot-alternative', label: 'Komoot alternative' },
      { to: '/en/strava-route-planner-alternative', label: 'Strava route planner alternative' },
      { to: '/mejor-planificador-rutas-bici', label: 'Mejor planificador de rutas (ES)' },
    ],
  },
]
