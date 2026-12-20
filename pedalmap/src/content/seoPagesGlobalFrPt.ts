import type { SeoPageContent } from '@/pages/SeoContentPage'

/**
 * Versiones en francés y portugués de las guías internacionales (Mallorca, Girona,
 * Tenerife, gravel, España). Mismas reglas que seoPagesGlobal.ts: sin cifras ni precios
 * que no se puedan respaldar; lo que cambia se redacta como «compruébalo antes de salir».
 */
const FR_REL = [
  { to: '/fr/itineraires-velo-espagne', label: 'Vélo en Espagne' },
  { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur vélo' },
  { to: '/fr/exporter-gpx-garmin', label: 'Exporter le GPX vers Garmin' },
]
const PT_REL = [
  { to: '/pt/rotas-bicicleta-espanha', label: 'Ciclismo em Espanha' },
  { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas' },
  { to: '/pt/exportar-gpx-garmin', label: 'Exportar GPX para Garmin' },
]

export const seoPagesGlobalFrPt: SeoPageContent[] = [
  // ───────────── Français ─────────────
  {
    path: '/fr/itineraires-velo-majorque',
    lang: 'fr',
    kind: 'city',
    title: 'Vélo à Majorque : Sa Calobra, Tramuntana, Formentor | PedalMap',
    description:
      'Préparez vos sorties vélo à Majorque : Sa Calobra, la serra de Tramuntana, le cap de Formentor et des boucles plates. Pentes, vent et GPX pour votre Garmin.',
    heading: 'Itinéraires vélo à Majorque',
    body: [
      'Majorque est l’une des îles préférées des cyclistes européens. La serra de Tramuntana, sur la côte nord-ouest, concentre les longues montées et les panoramas ; le centre et l’est de l’île sont plus plats et conviennent aux sorties de récupération et aux groupes de niveaux mixtes.',
      'Parmi les classiques : la montée et la descente de Sa Calobra, la route de montagne qui passe près du Puig Major, la route côtière vers Sóller et la sortie jusqu’au phare du cap de Formentor. Palma est une base pratique pour de nombreuses boucles, et le nord de l’île permet de partir directement en montagne.',
      'Avec PedalMap, vous voyez chaque montée avant de la rouler : la pente kilomètre par kilomètre en dit plus que la moyenne. Regardez aussi le vent par rapport à votre sens de roulage, car sur la côte il décide souvent dans quel sens une boucle est la plus facile.',
      'Le printemps et l’automne sont les saisons les plus agréables ; l’été est chaud et fréquenté. Les routes très connues peuvent être chargées le week-end : partez tôt. Exportez le GPX vers votre Garmin ou Wahoo et emportez de l’eau, car toutes les montées n’ont pas de fontaine.',
    ],
    faqs: [
      { q: 'Comment préparer Sa Calobra ?', a: 'Beaucoup de cyclistes l’associent à la route de montagne au-dessus. Tracez la boucle dans PedalMap, vérifiez le dénivelé total et choisissez de la faire dans les deux sens ou de prendre une variante plus courte.' },
      { q: 'Y a-t-il des itinéraires plats à Majorque ?', a: 'Oui. Le centre et l’est de l’île sont plus doux ; le profil d’altitude de PedalMap permet de choisir l’option la plus plate.' },
    ],
    related: [
      { to: '/en/cycling-routes-mallorca', label: 'Cycling in Mallorca (EN)' },
      { to: '/pt/rotas-bicicleta-maiorca', label: 'Maiorca (PT)' },
      ...FR_REL,
    ],
  },
  {
    path: '/fr/itineraires-velo-gerone',
    lang: 'fr',
    kind: 'city',
    title: 'Vélo autour de Gérone : Rocacorba, Costa Brava, voies vertes | PedalMap',
    description:
      'Préparez vos sorties autour de Gérone : la montée de Rocacorba, les routes de la Costa Brava et les petites routes calmes. Pentes, vent et export GPX.',
    heading: 'Itinéraires vélo autour de Gérone',
    body: [
      'Gérone est devenue une base pour les cyclistes sur route du monde entier. En peu de temps, on atteint des routes de campagne tranquilles, un relief vallonné avec de vraies montées comme Rocacorba, et le littoral de la Costa Brava.',
      'Le terrain convient à beaucoup de niveaux : boucles plates ou légèrement vallonnées dans la plaine, efforts plus raides dans les collines au nord et à l’ouest, et routes côtières sinueuses vers Sant Feliu de Guíxols et Tossa de Mar. Pour éviter la circulation, des voies vertes suivent d’anciennes lignes de chemin de fer et conviennent bien au gravel.',
      'Dans PedalMap, choisissez route ou gravel, tracez depuis votre hôtel et comparez deux ou trois boucles par dénivelé avant de partir. Chaque montée affiche sa pente kilomètre par kilomètre, pour repérer les passages raides.',
      'Le vent (la tramontane) peut être fort selon la saison : consultez la prévision par rapport à votre itinéraire. Cafés et points d’eau sont fréquents dans les villages, moins dans les collines : emportez ce qu’il faut et téléchargez le GPX avant de partir.',
    ],
    faqs: [
      { q: 'Gérone convient-elle aux débutants ?', a: 'Oui, il existe des itinéraires plats ou vallonnés autour de la ville. Utilisez le profil d’altitude de PedalMap pour choisir une boucle adaptée.' },
      { q: 'Peut-on faire du gravel autour de Gérone ?', a: 'Oui. Voies vertes et pistes sont courantes : choisissez le profil gravel et vérifiez la répartition des revêtements.' },
    ],
    related: [
      { to: '/en/cycling-routes-girona', label: 'Cycling around Girona (EN)' },
      { to: '/pt/rotas-bicicleta-girona', label: 'Girona (PT)' },
      ...FR_REL,
    ],
  },
  {
    path: '/fr/itineraires-velo-tenerife-teide',
    lang: 'fr',
    kind: 'city',
    title: 'Vélo à Ténérife : monter au Teide et préparer la sortie | PedalMap',
    description:
      'Préparez la montée du Teide et d’autres cols de Ténérife : pente par kilomètre, vent, altitude et GPX. Conseils pour une longue ascension depuis le niveau de la mer.',
    heading: 'Vélo à Ténérife et montée du Teide',
    body: [
      'Ténérife est une destination d’entraînement hivernal : on peut y rouler une longue montée depuis presque le niveau de la mer jusqu’aux paysages volcaniques autour du Teide. Peu d’endroits en Europe offrent une ascension aussi longue et continue sur une seule île.',
      'Avant de partir, tracez la montée dans PedalMap et regardez le profil : la pente kilomètre par kilomètre montre où ça se raidit et où l’on peut récupérer. Une longue ascension se gère très différemment d’une courte, et le dénivelé seul ne le dit pas.',
      'Les conditions changent vite avec l’altitude. Il peut faire chaud sur la côte et froid et venteux près du sommet, même en été. Prévoyez une veste coupe-vent pour la descente, assez de nourriture et d’eau, et vérifiez la météo et l’état de la route avant de partir, car des routes du parc national peuvent fermer.',
      'L’île offre aussi des montées plus courtes et des boucles côtières tranquilles pour les jours de repos. Exportez le GPX vers votre Garmin ou Wahoo pour suivre l’itinéraire sans réseau.',
    ],
    faqs: [
      { q: 'Comment gérer une très longue montée ?', a: 'Regardez la pente par kilomètre dans PedalMap et visez un effort régulier, en gardant de l’énergie pour les passages plus raides.' },
      { q: 'Faut-il une veste coupe-vent ?', a: 'En général oui : température et vent changent beaucoup avec l’altitude.' },
    ],
    related: [
      { to: '/en/cycling-routes-tenerife-teide', label: 'Cycling in Tenerife (EN)' },
      { to: '/pt/rotas-bicicleta-tenerife-teide', label: 'Tenerife (PT)' },
      ...FR_REL,
    ],
  },
  {
    path: '/fr/itineraires-gravel-espagne',
    lang: 'fr',
    kind: 'intent',
    title: 'Itinéraires gravel en Espagne : pistes, voies vertes et préparation | PedalMap',
    description:
      'Comment préparer vos sorties gravel en Espagne : pistes forestières, voies vertes et chemins de montagne. Revêtement, dénivelé, chaleur et chasse à vérifier.',
    heading: 'Itinéraires gravel en Espagne',
    body: [
      'L’Espagne possède un immense réseau de chemins non goudronnés : pistes forestières, anciennes lignes de chemin de fer transformées en voies vertes (vías verdes), voies pastorales et chemins de montagne. C’est un excellent pays pour le gravel, des sorties tranquilles aux longues journées isolées.',
      'Le revêtement change plus qu’on ne le voit sur une carte. Dans PedalMap, choisissez le profil gravel et consultez la part de bitume et de chemin pour chaque itinéraire, ainsi que le dénivelé et chaque montée. Comparez deux ou trois options avant de décider.',
      'Quelques points propres à l’Espagne : l’été, la chaleur est sérieuse à l’intérieur, donc partez tôt et emportez de l’eau en plus. Les pistes des parcs naturels peuvent avoir des règles ou des fermetures temporaires, et la saison de la chasse, à l’automne et en hiver, peut toucher certaines zones : renseignez-vous localement avant de partir. Sans réseau en zone isolée, exportez le GPX et emportez de quoi réparer.',
      'Choisissez vos pneus selon le terrain : plus larges et moins gonflés, ils offrent plus d’adhérence et de confort sur le sol meuble. Pour une première sortie dans une région nouvelle, commencez par des pistes compactes et un dénivelé modéré.',
    ],
    faqs: [
      { q: 'Que sont les vías verdes ?', a: 'Des voies vertes aménagées sur d’anciennes lignes de chemin de fer. Elles sont en général douces, donc idéales pour une première sortie gravel.' },
      { q: 'Comment éviter les routes très fréquentées ?', a: 'Choisissez le profil gravel dans PedalMap et vérifiez la répartition des revêtements et la carte avant d’exporter.' },
    ],
    related: [
      { to: '/en/gravel-routes-spain', label: 'Gravel in Spain (EN)' },
      { to: '/pt/rotas-gravel-espanha', label: 'Gravel em Espanha (PT)' },
      ...FR_REL,
    ],
  },

  // ───────────── Português ─────────────
  {
    path: '/pt/rotas-bicicleta-espanha',
    lang: 'pt',
    kind: 'city',
    title: 'Rotas de bicicleta em Espanha: onde pedalar e como planear | PedalMap',
    description:
      'Uma viagem de bicicleta a Espanha? Maiorca, Girona, Pirenéus, Tenerife, serra de Madrid. Planeie desnível, vento e piso e exporte o GPX.',
    heading: 'Rotas de bicicleta em Espanha',
    body: [
      'A Espanha oferece paisagens muito variadas a curta distância: estradas costeiras, grandes subidas de montanha, planaltos, ilhas vulcânicas e uma enorme rede de caminhos. Pedala-se quase todo o ano, e por isso há tantos estágios de equipas e clubes na primavera e no inverno.',
      'Os destinos clássicos são Maiorca e a serra de Tramuntana, Girona e a Costa Brava, os Pirenéus catalães e aragoneses, a serra de Madrid, a Serra Nevada e o Teide, em Tenerife. Cada saída ganha com algum planeamento: as subidas podem ser longas, o vento pode mudar tudo e o tempo na montanha não é o da costa.',
      'O PedalMap planeia a rota para a sua bicicleta (estrada, gravel, BTT, urbana ou elétrica). Em cada rota vê a distância, o desnível, cada subida com a inclinação quilómetro a quilómetro, a percentagem de asfalto e de terra, e o vento previsto em relação ao seu sentido de marcha. Também vê pontos de água, comércio e estações a partir do OpenStreetMap.',
      'Para uma viagem: escolha uma base, trace duas ou três voltas de comprimentos diferentes a partir do alojamento e compare o desnível antes de partir. Exporte o GPX para o Garmin, Wahoo ou telemóvel para não depender de rede na montanha.',
      'Calor, cortes de estrada e trânsito variam consoante a época: confirme o estado da estrada antes de um dia longo e evite as horas mais quentes no verão.',
    ],
    faqs: [
      { q: 'Qual é a melhor época para pedalar em Espanha?', a: 'A primavera e o outono são agradáveis quase em todo o lado. O inverno é muito procurado nas costas e ilhas. No verão o interior é muito quente: saia cedo ou escolha montanha.' },
      { q: 'O PedalMap funciona fora de Espanha?', a: 'Sim: em Portugal, Andorra, França e grande parte da América Latina.' },
    ],
    related: [
      { to: '/en/cycling-routes-spain', label: 'Cycling in Spain (EN)' },
      { to: '/fr/itineraires-velo-espagne', label: 'Vélo en Espagne (FR)' },
      { to: '/pt/rotas-bicicleta-maiorca', label: 'Maiorca' },
      { to: '/pt/rotas-bicicleta-girona', label: 'Girona' },
      { to: '/pt/rotas-bicicleta-tenerife-teide', label: 'Tenerife e Teide' },
      { to: '/pt/rotas-gravel-espanha', label: 'Gravel em Espanha' },
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas' },
    ],
  },
  {
    path: '/pt/rotas-bicicleta-maiorca',
    lang: 'pt',
    kind: 'city',
    title: 'Ciclismo em Maiorca: Sa Calobra, Tramuntana, Formentor | PedalMap',
    description:
      'Planeie rotas de bicicleta em Maiorca: Sa Calobra, serra de Tramuntana, cabo de Formentor e voltas planas. Inclinação, vento e GPX para o seu Garmin.',
    heading: 'Rotas de bicicleta em Maiorca',
    body: [
      'Maiorca é uma das ilhas preferidas dos ciclistas europeus. A serra de Tramuntana, no noroeste, concentra as subidas longas e as vistas; o centro e o leste são mais planos e servem para saídas de recuperação e grupos de níveis diferentes.',
      'Entre os clássicos estão a subida e descida de Sa Calobra, a estrada de montanha junto ao Puig Major, a estrada costeira até Sóller e a saída até ao farol do cabo de Formentor. Palma é uma base prática para muitas voltas, e o norte da ilha permite começar logo na montanha.',
      'Com o PedalMap vê cada subida antes de a fazer: a inclinação quilómetro a quilómetro diz mais do que a média. Veja também o vento em relação ao seu sentido, porque na costa é muitas vezes ele que decide para que lado uma volta é mais fácil.',
      'Primavera e outono são as épocas mais agradáveis; o verão é quente e movimentado. As estradas mais conhecidas podem ter muito trânsito ao fim de semana: saia cedo. Exporte o GPX para o Garmin ou Wahoo e leve água, porque nem todas as subidas têm fonte.',
    ],
    faqs: [
      { q: 'Como preparar Sa Calobra?', a: 'Muitos ciclistas combinam-na com a estrada de montanha acima. Trace a volta no PedalMap, veja o desnível total e decida se a faz nos dois sentidos ou numa variante mais curta.' },
      { q: 'Há rotas planas em Maiorca?', a: 'Sim. O centro e o leste são mais suaves e o perfil de altitude do PedalMap ajuda a escolher a mais plana.' },
    ],
    related: [
      { to: '/en/cycling-routes-mallorca', label: 'Cycling in Mallorca (EN)' },
      { to: '/fr/itineraires-velo-majorque', label: 'Majorque (FR)' },
      ...PT_REL,
    ],
  },
  {
    path: '/pt/rotas-bicicleta-girona',
    lang: 'pt',
    kind: 'city',
    title: 'Ciclismo à volta de Girona: Rocacorba, Costa Brava, vias verdes | PedalMap',
    description:
      'Planeie saídas à volta de Girona: a subida de Rocacorba, as estradas da Costa Brava e estradas calmas. Inclinação, vento e exportação GPX.',
    heading: 'Rotas de bicicleta à volta de Girona',
    body: [
      'Girona tornou-se uma base para ciclistas de estrada de todo o mundo. A pouca distância encontram-se estradas rurais tranquilas, terreno ondulado com subidas a sério como Rocacorba e o litoral da Costa Brava.',
      'O terreno serve vários níveis: voltas planas ou ligeiramente onduladas na planície, esforços mais duros nas colinas a norte e oeste, e estradas costeiras sinuosas para Sant Feliu de Guíxols e Tossa de Mar. Para fugir ao trânsito há vias verdes sobre antigas linhas de comboio, boas para gravel.',
      'No PedalMap escolha estrada ou gravel, trace a partir do hotel e compare duas ou três voltas pelo desnível antes de partir. Cada subida mostra a inclinação quilómetro a quilómetro, para saber onde estão as rampas duras.',
      'O vento (a tramontana) pode ser forte em certas épocas: veja a previsão em relação à rota. Cafés e pontos de água são comuns nas localidades, menos nas colinas: leve o necessário e descarregue o GPX antes de sair.',
    ],
    faqs: [
      { q: 'Girona é boa para iniciantes?', a: 'Sim, há rotas planas e onduladas à volta da cidade. Use o perfil de altitude do PedalMap para escolher uma volta ao seu nível.' },
      { q: 'Posso fazer gravel à volta de Girona?', a: 'Sim. Vias verdes e pistas são comuns: escolha o perfil gravel e confira a distribuição do piso.' },
    ],
    related: [
      { to: '/en/cycling-routes-girona', label: 'Cycling around Girona (EN)' },
      { to: '/fr/itineraires-velo-gerone', label: 'Gérone (FR)' },
      ...PT_REL,
    ],
  },
  {
    path: '/pt/rotas-bicicleta-tenerife-teide',
    lang: 'pt',
    kind: 'city',
    title: 'Ciclismo em Tenerife: subir o Teide e planear a saída | PedalMap',
    description:
      'Planeie a subida ao Teide e outras subidas de Tenerife: inclinação por quilómetro, vento, altitude e GPX. Dicas para uma subida longa desde o nível do mar.',
    heading: 'Ciclismo em Tenerife e subida ao Teide',
    body: [
      'Tenerife é um destino de treino de inverno: pode fazer-se uma subida longa desde perto do nível do mar até às paisagens vulcânicas em redor do Teide. Poucos sítios na Europa oferecem uma subida tão longa e contínua numa só ilha.',
      'Antes de ir, trace a subida no PedalMap e veja o perfil: a inclinação quilómetro a quilómetro mostra onde aperta e onde pode recuperar. Uma subida longa gere-se de forma muito diferente de uma curta, e o desnível sozinho não o diz.',
      'As condições mudam depressa com a altitude. Pode estar calor na costa e frio e vento perto do topo, mesmo no verão. Leve um corta-vento para a descida, comida e água suficientes, e confirme o tempo e o estado da estrada antes de sair, porque estradas do parque nacional podem fechar.',
      'A ilha tem também subidas mais curtas e voltas costeiras tranquilas para dias de descanso. Exporte o GPX para o Garmin ou Wahoo para seguir a rota sem rede.',
    ],
    faqs: [
      { q: 'Como gerir uma subida muito longa?', a: 'Veja a inclinação por quilómetro no PedalMap e procure um esforço regular, guardando energia para os troços mais duros.' },
      { q: 'Preciso de corta-vento?', a: 'Normalmente sim: temperatura e vento mudam muito com a altitude.' },
    ],
    related: [
      { to: '/en/cycling-routes-tenerife-teide', label: 'Cycling in Tenerife (EN)' },
      { to: '/fr/itineraires-velo-tenerife-teide', label: 'Ténérife (FR)' },
      ...PT_REL,
    ],
  },
  {
    path: '/pt/rotas-gravel-espanha',
    lang: 'pt',
    kind: 'intent',
    title: 'Rotas gravel em Espanha: pistas, vias verdes e como planear | PedalMap',
    description:
      'Como planear saídas de gravel em Espanha: pistas florestais, vias verdes e caminhos de montanha. Piso, desnível, calor e caça a confirmar antes de ir.',
    heading: 'Rotas gravel em Espanha',
    body: [
      'A Espanha tem uma enorme rede de caminhos de terra: pistas florestais, antigas linhas de comboio convertidas em vias verdes (vías verdes), vias pecuárias e caminhos de montanha. É um país excelente para gravel, de saídas suaves a longos dias isolados.',
      'O piso muda mais do que parece no mapa. No PedalMap escolha o perfil gravel e veja a percentagem de asfalto e de terra de cada rota, além do desnível e de cada subida. Compare duas ou três opções antes de decidir.',
      'Alguns pontos próprios de Espanha: no verão o calor é sério no interior, por isso saia cedo e leve água extra. As pistas de parques naturais podem ter regras ou cortes temporários, e a época de caça, no outono e inverno, pode afetar algumas zonas: informe-se localmente antes de ir. Sem rede em zonas isoladas, exporte o GPX e leve material de reparação.',
      'Escolha os pneus conforme o piso: mais largos e com menos pressão dão mais aderência e conforto em terra solta. Na primeira saída numa zona nova, comece por pistas compactas e desnível moderado.',
    ],
    faqs: [
      { q: 'O que são as vías verdes?', a: 'Vias verdes feitas sobre antigas linhas de comboio. Costumam ser suaves, por isso são boas para uma primeira saída de gravel.' },
      { q: 'Como evito estradas movimentadas?', a: 'Escolha o perfil gravel no PedalMap e confira a distribuição do piso e o mapa antes de exportar.' },
    ],
    related: [
      { to: '/en/gravel-routes-spain', label: 'Gravel in Spain (EN)' },
      { to: '/fr/itineraires-gravel-espagne', label: 'Gravel en Espagne (FR)' },
      ...PT_REL,
    ],
  },
]
