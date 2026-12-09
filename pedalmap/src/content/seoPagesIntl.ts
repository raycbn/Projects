import type { SeoPageContent } from '@/pages/SeoContentPage'

/**
 * Landing pages for the markets outside Spain, written in each market's language.
 * `lang` sets <html lang> and og:locale in the prerendered HTML, so Google serves
 * each page to the right audience.
 */
export const seoPagesIntl: SeoPageContent[] = [
  {
    path: '/fr/planificateur-itineraire-velo',
    lang: 'fr',
    kind: 'intent',
    title: 'Planificateur d’itinéraire vélo : dénivelé, vent, GPX | PedalMap',
    description:
      'Créez un itinéraire vélo route, gravel ou VTT avec dénivelé, revêtement et vent, puis exportez le GPX vers Garmin ou Wahoo. Gratuit pour commencer.',
    heading: 'Planificateur d’itinéraire vélo',
    body: [
      'PedalMap trace votre sortie selon votre vélo (route, gravel, VTT, urbain ou VAE) : il privilégie les voies adaptées au revêtement que vous cherchez, au lieu de simplement noter le parcours après coup.',
      'Pour chaque itinéraire vous voyez la distance, le dénivelé, les montées détectées avec leur pente kilomètre par kilomètre, la part de bitume et de chemins, et le vent prévu par rapport à votre sens de roulage.',
      'Mode Objectif : indiquez une distance et un dénivelé, PedalMap propose une boucle depuis chez vous. Ensuite, exportez le GPX vers Garmin, Wahoo, iGPSport ou toute autre application.',
      'Sur le parcours : points d’eau, où manger, magasins de vélo, points de vue et gares, à partir des données OpenStreetMap.',
    ],
    faqs: [
      { q: 'PedalMap fonctionne-t-il en France ?', a: 'Oui, partout en France métropolitaine, avec les montées, le revêtement et les points d’intérêt.' },
      { q: 'Est-ce gratuit ?', a: 'Vous pouvez créer et enregistrer des itinéraires gratuitement. Premium supprime les limites de création, d’export GPX et d’Objectif.' },
      { q: 'Puis-je envoyer l’itinéraire sur mon Garmin ?', a: 'Oui : exportez le GPX et importez-le dans Garmin Connect, ou ouvrez-le dans l’appli Wahoo.' },
    ],
    related: [
      { to: '/fr/itineraires-velo-annecy', label: 'Vélo autour d’Annecy' },
      { to: '/fr/itineraires-velo-alpes', label: 'Cols des Alpes' },
      { to: '/route-planner', label: 'Ouvrir le planificateur' },
    ],
  },
  {
    path: '/fr/itineraires-velo-annecy',
    lang: 'fr',
    kind: 'city',
    title: 'Itinéraires vélo autour d’Annecy : tour du lac, Semnoz, Forclaz | PedalMap',
    description:
      'Préparez le tour du lac d’Annecy, le Semnoz ou le col de la Forclaz : dénivelé, pentes, vent et GPX pour votre GPS.',
    heading: 'Itinéraires vélo autour d’Annecy',
    body: [
      'Le tour du lac d’Annecy (environ 40 km) mêle piste cyclable côté ouest et route côté est ; c’est la sortie la plus connue, à faire tôt le matin en été.',
      'Pour grimper : le Semnoz depuis Annecy, le col de la Forclaz de Montmin au-dessus de Talloires, ou le col de Bluffy et le col de la Croix-Fry vers les Aravis. PedalMap détecte chaque montée et affiche sa pente par kilomètre.',
      'Choisissez le profil route pour rester sur le bitume, ou gravel pour les chemins du massif des Bauges. Vérifiez le vent avant la boucle du lac : il change souvent dans l’après-midi.',
    ],
    faqs: [
      { q: 'Quelle est la difficulté du col de la Forclaz depuis Talloires ?', a: 'C’est une montée courte mais raide ; tracez-la dans PedalMap pour voir le pourcentage kilomètre par kilomètre.' },
      { q: 'Puis-je exporter le tour du lac en GPX ?', a: 'Oui, créez la boucle et exportez le GPX vers votre compteur.' },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur vélo' },
      { to: '/fr/itineraires-velo-alpes', label: 'Cols des Alpes' },
    ],
  },
  {
    path: '/fr/itineraires-velo-alpes',
    lang: 'fr',
    kind: 'city',
    title: 'Cols des Alpes à vélo : Alpe d’Huez, Galibier, Izoard | PedalMap',
    description:
      'Préparez vos cols des Alpes : Alpe d’Huez, Galibier, Izoard, Madeleine. Dénivelé, pentes par kilomètre, vent et GPX.',
    heading: 'Cols des Alpes à vélo',
    body: [
      'L’Alpe d’Huez et ses 21 virages, le Galibier par le Télégraphe, l’Izoard et la Casse Déserte, la Madeleine ou la Croix de Fer : PedalMap trace l’approche depuis votre hébergement et détaille chaque montée.',
      'Le profil indique la pente moyenne et maximale de chaque ascension, kilomètre par kilomètre, pour gérer l’effort. Le vent prévu est calculé selon votre sens de roulage.',
      'Avant de partir, vérifiez l’ouverture des cols (fermés une partie de l’année) et prévoyez de quoi manger : PedalMap affiche points d’eau et cafés près du parcours.',
    ],
    related: [
      { to: '/fr/itineraires-velo-annecy', label: 'Annecy' },
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur vélo' },
    ],
  },
  {
    path: '/pt/planeador-rotas-bicicleta',
    lang: 'pt',
    kind: 'intent',
    title: 'Planeador de rotas de bicicleta: desnível, vento e GPX | PedalMap',
    description:
      'Cria rotas de bicicleta de estrada, gravel ou BTT com desnível, tipo de piso e vento, e exporta o GPX para o Garmin ou Wahoo. Grátis para começar.',
    heading: 'Planeador de rotas de bicicleta',
    body: [
      'O PedalMap traça a tua saída conforme a bicicleta (estrada, gravel, BTT, urbana ou elétrica): dá prioridade às vias com o piso que procuras.',
      'Em cada rota vês a distância, o desnível, as subidas detetadas com a inclinação quilómetro a quilómetro, a percentagem de alcatrão e terra, e o vento previsto em relação ao sentido da rota.',
      'Com o Objetivo indicas distância e desnível e o PedalMap propõe uma volta a partir de casa. Depois exportas o GPX para Garmin, Wahoo, iGPSport ou qualquer app.',
      'Ao longo do percurso: fontes de água, onde comer, lojas de bicicletas, miradouros e estações, com dados do OpenStreetMap.',
    ],
    faqs: [
      { q: 'O PedalMap funciona em Portugal?', a: 'Sim, em todo o país, com subidas, tipo de piso e pontos de interesse.' },
      { q: 'É grátis?', a: 'Podes criar e guardar rotas grátis. O Premium remove os limites de criação, exportação GPX e Objetivo.' },
    ],
    related: [
      { to: '/pt/rotas-bicicleta-lisboa', label: 'Bicicleta em Lisboa e Sintra' },
      { to: '/pt/rotas-de-bike-sao-paulo', label: 'Rotas de bike em São Paulo' },
      { to: '/route-planner', label: 'Abrir o planeador' },
    ],
  },
  {
    path: '/pt/rotas-bicicleta-lisboa',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bicicleta em Lisboa, Sintra e Cascais | PedalMap',
    description:
      'Planeia rotas de bicicleta por Lisboa, a serra de Sintra e a costa de Cascais: desnível, vento atlântico e GPX.',
    heading: 'Rotas de bicicleta em Lisboa, Sintra e Cascais',
    body: [
      'A marginal entre Lisboa e Cascais é a saída plana clássica, mas o vento norte do Atlântico pode tornar o regresso duro: vê no PedalMap o vento previsto em relação ao teu sentido.',
      'Para subir, a serra de Sintra (Peninha, Pena, Malveira da Serra) e a subida ao Cabo da Roca. O PedalMap deteta cada subida e mostra a inclinação por quilómetro.',
      'Com o perfil gravel ou BTT encontras os trilhos da serra de Sintra e de Monsanto; com estrada ficas no alcatrão.',
    ],
    related: [
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas' },
    ],
  },
  {
    path: '/pt/rotas-de-bike-sao-paulo',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bike em São Paulo: ciclovias e serras | PedalMap',
    description:
      'Monte rotas de bike em São Paulo: ciclovias, Cidade Universitária, serra da Cantareira e estrada dos Romeiros, com altimetria e GPX.',
    heading: 'Rotas de bike em São Paulo',
    body: [
      'Dentro da cidade, as ciclovias da Faria Lima, da Marginal Pinheiros e da Paulista e a Cidade Universitária são o treino de todo dia. Escolha o perfil urbana para priorizar ciclovias.',
      'Para ganho de elevação, a serra da Cantareira, a estrada dos Romeiros ou a subida para Mairiporã. O PedalMap detecta cada subida e mostra a inclinação por quilômetro.',
      'Exporte o GPX para Garmin, Wahoo ou iGPSport e veja pontos de água e onde comer ao longo do percurso.',
    ],
    related: [{ to: '/pt/planeador-rotas-bicicleta', label: 'Planejador de rotas' }],
  },
  {
    path: '/ca/rutes-bicicleta-andorra',
    lang: 'ca',
    kind: 'city',
    title: 'Rutes en bici per Andorra: Envalira, la Gallina, Arcalís | PedalMap',
    description:
      'Prepara els ports d’Andorra amb bici: Envalira, coll de la Gallina, Arcalís, coll d’Ordino. Desnivell, pendents i GPX.',
    heading: 'Rutes en bici per Andorra',
    body: [
      'Andorra és un dels millors llocs d’Europa per pujar ports: el port d’Envalira (el pas per carretera més alt dels Pirineus), el coll de la Gallina, Arcalís, el coll d’Ordino o la Rabassa.',
      'PedalMap detecta cada pujada i mostra el pendent quilòmetre a quilòmetre, a més del vent previst segons el sentit de la ruta. A l’estiu, surt aviat: a la tarda hi sol haver tempestes.',
      'Exporta el GPX al teu Garmin o Wahoo i mira on hi ha fonts i on menjar al llarg del recorregut.',
    ],
    related: [{ to: '/route-planner', label: 'Obrir el planificador' }],
  },
  {
    path: '/en/cycling-route-planner',
    lang: 'en',
    kind: 'intent',
    title: 'Cycling route planner with elevation, wind and GPX | PedalMap',
    description:
      'Plan road, gravel or MTB routes with elevation, surface and wind, then export GPX to Garmin or Wahoo. Free to start.',
    heading: 'Cycling route planner',
    body: [
      'PedalMap routes your ride around your bike (road, gravel, MTB, city or e-bike): it favours the roads and tracks with the surface you want, instead of just scoring the route afterwards.',
      'Every route shows distance, elevation, detected climbs with their gradient kilometre by kilometre, the share of tarmac and gravel, and the forecast wind relative to your direction of travel.',
      'Target mode: give a distance and elevation and PedalMap suggests a loop from home. Then export the GPX to Garmin, Wahoo, iGPSport or any app.',
      'Along the way: water, food, bike shops, viewpoints and train stations from OpenStreetMap. Works across Spain, Portugal, Andorra, France and much of Latin America.',
    ],
    faqs: [
      { q: 'Is PedalMap free?', a: 'You can create and save routes for free. Premium removes the limits on creating, GPX export and Target.' },
      { q: 'Can I send routes to my Garmin?', a: 'Yes: export the GPX and import it into Garmin Connect, or open it in the Wahoo app.' },
    ],
    related: [{ to: '/route-planner', label: 'Open the planner' }],
  },
  {
    path: '/rutas-bicicleta-ciudad-de-mexico',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Ciudad de México: Ajusco, Desierto de los Leones | PedalMap',
    description:
      'Planea rutas en bici por la CDMX: Paseo de la Reforma, Ajusco, Desierto de los Leones y la México-Cuernavaca, con altimetría y GPX.',
    heading: 'Rutas en bici en Ciudad de México',
    body: [
      'En la ciudad, el Paseo Dominical de Reforma, las ciclovías y Chapultepec son el rodaje de todos los días. Usa el perfil urbana para priorizar ciclovías.',
      'Para subir, el Ajusco por la carretera Picacho-Ajusco, el Desierto de los Leones o la libre a Cuernavaca hasta Tres Marías. A más de 2.200 m de altura, PedalMap te muestra cada subida con su pendiente por kilómetro.',
      'Exporta el GPX a tu Garmin o Wahoo y revisa dónde hay agua y dónde comer en el recorrido.',
    ],
    related: [
      { to: '/rutas-bicicleta-bogota', label: 'Rutas en bici en Bogotá' },
      { to: '/route-planner', label: 'Abrir el planificador' },
    ],
  },
  {
    path: '/rutas-bicicleta-bogota',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Bogotá: Patios, La Calera, Alto de Rosas | PedalMap',
    description:
      'Planea rutas en bici en Bogotá: la ciclovía dominical, Patios, La Calera y los altos de la Sabana, con altimetría y GPX.',
    heading: 'Rutas en bici en Bogotá',
    body: [
      'La ciclovía de los domingos y festivos y la red de ciclorrutas son perfectas para rodar en la ciudad con el perfil urbana.',
      'Para escalar, la subida a Patios y La Calera, el alto de Las Palmas o los altos de la Sabana. PedalMap detecta cada subida y te da la pendiente kilómetro a kilómetro.',
      'Exporta el GPX a tu GPS y mira el viento y los puntos de agua antes de salir.',
    ],
    related: [
      { to: '/rutas-bicicleta-ciudad-de-mexico', label: 'Rutas en bici en CDMX' },
      { to: '/route-planner', label: 'Abrir el planificador' },
    ],
  },
]
