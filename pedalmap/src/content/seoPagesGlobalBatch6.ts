import type { SeoPageContent } from '@/pages/SeoContentPage'

/**
 * Tanda 6 de páginas internacionales: guías de destino (Madrid, Barcelona, Portugal,
 * Andorra y Pirineos) en francés y portugués, a partir de las guías inglesas que ya
 * existen. Sin cifras ni precios; lo que cambia (estado de rutas, puertos) se redacta
 * como «comprueba antes de salir».
 */
export const seoPagesGlobalBatch6: SeoPageContent[] = [
  // ───────────────────────────── Français ─────────────────────────────
  {
    path: '/fr/itineraires-velo-madrid',
    lang: 'fr',
    kind: 'city',
    title: 'Itinéraires vélo à Madrid : Madrid Río, Casa de Campo, sierra | PedalMap',
    description:
      'Itinéraires vélo à Madrid : Madrid Río, Casa de Campo, l’Anillo Verde et les montées de la sierra. Dénivelé, vent et revêtement, puis export GPX.',
    heading: 'Itinéraires vélo à Madrid, du fleuve à la sierra',
    body: [
      'Madrid offre des sorties très différentes à courte distance. Dans la ville, Madrid Río suit le Manzanares sur un chemin presque plat et rejoint le parc de la Casa de Campo. L’Anillo Verde Ciclista, un anneau cyclable autour de la ville, permet de relier plusieurs parcs (vérifiez l’état actuel du parcours avant de le rouler).',
      'Pour plus de dénivelé, direction les montagnes au nord et à l’ouest : la Sierra de Guadarrama propose des montées sur route comme le Puerto de Navacerrada et des pistes gravel plus calmes. Planifiez l’approche depuis la ville et regardez le profil complet avant de décider.',
      'Avec PedalMap, vous choisissez votre vélo (route, gravel, VTT ou ville), tracez l’itinéraire et voyez la distance, le dénivelé, le revêtement et le vent par rapport à votre direction. Le mode Objectif construit une boucle d’une longueur donnée depuis votre porte.',
      'Exportez le GPX vers un Garmin ou un Wahoo, ou suivez l’itinéraire sur votre téléphone. En été, partez tôt : l’intérieur de Madrid devient très chaud l’après-midi.',
    ],
    faqs: [
      {
        q: 'Où rouler sans trafic à Madrid ?',
        a: 'Madrid Río et la Casa de Campo sont les points de départ habituels. Pour des sorties plus longues, planifiez des itinéraires dans la sierra et vérifiez l’état des routes avant de partir.',
      },
      {
        q: 'Y a-t-il du gravel près de Madrid ?',
        a: 'Oui, surtout dans la Sierra de Guadarrama. Choisissez le profil gravel et PedalMap affiche la répartition du revêtement.',
      },
    ],
    related: [
      { to: '/fr/itineraires-velo-espagne', label: 'Vélo en Espagne' },
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur d’itinéraires vélo' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid (ES)' },
    ],
  },
  {
    path: '/fr/itineraires-velo-barcelone',
    lang: 'fr',
    kind: 'city',
    title: 'Itinéraires vélo à Barcelone : Collserola, Montjuïc, la côte | PedalMap',
    description:
      'Planifiez vos sorties depuis Barcelone : Collserola et Tibidabo, Montjuïc, la côte du Maresme et les collines du Garraf. Dénivelé, vent et GPX.',
    heading: 'Itinéraires vélo à Barcelone',
    body: [
      'Barcelone n’est plate que jusqu’à la sortie de l’Eixample. Collserola, le parc naturel derrière la ville, offre des montées sur route et en gravel à courte distance, et Montjuïc est un effort court très apprécié. Le long de la côte, le Maresme au nord et le Garraf au sud proposent de plus longues sorties au bord de la mer.',
      'Dans PedalMap, vous tracez un itinéraire depuis chez vous, choisissez route, gravel ou VTT et voyez le dénivelé et le revêtement avant de partir. Chaque montée affiche sa pente kilomètre par kilomètre, ce qui aide à savoir si une côte sert d’échauffement ou d’effort principal.',
      'Le vent et le trafic comptent plus sur la côte que la carte ne le laisse penser. Consultez la prévision par rapport à votre direction et évitez les routes les plus chargées aux heures de pointe. Respectez les règles du parc naturel et les autres usagers sur les chemins partagés.',
      'Téléchargez le GPX vers votre Garmin ou Wahoo, ou suivez l’itinéraire sur votre téléphone. Si vous voyagez, Gérone est à portée pour des séjours plus longs.',
    ],
    faqs: [
      {
        q: 'Où roulent les cyclistes à Barcelone ?',
        a: 'Collserola pour les montées, la côte pour les longues sorties plates et Montjuïc pour les efforts courts. Tracez une boucle dans PedalMap pour voir le dénivelé.',
      },
      {
        q: 'Peut-on faire du VTT ou du gravel à Collserola ?',
        a: 'Oui, il existe de nombreuses pistes, mais respectez les règles du parc et vérifiez quels itinéraires sont ouverts aux vélos.',
      },
    ],
    related: [
      { to: '/fr/itineraires-velo-gerone', label: 'Vélo autour de Gérone' },
      { to: '/fr/itineraires-velo-espagne', label: 'Vélo en Espagne' },
      { to: '/rutas-bicicleta-barcelona', label: 'Rutas bici Barcelona (ES)' },
    ],
  },
  {
    path: '/fr/itineraires-velo-portugal',
    lang: 'fr',
    kind: 'city',
    title: 'Itinéraires vélo au Portugal : Lisbonne, Sintra, Algarve, Douro | PedalMap',
    description:
      'Planifiez vos itinéraires vélo au Portugal : Lisbonne et Sintra, l’Algarve et Monchique, Porto et la vallée du Douro. Dénivelé, vent et GPX.',
    heading: 'Itinéraires vélo au Portugal',
    body: [
      'Le Portugal se roule toute l’année : la route côtière de Lisbonne à Cascais et les collines de Sintra, la saison d’hiver dans l’Algarve avec la montée vers Fóia, et les longues routes de vallée dans le Douro.',
      'PedalMap planifie l’itinéraire pour votre vélo, montre chaque montée avec sa pente au kilomètre et le vent prévu par rapport à votre direction : le vent de l’Atlantique décide de beaucoup de sorties ici.',
      'Exportez le GPX vers un Garmin ou un Wahoo, et vérifiez l’état des routes et la météo avant de partir.',
    ],
    faqs: [
      {
        q: 'Peut-on rouler au Portugal en hiver ?',
        a: 'Oui, notamment dans l’Algarve. Consultez toujours la météo et le vent avant de partir.',
      },
    ],
    related: [
      { to: '/fr/itineraires-velo-espagne', label: 'Vélo en Espagne' },
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur d’itinéraires vélo' },
      { to: '/fr/cols-pyrenees-velo', label: 'Cols des Pyrénées à vélo' },
    ],
  },
  {
    path: '/fr/itineraires-velo-andorre-pyrenees',
    lang: 'fr',
    kind: 'city',
    title: 'Vélo en Andorre et dans les Pyrénées : Envalira, Tourmalet | PedalMap',
    description:
      'Planifiez vos cols en Andorre et dans les Pyrénées : Port d’Envalira, Coll de la Gallina, Tourmalet et Aubisque. Pentes, vent et GPX.',
    heading: 'Vélo en Andorre et dans les Pyrénées',
    body: [
      'L’Andorre sert de base à de nombreux coureurs professionnels : Port d’Envalira, Coll de la Gallina, Arcalís et Coll d’Ordino sont tous à courte distance. De l’autre côté de la frontière, le Tourmalet, l’Aubisque et Peyresourde.',
      'PedalMap montre chaque montée kilomètre par kilomètre, ainsi que le vent et les points d’eau le long du parcours. Exportez le GPX vers un Garmin ou un Wahoo.',
      'La météo en altitude change vite et certains cols peuvent être fermés hors saison : vérifiez l’ouverture des routes et les prévisions avant de partir.',
    ],
    faqs: [
      {
        q: 'Peut-on voir la pente de chaque montée ?',
        a: 'Oui. PedalMap affiche chaque montée avec sa pente au kilomètre.',
      },
    ],
    related: [
      { to: '/fr/cols-pyrenees-velo', label: 'Cols des Pyrénées à vélo' },
      { to: '/fr/itineraires-velo-portugal', label: 'Vélo au Portugal' },
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur d’itinéraires vélo' },
    ],
  },
  // ───────────────────────────── Português ─────────────────────────────
  {
    path: '/pt/rotas-bicicleta-madrid',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bicicleta em Madrid: Madrid Río, Casa de Campo, serra | PedalMap',
    description:
      'Rotas de bicicleta em Madrid: Madrid Río, Casa de Campo, o Anillo Verde e as subidas da serra. Desnível, vento e piso, e exportação GPX.',
    heading: 'Rotas de bicicleta em Madrid, do rio à serra',
    body: [
      'Madrid oferece saídas muito diferentes a curta distância. Dentro da cidade, o Madrid Río acompanha o Manzanares num caminho quase plano e liga ao parque da Casa de Campo. O Anillo Verde Ciclista, um anel ciclável em volta da cidade, permite ligar vários parques (confirme o estado atual do percurso antes de o fazer).',
      'Para mais desnível, siga para as montanhas a norte e a oeste: a Sierra de Guadarrama tem subidas de estrada como o Puerto de Navacerrada e caminhos de gravel mais calmos. Planeie a aproximação a partir da cidade e veja o perfil completo antes de decidir.',
      'Com o PedalMap escolhe a bicicleta (estrada, gravel, BTT ou cidade), desenha o percurso e vê a distância, o desnível, o piso e o vento em relação à sua direção. O modo Objetivo cria um circuito de um comprimento dado a partir da sua porta.',
      'Exporte o GPX para um Garmin ou Wahoo, ou siga a rota no telemóvel. No verão saia cedo: o interior de Madrid fica muito quente à tarde.',
    ],
    faqs: [
      {
        q: 'Onde posso pedalar sem trânsito em Madrid?',
        a: 'O Madrid Río e a Casa de Campo são os pontos de partida habituais. Para saídas mais longas, planeie rotas na serra e confirme o estado das estradas antes de sair.',
      },
      {
        q: 'Há gravel perto de Madrid?',
        a: 'Sim, sobretudo na Sierra de Guadarrama. Escolha o perfil gravel e o PedalMap mostra a distribuição do piso.',
      },
    ],
    related: [
      { to: '/pt/rotas-bicicleta-espanha', label: 'Ciclismo em Espanha' },
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas de bicicleta' },
      { to: '/rutas-bicicleta-madrid', label: 'Rutas bici Madrid (ES)' },
    ],
  },
  {
    path: '/pt/rotas-bicicleta-barcelona',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bicicleta em Barcelona: Collserola, Montjuïc, costa | PedalMap',
    description:
      'Planeie saídas a partir de Barcelona: Collserola e Tibidabo, Montjuïc, a costa do Maresme e as colinas do Garraf. Desnível, vento e GPX.',
    heading: 'Rotas de bicicleta em Barcelona',
    body: [
      'Barcelona só é plana até sair do Eixample. Collserola, o parque natural atrás da cidade, dá subidas de estrada e de gravel a curta distância, e Montjuïc é um esforço curto muito popular. Ao longo da costa, o Maresme a norte e o Garraf a sul oferecem saídas mais longas junto ao mar.',
      'No PedalMap desenha uma rota a partir de casa, escolhe estrada, gravel ou BTT e vê o desnível e o piso antes de sair. Cada subida mostra a inclinação quilómetro a quilómetro, o que ajuda a perceber se uma colina é aquecimento ou o esforço principal.',
      'O vento e o trânsito pesam mais na costa do que o mapa sugere. Veja a previsão em relação à sua direção e evite as estradas mais movimentadas nas horas de ponta. Respeite as regras do parque natural e os outros utilizadores nos caminhos partilhados.',
      'Descarregue o GPX para o Garmin ou Wahoo, ou siga a rota no telemóvel. Se está de viagem, Girona fica ao alcance para estadias mais longas.',
    ],
    faqs: [
      {
        q: 'Onde pedalam os ciclistas em Barcelona?',
        a: 'Collserola para subidas, a costa para saídas longas e planas e Montjuïc para esforços curtos. Desenhe um circuito no PedalMap para ver o desnível.',
      },
      {
        q: 'Posso fazer BTT ou gravel em Collserola?',
        a: 'Sim, existem muitos caminhos, mas respeite as regras do parque e confirme quais os percursos abertos a bicicletas.',
      },
    ],
    related: [
      { to: '/pt/rotas-bicicleta-girona', label: 'Ciclismo em Girona' },
      { to: '/pt/rotas-bicicleta-espanha', label: 'Ciclismo em Espanha' },
      { to: '/rutas-bicicleta-barcelona', label: 'Rutas bici Barcelona (ES)' },
    ],
  },
  {
    path: '/pt/rotas-bicicleta-andorra-pirineus',
    lang: 'pt',
    kind: 'city',
    title: 'Ciclismo em Andorra e nos Pirenéus: Envalira, Tourmalet | PedalMap',
    description:
      'Planeie subidas em Andorra e nos Pirenéus: Port d’Envalira, Coll de la Gallina, Tourmalet e Aubisque. Inclinações, vento e GPX.',
    heading: 'Ciclismo em Andorra e nos Pirenéus',
    body: [
      'Andorra serve de base a muitos ciclistas profissionais: Port d’Envalira, Coll de la Gallina, Arcalís e Coll d’Ordino ficam todos a curta distância. Do outro lado da fronteira, o Tourmalet, o Aubisque e Peyresourde.',
      'O PedalMap mostra cada subida quilómetro a quilómetro, além do vento e dos pontos de água ao longo do percurso. Exporte o GPX para um Garmin ou Wahoo.',
      'O tempo em altitude muda depressa e alguns cols podem estar fechados fora de época: confirme a abertura das estradas e a previsão antes de sair.',
    ],
    faqs: [
      {
        q: 'Posso ver a inclinação de cada subida?',
        a: 'Sim. O PedalMap mostra cada subida com a inclinação por quilómetro.',
      },
    ],
    related: [
      { to: '/pt/rotas-bicicleta-espanha', label: 'Ciclismo em Espanha' },
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas de bicicleta' },
    ],
  },
]
