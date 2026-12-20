import type { SeoPageContent } from '@/pages/SeoContentPage'

/**
 * Tanda 5 de páginas internacionales: versiones en francés y portugués de las guías de
 * desnivel, circulares, crear ruta y gravel. Mismas reglas que seoPagesGlobal.ts: sin
 * cifras ni precios que no se puedan respaldar y con avisos de comprobar condiciones.
 */
export const seoPagesGlobalBatch5: SeoPageContent[] = [
  // ───────────────────────────── Français ─────────────────────────────
  {
    path: '/fr/calculer-denivele-itineraire-velo',
    lang: 'fr',
    kind: 'intent',
    title: 'Calculer le dénivelé d’un itinéraire vélo | PedalMap',
    description:
      'Calculez le dénivelé positif et le profil d’altitude de votre itinéraire à vélo avant de partir. Planificateur dans le navigateur, pente au kilomètre et GPX.',
    heading: 'Calculer le dénivelé d’un itinéraire vélo',
    body: [
      'Le dénivelé décide si une sortie est tranquille, exigeante ou trop dure pour la journée. PedalMap affiche le dénivelé positif et négatif de votre itinéraire et un profil d’altitude relié à la carte, sans avoir besoin d’un compteur GPS pour planifier.',
      'Ouvrez le planificateur, placez un départ et une arrivée, ou demandez au mode Objectif une boucle selon une distance et un dénivelé. Choisissez votre type de vélo, lancez le calcul, puis regardez le dénivelé total, le profil et la part de revêtement goudronné ou non.',
      'Si vous avez déjà une trace, importez un GPX pour vérifier son altitude et ses statistiques avant de la refaire, puis exportez-la pour un Garmin, un Wahoo ou une application de cartes hors ligne.',
      'Le dénivelé vient de données de carte et de terrain : prenez les chiffres comme un repère de planification, avec de petites différences possibles avec votre appareil.',
    ],
    faqs: [
      {
        q: 'Puis-je viser un dénivelé sans destination fixe ?',
        a: 'Oui. Le mode Objectif construit une boucle depuis votre point de départ autour de la distance et du dénivelé voulus.',
      },
      {
        q: 'Faut-il un compteur GPS pour voir le dénivelé ?',
        a: 'Non. Le profil s’affiche dans PedalMap pendant la planification. Le compteur ne sert qu’à suivre l’itinéraire ensuite.',
      },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur d’itinéraires vélo' },
      { to: '/fr/exporter-gpx-garmin', label: 'Exporter un GPX vers Garmin' },
      { to: '/calcular-desnivel-ruta-bici', label: 'Calcular desnivel (ES)' },
    ],
  },
  {
    path: '/fr/itineraire-velo-boucle',
    lang: 'fr',
    kind: 'intent',
    title: 'Planifier une boucle à vélo depuis chez vous | PedalMap',
    description:
      'Demandez un itinéraire aller-retour à vélo selon la distance et le dénivelé voulus, vérifiez revêtement et vent, puis exportez le GPX. Essai gratuit.',
    heading: 'Planifier une boucle à vélo depuis chez vous',
    body: [
      'La boucle est la façon la plus simple de rouler quand on sait de combien de temps on dispose mais pas où aller. Indiquez à PedalMap votre point de départ, la distance et le dénivelé souhaités, et le mode Objectif construit un parcours autour de ces valeurs.',
      'Choisissez d’abord route, gravel, VTT, ville ou vélo électrique, car le calculateur privilégie les routes adaptées à ce vélo. Regardez ensuite les montées, le revêtement et le vent, et décidez dans quel sens parcourir la boucle.',
      'Quand le résultat vous plaît, exportez le GPX pour votre compteur ou une application hors ligne. Vous pouvez aussi corriger le tracé à la main si une section ne vous convient pas.',
      'Les boucles sont générées à partir de données de carte : vérifiez fermetures et conditions locales avant de partir, surtout sur les sections non goudronnées.',
    ],
    faqs: [
      {
        q: 'Puis-je choisir le dénivelé de la boucle ?',
        a: 'Oui. Vous indiquez une distance et un dénivelé approximatif, et le planificateur construit une boucle autour.',
      },
      {
        q: 'Dans quel sens parcourir la boucle ?',
        a: 'PedalMap montre le vent par rapport à votre direction, ce qui aide à décider de partir face au vent ou de rentrer avec lui.',
      },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur d’itinéraires vélo' },
      { to: '/fr/calculer-denivele-itineraire-velo', label: 'Calculer le dénivelé' },
      { to: '/ruta-circular-bicicleta', label: 'Ruta circular en bici (ES)' },
    ],
  },
  {
    path: '/fr/creer-itineraire-velo',
    lang: 'fr',
    kind: 'intent',
    title: 'Créer un itinéraire vélo en ligne, pas à pas | PedalMap',
    description:
      'Créez un itinéraire à vélo dans votre navigateur : type de vélo, départ et arrivée, montées, revêtement, vent, puis export du GPX pour votre appareil.',
    heading: 'Créer un itinéraire vélo en ligne',
    body: [
      'Créer un itinéraire demande quelques étapes. Ouvrez le planificateur, choisissez votre type de vélo, placez le départ et l’arrivée, et laissez le calculateur proposer un tracé adapté. Vous pouvez ajouter des points intermédiaires pour le modeler.',
      'Avant d’enregistrer, vérifiez la distance, le dénivelé total, le profil d’altitude et la part de goudron et de revêtement non goudronné. La prévision du vent par rapport à votre direction aide à choisir le bon moment.',
      'Terminez en exportant le GPX vers un Garmin, un Wahoo ou une application hors ligne. Si vous partez d’une trace existante, importez le GPX et ajustez-le au lieu de le redessiner.',
      'Le planificateur utilise des données de carte ouvertes : vérifiez toujours fermetures, terrains privés et règles locales le jour même.',
    ],
    faqs: [
      {
        q: 'Quels types de vélo sont pris en charge ?',
        a: 'Route, gravel, VTT, ville et vélo électrique.',
      },
      {
        q: 'Puis-je importer mon propre GPX ?',
        a: 'Oui. Vous pouvez importer une trace pour revoir son dénivelé et ses statistiques, puis l’exporter de nouveau.',
      },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur d’itinéraires vélo' },
      { to: '/fr/itineraire-velo-boucle', label: 'Planifier une boucle' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta en bici (ES)' },
    ],
  },
  {
    path: '/fr/planificateur-itineraire-gravel',
    lang: 'fr',
    kind: 'intent',
    title: 'Planificateur d’itinéraires gravel : revêtement et GPX | PedalMap',
    description:
      'Planifiez vos sorties gravel avec un profil pour pistes mixtes : revêtement, dénivelé, vent et export GPX vers Garmin ou Wahoo. Essai gratuit dans le navigateur.',
    heading: 'Planificateur d’itinéraires gravel',
    body: [
      'Le gravel se situe entre la route et le VTT : pas seulement du goudron, mais pas du single technique non plus. Le profil gravel de PedalMap privilégie les pistes et routes mixtes qui conviennent à un vélo d’aventure.',
      'Planifiez d’un point à un autre ou demandez une boucle au mode Objectif selon la distance et le dénivelé. Vérifiez ensuite le revêtement et les montées, et regardez le vent avant de partir en terrain ouvert.',
      'Exportez le GPX vers un Garmin, un Wahoo ou une application hors ligne. Le revêtement vient de données de carte ouvertes, c’est donc un repère : une piste peut être dégradée, fermée ou privée. Vérifiez les conditions locales avant de partir.',
    ],
    faqs: [
      {
        q: 'Le revêtement affiché est-il garanti ?',
        a: 'Non. Il vient de données de carte ouvertes et sert de repère. Vérifiez l’état des pistes sur place ou auprès de sources locales.',
      },
      {
        q: 'Puis-je exporter vers mon compteur ?',
        a: 'Oui. Exportez un GPX et utilisez-le sur Garmin, Wahoo ou une application hors ligne.',
      },
    ],
    related: [
      { to: '/fr/planificateur-itineraire-velo', label: 'Planificateur d’itinéraires vélo' },
      { to: '/fr/itineraires-gravel-espagne', label: 'Itinéraires gravel en Espagne' },
      { to: '/planificador-rutas-gravel', label: 'Planificador gravel (ES)' },
    ],
  },
  // ───────────────────────────── Português ─────────────────────────────
  {
    path: '/pt/calcular-desnivel-rota-bicicleta',
    lang: 'pt',
    kind: 'intent',
    title: 'Calcular o desnível de uma rota de bicicleta | PedalMap',
    description:
      'Calcule o desnível positivo e o perfil de altitude da sua rota de bicicleta antes de sair. Planeador no navegador, inclinação por quilómetro e GPX.',
    heading: 'Calcular o desnível de uma rota de bicicleta',
    body: [
      'O desnível decide se uma saída é tranquila, exigente ou demasiado dura para o dia. O PedalMap mostra o desnível positivo e negativo da sua rota e um perfil de altitude ligado ao mapa, sem precisar de um GPS para planear.',
      'Abra o planeador, marque partida e chegada, ou peça ao modo Objetivo um circuito por distância e desnível. Escolha o tipo de bicicleta, calcule e veja o desnível total, o perfil e a percentagem de piso asfaltado ou não.',
      'Se já tem um percurso, importe o GPX para rever a altitude e as estatísticas antes de o repetir, e exporte-o depois para Garmin, Wahoo ou uma aplicação de mapas offline.',
      'O desnível vem de dados de mapa e de terreno: use os valores como referência de planeamento, com pequenas diferenças possíveis face ao seu aparelho.',
    ],
    faqs: [
      {
        q: 'Posso definir um desnível sem destino fixo?',
        a: 'Sim. O modo Objetivo cria um circuito a partir do ponto de partida em torno da distância e do desnível pretendidos.',
      },
      {
        q: 'Preciso de um GPS para ver o desnível?',
        a: 'Não. O perfil aparece no PedalMap enquanto planeia. O GPS serve depois para seguir a rota.',
      },
    ],
    related: [
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas de bicicleta' },
      { to: '/pt/exportar-gpx-garmin', label: 'Exportar GPX para Garmin' },
      { to: '/calcular-desnivel-ruta-bici', label: 'Calcular desnivel (ES)' },
    ],
  },
  {
    path: '/pt/rota-circular-bicicleta',
    lang: 'pt',
    kind: 'intent',
    title: 'Planear um circuito de bicicleta a partir de casa | PedalMap',
    description:
      'Peça uma rota circular de bicicleta por distância e desnível, veja piso e vento e exporte o GPX. Experimente grátis no navegador.',
    heading: 'Planear um circuito de bicicleta a partir de casa',
    body: [
      'O circuito é a forma mais simples de pedalar quando sabe quanto tempo tem mas não para onde ir. Indique ao PedalMap o ponto de partida, a distância e o desnível que quer, e o modo Objetivo cria um percurso em torno desses valores.',
      'Escolha primeiro estrada, gravel, BTT, cidade ou bicicleta elétrica, porque o planeador favorece as vias adequadas a essa bicicleta. Depois veja as subidas, o piso e o vento, e decida em que sentido fazer o circuito.',
      'Quando gostar do resultado, exporte o GPX para o seu ciclocomputador ou uma aplicação offline. Pode também ajustar o traçado à mão se uma secção não lhe servir.',
      'Os circuitos são gerados a partir de dados de mapa: confirme encerramentos e condições locais antes de sair, sobretudo em troços sem asfalto.',
    ],
    faqs: [
      {
        q: 'Posso escolher o desnível do circuito?',
        a: 'Sim. Define uma distância e um desnível aproximado e o planeador cria um circuito em torno deles.',
      },
      {
        q: 'Em que sentido devo fazer o circuito?',
        a: 'O PedalMap mostra o vento em relação à sua direção, o que ajuda a decidir se começa contra o vento ou regressa com ele.',
      },
    ],
    related: [
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas de bicicleta' },
      { to: '/pt/calcular-desnivel-rota-bicicleta', label: 'Calcular o desnível' },
      { to: '/ruta-circular-bicicleta', label: 'Ruta circular en bici (ES)' },
    ],
  },
  {
    path: '/pt/criar-rota-bicicleta',
    lang: 'pt',
    kind: 'intent',
    title: 'Criar uma rota de bicicleta online, passo a passo | PedalMap',
    description:
      'Crie uma rota de bicicleta no navegador: tipo de bicicleta, partida e chegada, subidas, piso, vento e exportação do GPX para o seu aparelho.',
    heading: 'Criar uma rota de bicicleta online',
    body: [
      'Criar uma rota leva poucos passos. Abra o planeador, escolha o tipo de bicicleta, marque a partida e a chegada e deixe o calculador sugerir um percurso adequado. Pode acrescentar pontos intermédios para o moldar.',
      'Antes de guardar, confira a distância, o desnível total, o perfil de altitude e a percentagem de asfalto e de piso não asfaltado. A previsão do vento em relação à sua direção ajuda a escolher o momento.',
      'Termine exportando o GPX para Garmin, Wahoo ou uma aplicação offline. Se parte de um percurso que já tem, importe o GPX e ajuste-o em vez de o desenhar de novo.',
      'O planeador usa dados de mapa abertos: confirme sempre encerramentos, terrenos privados e regras locais no próprio dia.',
    ],
    faqs: [
      {
        q: 'Que tipos de bicicleta são suportados?',
        a: 'Estrada, gravel, BTT, cidade e bicicleta elétrica.',
      },
      {
        q: 'Posso importar o meu próprio GPX?',
        a: 'Sim. Pode importar um percurso para rever o desnível e as estatísticas e exportá-lo de novo.',
      },
    ],
    related: [
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas de bicicleta' },
      { to: '/pt/rota-circular-bicicleta', label: 'Planear um circuito' },
      { to: '/crear-ruta-bicicleta', label: 'Crear ruta en bici (ES)' },
    ],
  },
  {
    path: '/pt/planeador-rotas-gravel',
    lang: 'pt',
    kind: 'intent',
    title: 'Planeador de rotas gravel: piso, desnível e GPX | PedalMap',
    description:
      'Planeie saídas de gravel com um perfil para pisos mistos: piso, desnível, vento e exportação GPX para Garmin ou Wahoo. Experimente grátis no navegador.',
    heading: 'Planeador de rotas gravel',
    body: [
      'O gravel está entre a estrada e o BTT: não é só asfalto, mas também não é trilho técnico. O perfil gravel do PedalMap favorece caminhos e vias mistas que fazem sentido para uma bicicleta de aventura.',
      'Planeie de um ponto a outro ou peça ao modo Objetivo um circuito por distância e desnível. Depois confira o piso e as subidas, e veja o vento antes de entrar em terreno aberto.',
      'Exporte o GPX para Garmin, Wahoo ou uma aplicação offline. O piso vem de dados de mapa abertos, por isso é uma referência: um caminho pode estar degradado, fechado ou ser privado. Confirme as condições locais antes de sair.',
    ],
    faqs: [
      {
        q: 'O piso indicado é garantido?',
        a: 'Não. Vem de dados de mapa abertos e serve de referência. Confirme o estado dos caminhos no local ou em fontes locais.',
      },
      {
        q: 'Posso exportar para o meu ciclocomputador?',
        a: 'Sim. Exporte um GPX e use-o em Garmin, Wahoo ou numa aplicação offline.',
      },
    ],
    related: [
      { to: '/pt/planeador-rotas-bicicleta', label: 'Planeador de rotas de bicicleta' },
      { to: '/pt/rotas-gravel-espanha', label: 'Rotas gravel em Espanha' },
      { to: '/planificador-rutas-gravel', label: 'Planificador gravel (ES)' },
    ],
  },
]
