import type { RankingIconKey } from '@/content/blogTypes'

/**
 * Catálogo de productos de los rankings, en los cinco idiomas oficiales de PedalMap.
 * Reglas: sin precios ni cifras de dinero, sin promesas ni superlativos de marca; el
 * orden de cada ranking responde a la utilidad práctica, no a la comisión. Los enlaces
 * son búsquedas en amazon.es (consulta en español) con el tag de afiliado.
 */
export type RankLang = 'es' | 'en' | 'fr' | 'pt' | 'ca'
type T = [name: string, why: string]

export interface CatalogItem {
  icon: RankingIconKey
  query: string
  es: T
  en: T
  fr: T
  pt: T
  ca: T
}

export const CATALOG: Record<string, CatalogItem> = {
  helmet: {
    icon: 'helmet',
    query: 'casco ciclismo homologado',
    es: ['Casco homologado', 'Es lo primero. Elige que ajuste bien y que esté homologado; cámbialo tras un golpe fuerte o cuando el fabricante lo indique.'],
    en: ['Certified helmet', 'It comes first. Choose one that fits well and is certified; replace it after a hard impact or when the manufacturer says so.'],
    fr: ['Casque homologué', 'C’est la priorité. Choisissez-le bien ajusté et homologué ; remplacez-le après un choc important ou quand le fabricant l’indique.'],
    pt: ['Capacete homologado', 'É a prioridade. Escolhe um que assente bem e esteja homologado; substitui-o após uma pancada forte ou quando o fabricante indicar.'],
    ca: ['Casc homologat', 'És el primer. Tria’n un que s’ajusti bé i estigui homologat; canvia’l després d’un cop fort o quan ho indiqui el fabricant.'],
  },
  rearlight: {
    icon: 'rearlight',
    query: 'luz trasera bicicleta recargable',
    es: ['Luz trasera', 'Te hace visible a los coches. Una trasera pequeña y recargable es suficiente para empezar.'],
    en: ['Rear light', 'It makes you visible to cars. A small rechargeable rear light is enough to start with.'],
    fr: ['Feu arrière', 'Il vous rend visible des voitures. Un petit feu arrière rechargeable suffit pour commencer.'],
    pt: ['Luz traseira', 'Torna-te visível para os carros. Uma luz traseira pequena e recarregável chega para começar.'],
    ca: ['Llum posterior', 'Et fa visible als cotxes. Una llum posterior petita i recarregable n’hi ha prou per començar.'],
  },
  frontlight: {
    icon: 'light',
    query: 'luz delantera bicicleta recargable',
    es: ['Luz delantera', 'Imprescindible si pedaleas con poca luz. Mejor con varios modos y batería suficiente para tu salida.'],
    en: ['Front light', 'Essential if you ride in low light. Prefer one with several modes and enough battery for your ride.'],
    fr: ['Éclairage avant', 'Indispensable si vous roulez avec peu de lumière. Préférez-le avec plusieurs modes et assez d’autonomie pour votre sortie.'],
    pt: ['Luz dianteira', 'Imprescindível se pedalas com pouca luz. Melhor com vários modos e bateria suficiente para a tua saída.'],
    ca: ['Llum davantera', 'Imprescindible si pedales amb poca llum. Millor amb diversos modes i bateria suficient per a la sortida.'],
  },
  lights: {
    icon: 'light',
    query: 'luces bicicleta recargables USB delantera trasera',
    es: ['Luces delantera y trasera recargables', 'Se usan en cualquier salida con poca luz y casi nadie las compra para sí mismo. Mira que sean recargables por USB y tengan varios modos.'],
    en: ['Rechargeable front and rear lights', 'Used on any ride in low light, and few people buy them for themselves. Look for USB charging and several modes.'],
    fr: ['Éclairages avant et arrière rechargeables', 'Utiles à chaque sortie par faible luminosité, et on les achète rarement pour soi. Cherchez une recharge USB et plusieurs modes.'],
    pt: ['Luzes dianteira e traseira recarregáveis', 'Usam-se em qualquer saída com pouca luz e quase ninguém as compra para si. Procura carregamento USB e vários modos.'],
    ca: ['Llums davantera i posterior recarregables', 'S’usen en qualsevol sortida amb poca llum i gairebé ningú se les compra. Mira que siguin recarregables per USB i amb diversos modes.'],
  },
  repair: {
    icon: 'repair',
    query: 'kit pinchazos bicicleta desmontables parches',
    es: ['Kit de pinchazos y desmontables', 'Resuelve el imprevisto más frecuente. Aprende a usarlo en casa antes de necesitarlo.'],
    en: ['Puncture repair kit and tyre levers', 'It solves the most common mishap. Learn to use it at home before you need it.'],
    fr: ['Kit de réparation et démonte-pneus', 'Il règle l’imprévu le plus fréquent. Apprenez à l’utiliser à la maison avant d’en avoir besoin.'],
    pt: ['Kit de furos e desmontadores', 'Resolve o imprevisto mais frequente. Aprende a usá-lo em casa antes de precisares.'],
    ca: ['Kit de punxades i desmuntadors', 'Resol l’imprevist més freqüent. Aprèn a fer-lo servir a casa abans de necessitar-lo.'],
  },
  pump: {
    icon: 'pump',
    query: 'mini bomba bicicleta portatil',
    es: ['Bomba portátil', 'Sin aire no hay salida. Comprueba que sea compatible con tus válvulas (presta o schrader).'],
    en: ['Portable pump', 'No air, no ride. Check that it works with your valves (Presta or Schrader).'],
    fr: ['Pompe portable', 'Sans air, pas de sortie. Vérifiez qu’elle convient à vos valves (Presta ou Schrader).'],
    pt: ['Bomba portátil', 'Sem ar não há saída. Confirma que é compatível com as tuas válvulas (Presta ou Schrader).'],
    ca: ['Bomba portàtil', 'Sense aire no hi ha sortida. Comprova que sigui compatible amb les teves vàlvules (Presta o Schrader).'],
  },
  tools: {
    icon: 'tools',
    query: 'multiherramienta bicicleta',
    es: ['Multiherramienta', 'Cubre los ajustes básicos de manillar, sillín y frenos con una sola pieza.'],
    en: ['Multi-tool', 'One compact piece covers the basic handlebar, saddle and brake adjustments.'],
    fr: ['Multi-outil', 'Une seule pièce couvre les réglages de base du guidon, de la selle et des freins.'],
    pt: ['Multiferramenta', 'Uma só peça cobre os ajustes básicos de guiador, selim e travões.'],
    ca: ['Multieina', 'Una sola peça cobreix els ajustos bàsics de manillar, selló i frens.'],
  },
  bottle: {
    icon: 'bottle',
    query: 'bidon bicicleta 750 ml',
    es: ['Bidón y portabidones', 'Hidratarte con regularidad mejora la salida. Revisa que el bidón encaje en el portabidones.'],
    en: ['Bottle and cage', 'Drinking regularly makes the ride better. Check that the bottle fits the cage.'],
    fr: ['Bidon et porte-bidon', 'Boire régulièrement améliore la sortie. Vérifiez que le bidon s’adapte au porte-bidon.'],
    pt: ['Bidão e porta-bidão', 'Hidratar-te com regularidade melhora a saída. Verifica que o bidão encaixa no porta-bidão.'],
    ca: ['Bidó i portabidons', 'Hidratar-te amb regularitat millora la sortida. Revisa que el bidó encaixi al portabidons.'],
  },
  lock: {
    icon: 'lock',
    query: 'candado bicicleta antirrobo',
    es: ['Candado', 'Si la dejas en la calle, no ahorres aquí. Un candado en U o de cadena resistente es mejor que uno ligero para el día a día.'],
    en: ['Lock', 'If you leave the bike on the street, do not cut corners here. A sturdy U-lock or chain beats a light one for daily use.'],
    fr: ['Antivol', 'Si vous laissez le vélo dans la rue, ne faites pas d’économies ici. Un antivol en U ou une chaîne robuste vaut mieux qu’un modèle léger au quotidien.'],
    pt: ['Cadeado', 'Se deixas a bicicleta na rua, não poupes aqui. Um cadeado em U ou de corrente resistente é melhor que um leve no dia a dia.'],
    ca: ['Cadenat', 'Si la deixes al carrer, no estalviïs aquí. Un cadenat en U o de cadena resistent és millor que un de lleuger per al dia a dia.'],
  },
  windbreaker: {
    icon: 'jacket',
    query: 'cortavientos ciclismo plegable',
    es: ['Cortavientos plegable', 'Ocupa poco y mejora una bajada fría o un cambio de tiempo.'],
    en: ['Packable windbreaker', 'It takes little space and makes a cold descent or a change in the weather far easier.'],
    fr: ['Coupe-vent pliable', 'Il prend peu de place et change une descente froide ou un changement de météo.'],
    pt: ['Corta-vento dobrável', 'Ocupa pouco espaço e melhora uma descida fria ou uma mudança de tempo.'],
    ca: ['Tallavents plegable', 'Ocupa poc i millora una baixada freda o un canvi de temps.'],
  },
  phonemount: {
    icon: 'phone',
    query: 'soporte movil bicicleta manillar',
    es: ['Soporte de móvil para el manillar', 'Cómodo para seguir la ruta sin sacar el teléfono del bolsillo. Verifica el diámetro del manillar y el tamaño del móvil.'],
    en: ['Handlebar phone mount', 'Handy to follow the route without taking the phone out of your pocket. Check the handlebar diameter and the phone size.'],
    fr: ['Support de téléphone pour guidon', 'Pratique pour suivre l’itinéraire sans sortir le téléphone de la poche. Vérifiez le diamètre du guidon et la taille du téléphone.'],
    pt: ['Suporte de telemóvel para o guiador', 'Cómodo para seguir a rota sem tirar o telemóvel do bolso. Verifica o diâmetro do guiador e o tamanho do telemóvel.'],
    ca: ['Suport de mòbil per al manillar', 'Còmode per seguir la ruta sense treure el telèfon de la butxaca. Verifica el diàmetre del manillar i la mida del mòbil.'],
  },
  gloves: {
    icon: 'gloves',
    query: 'guantes ciclismo',
    es: ['Guantes de ciclismo', 'Se notan en salidas largas y en las caídas. Lo importante es la talla.'],
    en: ['Cycling gloves', 'You notice them on long rides and in falls. Size is what matters most.'],
    fr: ['Gants de vélo', 'On les remarque en sortie longue et lors des chutes. L’essentiel, c’est la taille.'],
    pt: ['Luvas de ciclismo', 'Notam-se nas saídas longas e nas quedas. O importante é o tamanho.'],
    ca: ['Guants de ciclisme', 'Es noten en sortides llargues i en les caigudes. El més important és la talla.'],
  },
  thermal: {
    icon: 'thermal',
    query: 'calcetines ciclismo manguitos termicos',
    es: ['Calcetines y manguitos térmicos', 'Pasan desapercibidos y se agradecen en invierno. Elige tejidos transpirables.'],
    en: ['Thermal socks and arm warmers', 'They go unnoticed and are appreciated in winter. Choose breathable fabrics.'],
    fr: ['Chaussettes et manchettes thermiques', 'Elles passent inaperçues et se révèlent précieuses en hiver. Choisissez des tissus respirants.'],
    pt: ['Meias e manguitos térmicos', 'Passam despercebidos e agradecem-se no inverno. Escolhe tecidos respiráveis.'],
    ca: ['Mitjons i maniguets tèrmics', 'Passen desapercebuts i s’agraeixen a l’hivern. Tria teixits transpirables.'],
  },
  hydrationpack: {
    icon: 'backpack',
    query: 'mochila hidratacion ciclismo',
    es: ['Mochila de hidratación o riñonera ligera', 'Para quien lleva comida, cortavientos y herramientas. Depende de cómo le guste cargar: pregunta antes.'],
    en: ['Hydration pack or light waist pack', 'For anyone who carries food, a windbreaker and tools. It depends on how they like to carry things: ask first.'],
    fr: ['Sac d’hydratation ou banane légère', 'Pour qui emporte nourriture, coupe-vent et outils. Cela dépend de sa façon de porter : demandez d’abord.'],
    pt: ['Mochila de hidratação ou bolsa de cintura leve', 'Para quem leva comida, corta-vento e ferramentas. Depende de como gosta de levar a carga: pergunta antes.'],
    ca: ['Motxilla d’hidratació o butxaca de cintura lleugera', 'Per a qui porta menjar, tallavents i eines. Depèn de com li agradi carregar: pregunta abans.'],
  },
  sampler: {
    icon: 'bar',
    query: 'geles barritas energeticas ciclismo surtido',
    es: ['Geles y barritas para probar', 'Un pequeño surtido permite descubrir qué tolera cada uno. Pregunta por alergias o intolerancias antes de comprar.'],
    en: ['Gels and bars to try', 'A small assortment lets you find out what you tolerate. Ask about allergies or intolerances before buying.'],
    fr: ['Gels et barres à essayer', 'Un petit assortiment permet de découvrir ce que l’on tolère. Renseignez-vous sur les allergies ou intolérances avant d’acheter.'],
    pt: ['Géis e barras para experimentar', 'Um pequeno sortido permite descobrir o que se tolera. Pergunta por alergias ou intolerâncias antes de comprar.'],
    ca: ['Gels i barretes per provar', 'Un petit assortit permet descobrir què tolera cadascú. Pregunta per al·lèrgies o intoleràncies abans de comprar.'],
  },
  tubeless: {
    icon: 'repair',
    query: 'kit reparacion tubeless bicicleta mechas',
    es: ['Kit de reparación para tubeless o cámara', 'El imprevisto más probable. Si llevas tubeless, añade mechas y una cámara de repuesto.'],
    en: ['Tubeless or tube repair kit', 'The most likely mishap. If you run tubeless, add plugs and a spare tube.'],
    fr: ['Kit de réparation tubeless ou chambre', 'L’imprévu le plus probable. En tubeless, ajoutez des mèches et une chambre de rechange.'],
    pt: ['Kit de reparação para tubeless ou câmara', 'O imprevisto mais provável. Se usas tubeless, junta mechas e uma câmara de reserva.'],
    ca: ['Kit de reparació per a tubeless o cambra', 'L’imprevist més probable. Si portes tubeless, afegeix metxes i una cambra de recanvi.'],
  },
  quicklink: {
    icon: 'tools',
    query: 'multiherramienta bicicleta eslabon rapido cadena',
    es: ['Multiherramienta con eslabón rápido', 'En tramos aislados, un eslabón rápido y las llaves correctas valen mucho.'],
    en: ['Multi-tool with quick link', 'On remote stretches, a quick link and the right keys are worth a lot.'],
    fr: ['Multi-outil avec maillon rapide', 'Sur les tronçons isolés, un maillon rapide et les bonnes clés valent beaucoup.'],
    pt: ['Multiferramenta com elo rápido', 'Em troços isolados, um elo rápido e as chaves certas valem muito.'],
    ca: ['Multieina amb baula ràpida', 'En trams aïllats, una baula ràpida i les claus adequades valen molt.'],
  },
  saddlebag: {
    icon: 'bag',
    query: 'bolsa sillin bicicleta gravel',
    es: ['Bolsa de sillín o de cuadro', 'Para llevar herramientas y comida sin mochila. Comprueba que no roce con el neumático.'],
    en: ['Saddle bag or frame bag', 'To carry tools and food without a backpack. Check that it does not rub the tyre.'],
    fr: ['Sacoche de selle ou de cadre', 'Pour emporter outils et nourriture sans sac à dos. Vérifiez qu’elle ne frotte pas le pneu.'],
    pt: ['Bolsa de selim ou de quadro', 'Para levar ferramentas e comida sem mochila. Confirma que não roça no pneu.'],
    ca: ['Bossa de selló o de quadre', 'Per portar eines i menjar sense motxilla. Comprova que no ressegui amb el pneumàtic.'],
  },
  gravelbottles: {
    icon: 'bottle',
    query: 'bidon bicicleta mochila hidratacion ciclismo',
    es: ['Bidones o mochila de hidratación', 'En pista puede no haber fuentes. Lleva más agua de la que crees necesitar.'],
    en: ['Bottles or hydration pack', 'On tracks there may be no taps. Carry more water than you think you need.'],
    fr: ['Bidons ou sac d’hydratation', 'Sur les pistes, il peut ne pas y avoir de fontaines. Emportez plus d’eau que vous ne le pensez.'],
    pt: ['Bidões ou mochila de hidratação', 'Em caminhos pode não haver fontes. Leva mais água do que julgas precisar.'],
    ca: ['Bidons o motxilla d’hidratació', 'En pistes pot no haver-hi fonts. Porta més aigua de la que creus necessitar.'],
  },
  gravelwind: {
    icon: 'gloves',
    query: 'guantes ciclismo cortavientos plegable',
    es: ['Cortavientos y guantes', 'La temperatura cambia en cuanto subes o bajas. Elige prendas plegables.'],
    en: ['Windbreaker and gloves', 'The temperature changes as soon as you climb or descend. Choose packable layers.'],
    fr: ['Coupe-vent et gants', 'La température change dès que l’on monte ou descend. Choisissez des vêtements pliables.'],
    pt: ['Corta-vento e luvas', 'A temperatura muda assim que subes ou desces. Escolhe peças dobráveis.'],
    ca: ['Tallavents i guants', 'La temperatura canvia tan bon punt puges o baixes. Tria peces plegables.'],
  },
  water: {
    icon: 'bottle',
    query: 'bidon bicicleta 750 ml',
    es: ['Bidón con agua', 'Es la base de cualquier salida. En salidas largas o con calor, lleva dos o planea fuentes en la ruta.'],
    en: ['Bottle of water', 'The basis of any ride. On long or hot rides, carry two or plan water stops along the route.'],
    fr: ['Bidon d’eau', 'C’est la base de toute sortie. En sortie longue ou par temps chaud, emportez-en deux ou prévoyez des fontaines.'],
    pt: ['Bidão com água', 'É a base de qualquer saída. Em saídas longas ou com calor, leva dois ou planeia fontes na rota.'],
    ca: ['Bidó amb aigua', 'És la base de qualsevol sortida. En sortides llargues o amb calor, porta’n dos o planifica fonts a la ruta.'],
  },
  bars: {
    icon: 'bar',
    query: 'barritas energeticas ciclismo',
    es: ['Barritas energéticas', 'Fáciles de llevar y de comer pedaleando. Evita las muy densas en fibra y grasa durante el esfuerzo.'],
    en: ['Energy bars', 'Easy to carry and to eat while riding. Avoid very dense, high-fibre or high-fat ones during hard efforts.'],
    fr: ['Barres énergétiques', 'Faciles à emporter et à manger en roulant. Évitez celles très riches en fibres et en graisses pendant l’effort.'],
    pt: ['Barras energéticas', 'Fáceis de levar e de comer a pedalar. Evita as muito densas em fibra e gordura durante o esforço.'],
    ca: ['Barretes energètiques', 'Fàcils de portar i de menjar pedalant. Evita les molt denses en fibra i greix durant l’esforç.'],
  },
  gels: {
    icon: 'gel',
    query: 'geles energeticos ciclismo',
    es: ['Geles de carbohidratos', 'Dosis compacta para salidas largas o intensas. Pruébalos antes de la salida importante y bebe agua con ellos.'],
    en: ['Carbohydrate gels', 'A compact dose for long or hard rides. Try them before the big day and drink water with them.'],
    fr: ['Gels de glucides', 'Une dose compacte pour les sorties longues ou intenses. Testez-les avant la sortie importante et buvez de l’eau avec.'],
    pt: ['Géis de hidratos de carbono', 'Dose compacta para saídas longas ou intensas. Experimenta-os antes da saída importante e bebe água com eles.'],
    ca: ['Gels de carbohidrats', 'Dosi compacta per a sortides llargues o intenses. Prova’ls abans de la sortida important i beu aigua amb ells.'],
  },
  drinkmix: {
    icon: 'drink',
    query: 'bebida isotonica polvo ciclismo',
    es: ['Bebida isotónica o de carbohidratos en polvo', 'Combina líquido y energía en el bidón. Útil con calor y en rutas largas.'],
    en: ['Isotonic or carbohydrate drink mix', 'It combines fluid and energy in the bottle. Useful in the heat and on long routes.'],
    fr: ['Boisson isotonique ou de glucides en poudre', 'Elle associe liquide et énergie dans le bidon. Utile par forte chaleur et sur les longues routes.'],
    pt: ['Bebida isotónica ou de hidratos em pó', 'Combina líquido e energia no bidão. Útil com calor e em rotas longas.'],
    ca: ['Beguda isotònica o de carbohidrats en pols', 'Combina líquid i energia al bidó. Útil amb calor i en rutes llargues.'],
  },
  electrolytes: {
    icon: 'drink',
    query: 'electrolitos sobres tabletas deporte',
    es: ['Electrolitos en sobres o tabletas', 'Pueden interesar con calor o mucha sudoración. No hacen falta en salidas cortas y frescas.'],
    en: ['Electrolyte sachets or tablets', 'They can matter in the heat or when you sweat a lot. Not needed on short, cool rides.'],
    fr: ['Électrolytes en sachets ou comprimés', 'Ils peuvent compter par forte chaleur ou en cas de forte transpiration. Inutiles en sortie courte et fraîche.'],
    pt: ['Eletrólitos em saquetas ou pastilhas', 'Podem interessar com calor ou muito suor. Não são precisos em saídas curtas e frescas.'],
    ca: ['Electròlits en sobres o tauletes', 'Poden interessar amb calor o molta suor. No fan falta en sortides curtes i fresques.'],
  },
  nuts: {
    icon: 'seed',
    query: 'datiles frutos secos deporte',
    es: ['Frutos secos y dátiles', 'Opción de comida real fácil de llevar. Revisa alergias propias antes de comprarlos.'],
    en: ['Nuts and dates', 'A real-food option that is easy to carry. Check your own allergies before buying.'],
    fr: ['Fruits secs et dattes', 'Une option de vraie nourriture facile à emporter. Vérifiez vos allergies avant d’acheter.'],
    pt: ['Frutos secos e tâmaras', 'Opção de comida a sério fácil de levar. Confirma as tuas alergias antes de comprar.'],
    ca: ['Fruits secs i dàtils', 'Opció de menjar real fàcil de portar. Revisa les teves al·lèrgies abans de comprar.'],
  },
  foodbag: {
    icon: 'bag',
    query: 'bolsa cuadro bicicleta comida',
    es: ['Bolsa de cuadro para comida', 'Evita rebuscar en los bolsillos en marcha y mantiene la comida a mano.'],
    en: ['Top-tube food bag', 'It saves rummaging through pockets while riding and keeps food within reach.'],
    fr: ['Sacoche de cadre pour la nourriture', 'Elle évite de fouiller les poches en roulant et garde la nourriture à portée de main.'],
    pt: ['Bolsa de quadro para comida', 'Evita remexer nos bolsos em andamento e mantém a comida à mão.'],
    ca: ['Bossa de quadre per al menjar', 'Evita regirar les butxaques en marxa i té el menjar a mà.'],
  },
  vest: {
    icon: 'jacket',
    query: 'chaleco reflectante ciclismo',
    es: ['Chaleco o prenda reflectante', 'Se ve de lejos al anochecer y es ligero. Ponlo siempre que salgas con poca luz.'],
    en: ['Reflective vest or layer', 'It is seen from far away at dusk and weighs little. Wear it whenever you ride in low light.'],
    fr: ['Gilet ou vêtement réfléchissant', 'Il se voit de loin à la tombée de la nuit et pèse peu. Portez-le dès que la luminosité baisse.'],
    pt: ['Colete ou peça refletora', 'Vê-se de longe ao entardecer e pesa pouco. Usa-o sempre que saias com pouca luz.'],
    ca: ['Armilla o peça reflectant', 'Es veu de lluny al vespre i pesa poc. Posa-te-la sempre que surtis amb poca llum.'],
  },
  mirror: {
    icon: 'tools',
    query: 'espejo retrovisor bicicleta',
    es: ['Espejo retrovisor', 'Ayuda a ver lo que viene por detrás sin girar la cabeza. Revisa que encaje en tu manillar o casco.'],
    en: ['Rear-view mirror', 'It helps you see what is coming from behind without turning your head. Check that it fits your handlebar or helmet.'],
    fr: ['Rétroviseur', 'Il aide à voir ce qui arrive derrière sans tourner la tête. Vérifiez qu’il s’adapte à votre guidon ou à votre casque.'],
    pt: ['Espelho retrovisor', 'Ajuda a ver o que vem por trás sem rodar a cabeça. Confirma que encaixa no guiador ou no capacete.'],
    ca: ['Mirall retrovisor', 'Ajuda a veure què ve per darrere sense girar el cap. Revisa que encaixi al manillar o al casc.'],
  },
  bell: {
    icon: 'tools',
    query: 'timbre bicicleta',
    es: ['Timbre', 'Avisa a peatones y otros ciclistas en vías compartidas. Pequeño y de uso diario.'],
    en: ['Bell', 'It warns pedestrians and other riders on shared paths. Small and used daily.'],
    fr: ['Sonnette', 'Elle prévient piétons et autres cyclistes sur les voies partagées. Petite et utile au quotidien.'],
    pt: ['Campainha', 'Avisa peões e outros ciclistas em vias partilhadas. Pequena e de uso diário.'],
    ca: ['Timbre', 'Avisa vianants i altres ciclistes en vies compartides. Petit i d’ús diari.'],
  },
  glasses: {
    icon: 'glasses',
    query: 'gafas ciclismo lentes intercambiables',
    es: ['Gafas de ciclismo', 'Protegen de insectos, polvo y sol. Las de lentes intercambiables sirven para distintas luces.'],
    en: ['Cycling glasses', 'They protect from insects, dust and sun. Interchangeable lenses cope with different light.'],
    fr: ['Lunettes de vélo', 'Elles protègent des insectes, de la poussière et du soleil. Les verres interchangeables s’adaptent à la lumière.'],
    pt: ['Óculos de ciclismo', 'Protegem de insetos, pó e sol. As de lentes intercambiáveis servem para diferentes luzes.'],
    ca: ['Ulleres de ciclisme', 'Protegeixen d’insectes, pols i sol. Les de lents intercanviables serveixen per a llums diferents.'],
  },
  winterjacket: {
    icon: 'jacket',
    query: 'chaqueta ciclismo invierno termica',
    es: ['Chaqueta térmica de invierno', 'Es la prenda que más cambia la salida. Prioriza que corte el viento y deje transpirar.'],
    en: ['Thermal winter jacket', 'The garment that changes a ride the most. Prioritise wind protection and breathability.'],
    fr: ['Veste thermique d’hiver', 'C’est le vêtement qui change le plus la sortie. Privilégiez la protection contre le vent et la respirabilité.'],
    pt: ['Casaco térmico de inverno', 'É a peça que mais muda a saída. Prioriza que corte o vento e deixe transpirar.'],
    ca: ['Jaqueta tèrmica d’hivern', 'És la peça que més canvia la sortida. Prioritza que talli el vent i deixi transpirar.'],
  },
  wintergloves: {
    icon: 'gloves',
    query: 'guantes ciclismo invierno largos',
    es: ['Guantes largos de invierno', 'Las manos son lo primero que se enfría. Que dejen mover los dedos para frenar y cambiar.'],
    en: ['Long winter gloves', 'Hands are the first thing to get cold. They should let your fingers move to brake and shift.'],
    fr: ['Gants longs d’hiver', 'Les mains sont les premières à se refroidir. Ils doivent laisser bouger les doigts pour freiner et changer de vitesse.'],
    pt: ['Luvas compridas de inverno', 'As mãos são as primeiras a arrefecer. Devem deixar mexer os dedos para travar e mudar.'],
    ca: ['Guants llargs d’hivern', 'Les mans són el primer que es refreda. Que deixin moure els dits per frenar i canviar.'],
  },
  thermalcap: {
    icon: 'thermal',
    query: 'gorro termico ciclismo casco',
    es: ['Gorro fino bajo el casco', 'Casi no ocupa y evita enfriarte la cabeza y las orejas en bajadas frías.'],
    en: ['Thin cap under the helmet', 'It takes almost no space and keeps your head and ears from chilling on cold descents.'],
    fr: ['Bonnet fin sous le casque', 'Il ne prend presque aucune place et évite d’avoir froid à la tête et aux oreilles en descente.'],
    pt: ['Gorro fino sob o capacete', 'Quase não ocupa espaço e evita que a cabeça e as orelhas arrefeçam nas descidas frias.'],
    ca: ['Gorra fina sota el casc', 'Gairebé no ocupa i evita que et refredis el cap i les orelles en baixades fredes.'],
  },
  overshoes: {
    icon: 'thermal',
    query: 'cubrezapatillas ciclismo invierno',
    es: ['Cubrezapatillas', 'Los pies se enfrían y se mojan rápido. Unos cubrezapatillas mejoran mucho las salidas de invierno.'],
    en: ['Shoe covers', 'Feet get cold and wet quickly. Shoe covers make winter rides much better.'],
    fr: ['Sur-chaussures', 'Les pieds se refroidissent et se mouillent vite. Des sur-chaussures améliorent beaucoup les sorties hivernales.'],
    pt: ['Cobre-sapatilhas', 'Os pés arrefecem e molham-se depressa. Uns cobre-sapatilhas melhoram muito as saídas de inverno.'],
    ca: ['Cobrebotes', 'Els peus es refreden i es mullen de pressa. Uns cobrebotes milloren molt les sortides d’hivern.'],
  },
  legwarmers: {
    icon: 'thermal',
    query: 'perneras termicas ciclismo',
    es: ['Perneras térmicas', 'Permiten usar el culotte corto casi todo el año y se quitan si sube la temperatura.'],
    en: ['Thermal leg warmers', 'They let you wear shorts most of the year and come off if it warms up.'],
    fr: ['Jambières thermiques', 'Elles permettent de garder le cuissard court presque toute l’année et s’enlèvent s’il fait plus doux.'],
    pt: ['Perneiras térmicas', 'Permitem usar o calção curto quase todo o ano e tiram-se se a temperatura subir.'],
    ca: ['Cuixeres tèrmiques', 'Permeten fer servir el culot curt gairebé tot l’any i es treuen si puja la temperatura.'],
  },
  framebag: {
    icon: 'bag',
    query: 'bolsa de cuadro bikepacking',
    es: ['Bolsa de cuadro', 'Aprovecha el hueco del triángulo para lo pesado y lo que usas poco. Mide tu cuadro antes de comprar.'],
    en: ['Frame bag', 'Uses the frame triangle for heavy items and things you rarely need. Measure your frame before buying.'],
    fr: ['Sacoche de cadre', 'Elle exploite le triangle du cadre pour le lourd et ce dont on se sert peu. Mesurez votre cadre avant d’acheter.'],
    pt: ['Bolsa de quadro', 'Aproveita o triângulo do quadro para o que é pesado e se usa pouco. Mede o teu quadro antes de comprar.'],
    ca: ['Bossa de quadre', 'Aprofita el triangle del quadre per al que és pesat i s’usa poc. Mesura el quadre abans de comprar.'],
  },
  bikepackingseat: {
    icon: 'bag',
    query: 'bolsa sillin bikepacking',
    es: ['Bolsa de sillín grande', 'Para ropa y el saco ligero. Comprueba que quede firme y no balancee.'],
    en: ['Large saddle bag', 'For clothes and a light sleeping bag. Check that it sits firmly and does not sway.'],
    fr: ['Grande sacoche de selle', 'Pour les vêtements et un sac de couchage léger. Vérifiez qu’elle tient bien et ne balance pas.'],
    pt: ['Bolsa de selim grande', 'Para roupa e um saco-cama leve. Confirma que fica firme e não balança.'],
    ca: ['Bossa de selló gran', 'Per a la roba i un sac lleuger. Comprova que quedi ferma i no es balancegi.'],
  },
  handlebarbag: {
    icon: 'bag',
    query: 'bolsa manillar bikepacking',
    es: ['Bolsa de manillar', 'Deja a mano lo que usas a menudo. Revisa que no tape luces ni cables.'],
    en: ['Handlebar bag', 'Keeps frequently used items at hand. Check that it does not block lights or cables.'],
    fr: ['Sacoche de guidon', 'Garde à portée de main ce qu’on utilise souvent. Vérifiez qu’elle ne cache ni éclairage ni câbles.'],
    pt: ['Bolsa de guiador', 'Deixa à mão o que usas com frequência. Verifica que não tapa luzes nem cabos.'],
    ca: ['Bossa de manillar', 'Deixa a mà el que fas servir sovint. Revisa que no tapi llums ni cables.'],
  },
  powerbank: {
    icon: 'phone',
    query: 'bateria externa power bank ligera',
    es: ['Batería externa', 'Mantiene el móvil o el ciclocomputador cargados en rutas largas. Elige una ligera con el cable adecuado.'],
    en: ['Power bank', 'Keeps the phone or bike computer charged on long rides. Pick a light one with the right cable.'],
    fr: ['Batterie externe', 'Garde téléphone ou compteur chargés sur les longues sorties. Choisissez-en une légère avec le bon câble.'],
    pt: ['Bateria externa', 'Mantém o telemóvel ou o ciclocomputador carregados em rotas longas. Escolhe uma leve com o cabo certo.'],
    ca: ['Bateria externa', 'Manté el mòbil o el ciclocomputador carregats en rutes llargues. Tria’n una lleugera amb el cable adequat.'],
  },
  cyclecomputer: {
    icon: 'phone',
    query: 'ciclocomputador gps bicicleta',
    es: ['Ciclocomputador con GPS', 'Si sigues rutas GPX, es cómodo y con buena batería. Comprueba que admita archivos GPX.'],
    en: ['GPS bike computer', 'If you follow GPX routes it is convenient and lasts long. Check that it accepts GPX files.'],
    fr: ['Compteur GPS', 'Si vous suivez des itinéraires GPX, il est pratique et a une bonne autonomie. Vérifiez qu’il accepte les fichiers GPX.'],
    pt: ['Ciclocomputador com GPS', 'Se segues rotas GPX, é cómodo e tem boa bateria. Confirma que aceita ficheiros GPX.'],
    ca: ['Ciclocomputador amb GPS', 'Si segueixes rutes GPX, és còmode i amb bona bateria. Comprova que admeti arxius GPX.'],
  },
  waterproofcase: {
    icon: 'phone',
    query: 'funda impermeable movil bicicleta',
    es: ['Funda impermeable para el móvil', 'Protege el teléfono de lluvia y sudor. Que permita usar la pantalla táctil.'],
    en: ['Waterproof phone case', 'Protects the phone from rain and sweat. It should still allow touchscreen use.'],
    fr: ['Housse étanche pour téléphone', 'Protège le téléphone de la pluie et de la sueur. Elle doit permettre d’utiliser l’écran tactile.'],
    pt: ['Capa impermeável para o telemóvel', 'Protege o telemóvel da chuva e do suor. Deve permitir usar o ecrã tátil.'],
    ca: ['Funda impermeable per al mòbil', 'Protegeix el telèfon de la pluja i la suor. Que permeti usar la pantalla tàctil.'],
  },
}

export interface RankingDef {
  id: string
  /** Slug por idioma (sin prefijo). es es el slug de /blog/. */
  slugs: Record<RankLang, string>
  items: string[]
  /** Título, descripción, H1, introducción y cierre por idioma. */
  meta: Record<RankLang, { title: string; description: string; heading: string; intro: string[]; closing: string[] }>
}

export const RANKINGS: RankingDef[] = [
  {
    id: 'gifts',
    slugs: {
      es: 'regalos-para-ciclistas',
      en: 'gifts-for-cyclists',
      fr: 'cadeaux-pour-cyclistes',
      pt: 'presentes-para-ciclistas',
      ca: 'regals-per-a-ciclistes',
    },
    items: ['lights', 'repair', 'pump', 'gloves', 'bottle', 'phonemount', 'lock', 'thermal', 'hydrationpack', 'sampler'],
    meta: {
      es: { title: '', description: '', heading: '', intro: [], closing: [] },
      en: {
        title: 'Gifts for cyclists: 10 useful ideas they will really use | PedalMap',
        description: '10 gift ideas for cyclists ranked by usefulness: lights, tools, a bottle, gloves and more. What to buy for someone who rides.',
        heading: 'Gifts for cyclists: 10 useful ideas',
        intro: [
          'If you are buying for someone who rides, aim for things that **wear out, get lost or are missed**. This ranking orders the ideas by how useful they are to someone who pedals often.',
          'The order does not depend on brands or commissions: it scores how much each item is used on a ride and what problem it avoids. Before buying, confirm the size and bike type (road, gravel, mountain or city), because some accessories are not interchangeable.',
        ],
        closing: [
          'If you do not know what they are missing, gift consumables or universal accessories (lights, a bottle, gels) and avoid technical clothing without knowing the size. A gift card from a bike shop is also a safe choice.',
          'A good complement is a planned route: build a loop with the PedalMap planner and give them the plan for a new ride near home.',
        ],
      },
      fr: {
        title: 'Cadeaux pour cyclistes : 10 idées utiles qui servent vraiment | PedalMap',
        description: '10 idées de cadeaux pour cyclistes classées par utilité : éclairage, outils, bidon, gants et plus. Quoi offrir à quelqu’un qui roule.',
        heading: 'Cadeaux pour cyclistes : 10 idées utiles',
        intro: [
          'Si vous offrez un cadeau à quelqu’un qui roule, visez ce qui **s’use, se perd ou manque**. Ce classement ordonne les idées selon leur utilité pour qui pédale souvent.',
          'L’ordre ne dépend ni des marques ni des commissions : il note l’usage à chaque sortie et le problème évité. Avant d’acheter, vérifiez la taille et le type de vélo (route, gravel, VTT ou ville), car certains accessoires ne sont pas interchangeables.',
        ],
        closing: [
          'Si vous ne savez pas ce qui lui manque, offrez des consommables ou des accessoires universels (éclairage, bidon, gels) et évitez les vêtements techniques sans connaître la taille. Une carte cadeau d’un magasin de vélo est aussi un choix sûr.',
          'Un bon complément : un itinéraire préparé. Créez une boucle avec le planificateur PedalMap et offrez le plan d’une nouvelle sortie près de chez lui.',
        ],
      },
      pt: {
        title: 'Presentes para ciclistas: 10 ideias úteis que se usam a sério | PedalMap',
        description: '10 ideias de presentes para ciclistas por ordem de utilidade: luzes, ferramentas, bidão, luvas e mais. O que comprar a quem pedala.',
        heading: 'Presentes para ciclistas: 10 ideias úteis',
        intro: [
          'Se vais oferecer algo a quem pedala, acerta no que **se gasta, se perde ou faz falta**. Este ranking ordena as ideias pela utilidade prática para quem anda de bicicleta com frequência.',
          'A ordem não depende de marcas nem de comissões: pontua o uso em cada saída e o problema que evita. Antes de comprar, confirma o tamanho e o tipo de bicicleta (estrada, gravel, montanha ou cidade), porque alguns acessórios não são intercambiáveis.',
        ],
        closing: [
          'Se não sabes o que lhe falta, oferece consumíveis ou acessórios universais (luzes, bidão, géis) e evita roupa técnica sem saber o tamanho. Um cartão-presente de uma loja de ciclismo também é uma opção segura.',
          'Um bom complemento é uma rota preparada: cria uma rota circular com o planeador do PedalMap e oferece o plano de uma saída nova perto de casa.',
        ],
      },
      ca: {
        title: 'Regals per a ciclistes: 10 idees útils que s’usen de debò | PedalMap',
        description: '10 idees de regals per a ciclistes ordenades per utilitat: llums, eines, bidó, guants i més. Què comprar a qui surt en bici.',
        heading: 'Regals per a ciclistes: 10 idees útils',
        intro: [
          'Si regales alguna cosa a qui surt en bici, encerta amb allò que **es gasta, es perd o es troba a faltar**. Aquest rànquing ordena les idees per utilitat pràctica per a qui pedala sovint.',
          'L’ordre no depèn de marques ni de comissions: puntua l’ús en cada sortida i el problema que evita. Abans de comprar, confirma la talla i el tipus de bici (carretera, gravel, muntanya o ciutat), perquè alguns accessoris no són intercanviables.',
        ],
        closing: [
          'Si no saps què li falta, regala consumibles o accessoris universals (llums, bidó, gels) i evita la roba tècnica sense saber la talla. Una targeta regal d’una botiga de ciclisme també és una opció segura.',
          'Un bon complement és una ruta preparada: crea una ruta circular amb el planificador de PedalMap i regala-li el pla d’una sortida nova a prop de casa.',
        ],
      },
    },
  },
  {
    id: 'essentials',
    slugs: {
      es: 'accesorios-bicicleta-imprescindibles',
      en: 'essential-bike-accessories',
      fr: 'accessoires-velo-indispensables',
      pt: 'acessorios-bicicleta-essenciais',
      ca: 'accessoris-bicicleta-imprescindibles',
    },
    items: ['helmet', 'rearlight', 'frontlight', 'repair', 'pump', 'tools', 'bottle', 'lock', 'windbreaker', 'phonemount'],
    meta: {
      es: { title: '', description: '', heading: '', intro: [], closing: [] },
      en: {
        title: 'Essential bike accessories: the 10 to buy first | PedalMap',
        description: 'The 10 essential bike accessories ranked by priority: helmet, lights, repair kit, pump, bottle and more. What to buy first.',
        heading: 'Essential bike accessories: 10 to buy first',
        intro: [
          'Starting out, it is easy to spend on the wrong things. This ranking orders the accessories by **priority of use**: first what keeps you safe, then what gets you home, then what makes riding more comfortable.',
          'The order is practical, not commercial. Confirm compatibility (valves, handlebar diameter, bottle cage) before buying.',
        ],
        closing: [
          'Do not buy everything at once. Start with the helmet and lights, add the repair kit and pump, and then fill the rest as your rides get longer.',
          'Once equipped, plan the route: the PedalMap planner shows climbs, wind and distance before you leave.',
        ],
      },
      fr: {
        title: 'Accessoires vélo indispensables : les 10 à acheter en premier | PedalMap',
        description: 'Les 10 accessoires vélo indispensables classés par priorité : casque, éclairage, kit de réparation, pompe, bidon et plus.',
        heading: 'Accessoires vélo indispensables : 10 à acheter d’abord',
        intro: [
          'Quand on débute, on dépense facilement au mauvais endroit. Ce classement ordonne les accessoires par **priorité d’usage** : d’abord ce qui protège, ensuite ce qui vous ramène à la maison, puis ce qui rend la sortie plus confortable.',
          'L’ordre est pratique, pas commercial. Vérifiez la compatibilité (valves, diamètre du guidon, porte-bidon) avant d’acheter.',
        ],
        closing: [
          'N’achetez pas tout d’un coup. Commencez par le casque et l’éclairage, ajoutez le kit de réparation et la pompe, puis complétez au fil des sorties plus longues.',
          'Une fois équipé, préparez l’itinéraire : le planificateur PedalMap montre les montées, le vent et la distance avant le départ.',
        ],
      },
      pt: {
        title: 'Acessórios de bicicleta essenciais: os 10 a comprar primeiro | PedalMap',
        description: 'Os 10 acessórios de bicicleta essenciais por ordem de prioridade: capacete, luzes, kit de reparação, bomba, bidão e mais.',
        heading: 'Acessórios de bicicleta essenciais: 10 a comprar primeiro',
        intro: [
          'Quando se começa, é fácil gastar no que não importa. Este ranking ordena os acessórios por **prioridade de uso**: primeiro o que protege, depois o que te leva para casa, e por fim o que torna a saída mais cómoda.',
          'A ordem é prática, não comercial. Confirma a compatibilidade (válvulas, diâmetro do guiador, porta-bidão) antes de comprar.',
        ],
        closing: [
          'Não compres tudo de uma vez. Começa pelo capacete e pelas luzes, junta o kit de reparação e a bomba, e completa o resto à medida que as saídas forem mais longas.',
          'Já equipado, planeia a rota: o planeador do PedalMap mostra subidas, vento e distância antes de saíres.',
        ],
      },
      ca: {
        title: 'Accessoris de bicicleta imprescindibles: els 10 que has de comprar primer | PedalMap',
        description: 'Els 10 accessoris de bicicleta imprescindibles ordenats per prioritat: casc, llums, kit de reparació, bomba, bidó i més.',
        heading: 'Accessoris de bicicleta imprescindibles: 10 per comprar primer',
        intro: [
          'Quan comences, és fàcil gastar en el que no toca. Aquest rànquing ordena els accessoris per **prioritat d’ús**: primer el que et protegeix, després el que et porta a casa i finalment el que fa la sortida més còmoda.',
          'L’ordre és pràctic, no comercial. Confirma la compatibilitat (vàlvules, diàmetre del manillar, portabidons) abans de comprar.',
        ],
        closing: [
          'No ho compris tot de cop. Comença pel casc i les llums, afegeix el kit de reparació i la bomba, i completa la resta a mesura que les sortides siguin més llargues.',
          'Un cop equipat, planifica la ruta: el planificador de PedalMap mostra pujades, vent i distància abans de sortir.',
        ],
      },
    },
  },
  {
    id: 'gravel',
    slugs: {
      es: 'accesorios-repuestos-gravel',
      en: 'gravel-accessories-and-spares',
      fr: 'accessoires-pieces-gravel',
      pt: 'acessorios-e-pecas-gravel',
      ca: 'accessoris-i-recanvis-gravel',
    },
    items: ['tubeless', 'pump', 'quicklink', 'saddlebag', 'gravelbottles', 'lights', 'phonemount', 'gravelwind'],
    meta: {
      es: { title: '', description: '', heading: '', intro: [], closing: [] },
      en: {
        title: 'Gravel accessories and spares: 8 essentials by priority | PedalMap',
        description: '8 gravel essentials ranked by priority: tubeless repair, pump, multi-tool, bags, water and more. What to carry on tracks and gravel roads.',
        heading: 'Gravel accessories and spares: 8 essentials',
        intro: [
          'On gravel you are further from help than on tarmac. This ranking orders what to carry by **how likely it is to save the ride**.',
          'It is a practical order, not a commercial one. Check valve type, tyre setup and bag fit before buying.',
        ],
        closing: [
          'Download the route before leaving, because coverage often drops on remote tracks.',
          'Plan the route in PedalMap and check the surface and climbs before you set off.',
        ],
      },
      fr: {
        title: 'Accessoires et pièces de rechange gravel : 8 indispensables par priorité | PedalMap',
        description: '8 indispensables gravel classés par priorité : réparation tubeless, pompe, multi-outil, sacoches, eau et plus.',
        heading: 'Accessoires et pièces gravel : 8 indispensables',
        intro: [
          'En gravel, vous êtes plus loin de l’aide que sur le bitume. Ce classement ordonne ce qu’il faut emporter selon **la probabilité de sauver la sortie**.',
          'C’est un ordre pratique, pas commercial. Vérifiez le type de valve, le montage des pneus et la tenue des sacoches avant d’acheter.',
        ],
        closing: [
          'Téléchargez l’itinéraire avant de partir : la couverture réseau disparaît souvent sur les pistes isolées.',
          'Préparez l’itinéraire dans PedalMap et vérifiez le revêtement et les montées avant le départ.',
        ],
      },
      pt: {
        title: 'Acessórios e peças de reserva para gravel: 8 essenciais por prioridade | PedalMap',
        description: '8 essenciais para gravel por ordem de prioridade: reparação tubeless, bomba, multiferramenta, bolsas, água e mais.',
        heading: 'Acessórios e peças para gravel: 8 essenciais',
        intro: [
          'No gravel estás mais longe de ajuda do que no asfalto. Este ranking ordena o que levar pela **probabilidade de salvar a saída**.',
          'É uma ordem prática, não comercial. Confirma o tipo de válvula, a montagem dos pneus e o encaixe das bolsas antes de comprar.',
        ],
        closing: [
          'Descarrega a rota antes de sair, porque a cobertura costuma falhar em caminhos isolados.',
          'Planeia a rota no PedalMap e verifica o piso e as subidas antes de partir.',
        ],
      },
      ca: {
        title: 'Accessoris i recanvis per a gravel: 8 imprescindibles per prioritat | PedalMap',
        description: '8 imprescindibles per a gravel ordenats per prioritat: reparació tubeless, bomba, multieina, bosses, aigua i més.',
        heading: 'Accessoris i recanvis per a gravel: 8 imprescindibles',
        intro: [
          'En gravel ets més lluny de l’ajuda que a l’asfalt. Aquest rànquing ordena què portar per **la probabilitat de salvar la sortida**.',
          'És un ordre pràctic, no comercial. Comprova el tipus de vàlvula, el muntatge dels pneumàtics i l’encaix de les bosses abans de comprar.',
        ],
        closing: [
          'Descarrega la ruta abans de sortir, perquè la cobertura sovint falla en pistes aïllades.',
          'Planifica la ruta a PedalMap i revisa el paviment i les pujades abans de sortir.',
        ],
      },
    },
  },
  {
    id: 'food',
    slugs: {
      es: 'que-comer-y-beber-en-ruta-bici',
      en: 'what-to-eat-and-drink-cycling',
      fr: 'que-manger-et-boire-a-velo',
      pt: 'o-que-comer-e-beber-a-pedalar',
      ca: 'que-menjar-i-beure-en-ruta-en-bici',
    },
    items: ['water', 'bars', 'gels', 'drinkmix', 'electrolytes', 'nuts', 'foodbag'],
    meta: {
      es: { title: '', description: '', heading: '', intro: [], closing: [] },
      en: {
        title: 'What to eat and drink on a bike ride: 7 options by ride type | PedalMap',
        description: '7 food and drink options for cycling ranked by practicality: water, bars, gels, drink mixes, electrolytes and real food.',
        heading: 'What to eat and drink on a bike ride: 7 options',
        intro: [
          'What you carry depends on the ride. This ranking orders the options by **practicality in the saddle**: easy to carry, easy to eat and easy to tolerate.',
          'It is general guidance, not medical advice. Try anything new on a normal ride before an important one and check your own allergies or intolerances.',
        ],
        closing: [
          'For long rides, plan water stops on the route instead of relying only on what you carry.',
          'The PedalMap planner helps you spot long stretches before you leave, so you can decide how much to carry.',
        ],
      },
      fr: {
        title: 'Que manger et boire à vélo : 7 options selon la sortie | PedalMap',
        description: '7 options de nourriture et de boisson à vélo classées par praticité : eau, barres, gels, boissons en poudre, électrolytes et vraie nourriture.',
        heading: 'Que manger et boire à vélo : 7 options',
        intro: [
          'Ce que vous emportez dépend de la sortie. Ce classement ordonne les options selon **leur praticité en selle** : faciles à porter, à manger et à tolérer.',
          'Ce sont des repères généraux, pas un avis médical. Testez toute nouveauté lors d’une sortie ordinaire avant une sortie importante et vérifiez vos allergies ou intolérances.',
        ],
        closing: [
          'Pour les longues sorties, prévoyez des points d’eau sur l’itinéraire plutôt que de compter uniquement sur ce que vous portez.',
          'Le planificateur PedalMap aide à repérer les longs tronçons avant le départ, pour décider de ce qu’il faut emporter.',
        ],
      },
      pt: {
        title: 'O que comer e beber a pedalar: 7 opções consoante a saída | PedalMap',
        description: '7 opções de comida e bebida para ciclismo por ordem de praticidade: água, barras, géis, bebidas em pó, eletrólitos e comida a sério.',
        heading: 'O que comer e beber a pedalar: 7 opções',
        intro: [
          'O que levas depende da saída. Este ranking ordena as opções pela **praticidade em cima da bicicleta**: fáceis de levar, de comer e de tolerar.',
          'São orientações gerais, não aconselhamento médico. Experimenta qualquer novidade numa saída normal antes de uma importante e confirma as tuas alergias ou intolerâncias.',
        ],
        closing: [
          'Em saídas longas, planeia pontos de água na rota em vez de contar só com o que levas.',
          'O planeador do PedalMap ajuda a detetar troços longos antes de sair, para decidires quanto levar.',
        ],
      },
      ca: {
        title: 'Què menjar i beure en una ruta en bici: 7 opcions segons la sortida | PedalMap',
        description: '7 opcions de menjar i beure per a ciclisme ordenades per practicitat: aigua, barretes, gels, begudes en pols, electròlits i menjar real.',
        heading: 'Què menjar i beure en una ruta en bici: 7 opcions',
        intro: [
          'El que portes depèn de la sortida. Aquest rànquing ordena les opcions per **practicitat damunt la bici**: fàcils de portar, de menjar i de tolerar.',
          'Són orientacions generals, no consell mèdic. Prova qualsevol novetat en una sortida normal abans d’una d’important i revisa les teves al·lèrgies o intoleràncies.',
        ],
        closing: [
          'En sortides llargues, planifica punts d’aigua a la ruta en lloc de comptar només amb el que portes.',
          'El planificador de PedalMap ajuda a detectar trams llargs abans de sortir, per decidir quant has de portar.',
        ],
      },
    },
  },
  {
    id: 'safety',
    slugs: {
      es: 'accesorios-seguridad-ciclista',
      en: 'cycling-safety-gear',
      fr: 'equipement-securite-cycliste',
      pt: 'equipamento-seguranca-ciclista',
      ca: 'equipament-seguretat-ciclista',
    },
    items: ['helmet', 'rearlight', 'frontlight', 'vest', 'mirror', 'bell', 'glasses'],
    meta: {
      es: {
        title: 'Accesorios de seguridad para ciclistas: 7 que marcan la diferencia | PedalMap',
        description: '7 accesorios de seguridad para ir en bici ordenados por utilidad: casco, luces, chaleco reflectante, espejo, timbre y gafas.',
        heading: 'Accesorios de seguridad para ciclistas: 7 imprescindibles',
        intro: [
          'La seguridad en bici depende sobre todo de cómo conduces y por dónde vas, pero algunos accesorios ayudan a **ver y que te vean**. Este ranking los ordena por utilidad práctica.',
          'El orden no depende de marcas ni comisiones. Comprueba talla y compatibilidad antes de comprar.',
        ],
        closing: [
          'Elegir bien la ruta también es seguridad: con el planificador de PedalMap puedes preferir vías tranquilas y evitar carreteras grandes.',
          'Y recuerda: lo que cambia (normas, obligaciones de casco o de luces) varía según el lugar, así que comprueba la normativa local antes de salir.',
        ],
      },
      en: {
        title: 'Cycling safety gear: 7 accessories that make a difference | PedalMap',
        description: '7 cycling safety accessories ranked by usefulness: helmet, lights, reflective vest, mirror, bell and glasses.',
        heading: 'Cycling safety gear: 7 essentials',
        intro: [
          'Safety on a bike depends mostly on how you ride and where, but some accessories help you **see and be seen**. This ranking orders them by practical usefulness.',
          'The order does not depend on brands or commissions. Check size and compatibility before buying.',
        ],
        closing: [
          'Choosing the route well is also safety: with the PedalMap planner you can prefer quiet roads and avoid busy ones.',
          'Rules on helmets and lights vary by place and change over time, so check local regulations before you ride.',
        ],
      },
      fr: {
        title: 'Équipement de sécurité pour cyclistes : 7 accessoires qui comptent | PedalMap',
        description: '7 accessoires de sécurité à vélo classés par utilité : casque, éclairage, gilet réfléchissant, rétroviseur, sonnette et lunettes.',
        heading: 'Équipement de sécurité pour cyclistes : 7 indispensables',
        intro: [
          'La sécurité à vélo dépend surtout de votre façon de rouler et de l’endroit, mais certains accessoires aident à **voir et à être vu**. Ce classement les ordonne par utilité pratique.',
          'L’ordre ne dépend ni des marques ni des commissions. Vérifiez la taille et la compatibilité avant d’acheter.',
        ],
        closing: [
          'Bien choisir son itinéraire, c’est aussi de la sécurité : avec le planificateur PedalMap, vous pouvez privilégier les routes calmes et éviter les axes chargés.',
          'Les règles sur le casque et l’éclairage varient selon le lieu et évoluent : vérifiez la réglementation locale avant de partir.',
        ],
      },
      pt: {
        title: 'Equipamento de segurança para ciclistas: 7 acessórios que fazem diferença | PedalMap',
        description: '7 acessórios de segurança para andar de bicicleta por ordem de utilidade: capacete, luzes, colete refletor, espelho, campainha e óculos.',
        heading: 'Equipamento de segurança para ciclistas: 7 essenciais',
        intro: [
          'A segurança de bicicleta depende sobretudo de como e onde andas, mas alguns acessórios ajudam a **ver e a ser visto**. Este ranking ordena-os pela utilidade prática.',
          'A ordem não depende de marcas nem de comissões. Confirma o tamanho e a compatibilidade antes de comprar.',
        ],
        closing: [
          'Escolher bem a rota também é segurança: com o planeador do PedalMap podes preferir vias tranquilas e evitar estradas movimentadas.',
          'As regras sobre capacete e luzes variam consoante o local e mudam com o tempo; verifica a legislação local antes de sair.',
        ],
      },
      ca: {
        title: 'Accessoris de seguretat per a ciclistes: 7 que marquen la diferència | PedalMap',
        description: '7 accessoris de seguretat per anar en bici ordenats per utilitat: casc, llums, armilla reflectant, mirall, timbre i ulleres.',
        heading: 'Accessoris de seguretat per a ciclistes: 7 imprescindibles',
        intro: [
          'La seguretat en bici depèn sobretot de com condueixes i per on vas, però alguns accessoris ajuden a **veure i que et vegin**. Aquest rànquing els ordena per utilitat pràctica.',
          'L’ordre no depèn de marques ni de comissions. Comprova la talla i la compatibilitat abans de comprar.',
        ],
        closing: [
          'Triar bé la ruta també és seguretat: amb el planificador de PedalMap pots preferir vies tranquil·les i evitar carreteres grans.',
          'Les normes sobre casc i llums varien segons el lloc i canvien amb el temps; comprova la normativa local abans de sortir.',
        ],
      },
    },
  },
  {
    id: 'winter',
    slugs: {
      es: 'ropa-ciclismo-invierno-imprescindible',
      en: 'winter-cycling-clothing',
      fr: 'vetements-velo-hiver',
      pt: 'roupa-ciclismo-inverno',
      ca: 'roba-ciclisme-hivern',
    },
    items: ['winterjacket', 'wintergloves', 'thermalcap', 'overshoes', 'legwarmers', 'thermal', 'glasses'],
    meta: {
      es: {
        title: 'Ropa de ciclismo para invierno: 7 prendas que más se agradecen | PedalMap',
        description: '7 prendas y accesorios de ciclismo para invierno ordenados por utilidad: chaqueta térmica, guantes, gorro, cubrezapatillas y más.',
        heading: 'Ropa de ciclismo para invierno: 7 imprescindibles',
        intro: [
          'En invierno, la clave es vestir **por capas** y proteger lo que más se enfría: manos, pies y cabeza. Este ranking ordena las prendas por lo que más se nota en la salida.',
          'El orden es práctico, no comercial. La talla y el ajuste cuentan más que cualquier marca.',
        ],
        closing: [
          'Elige tejidos transpirables y que cortan el viento; una prenda muy abrigada que no deja respirar acaba mojando por dentro.',
          'Antes de salir, mira la previsión y el viento con el planificador de PedalMap: en invierno, una hora de salida bien elegida cambia la jornada.',
        ],
      },
      en: {
        title: 'Winter cycling clothing: 7 pieces you will appreciate most | PedalMap',
        description: '7 winter cycling clothing items ranked by usefulness: thermal jacket, gloves, cap, shoe covers and more.',
        heading: 'Winter cycling clothing: 7 essentials',
        intro: [
          'In winter the key is dressing **in layers** and protecting what gets coldest: hands, feet and head. This ranking orders the pieces by how much you notice them on the ride.',
          'The order is practical, not commercial. Size and fit matter more than any brand.',
        ],
        closing: [
          'Choose breathable, wind-blocking fabrics; a very warm layer that cannot breathe ends up wet inside.',
          'Before you go, check the forecast and the wind with the PedalMap planner: in winter, a well-chosen start time changes the day.',
        ],
      },
      fr: {
        title: 'Vêtements de vélo d’hiver : 7 pièces qui font le plus de bien | PedalMap',
        description: '7 vêtements et accessoires de vélo d’hiver classés par utilité : veste thermique, gants, bonnet, sur-chaussures et plus.',
        heading: 'Vêtements de vélo d’hiver : 7 indispensables',
        intro: [
          'En hiver, la clé est de s’habiller **par couches** et de protéger ce qui se refroidit le plus : mains, pieds et tête. Ce classement ordonne les pièces selon ce qu’on remarque en sortie.',
          'L’ordre est pratique, pas commercial. La taille et la coupe comptent plus que n’importe quelle marque.',
        ],
        closing: [
          'Choisissez des tissus respirants et coupe-vent ; une couche très chaude qui ne respire pas finit par mouiller de l’intérieur.',
          'Avant de partir, consultez la météo et le vent avec le planificateur PedalMap : en hiver, une heure de départ bien choisie change la journée.',
        ],
      },
      pt: {
        title: 'Roupa de ciclismo de inverno: 7 peças que mais se agradecem | PedalMap',
        description: '7 peças e acessórios de ciclismo de inverno por ordem de utilidade: casaco térmico, luvas, gorro, cobre-sapatilhas e mais.',
        heading: 'Roupa de ciclismo de inverno: 7 essenciais',
        intro: [
          'No inverno, a chave é vestir **em camadas** e proteger o que mais arrefece: mãos, pés e cabeça. Este ranking ordena as peças pelo que mais se nota na saída.',
          'A ordem é prática, não comercial. O tamanho e o ajuste contam mais do que qualquer marca.',
        ],
        closing: [
          'Escolhe tecidos respiráveis e que cortem o vento; uma peça muito quente que não respira acaba por molhar por dentro.',
          'Antes de sair, vê a previsão e o vento com o planeador do PedalMap: no inverno, uma boa hora de partida muda o dia.',
        ],
      },
      ca: {
        title: 'Roba de ciclisme d’hivern: 7 peces que més s’agraeixen | PedalMap',
        description: '7 peces i accessoris de ciclisme d’hivern ordenats per utilitat: jaqueta tèrmica, guants, gorra, cobrebotes i més.',
        heading: 'Roba de ciclisme d’hivern: 7 imprescindibles',
        intro: [
          'A l’hivern, la clau és vestir-se **per capes** i protegir el que més es refreda: mans, peus i cap. Aquest rànquing ordena les peces pel que més es nota a la sortida.',
          'L’ordre és pràctic, no comercial. La talla i l’ajust compten més que qualsevol marca.',
        ],
        closing: [
          'Tria teixits transpirables i que tallin el vent; una peça molt abrigada que no deixa respirar acaba mullant per dins.',
          'Abans de sortir, mira la previsió i el vent amb el planificador de PedalMap: a l’hivern, una bona hora de sortida canvia la jornada.',
        ],
      },
    },
  },
  {
    id: 'bikepacking',
    slugs: {
      es: 'accesorios-bikepacking-primera-travesia',
      en: 'bikepacking-gear-first-trip',
      fr: 'equipement-bikepacking-premiere-traversee',
      pt: 'equipamento-bikepacking-primeira-travessia',
      ca: 'equipament-bikepacking-primera-travessia',
    },
    items: ['bikepackingseat', 'framebag', 'handlebarbag', 'gravelbottles', 'powerbank', 'lights', 'repair'],
    meta: {
      es: {
        title: 'Accesorios de bikepacking para tu primera travesía: 7 por prioridad | PedalMap',
        description: '7 accesorios de bikepacking ordenados por prioridad: bolsas de sillín, cuadro y manillar, agua, batería, luces y reparación.',
        heading: 'Accesorios de bikepacking para tu primera travesía: 7',
        intro: [
          'Para una primera travesía de varios días no necesitas lo último: necesitas **repartir bien la carga** y no quedarte sin agua, luz ni batería. Este ranking ordena los accesorios por prioridad.',
          'El orden es práctico, no comercial. Prueba la carga en una salida corta antes de la travesía.',
        ],
        closing: [
          'Reparte el peso: lo pesado en el cuadro, lo voluminoso y ligero en sillín y manillar. Y prueba que nada roza con el neumático ni con los cables.',
          'Planifica las etapas y los puntos de agua y comida con el planificador de PedalMap, y descarga la ruta antes de salir.',
        ],
      },
      en: {
        title: 'Bikepacking gear for your first trip: 7 items by priority | PedalMap',
        description: '7 bikepacking accessories ranked by priority: saddle, frame and handlebar bags, water, power bank, lights and repair.',
        heading: 'Bikepacking gear for your first trip: 7 items',
        intro: [
          'For a first multi-day trip you do not need the latest kit: you need to **spread the load well** and not run out of water, light or battery. This ranking orders the accessories by priority.',
          'The order is practical, not commercial. Test the load on a short ride before the trip.',
        ],
        closing: [
          'Spread the weight: heavy items in the frame, bulky light ones on saddle and handlebar. Check that nothing rubs the tyre or the cables.',
          'Plan the stages and the water and food stops with the PedalMap planner, and download the route before you leave.',
        ],
      },
      fr: {
        title: 'Équipement bikepacking pour une première traversée : 7 pièces par priorité | PedalMap',
        description: '7 accessoires de bikepacking classés par priorité : sacoches de selle, de cadre et de guidon, eau, batterie, éclairage et réparation.',
        heading: 'Équipement bikepacking pour une première traversée : 7 pièces',
        intro: [
          'Pour une première traversée de plusieurs jours, inutile d’avoir le dernier matériel : il faut **bien répartir la charge** et ne manquer ni d’eau, ni de lumière, ni de batterie. Ce classement ordonne les accessoires par priorité.',
          'L’ordre est pratique, pas commercial. Testez la charge lors d’une courte sortie avant la traversée.',
        ],
        closing: [
          'Répartissez le poids : le lourd dans le cadre, le volumineux et léger sur la selle et le guidon. Vérifiez que rien ne frotte le pneu ni les câbles.',
          'Préparez les étapes et les points d’eau et de ravitaillement avec le planificateur PedalMap, puis téléchargez l’itinéraire avant de partir.',
        ],
      },
      pt: {
        title: 'Equipamento de bikepacking para a primeira travessia: 7 itens por prioridade | PedalMap',
        description: '7 acessórios de bikepacking por ordem de prioridade: bolsas de selim, quadro e guiador, água, bateria, luzes e reparação.',
        heading: 'Equipamento de bikepacking para a primeira travessia: 7 itens',
        intro: [
          'Para uma primeira travessia de vários dias não precisas do mais recente: precisas de **repartir bem a carga** e de não ficar sem água, luz nem bateria. Este ranking ordena os acessórios por prioridade.',
          'A ordem é prática, não comercial. Testa a carga numa saída curta antes da travessia.',
        ],
        closing: [
          'Reparte o peso: o pesado no quadro, o volumoso e leve no selim e no guiador. Confirma que nada roça no pneu nem nos cabos.',
          'Planeia as etapas e os pontos de água e comida com o planeador do PedalMap e descarrega a rota antes de sair.',
        ],
      },
      ca: {
        title: 'Equipament de bikepacking per a la primera travessia: 7 peces per prioritat | PedalMap',
        description: '7 accessoris de bikepacking ordenats per prioritat: bosses de selló, quadre i manillar, aigua, bateria, llums i reparació.',
        heading: 'Equipament de bikepacking per a la primera travessia: 7 peces',
        intro: [
          'Per a una primera travessia de diversos dies no necessites l’últim: necessites **repartir bé la càrrega** i no quedar-te sense aigua, llum ni bateria. Aquest rànquing ordena els accessoris per prioritat.',
          'L’ordre és pràctic, no comercial. Prova la càrrega en una sortida curta abans de la travessia.',
        ],
        closing: [
          'Reparteix el pes: el pesat al quadre, el voluminós i lleuger al selló i al manillar. Comprova que res no ressegui amb el pneumàtic ni amb els cables.',
          'Planifica les etapes i els punts d’aigua i menjar amb el planificador de PedalMap, i descarrega la ruta abans de sortir.',
        ],
      },
    },
  },
  {
    id: 'navigation',
    slugs: {
      es: 'accesorios-navegacion-ciclismo',
      en: 'cycling-navigation-accessories',
      fr: 'accessoires-navigation-velo',
      pt: 'acessorios-navegacao-ciclismo',
      ca: 'accessoris-navegacio-ciclisme',
    },
    items: ['phonemount', 'cyclecomputer', 'powerbank', 'waterproofcase', 'lights'],
    meta: {
      es: {
        title: 'Accesorios para navegar en bici: 5 que facilitan seguir la ruta | PedalMap',
        description: '5 accesorios para navegar en bici ordenados por utilidad: soporte de móvil, ciclocomputador GPS, batería externa y funda impermeable.',
        heading: 'Accesorios para navegar en bici: 5 imprescindibles',
        intro: [
          'Seguir una ruta GPX cómodamente depende de **ver la pantalla y no quedarte sin batería**. Este ranking ordena los accesorios de navegación por utilidad práctica.',
          'El orden es práctico, no comercial. Comprueba compatibilidad con tu móvil, manillar y archivos GPX.',
        ],
        closing: [
          'Descarga la ruta y los mapas antes de salir: en el campo la cobertura puede fallar.',
          'Crea y exporta el GPX con PedalMap y llévalo a tu móvil o ciclocomputador.',
        ],
      },
      en: {
        title: 'Cycling navigation accessories: 5 that make following a route easier | PedalMap',
        description: '5 cycling navigation accessories ranked by usefulness: phone mount, GPS bike computer, power bank and waterproof case.',
        heading: 'Cycling navigation accessories: 5 essentials',
        intro: [
          'Following a GPX route comfortably depends on **seeing the screen and not running out of battery**. This ranking orders navigation accessories by practical usefulness.',
          'The order is practical, not commercial. Check compatibility with your phone, handlebar and GPX files.',
        ],
        closing: [
          'Download the route and maps before you leave: coverage can fail out in the countryside.',
          'Create and export the GPX with PedalMap and carry it on your phone or bike computer.',
        ],
      },
      fr: {
        title: 'Accessoires de navigation à vélo : 5 pour suivre l’itinéraire plus facilement | PedalMap',
        description: '5 accessoires de navigation à vélo classés par utilité : support de téléphone, compteur GPS, batterie externe et housse étanche.',
        heading: 'Accessoires de navigation à vélo : 5 indispensables',
        intro: [
          'Suivre un itinéraire GPX confortablement dépend de **voir l’écran et de ne pas tomber en panne de batterie**. Ce classement ordonne les accessoires de navigation par utilité pratique.',
          'L’ordre est pratique, pas commercial. Vérifiez la compatibilité avec votre téléphone, votre guidon et les fichiers GPX.',
        ],
        closing: [
          'Téléchargez l’itinéraire et les cartes avant de partir : à la campagne, la couverture peut manquer.',
          'Créez et exportez le GPX avec PedalMap et emportez-le sur votre téléphone ou votre compteur.',
        ],
      },
      pt: {
        title: 'Acessórios de navegação para ciclismo: 5 que facilitam seguir a rota | PedalMap',
        description: '5 acessórios de navegação para ciclismo por ordem de utilidade: suporte de telemóvel, ciclocomputador GPS, bateria externa e capa impermeável.',
        heading: 'Acessórios de navegação para ciclismo: 5 essenciais',
        intro: [
          'Seguir uma rota GPX com conforto depende de **ver o ecrã e não ficar sem bateria**. Este ranking ordena os acessórios de navegação pela utilidade prática.',
          'A ordem é prática, não comercial. Confirma a compatibilidade com o telemóvel, o guiador e os ficheiros GPX.',
        ],
        closing: [
          'Descarrega a rota e os mapas antes de sair: no campo a cobertura pode falhar.',
          'Cria e exporta o GPX com o PedalMap e leva-o no telemóvel ou no ciclocomputador.',
        ],
      },
      ca: {
        title: 'Accessoris per navegar en bici: 5 que faciliten seguir la ruta | PedalMap',
        description: '5 accessoris per navegar en bici ordenats per utilitat: suport de mòbil, ciclocomputador GPS, bateria externa i funda impermeable.',
        heading: 'Accessoris per navegar en bici: 5 imprescindibles',
        intro: [
          'Seguir una ruta GPX còmodament depèn de **veure la pantalla i no quedar-te sense bateria**. Aquest rànquing ordena els accessoris de navegació per utilitat pràctica.',
          'L’ordre és pràctic, no comercial. Comprova la compatibilitat amb el mòbil, el manillar i els arxius GPX.',
        ],
        closing: [
          'Descarrega la ruta i els mapes abans de sortir: al camp la cobertura pot fallar.',
          'Crea i exporta el GPX amb PedalMap i porta’l al mòbil o al ciclocomputador.',
        ],
      },
    },
  },
]
