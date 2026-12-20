import type { SeoPageContent } from '@/pages/SeoContentPage'

/**
 * Páginas para ciclistas de fuera de España (inglés, francés, portugués) que viajan
 * a rodar a España, Portugal, Andorra o el sur de Francia.
 *
 * Reglas de contenido: sin distancias, precios ni horarios que no se puedan respaldar;
 * lo que cambia (cortes de carretera, obras, temporada de caza, permisos) se dice como
 * «compruébalo antes de salir». Las traducciones del mismo tema se agrupan en
 * `hreflang.ts`; una guía de otro destino NO es una traducción.
 */
export const seoPagesGlobal: SeoPageContent[] = [
  // ───────────────────────────── English ─────────────────────────────
  {
    path: '/en/cycling-routes-spain',
    lang: 'en',
    kind: 'city',
    title: 'Cycling routes in Spain: where to ride and how to plan it | PedalMap',
    description:
      'Planning a cycling trip to Spain? Mallorca, Girona, the Pyrenees, Tenerife, Madrid’s sierra and more. Plan climbs, wind and surface, then export the GPX.',
    heading: 'Cycling routes in Spain',
    body: [
      'Spain has some of the best riding in Europe because so many different landscapes sit close together: sea-level coast roads, long mountain passes, high plateaus, volcanic islands and a huge network of dirt tracks. Most regions can be ridden for much of the year, which is why many teams and clubs come to train here in winter and spring.',
      'The classic destinations are Mallorca and its Tramuntana mountains, Girona and the Costa Brava, the Catalan and Aragonese Pyrenees, Madrid’s sierra, Andalusia’s Sierra Nevada and Tenerife’s Teide. Each one rewards a bit of planning: climbs can be long, the wind can change a ride completely, and the weather in the mountains is not the weather on the coast.',
      'PedalMap plans a ride around your bike (road, gravel, MTB, city or e-bike). For every route you see the distance, the elevation, each detected climb with its gradient kilometre by kilometre, the share of tarmac and unpaved road, and the forecast wind relative to your direction of travel. You can also see water, food, bike shops and train stations along the way, taken from OpenStreetMap.',
      'A practical way to plan a trip: pick a base, draw two or three loops of different length from your accommodation, and compare the elevation before you commit. Download the GPX to a Garmin, Wahoo or phone so you do not depend on mobile coverage in the mountains.',
      'Heat, closures and traffic change by season. Before a long day, check the current road status for the pass you want to ride and avoid the hottest hours in summer.',
    ],
    faqs: [
      {
        q: 'What is the best time of year to cycle in Spain?',
        a: 'Spring and autumn are comfortable almost everywhere. Winter is popular on the coasts and islands. Summer is hot inland, so plan early starts or higher mountains.',
      },
      {
        q: 'Can I plan routes outside Spain with PedalMap?',
        a: 'Yes. PedalMap also works across Portugal, Andorra, France and much of Latin America.',
      },
      {
        q: 'Do I need mobile coverage while riding?',
        a: 'No. Export the GPX before you leave and load it on your GPS or phone.',
      },
    ],
    related: [
      { to: '/en/cycling-routes-mallorca', label: 'Mallorca' },
      { to: '/en/cycling-routes-girona', label: 'Girona and the Costa Brava' },
      { to: '/en/cycling-routes-tenerife-teide', label: 'Tenerife and Teide' },
      { to: '/en/cycling-routes-madrid', label: 'Madrid and the sierra' },
      { to: '/en/cycling-routes-barcelona', label: 'Barcelona' },
      { to: '/en/cycling-routes-andorra-pyrenees', label: 'Andorra and the Pyrenees' },
      { to: '/en/gravel-routes-spain', label: 'Gravel in Spain' },
    ],
  },
  {
    path: '/en/cycling-routes-mallorca',
    lang: 'en',
    kind: 'city',
    title: 'Cycling in Mallorca: Sa Calobra, Tramuntana, Formentor | PedalMap',
    description:
      'Plan cycling routes in Mallorca: Sa Calobra, the Serra de Tramuntana, Cap de Formentor and flat loops. Gradients, wind and GPX for your Garmin.',
    heading: 'Cycling routes in Mallorca',
    body: [
      'Mallorca is one of the most popular cycling islands in Europe. The Serra de Tramuntana, along the north-west coast, has the long climbs and the views; the centre and the east of the island are flatter and suit recovery rides and groups of mixed level.',
      'The best-known rides are the descent and climb of Sa Calobra, the road over the Puig Major side of the range, the coast road to Sóller and the ride out to the Cap de Formentor lighthouse. Palma is a practical base for many loops, and the north of the island works well if you want to start straight from the mountains.',
      'Use PedalMap to see every climb before you ride it: the gradient kilometre by kilometre tells you more than the average figure. Check the wind relative to your direction too, because on the coast it often decides which way round a loop is easier.',
      'Spring and autumn are the most comfortable seasons; summer is hot and busy. Popular roads can carry a lot of traffic at weekends, so consider an early start. Export the GPX to your Garmin or Wahoo and carry water: not every climb has a fountain.',
    ],
    faqs: [
      {
        q: 'Where do I start for Sa Calobra?',
        a: 'Many riders combine it with the mountain road above it. Draw the loop in PedalMap, check the total elevation and decide whether to ride it both ways or add a shorter variant.',
      },
      {
        q: 'Are there flat routes in Mallorca?',
        a: 'Yes. The centre and east of the island have gentler terrain, and PedalMap shows the elevation profile so you can pick the flattest option.',
      },
      {
        q: 'Can I plan gravel routes there?',
        a: 'Yes. Choose the gravel profile and PedalMap favours tracks while showing you the share of unpaved surface.',
      },
    ],
    related: [
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/rutas-bicicleta-palma', label: 'Rutas en bici Palma (ES)' },
    ],
  },
  {
    path: '/en/cycling-routes-girona',
    lang: 'en',
    kind: 'city',
    title: 'Cycling around Girona: Rocacorba, Costa Brava, greenways | PedalMap',
    description:
      'Plan rides around Girona: the Rocacorba climb, Costa Brava coast roads and quiet back roads. See gradients and wind, then export the GPX.',
    heading: 'Cycling routes around Girona',
    body: [
      'Girona has become a base for road cyclists from all over the world. In a short ride from the city you can reach quiet country roads, a mixture of rolling terrain and proper climbs such as Rocacorba, and the coast of the Costa Brava.',
      'The terrain suits many levels: flat or gently rolling loops on the plain, steeper efforts in the hills to the north and west, and coastal roads with a lot of bends towards Sant Feliu de Guíxols and Tossa de Mar. If you prefer to avoid traffic, there are also greenway routes that follow old railway lines and work well on a gravel bike.',
      'In PedalMap you can choose road or gravel, draw a route from your hotel and compare two or three loops by elevation before you leave. Each climb shows its gradient kilometre by kilometre, so you know where the steep ramps are.',
      'The wind (the tramontana) can be strong in some seasons, so check the forecast relative to your route. Cafés and water points are common in towns but less so in the hills: carry what you need and download the GPX before you go.',
    ],
    faqs: [
      {
        q: 'Is Girona good for beginners?',
        a: 'Yes, there are flat and rolling routes around the city. Use the elevation profile in PedalMap to choose a loop that matches your level.',
      },
      {
        q: 'Can I ride gravel around Girona?',
        a: 'Yes. Greenways and tracks are common. Select the gravel profile and check the surface breakdown before you ride.',
      },
    ],
    related: [
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
      { to: '/en/cycling-routes-barcelona', label: 'Cycling in Barcelona' },
      { to: '/en/gravel-routes-spain', label: 'Gravel in Spain' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
    ],
  },
  {
    path: '/en/cycling-routes-tenerife-teide',
    lang: 'en',
    kind: 'city',
    title: 'Cycling in Tenerife: climbing Teide and planning the ride | PedalMap',
    description:
      'Plan a ride up Teide and other Tenerife climbs: gradients per kilometre, wind, altitude and GPX. Tips for long climbs from sea level.',
    heading: 'Cycling in Tenerife and the Teide climb',
    body: [
      'Tenerife is a winter training destination because you can ride a long climb from near sea level up to the volcanic landscape around Mount Teide. Few places in Europe give you such a long, continuous ascent on a single island.',
      'Before you go, draw the climb in PedalMap and look at the profile: the gradient kilometre by kilometre shows where it steepens and where you can recover. A long climb is paced very differently from a short one, and the elevation figure alone does not tell you that.',
      'Conditions change quickly with altitude. It can be warm at the coast and cold and windy near the top, even in summer. Bring a windproof layer for the descent, carry enough food and water, and check the weather and the road status before you set off, because roads in the national park can close.',
      'The island also has smaller climbs and quieter coastal loops for rest days. Export the GPX to your Garmin or Wahoo so you can follow the route without mobile coverage.',
    ],
    faqs: [
      {
        q: 'How should I pace a very long climb?',
        a: 'Look at the gradient per kilometre in PedalMap and aim for a steady effort, saving energy for the steeper sections.',
      },
      {
        q: 'Do I need a windproof layer?',
        a: 'Usually yes. Temperature and wind change a lot with altitude, so carry one for the descent.',
      },
    ],
    related: [
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
    ],
  },
  {
    path: '/en/cycling-routes-madrid',
    lang: 'en',
    kind: 'city',
    title: 'Cycling routes in Madrid: Madrid Río, Casa de Campo, the sierra | PedalMap',
    description:
      'Cycling routes in Madrid: Madrid Río, Casa de Campo, the Green Ring and climbs in the sierra. See elevation, wind and surface, then export GPX.',
    heading: 'Cycling routes in Madrid, from the river to the sierra',
    body: [
      'Madrid offers very different rides within a short distance. Inside the city, Madrid Río follows the Manzanares on a mostly flat path and connects with the Casa de Campo park. The Anillo Verde Ciclista, a cycling ring around the city, is a good way to link several parks (check the current state of the route before you ride it).',
      'For more elevation, head to the mountains to the north and west: the Sierra de Guadarrama has road climbs such as the Puerto de Navacerrada and quieter gravel tracks. Plan the approach from the city and look at the full profile before you decide.',
      'With PedalMap you choose your bike (road, gravel, MTB or city), draw the route and see the distance, elevation, surface and the wind relative to your direction. Use the Target mode if you want a loop of a given length from your front door.',
      'Export the GPX to a Garmin or Wahoo, or follow the route on your phone. In summer start early; inland Madrid gets very hot in the afternoon.',
    ],
    faqs: [
      {
        q: 'Where can I ride without traffic in Madrid?',
        a: 'Madrid Río and the Casa de Campo are the usual starting points. For longer rides, plan routes in the sierra and check road conditions beforehand.',
      },
      {
        q: 'Is there gravel near Madrid?',
        a: 'Yes, particularly in the Sierra de Guadarrama. Choose the gravel profile and PedalMap shows the surface breakdown.',
      },
    ],
    related: [
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid (ES)' },
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
      { to: '/en/gravel-routes-spain', label: 'Gravel in Spain' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
    ],
  },
  {
    path: '/en/cycling-routes-barcelona',
    lang: 'en',
    kind: 'city',
    title: 'Cycling routes in Barcelona: Collserola, Montjuïc, the coast | PedalMap',
    description:
      'Plan rides from Barcelona: Collserola and Tibidabo, Montjuïc, the Maresme coast and the Garraf hills. Elevation, wind and GPX.',
    heading: 'Cycling routes in Barcelona',
    body: [
      'Barcelona is flat only until you leave the Eixample. Collserola, the natural park behind the city, gives you road and gravel climbs within a short ride, and Montjuïc is a popular short effort. Along the coast, the Maresme to the north and the Garraf to the south offer longer rides by the sea.',
      'In PedalMap you can draw a route from your door, choose road, gravel or MTB, and see the elevation and the surface before you leave. Each climb shows its gradient kilometre by kilometre, which helps you decide whether a hill is a warm-up or the main effort.',
      'Wind and traffic matter more on the coast than the map suggests. Check the forecast relative to your direction and avoid the busiest roads at peak times. Respect the rules of the natural park and other users on shared paths.',
      'Download the GPX to your Garmin or Wahoo, or follow the route on your phone. If you are travelling, Girona is within reach for longer trips.',
    ],
    faqs: [
      {
        q: 'Where do cyclists ride in Barcelona?',
        a: 'Collserola for climbs, the coast for long flat rides and Montjuïc for short efforts. Draw a loop in PedalMap to see the elevation.',
      },
      {
        q: 'Can I ride MTB or gravel in Collserola?',
        a: 'Yes, many tracks exist, but follow the park’s rules and check which routes are open to bikes.',
      },
    ],
    related: [
      { to: '/rutas-bicicleta-barcelona', label: 'Rutas bici Barcelona (ES)' },
      { to: '/en/cycling-routes-girona', label: 'Cycling around Girona' },
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
    ],
  },
  {
    path: '/en/gravel-routes-spain',
    lang: 'en',
    kind: 'intent',
    title: 'Gravel routes in Spain: tracks, greenways and how to plan them | PedalMap',
    description:
      'How to plan gravel rides in Spain: pistas, vías verdes and mountain tracks. Check the surface, elevation, heat and hunting season before you go.',
    heading: 'Gravel routes in Spain',
    body: [
      'Spain has a huge network of unpaved roads: forest tracks (pistas), old railway lines turned into greenways (vías verdes), livestock routes and mountain tracks. That makes it an excellent country for gravel, from gentle rides for beginners to long, remote days.',
      'The surface changes more than it looks on a map. With PedalMap you choose the gravel profile and see the share of tarmac and unpaved road for each route, plus the elevation and each climb. Compare two or three options before you decide.',
      'A few things are specific to Spain. In summer the heat is serious inland, so start early and carry extra water. Tracks in natural parks can have rules or temporary closures, and in autumn and winter hunting season can affect some areas, so check local information before you ride. In remote areas there is often no mobile coverage, so export the GPX and carry spare parts.',
      'Pick your tyres for the surface: wider tyres at a lower pressure give more grip and comfort on loose tracks. Start with compact tracks and moderate elevation if it is your first ride in a new area.',
    ],
    faqs: [
      {
        q: 'What are vías verdes?',
        a: 'Greenways built on old railway lines. They are usually gentle, which makes them a good first gravel ride.',
      },
      {
        q: 'How do I avoid busy roads?',
        a: 'Choose the gravel profile in PedalMap and check the surface breakdown and the map before exporting the route.',
      },
    ],
    related: [
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
      { to: '/en/cycling-routes-girona', label: 'Girona' },
      { to: '/en/cycling-routes-madrid', label: 'Madrid and the sierra' },
      { to: '/planificador-rutas-gravel', label: 'Planificador gravel (ES)' },
    ],
  },
  {
    path: '/en/export-gpx-garmin',
    lang: 'en',
    kind: 'intent',
    title: 'Export a GPX route to your Garmin or Wahoo | PedalMap',
    description:
      'How to take a planned route from PedalMap to your Garmin Edge or Wahoo: export the GPX, import it in Garmin Connect or the Wahoo app, and sync.',
    heading: 'Export a GPX route to Garmin or Wahoo',
    body: [
      'You plan the route in PedalMap, export it as a GPX file and load it on your bike computer. The steps are similar for most devices, though menus can change between app versions, so check Garmin’s or Wahoo’s own help if something looks different.',
      'Garmin: export the GPX from PedalMap, then in Garmin Connect import it as a course (the import option is in the Courses section on the web version). Send it to your device and sync. Another option is to connect your Edge by USB and copy the GPX into the device’s NewFiles folder.',
      'Wahoo: import the GPX file in the Wahoo app (or through a connected route service) and sync it to your ELEMNT. You can then follow it with navigation prompts on the device.',
      'Before you ride, open the route on the device and check the distance and elevation match what you planned. If a track is very long, simplify it before exporting. Always carry the GPX when you ride in areas without mobile coverage.',
    ],
    faqs: [
      {
        q: 'Which file format do I need?',
        a: 'GPX. It works with Garmin, Wahoo, iGPSport, OsmAnd, Organic Maps and most other apps.',
      },
      {
        q: 'Is exporting GPX free?',
        a: 'You can create and save routes for free. Premium removes the limits on creating routes, GPX export and Target mode.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/komoot-alternative', label: 'Komoot alternative' },
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain' },
    ],
  },
  {
    path: '/en/komoot-alternative',
    lang: 'en',
    kind: 'compare',
    title: 'A Komoot alternative for planning cycling routes | PedalMap',
    description:
      'PedalMap versus Komoot: a planner focused on elevation, surface and wind for cyclists in Spain, Portugal and beyond. What each one is good at.',
    heading: 'A Komoot alternative for cyclists',
    body: [
      'Komoot is well known for its community, saved highlights and navigation. PedalMap is a different kind of tool: a route planner focused on what matters before you leave, namely elevation, surface and wind, with the route built around your bike.',
      'With PedalMap you choose road, gravel, MTB, city or e-bike and the router favours the roads that suit that bike. Each route shows distance, elevation, detected climbs with their gradient per kilometre, the share of tarmac and unpaved surface, and the forecast wind relative to your direction.',
      'It also works for loops: tell Target mode a distance and an elevation and it suggests a circuit from your door. Then export the GPX to Garmin, Wahoo or your phone.',
      'They are not mutually exclusive: many people plan in one tool and navigate or record in another. Features and prices change, so compare the current offers on each site before you decide.',
    ],
    faqs: [
      {
        q: 'Is PedalMap free?',
        a: 'You can create and save routes for free. Premium removes the limits.',
      },
      {
        q: 'Where does PedalMap work?',
        a: 'Across Spain, Portugal, Andorra, France and much of Latin America.',
      },
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/export-gpx-garmin', label: 'Export GPX to Garmin' },
      { to: '/alternativa-komoot', label: 'Alternativa a Komoot (ES)' },
    ],
  },

  // ───────────────────────────── Français ─────────────────────────────
  {
    path: '/fr/itineraires-velo-espagne',
    lang: 'fr',
    kind: 'city',
    title: 'Itinéraires vélo en Espagne : où rouler et comment préparer la sortie | PedalMap',
    description:
      'Un séjour vélo en Espagne ? Majorque, Gérone, Pyrénées, Ténérife, sierra de Madrid. Préparez dénivelé, vent et revêtement puis exportez le GPX.',
    heading: 'Itinéraires vélo en Espagne',
    body: [
      'L’Espagne offre des paysages très variés à courte distance : routes côtières, longs cols, hauts plateaux, îles volcaniques et un immense réseau de chemins. On peut rouler presque toute l’année, ce qui explique les stages de printemps et d’hiver.',
      'Les grandes destinations : Majorque et la serra de Tramuntana, Gérone et la Costa Brava, les Pyrénées catalanes et aragonaises, la sierra de Madrid, la Sierra Nevada et le Teide à Ténérife. Chaque sortie gagne à être préparée : les cols peuvent être longs, le vent peut tout changer et la météo en montagne n’est pas celle de la côte.',
      'PedalMap prépare votre sortie selon votre vélo (route, gravel, VTT, urbain ou VAE). Pour chaque itinéraire, vous voyez la distance, le dénivelé, chaque montée avec sa pente kilomètre par kilomètre, la part de bitume et de chemins, et le vent prévu par rapport à votre sens de roulage. Vous repérez aussi points d’eau, commerces et gares grâce à OpenStreetMap.',
      'Pour un séjour : choisissez une base, tracez deux ou trois boucles de longueurs différentes depuis votre hébergement et comparez le dénivelé avant de partir. Exportez le GPX vers votre Garmin, Wahoo ou téléphone pour ne pas dépendre du réseau en montagne.',
      'Chaleur, fermetures de routes et trafic varient selon la saison : vérifiez l’état de la route avant une longue sortie et évitez les heures les plus chaudes en été.',
    ],
    faqs: [
      {
        q: 'Quelle est la meilleure saison pour rouler en Espagne ?',
        a: 'Le printemps et l’automne sont agréables presque partout. L’hiver est très apprécié sur les côtes et les îles. En été, il fait très chaud à l’intérieur : partez tôt ou visez la montagne.',
      },
      {
        q: 'PedalMap fonctionne-t-il hors d’Espagne ?',
        a: 'Oui : au Portugal, en Andorre, en France et dans une grande partie de l’Amérique latine.',
      },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur vélo' },
      { to: '/fr/cols-pyrenees-velo', label: 'Cols des Pyrénées' },
      { to: '/fr/exporter-gpx-garmin', label: 'Exporter le GPX vers Garmin' },
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain (EN)' },
    ],
  },
  {
    path: '/fr/exporter-gpx-garmin',
    lang: 'fr',
    kind: 'intent',
    title: 'Exporter un itinéraire GPX vers Garmin ou Wahoo | PedalMap',
    description:
      'Comment envoyer un itinéraire PedalMap sur votre Garmin Edge ou Wahoo : exporter le GPX, l’importer dans Garmin Connect ou l’appli Wahoo, puis synchroniser.',
    heading: 'Exporter un itinéraire GPX vers Garmin ou Wahoo',
    body: [
      'Vous préparez l’itinéraire dans PedalMap, vous l’exportez en GPX et vous le chargez sur votre compteur. Les étapes sont proches selon les appareils, mais les menus changent d’une version à l’autre : consultez l’aide de Garmin ou de Wahoo si quelque chose diffère.',
      'Garmin : exportez le GPX depuis PedalMap, puis importez-le comme parcours dans Garmin Connect (option d’import dans la section Parcours de la version web). Envoyez-le sur l’appareil et synchronisez. Vous pouvez aussi brancher votre Edge en USB et copier le GPX dans le dossier NewFiles de l’appareil.',
      'Wahoo : importez le GPX dans l’appli Wahoo (ou via un service d’itinéraires connecté) et synchronisez avec votre ELEMNT pour suivre le parcours avec les instructions de navigation.',
      'Avant de partir, ouvrez le parcours sur l’appareil et vérifiez que la distance et le dénivelé correspondent. Si la trace est très longue, simplifiez-la avant l’export. Emportez toujours le GPX dans les zones sans réseau.',
    ],
    faqs: [
      { q: 'Quel format de fichier faut-il ?', a: 'GPX. Il fonctionne avec Garmin, Wahoo, iGPSport, OsmAnd, Organic Maps et la plupart des applications.' },
      { q: 'L’export GPX est-il gratuit ?', a: 'Vous pouvez créer et enregistrer des itinéraires gratuitement. Premium supprime les limites de création, d’export GPX et d’Objectif.' },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur vélo' },
      { to: '/fr/itineraires-velo-espagne', label: 'Vélo en Espagne' },
    ],
  },

  // ───────────────────────────── Português ─────────────────────────────
  {
    path: '/pt/exportar-gpx-garmin',
    lang: 'pt',
    kind: 'intent',
    title: 'Exportar um percurso GPX para o Garmin ou Wahoo | PedalMap',
    description:
      'Como levar um percurso do PedalMap para o teu Garmin Edge ou Wahoo: exportar o GPX, importá-lo no Garmin Connect ou na app Wahoo e sincronizar.',
    heading: 'Exportar um percurso GPX para Garmin ou Wahoo',
    body: [
      'Planeias o percurso no PedalMap, exportas o ficheiro GPX e carregas no teu ciclocomputador. Os passos são parecidos na maioria dos dispositivos, mas os menus mudam entre versões: consulta a ajuda da Garmin ou da Wahoo se algo for diferente.',
      'Garmin: exporta o GPX do PedalMap e importa-o como percurso no Garmin Connect (a opção de importar está na secção Percursos da versão web). Envia-o para o dispositivo e sincroniza. Também podes ligar o Edge por USB e copiar o GPX para a pasta NewFiles do aparelho.',
      'Wahoo: importa o GPX na app Wahoo (ou através de um serviço de percursos ligado) e sincroniza com o teu ELEMNT para seguires o percurso com indicações de navegação.',
      'Antes de pedalar, abre o percurso no dispositivo e confirma que a distância e o desnível coincidem. Se o traçado for muito longo, simplifica-o antes de exportar. Leva sempre o GPX em zonas sem cobertura móvel.',
    ],
    faqs: [
      { q: 'Que formato de ficheiro preciso?', a: 'GPX. Funciona com Garmin, Wahoo, iGPSport, OsmAnd, Organic Maps e a maioria das apps.' },
      { q: 'Exportar GPX é grátis?', a: 'Podes criar e guardar percursos de graça. O Premium remove os limites de criação, exportação GPX e Objetivo.' },
    ],
    related: [
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas' },
      { to: '/en/cycling-routes-portugal', label: 'Cycling in Portugal (EN)' },
    ],
  },
]
