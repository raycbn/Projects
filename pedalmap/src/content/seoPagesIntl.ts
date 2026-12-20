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
  {
    path: '/fr/mont-ventoux-velo',
    lang: 'fr',
    kind: 'city',
    title: 'Mont Ventoux à vélo : Bédoin, Malaucène, Sault | PedalMap',
    description:
      'Préparez l’ascension du Mont Ventoux par Bédoin, Malaucène ou Sault : pentes kilomètre par kilomètre, vent au sommet et GPX.',
    heading: 'Mont Ventoux à vélo',
    body: [
      'Le Géant de Provence se gravit par trois versants : Bédoin (le plus célèbre, avec la forêt puis le désert de cailloux), Malaucène (aussi exigeant) et Sault (le plus régulier).',
      'PedalMap trace l’approche depuis votre hébergement, détecte la montée et affiche la pente moyenne et maximale de chaque kilomètre.',
      'Le mistral peut souffler très fort au sommet : regardez le vent prévu selon votre sens de roulage et la meilleure fenêtre de départ avant de partir.',
    ],
    related: [
      { to: '/fr/itineraires-velo-alpes', label: 'Cols des Alpes' },
      { to: '/fr/cols-pyrenees-velo', label: 'Cols des Pyrénées' },
    ],
  },
  {
    path: '/fr/cols-pyrenees-velo',
    lang: 'fr',
    kind: 'city',
    title: 'Cols des Pyrénées à vélo : Tourmalet, Aubisque, Peyresourde | PedalMap',
    description:
      'Préparez le Tourmalet, l’Aubisque, le Soulor ou Peyresourde : dénivelé, pentes par kilomètre, vent et GPX.',
    heading: 'Cols des Pyrénées à vélo',
    body: [
      'Le Tourmalet par Luz-Saint-Sauveur ou Sainte-Marie-de-Campan, l’Aubisque et le Soulor, Peyresourde, Aspin : les grands cols pyrénéens s’enchaînent facilement en boucle.',
      'PedalMap détaille chaque ascension kilomètre par kilomètre et calcule le vent prévu selon votre sens de roulage.',
      'Côté espagnol et andorran, PedalMap couvre aussi le Portalet, Envalira ou le coll de la Gallina.',
    ],
    related: [
      { to: '/ca/rutes-bicicleta-andorra', label: 'Andorre' },
      { to: '/fr/mont-ventoux-velo', label: 'Mont Ventoux' },
    ],
  },
  {
    path: '/pt/rotas-bicicleta-porto-douro',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bicicleta no Porto e no Douro | PedalMap',
    description:
      'Planeia rotas de bicicleta pelo Porto, a marginal até Matosinhos e o vale do Douro: desnível, vento e GPX.',
    heading: 'Rotas de bicicleta no Porto e no Douro',
    body: [
      'A marginal do Porto até à Foz e Matosinhos é a saída plana clássica; o vento do Atlântico decide se o regresso é fácil ou duro.',
      'Para mais desnível, o vale do Douro oferece estradas entre vinhas com subidas longas e regulares. O PedalMap deteta cada subida e mostra a inclinação por quilómetro.',
      'Exporta o GPX para o teu GPS e vê onde há água e onde comer ao longo do percurso.',
    ],
    related: [
      { to: '/pt/rotas-bicicleta-lisboa', label: 'Lisboa e Sintra' },
      { to: '/pt/rotas-bicicleta-algarve', label: 'Algarve' },
    ],
  },
  {
    path: '/pt/rotas-bicicleta-algarve',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bicicleta no Algarve: costa e serra de Monchique | PedalMap',
    description:
      'Planeia rotas de bicicleta no Algarve: a costa, a ecovia e a subida à Fóia na serra de Monchique, com desnível e GPX.',
    heading: 'Rotas de bicicleta no Algarve',
    body: [
      'O Algarve é um destino de inverno para ciclistas: estradas junto à costa, a Ecovia do Litoral e o interior serrano.',
      'A subida à Fóia, o ponto mais alto da serra de Monchique, é o grande desafio da região. O PedalMap mostra a inclinação quilómetro a quilómetro.',
      'Com o perfil gravel encontras caminhos de terra no barrocal; com estrada ficas no alcatrão.',
    ],
    related: [{ to: '/pt/rotas-bicicleta-porto-douro', label: 'Porto e Douro' }],
  },
  {
    path: '/pt/rotas-de-bike-rio-de-janeiro',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bike no Rio de Janeiro: orla, Vista Chinesa | PedalMap',
    description:
      'Monte rotas de bike no Rio: ciclovias da orla, Lagoa, Vista Chinesa e Floresta da Tijuca, com altimetria e GPX.',
    heading: 'Rotas de bike no Rio de Janeiro',
    body: [
      'A ciclovia da orla (Leme, Copacabana, Ipanema, Leblon) e a volta da Lagoa Rodrigo de Freitas são o pedal plano do dia a dia.',
      'Para subir, a Vista Chinesa e as estradas da Floresta da Tijuca. O PedalMap detecta cada subida e mostra a inclinação por quilômetro.',
      'Exporte o GPX e veja pontos de água e onde comer no percurso.',
    ],
    related: [{ to: '/pt/rotas-de-bike-sao-paulo', label: 'São Paulo' }],
  },
  {
    path: '/rutas-bicicleta-buenos-aires',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Buenos Aires: bicisendas y Costanera | PedalMap',
    description:
      'Planificá rutas en bici en Buenos Aires: bicisendas, Costanera, Palermo y salidas a zona norte, con altimetría y GPX.',
    heading: 'Rutas en bici en Buenos Aires',
    body: [
      'La red de bicisendas de la ciudad, los bosques de Palermo y la Costanera son ideales para rodar con el perfil urbana.',
      'Para salir de ruta, la zona norte y el camino hacia el Delta suman kilómetros llanos; el viento manda, así que revisá el viento previsto según tu sentido.',
      'Exportá el GPX a tu Garmin o Wahoo y mirá dónde hay agua y dónde comer en el recorrido.',
    ],
    related: [
      { to: '/rutas-bicicleta-mendoza', label: 'Mendoza' },
      { to: '/rutas-bicicleta-santiago-de-chile', label: 'Santiago de Chile' },
    ],
  },
  {
    path: '/rutas-bicicleta-mendoza',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Mendoza: Villavicencio, Potrerillos | PedalMap',
    description:
      'Planificá rutas en bici en Mendoza: los caracoles de Villavicencio, Potrerillos y los caminos del vino, con altimetría y GPX.',
    heading: 'Rutas en bici en Mendoza',
    body: [
      'Mendoza combina caminos entre viñedos con grandes subidas hacia la cordillera: los caracoles de Villavicencio y la ruta a Potrerillos son clásicos.',
      'PedalMap detecta cada subida y te muestra la pendiente kilómetro a kilómetro. En altura el clima cambia rápido: revisá el viento antes de salir.',
    ],
    related: [{ to: '/rutas-bicicleta-buenos-aires', label: 'Buenos Aires' }],
  },
  {
    path: '/rutas-bicicleta-santiago-de-chile',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Santiago de Chile: Farellones, San Cristóbal | PedalMap',
    description:
      'Planifica rutas en bici en Santiago: cerro San Cristóbal, la subida a Farellones y el Cajón del Maipo, con altimetría y GPX.',
    heading: 'Rutas en bici en Santiago de Chile',
    body: [
      'El cerro San Cristóbal es el entrenamiento de subida de la ciudad. Para algo más largo, Farellones por sus curvas o el Cajón del Maipo.',
      'PedalMap detecta cada subida y muestra la pendiente por kilómetro, y calcula el viento según el sentido de tu ruta.',
    ],
    related: [{ to: '/rutas-bicicleta-buenos-aires', label: 'Buenos Aires' }],
  },
  {
    path: '/rutas-bicicleta-medellin',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Medellín: Las Palmas, Santa Elena | PedalMap',
    description:
      'Planea rutas en bici en Medellín: el alto de Las Palmas, Santa Elena y el oriente antioqueño, con altimetría y GPX.',
    heading: 'Rutas en bici en Medellín',
    body: [
      'Medellín es tierra de escaladores: el alto de Las Palmas, la subida a Santa Elena y las vías del oriente antioqueño.',
      'PedalMap detecta cada subida y te da la pendiente kilómetro a kilómetro. Exporta el GPX y revisa los puntos de agua del recorrido.',
    ],
    related: [{ to: '/rutas-bicicleta-bogota', label: 'Bogotá' }],
  },
  {
    path: '/rutas-bicicleta-lima',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Lima: Costa Verde y Pachacámac | PedalMap',
    description:
      'Planea rutas en bici en Lima: la Costa Verde, el malecón de Miraflores y las salidas al sur, con altimetría y GPX.',
    heading: 'Rutas en bici en Lima',
    body: [
      'El malecón de Miraflores y la Costa Verde son la salida más conocida de Lima; hacia el sur, Pachacámac y la Panamericana suman kilómetros.',
      'PedalMap te muestra el desnivel, el viento según tu sentido y los puntos de agua y comida cerca del recorrido.',
    ],
    related: [{ to: '/rutas-bicicleta-medellin', label: 'Medellín' }],
  },
  {
    path: '/rutas-bicicleta-montevideo',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Montevideo: la Rambla y la costa | PedalMap',
    description:
      'Planificá rutas en bici en Montevideo: la Rambla, la costa este y las salidas por Canelones, con altimetría y GPX.',
    heading: 'Rutas en bici en Montevideo',
    body: [
      'La Rambla de Montevideo recorre la costa durante kilómetros: perfecta para rodar con el perfil urbana o de ruta.',
      'Hacia el este y por Canelones hay rutas tranquilas para sumar kilómetros. Con el viento del Río de la Plata, revisá el viento previsto según tu sentido.',
    ],
    related: [{ to: '/rutas-bicicleta-buenos-aires', label: 'Buenos Aires' }],
  },
  {
    path: '/rutas-bicicleta-guadalajara-mexico',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Guadalajara: Vía RecreActiva, Chapala | PedalMap',
    description:
      'Planea rutas en bici en Guadalajara: la Vía RecreActiva, el bosque de la Primavera y la salida a Chapala, con altimetría y GPX.',
    heading: 'Rutas en bici en Guadalajara',
    body: [
      'La Vía RecreActiva de los domingos y las ciclovías son el rodaje urbano de Guadalajara.',
      'Para salir de ruta, el bosque de la Primavera o la carretera a Chapala. PedalMap detecta cada subida y muestra la pendiente por kilómetro.',
    ],
    related: [{ to: '/rutas-bicicleta-ciudad-de-mexico', label: 'Ciudad de México' }],
  },
  {
    path: '/en/cycling-routes-portugal',
    lang: 'en',
    kind: 'city',
    title: 'Cycling routes in Portugal: Lisbon, Sintra, Algarve, Douro | PedalMap',
    description:
      'Plan cycling routes in Portugal: Lisbon and Sintra, the Algarve and Monchique, Porto and the Douro valley. Elevation, wind and GPX.',
    heading: 'Cycling routes in Portugal',
    body: [
      'Portugal is a year-round cycling destination: the coast road from Lisbon to Cascais and the Sintra hills, winter riding in the Algarve with the climb to Fóia, and long valley roads in the Douro.',
      'PedalMap plans the route for your bike, shows every climb with its gradient per kilometre, and the forecast wind relative to your direction — the Atlantic wind decides a lot of rides here.',
    ],
    related: [
      { to: '/en/cycling-route-planner', label: 'Cycling route planner' },
      { to: '/en/cycling-routes-andorra-pyrenees', label: 'Andorra and the Pyrenees' },
    ],
  },
  {
    path: '/en/cycling-routes-andorra-pyrenees',
    lang: 'en',
    kind: 'city',
    title: 'Cycling in Andorra and the Pyrenees: Envalira, Tourmalet | PedalMap',
    description:
      'Plan climbs in Andorra and the Pyrenees: Port d’Envalira, Coll de la Gallina, Tourmalet and Aubisque. Gradients, wind and GPX.',
    heading: 'Cycling in Andorra and the Pyrenees',
    body: [
      'Andorra is a base for many pro riders: Port d’Envalira, Coll de la Gallina, Arcalís and Coll d’Ordino are all within a short ride. Across the border, the Tourmalet, Aubisque and Peyresourde.',
      'PedalMap shows each climb kilometre by kilometre, plus wind and water stops along the route. Export the GPX to Garmin or Wahoo.',
    ],
    related: [{ to: '/en/cycling-routes-portugal', label: 'Cycling in Portugal' }],
  },
  {
    path: '/rutas-bicicleta-quito',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Quito: ciclopaseo, Cumbayá y los valles | PedalMap',
    description:
      'Planea rutas en bici en Quito: el ciclopaseo dominical, los valles de Cumbayá y Tumbaco y salidas con altimetría y viento. Exporta el GPX a tu GPS.',
    heading: 'Rutas en bici en Quito',
    body: [
      'Quito está a gran altitud y rodar aquí se nota desde el primer kilómetro. El ciclopaseo de los domingos es una forma tranquila de recorrer la ciudad sin tráfico (comprueba antes de salir qué tramos están abiertos ese día).',
      'Para salir de la ciudad, los valles de Cumbayá y Tumbaco al este ofrecen carreteras con desnivel y un clima más suave. Planifica la ida y la vuelta mirando el perfil completo, porque las bajadas largas implican subidas largas de regreso.',
      'En PedalMap eliges tu tipo de bici, dibujas la ruta y ves la distancia, el desnivel, la superficie y el viento respecto a tu dirección. El modo Objetivo te propone un circuito de una distancia dada desde tu puerta.',
      'Exporta el GPX a tu Garmin o Wahoo, o sigue la ruta en el móvil. Con la altitud y el clima cambiante, consulta el pronóstico y lleva ropa de abrigo e impermeable.',
    ],
    related: [
      { to: '/rutas-bicicleta-bogota', label: 'Rutas en bici en Bogotá' },
      { to: '/rutas-bicicleta-medellin', label: 'Rutas en bici en Medellín' },
      { to: '/planificador-rutas-bici', label: 'Planificador de rutas' },
    ],
  },
  {
    path: '/rutas-bicicleta-monterrey',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Monterrey: Fundidora, Chipinque, La Huasteca | PedalMap',
    description:
      'Planea rutas en bici en Monterrey: el parque Fundidora, Chipinque, La Huasteca y las sierras cercanas, con altimetría, viento y GPX.',
    heading: 'Rutas en bici en Monterrey',
    body: [
      'Monterrey combina una ciudad grande con sierras muy cerca. Dentro de la ciudad, el parque Fundidora y sus alrededores son un buen sitio para rodar con poco tráfico.',
      'Para ganar desnivel, el parque Chipinque y las carreteras de la Sierra Madre ofrecen subidas largas, y La Huasteca, en Santa Catarina, es un destino habitual para salir en bici de montaña o de gravel. Revisa el estado de los accesos y las reglas de cada parque antes de ir.',
      'En PedalMap eliges perfil (carretera, gravel, MTB o urbana), trazas la ruta y ves el desnivel, la superficie y el viento. Cada subida muestra su pendiente kilómetro a kilómetro.',
      'En verano el calor es fuerte: sal temprano, lleva agua de sobra y consulta el pronóstico antes de salir. Exporta el GPX a tu Garmin o Wahoo.',
    ],
    related: [
      { to: '/rutas-bicicleta-ciudad-de-mexico', label: 'Rutas en bici en CDMX' },
      { to: '/rutas-bicicleta-guadalajara-mexico', label: 'Rutas en bici en Guadalajara' },
      { to: '/planificador-rutas-bici', label: 'Planificador de rutas' },
    ],
  },
  {
    path: '/rutas-bicicleta-ciudad-de-panama',
    lang: 'es',
    kind: 'city',
    title: 'Rutas en bici en Ciudad de Panamá: Cinta Costera y Amador | PedalMap',
    description:
      'Planea rutas en bici en Ciudad de Panamá: la Cinta Costera, la Calzada de Amador y el Parque Natural Metropolitano, con altimetría, viento y GPX.',
    heading: 'Rutas en bici en Ciudad de Panamá',
    body: [
      'La Cinta Costera, junto a la bahía, es el paseo más conocido para rodar en la ciudad, y la Calzada de Amador sigue la costa hacia el sur con vistas al canal y al horizonte de la ciudad.',
      'Para un rodaje con algo de desnivel y vegetación, el Parque Natural Metropolitano queda cerca del centro. Consulta antes de ir qué accesos están abiertos a bicicletas y respeta las normas del parque.',
      'En PedalMap eliges tu tipo de bici, trazas la ruta y ves la distancia, el desnivel, la superficie y el viento respecto a tu dirección. El modo Objetivo propone un circuito de la distancia que busques.',
      'El calor, la humedad y las lluvias fuertes son habituales: sal temprano, hidrátate y consulta el pronóstico. Exporta el GPX a tu GPS o sigue la ruta en el móvil.',
    ],
    related: [
      { to: '/rutas-bicicleta-bogota', label: 'Rutas en bici en Bogotá' },
      { to: '/rutas-bicicleta-medellin', label: 'Rutas en bici en Medellín' },
      { to: '/planificador-rutas-bici', label: 'Planificador de rutas' },
    ],
  },
]
