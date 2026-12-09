/**
 * Legal pages content. Spanish is the authoritative version; translations
 * carry a notice saying so. Placeholders: {contact}, {hello}; links: [label](/path);
 * inline code: `code`.
 */
export type LegalBlock = { h: string } | { p: string } | { ul: string[] } | { ol: string[] }
export interface LegalDoc {
  title: string
  metaTitle: string
  description: string
  updated?: string
  notice?: string
  blocks: LegalBlock[]
}
export type LegalPageId = 'privacy' | 'cookies' | 'terms' | 'deleteAccount'

export const LEGAL: Record<'es' | 'ca' | 'pt' | 'fr' | 'en', Record<LegalPageId, LegalDoc>> = {
  "es": {
    "privacy": {
      "title": "Privacidad",
      "metaTitle": "Privacidad | PedalMap",
      "description": "Política de privacidad y minimización de datos de PedalMap (RGPD).",
      "updated": "Última actualización: 8 diciembre 2026",
      "blocks": [
        {
          "p": "PedalMap (responsable: contacto {contact}) minimiza los datos personales. Solo tratamos lo necesario para autenticación, rutas guardadas, preferencias de ciclismo, seguridad del servicio y, si contratas Premium, la gestión de la suscripción."
        },
        {
          "h": "Datos que tratamos"
        },
        {
          "ul": [
            "Cuenta: email, nombre/foto si usas Google, UID de Firebase Auth.",
            "Rutas y actividades que guardas (geometría, stats, metadatos).",
            "Preferencias de bici y filtros del planificador.",
            "Seguridad y prevención de abuso: para limitar la creación repetida de pruebas de invitado, el servicio de routing utiliza la IP recibida para generar un identificador seudónimo mediante hash y lo vincula al UID anónimo y al mes UTC. El marcador no guarda la IP en claro y no se utiliza para publicidad.",
            "Datos de facturación vía Stripe o Google Play (nosotros no almacenamos números de tarjeta)."
          ]
        },
        {
          "h": "Finalidad y base legal"
        },
        {
          "p": "Prestación del servicio (contrato), seguridad y prevención del abuso del modo invitado mediante identificadores seudónimos limitados por mes, e interés legítimo en proteger la capacidad del servicio. Las métricas de analítica de producto solo se activan si das tu consentimiento."
        },
        {
          "h": "Ubicación"
        },
        {
          "p": "No rastreamos tu ubicación de forma continua ni en segundo plano. La geolocalización del mapa o del GPS en actividad requiere tu permiso explícito (del navegador o de Android) y se usa en tu dispositivo para centrar el mapa y registrar la salida que tú inicias."
        },
        {
          "h": "App de Android"
        },
        {
          "p": "La app de PedalMap para Android trata los mismos datos que la web. Pide permiso de ubicación (solo mientras usas la app) y de notificaciones (avisos de viento y de tu cuenta). Puedes retirar ambos permisos en los ajustes de Android en cualquier momento. No incluye publicidad ni comparte datos con terceros con fines publicitarios."
        },
        {
          "h": "Encargados"
        },
        {
          "ul": [
            "Firebase (Google) — Auth, Firestore, Hosting.",
            "Cloudflare Workers — proxy de routing y webhooks Stripe.",
            "OpenRouteService / HeiGIT — cálculo de rutas (coordenadas del trayecto).",
            "MET Norway (Instituto Meteorológico de Noruega), a través de nuestro servidor — viento/meteo por punto de la ruta (solo coordenadas aproximadas, sin datos de la cuenta).",
            "Stripe — pagos Premium en la web (suscripción mensual/anual).",
            "Google Play — pagos Premium en la app de Android (Google trata el pago; nosotros solo recibimos el estado de la suscripción)."
          ]
        },
        {
          "h": "Conservación y derechos"
        },
        {
          "p": "Conservamos la cuenta y rutas mientras mantengas el servicio activo. Puedes eliminar tu cuenta y todos sus datos tú mismo desde Perfil → Eliminar cuenta (en la web o en la app), o seguir los pasos de [/eliminar-cuenta](/eliminar-cuenta). También puedes solicitar acceso, rectificación o borrado escribiendo a {contact}. Las facturas emitidas por Stripe se conservan el tiempo que exige la normativa fiscal."
        },
        {
          "p": "Más detalle sobre cookies en [/cookies](/cookies) y condiciones en [/terminos](/terminos)."
        }
      ]
    },
    "cookies": {
      "title": "Cookies",
      "metaTitle": "Cookies | PedalMap",
      "description": "Información sobre cookies y almacenamiento local en PedalMap.",
      "updated": "Última actualización: 10 agosto 2026",
      "blocks": [
        {
          "p": "Usamos almacenamiento técnico necesario para que la app funcione (sesión Firebase Auth, preferencias de UI). Estas no requieren consentimiento."
        },
        {
          "p": "La analítica opcional (eventos agregados como `route_created`) solo se activa si aceptas en el banner de consentimiento. Puedes cambiar de opinión borrando la clave `pedalmap_consent` en el almacenamiento local del navegador o revisitando esta página tras limpiar datos del sitio."
        },
        {
          "p": "No usamos cookies de publicidad de terceros en el MVP. Ver también [privacidad](/privacidad)."
        }
      ]
    },
    "terms": {
      "title": "Términos de uso",
      "metaTitle": "Términos | PedalMap",
      "description": "Términos de uso de PedalMap.",
      "updated": "Última actualización: 10 agosto 2026",
      "blocks": [
        {
          "p": "PedalMap es una herramienta de planificación ciclista. Al usarla aceptas estas condiciones."
        },
        {
          "h": "Servicio"
        },
        {
          "p": "PedalMap puede evolucionar con funciones nuevas. Premium se cobra según el plan que elijas (mensual o anual): en la web vía Stripe, y lo cancelas desde el portal de cliente; en la app de Android vía Google Play, y lo cancelas en Play Store → Pagos y suscripciones."
        },
        {
          "h": "Uso responsable"
        },
        {
          "p": "Las rutas, el viento y el GPS son ayudas. No sustituyen el sentido común, la señalización ni las normas de circulación. Tú eres responsable de tu seguridad en carretera o trail."
        },
        {
          "h": "Cuentas y límites"
        },
        {
          "p": "El plan Free incluye límites de guardado, creaciones mensuales y filtros. El modo invitado tiene una prueba más reducida y controles para evitar reinicios repetidos de esa cuota: utilizar una ventana privada no la restablece. Para continuar con los límites de la cuenta Free, puedes registrarte gratis. El abuso del API de routing puede resultar en limitación temporal (HTTP 429)."
        },
        {
          "h": "Contenido"
        },
        {
          "p": "Las rutas públicas que compartas pueden verse en Explorar. No publiques datos personales de terceros ni contenido ilegal. No toleramos el spam, el acoso, el odio, el contenido sexual ni la suplantación de identidad."
        },
        {
          "p": "Puedes denunciar cualquier perfil, ruta o actividad con el enlace «Denunciar» y bloquear a un usuario para dejar de ver su contenido. Revisamos las denuncias en un plazo máximo de 48 horas y retiramos el contenido o suspendemos las cuentas que incumplan estas normas."
        },
        {
          "h": "Contacto"
        },
        {
          "p": "Dudas generales: {hello}. Soporte y privacidad: {contact}. Más en [/privacidad](/privacidad)."
        }
      ]
    },
    "deleteAccount": {
      "title": "Eliminar tu cuenta de PedalMap",
      "metaTitle": "Eliminar tu cuenta | PedalMap",
      "description": "Cómo eliminar tu cuenta de PedalMap y todos tus datos, desde la web o la app de Android.",
      "blocks": [
        {
          "p": "Puedes borrar tu cuenta de PedalMap y todos sus datos cuando quieras, sin coste."
        },
        {
          "h": "Desde la app o la web"
        },
        {
          "ol": [
            "Inicia sesión en PedalMap (app de Android o pedalmap.es).",
            "Ve a [Perfil](/perfil) y baja hasta «Eliminar cuenta».",
            "Pulsa «Eliminar mi cuenta», escribe ELIMINAR y confirma."
          ]
        },
        {
          "h": "Si no puedes entrar"
        },
        {
          "p": "Escribe a {contact} desde el email de tu cuenta pidiendo el borrado. Lo hacemos en un plazo máximo de 30 días y te confirmamos por email."
        },
        {
          "h": "Qué se borra"
        },
        {
          "ul": [
            "Tu cuenta de acceso (email, nombre y foto).",
            "Rutas guardadas y compartidas, actividades, favoritos, seguidores y notificaciones.",
            "Perfil público, preferencias y conexiones con GPS o Strava.",
            "Ficheros GPX que hayas subido.",
            "Si tienes Premium, la suscripción se cancela al momento y no se vuelve a cobrar (si la contrataste en Google Play, compruébalo también en Play Store → Suscripciones)."
          ]
        },
        {
          "h": "Qué se conserva"
        },
        {
          "p": "Solo las facturas de pagos ya realizados, que Stripe guarda el tiempo que exige la normativa fiscal, y métricas agregadas que no te identifican."
        }
      ]
    }
  },
  "ca": {
    "privacy": {
      "title": "Privacitat",
      "metaTitle": "Privacitat | PedalMap",
      "description": "Política de privacitat i minimització de dades de PedalMap (RGPD).",
      "updated": "Darrera actualització: 8 de desembre de 2026",
      "blocks": [
        {
          "p": "PedalMap (responsable: contacte {contact}) minimitza les dades personals. Només tractem el que cal per a l’autenticació, les rutes desades, les preferències de ciclisme, la seguretat del servei i, si contractes Premium, la gestió de la subscripció."
        },
        {
          "h": "Dades que tractem"
        },
        {
          "ul": [
            "Compte: correu, nom/foto si fas servir Google, UID de Firebase Auth.",
            "Rutes i activitats que deses (geometria, estadístiques, metadades).",
            "Preferències de bici i filtres del planificador.",
            "Seguretat i prevenció d’abusos: per limitar la creació repetida de proves de convidat, el servei de rutes fa servir la IP rebuda per generar un identificador pseudònim amb hash i el vincula a l’UID anònim i al mes UTC. El marcador no desa la IP en clar i no es fa servir per a publicitat.",
            "Dades de facturació via Stripe o Google Play (nosaltres no desem números de targeta)."
          ]
        },
        {
          "h": "Finalitat i base legal"
        },
        {
          "p": "Prestació del servei (contracte), seguretat i prevenció de l’abús del mode convidat amb identificadors pseudònims limitats per mes, i interès legítim a protegir la capacitat del servei. Les mètriques d’analítica de producte només s’activen si hi dones el consentiment."
        },
        {
          "h": "Ubicació"
        },
        {
          "p": "No seguim la teva ubicació de manera contínua ni en segon pla. La geolocalització del mapa o del GPS en activitat requereix el teu permís explícit (del navegador o d’Android) i es fa servir al teu dispositiu per centrar el mapa i registrar la sortida que tu inicies."
        },
        {
          "h": "App d’Android"
        },
        {
          "p": "L’app de PedalMap per a Android tracta les mateixes dades que la web. Demana permís d’ubicació (només mentre fas servir l’app) i de notificacions (avisos de vent i del teu compte). Pots retirar tots dos permisos a la configuració d’Android en qualsevol moment. No inclou publicitat ni comparteix dades amb tercers amb finalitats publicitàries."
        },
        {
          "h": "Encarregats del tractament"
        },
        {
          "ul": [
            "Firebase (Google) — Auth, Firestore, Hosting.",
            "Cloudflare Workers — servidor intermediari de rutes i webhooks de Stripe.",
            "OpenRouteService / HeiGIT — càlcul de rutes (coordenades del trajecte).",
            "MET Norway (Institut Meteorològic de Noruega), a través del nostre servidor — vent i meteo per punt de la ruta (només coordenades aproximades, sense dades del compte).",
            "Stripe — pagaments Premium a la web (subscripció mensual/anual).",
            "Google Play — pagaments Premium a l’app d’Android (Google tracta el pagament; nosaltres només rebem l’estat de la subscripció)."
          ]
        },
        {
          "h": "Conservació i drets"
        },
        {
          "p": "Conservem el compte i les rutes mentre mantinguis el servei actiu. Pots eliminar el compte i totes les dades tu mateix des de Perfil → Eliminar compte (a la web o a l’app), o seguir els passos de [/eliminar-cuenta](/eliminar-cuenta). També pots sol·licitar l’accés, la rectificació o la supressió escrivint a {contact}. Les factures emeses per Stripe es conserven el temps que exigeix la normativa fiscal."
        },
        {
          "p": "Més detall sobre galetes a [/cookies](/cookies) i condicions a [/terminos](/terminos)."
        }
      ],
      "notice": "Traducció informativa. En cas de discrepància, preval la versió en castellà."
    },
    "cookies": {
      "title": "Galetes",
      "metaTitle": "Galetes | PedalMap",
      "description": "Informació sobre galetes i emmagatzematge local a PedalMap.",
      "updated": "Darrera actualització: 10 d’agost de 2026",
      "blocks": [
        {
          "p": "Fem servir emmagatzematge tècnic necessari perquè l’app funcioni (sessió de Firebase Auth, preferències de la interfície). No requereix consentiment."
        },
        {
          "p": "L’analítica opcional (esdeveniments agregats com `route_created`) només s’activa si l’acceptes al bàner de consentiment. Pots canviar d’opinió esborrant la clau `pedalmap_consent` de l’emmagatzematge local del navegador o tornant a aquesta pàgina després d’esborrar les dades del lloc."
        },
        {
          "p": "No fem servir galetes publicitàries de tercers. Vegeu també [privacitat](/privacidad)."
        }
      ],
      "notice": "Traducció informativa. En cas de discrepància, preval la versió en castellà."
    },
    "terms": {
      "title": "Condicions d’ús",
      "metaTitle": "Condicions | PedalMap",
      "description": "Condicions d’ús de PedalMap.",
      "updated": "Darrera actualització: 10 d’agost de 2026",
      "blocks": [
        {
          "p": "PedalMap és una eina de planificació ciclista. En fer-la servir acceptes aquestes condicions."
        },
        {
          "h": "Servei"
        },
        {
          "p": "PedalMap pot evolucionar amb funcions noves. Premium es cobra segons el pla que triïs (mensual o anual): a la web via Stripe, i el cancel·les des del portal de client; a l’app d’Android via Google Play, i el cancel·les a Play Store → Pagaments i subscripcions."
        },
        {
          "h": "Ús responsable"
        },
        {
          "p": "Les rutes, el vent i el GPS són ajudes. No substitueixen el sentit comú, la senyalització ni les normes de circulació. Ets responsable de la teva seguretat a la carretera o al corriol."
        },
        {
          "h": "Comptes i límits"
        },
        {
          "p": "El pla Free inclou límits de rutes desades, creacions mensuals i filtres. El mode convidat té una prova més reduïda i controls per evitar reinicis repetits d’aquesta quota: fer servir una finestra privada no la restableix. Per continuar amb els límits del compte Free, pots registrar-te gratis. L’abús de l’API de rutes pot comportar una limitació temporal (HTTP 429)."
        },
        {
          "h": "Contingut"
        },
        {
          "p": "Les rutes públiques que comparteixis es poden veure a Explorar. No publiquis dades personals de tercers ni contingut il·legal. No toleram el correu brossa, l’assetjament, l’odi, el contingut sexual ni la suplantació d’identitat."
        },
        {
          "p": "Pots denunciar qualsevol perfil, ruta o activitat amb l’enllaç «Denunciar» i bloquejar un usuari per deixar de veure’n el contingut. Revisem les denúncies en un termini màxim de 48 hores i retirem el contingut o suspenem els comptes que incompleixin aquestes normes."
        },
        {
          "h": "Contacte"
        },
        {
          "p": "Dubtes generals: {hello}. Suport i privacitat: {contact}. Més a [/privacidad](/privacidad)."
        }
      ],
      "notice": "Traducció informativa. En cas de discrepància, preval la versió en castellà."
    },
    "deleteAccount": {
      "title": "Eliminar el teu compte de PedalMap",
      "metaTitle": "Eliminar el compte | PedalMap",
      "description": "Com eliminar el teu compte de PedalMap i totes les dades, des de la web o l’app d’Android.",
      "blocks": [
        {
          "p": "Pots esborrar el teu compte de PedalMap i totes les dades quan vulguis, sense cap cost."
        },
        {
          "h": "Des de l’app o la web"
        },
        {
          "ol": [
            "Inicia la sessió a PedalMap (app d’Android o pedalmap.es).",
            "Ves a [Perfil](/perfil) i baixa fins a «Eliminar compte».",
            "Prem «Eliminar el meu compte», escriu ELIMINAR i confirma."
          ]
        },
        {
          "h": "Si no pots entrar"
        },
        {
          "p": "Escriu a {contact} des del correu del teu compte demanant l’eliminació. Ho fem en un termini màxim de 30 dies i t’ho confirmem per correu."
        },
        {
          "h": "Què s’esborra"
        },
        {
          "ul": [
            "El teu compte d’accés (correu, nom i foto).",
            "Rutes desades i compartides, activitats, preferits, seguidors i notificacions.",
            "Perfil públic, preferències i connexions amb GPS o Strava.",
            "Fitxers GPX que hagis pujat.",
            "Si tens Premium, la subscripció es cancel·la al moment i no es torna a cobrar (si la vas contractar a Google Play, comprova-ho també a Play Store → Subscripcions)."
          ]
        },
        {
          "h": "Què es conserva"
        },
        {
          "p": "Només les factures dels pagaments ja fets, que Stripe guarda el temps que exigeix la normativa fiscal, i mètriques agregades que no t’identifiquen."
        }
      ],
      "notice": "Traducció informativa. En cas de discrepància, preval la versió en castellà."
    }
  },
  "pt": {
    "privacy": {
      "title": "Privacidade",
      "metaTitle": "Privacidade | PedalMap",
      "description": "Política de privacidade e minimização de dados do PedalMap (RGPD).",
      "updated": "Última atualização: 8 de dezembro de 2026",
      "blocks": [
        {
          "p": "O PedalMap (responsável: contacto {contact}) minimiza os dados pessoais. Só tratamos o necessário para a autenticação, as rotas guardadas, as preferências de ciclismo, a segurança do serviço e, se subscreveres o Premium, a gestão da subscrição."
        },
        {
          "h": "Dados que tratamos"
        },
        {
          "ul": [
            "Conta: email, nome/foto se usares a Google, UID do Firebase Auth.",
            "Rotas e atividades que guardas (geometria, estatísticas, metadados).",
            "Preferências de bicicleta e filtros do planeador.",
            "Segurança e prevenção de abuso: para limitar a criação repetida de testes de convidado, o serviço de rotas usa o IP recebido para gerar um identificador pseudónimo através de hash e associa-o ao UID anónimo e ao mês UTC. O marcador não guarda o IP em claro e não é usado para publicidade.",
            "Dados de faturação através da Stripe ou do Google Play (não guardamos números de cartão)."
          ]
        },
        {
          "h": "Finalidade e fundamento jurídico"
        },
        {
          "p": "Prestação do serviço (contrato), segurança e prevenção do abuso do modo convidado através de identificadores pseudónimos limitados por mês, e interesse legítimo em proteger a capacidade do serviço. As métricas de análise do produto só são ativadas se deres o teu consentimento."
        },
        {
          "h": "Localização"
        },
        {
          "p": "Não seguimos a tua localização de forma contínua nem em segundo plano. A geolocalização do mapa ou do GPS durante uma atividade exige a tua autorização explícita (do navegador ou do Android) e é usada no teu dispositivo para centrar o mapa e registar a saída que tu inicias."
        },
        {
          "h": "App para Android"
        },
        {
          "p": "A app do PedalMap para Android trata os mesmos dados que o site. Pede autorização de localização (só enquanto usas a app) e de notificações (alertas de vento e da tua conta). Podes retirar ambas as autorizações nas definições do Android a qualquer momento. Não inclui publicidade nem partilha dados com terceiros para fins publicitários."
        },
        {
          "h": "Subcontratantes"
        },
        {
          "ul": [
            "Firebase (Google) — Auth, Firestore, Hosting.",
            "Cloudflare Workers — servidor intermediário de rotas e webhooks da Stripe.",
            "OpenRouteService / HeiGIT — cálculo de rotas (coordenadas do percurso).",
            "MET Norway (Instituto Meteorológico da Noruega), através do nosso servidor — vento e meteorologia por ponto da rota (só coordenadas aproximadas, sem dados da conta).",
            "Stripe — pagamentos Premium no site (subscrição mensal/anual).",
            "Google Play — pagamentos Premium na app para Android (a Google trata o pagamento; nós só recebemos o estado da subscrição)."
          ]
        },
        {
          "h": "Conservação e direitos"
        },
        {
          "p": "Conservamos a conta e as rotas enquanto mantiveres o serviço ativo. Podes eliminar a tua conta e todos os dados tu mesmo em Perfil → Eliminar conta (no site ou na app), ou seguir os passos de [/eliminar-cuenta](/eliminar-cuenta). Também podes pedir o acesso, a retificação ou o apagamento escrevendo para {contact}. As faturas emitidas pela Stripe são conservadas durante o tempo exigido pela legislação fiscal."
        },
        {
          "p": "Mais detalhes sobre cookies em [/cookies](/cookies) e condições em [/terminos](/terminos)."
        }
      ],
      "notice": "Tradução informativa. Em caso de divergência, prevalece a versão em espanhol."
    },
    "cookies": {
      "title": "Cookies",
      "metaTitle": "Cookies | PedalMap",
      "description": "Informação sobre cookies e armazenamento local no PedalMap.",
      "updated": "Última atualização: 10 de agosto de 2026",
      "blocks": [
        {
          "p": "Usamos armazenamento técnico necessário para que a app funcione (sessão do Firebase Auth, preferências da interface). Não requer consentimento."
        },
        {
          "p": "A análise opcional (eventos agregados como `route_created`) só é ativada se aceitares no banner de consentimento. Podes mudar de ideias apagando a chave `pedalmap_consent` do armazenamento local do navegador ou voltando a esta página depois de limpar os dados do site."
        },
        {
          "p": "Não usamos cookies de publicidade de terceiros. Vê também [privacidade](/privacidad)."
        }
      ],
      "notice": "Tradução informativa. Em caso de divergência, prevalece a versão em espanhol."
    },
    "terms": {
      "title": "Termos de utilização",
      "metaTitle": "Termos | PedalMap",
      "description": "Termos de utilização do PedalMap.",
      "updated": "Última atualização: 10 de agosto de 2026",
      "blocks": [
        {
          "p": "O PedalMap é uma ferramenta de planeamento para ciclistas. Ao utilizá-la aceitas estes termos."
        },
        {
          "h": "Serviço"
        },
        {
          "p": "O PedalMap pode evoluir com novas funções. O Premium é cobrado conforme o plano que escolheres (mensal ou anual): no site através da Stripe, e cancelas no portal de cliente; na app para Android através do Google Play, e cancelas na Play Store → Pagamentos e subscrições."
        },
        {
          "h": "Utilização responsável"
        },
        {
          "p": "As rotas, o vento e o GPS são ajudas. Não substituem o bom senso, a sinalização nem as regras de trânsito. És responsável pela tua segurança na estrada ou no trilho."
        },
        {
          "h": "Contas e limites"
        },
        {
          "p": "O plano Free inclui limites de rotas guardadas, criações mensais e filtros. O modo convidado tem um teste mais reduzido e controlos para evitar reinícios repetidos dessa quota: usar uma janela privada não a repõe. Para continuar com os limites da conta Free, podes registar-te grátis. O abuso da API de rotas pode resultar numa limitação temporária (HTTP 429)."
        },
        {
          "h": "Conteúdo"
        },
        {
          "p": "As rotas públicas que partilhares podem ser vistas em Explorar. Não publiques dados pessoais de terceiros nem conteúdo ilegal. Não toleramos spam, assédio, ódio, conteúdo sexual nem usurpação de identidade."
        },
        {
          "p": "Podes denunciar qualquer perfil, rota ou atividade com o link «Denunciar» e bloquear um utilizador para deixares de ver o seu conteúdo. Revemos as denúncias num prazo máximo de 48 horas e retiramos o conteúdo ou suspendemos as contas que não cumpram estas regras."
        },
        {
          "h": "Contacto"
        },
        {
          "p": "Dúvidas gerais: {hello}. Suporte e privacidade: {contact}. Mais em [/privacidad](/privacidad)."
        }
      ],
      "notice": "Tradução informativa. Em caso de divergência, prevalece a versão em espanhol."
    },
    "deleteAccount": {
      "title": "Eliminar a tua conta do PedalMap",
      "metaTitle": "Eliminar a conta | PedalMap",
      "description": "Como eliminar a tua conta do PedalMap e todos os dados, no site ou na app para Android.",
      "blocks": [
        {
          "p": "Podes apagar a tua conta do PedalMap e todos os dados quando quiseres, sem custos."
        },
        {
          "h": "Na app ou no site"
        },
        {
          "ol": [
            "Inicia sessão no PedalMap (app para Android ou pedalmap.es).",
            "Vai a [Perfil](/perfil) e desce até «Eliminar conta».",
            "Toca em «Eliminar a minha conta», escreve ELIMINAR e confirma."
          ]
        },
        {
          "h": "Se não consegues entrar"
        },
        {
          "p": "Escreve para {contact} a partir do email da tua conta a pedir o apagamento. Fazemo-lo num prazo máximo de 30 dias e confirmamos por email."
        },
        {
          "h": "O que é apagado"
        },
        {
          "ul": [
            "A tua conta de acesso (email, nome e foto).",
            "Rotas guardadas e partilhadas, atividades, favoritos, seguidores e notificações.",
            "Perfil público, preferências e ligações a GPS ou Strava.",
            "Ficheiros GPX que tenhas carregado.",
            "Se tens Premium, a subscrição é cancelada de imediato e não voltas a ser cobrado (se a subscreveste no Google Play, confirma também na Play Store → Subscrições)."
          ]
        },
        {
          "h": "O que é conservado"
        },
        {
          "p": "Apenas as faturas de pagamentos já realizados, que a Stripe guarda durante o tempo exigido pela legislação fiscal, e métricas agregadas que não te identificam."
        }
      ],
      "notice": "Tradução informativa. Em caso de divergência, prevalece a versão em espanhol."
    }
  },
  "fr": {
    "privacy": {
      "title": "Confidentialité",
      "metaTitle": "Confidentialité | PedalMap",
      "description": "Politique de confidentialité et minimisation des données de PedalMap (RGPD).",
      "updated": "Dernière mise à jour : 8 décembre 2026",
      "blocks": [
        {
          "p": "PedalMap (responsable du traitement : contact {contact}) minimise les données personnelles. Nous ne traitons que ce qui est nécessaire à l’authentification, aux itinéraires enregistrés, aux préférences de cyclisme, à la sécurité du service et, si vous souscrivez à Premium, à la gestion de l’abonnement."
        },
        {
          "h": "Données traitées"
        },
        {
          "ul": [
            "Compte : e-mail, nom/photo si vous utilisez Google, UID Firebase Auth.",
            "Itinéraires et activités enregistrés (géométrie, statistiques, métadonnées).",
            "Préférences de vélo et filtres du planificateur.",
            "Sécurité et prévention des abus : pour limiter la création répétée d’essais invités, le service d’itinéraires utilise l’adresse IP reçue pour générer un identifiant pseudonyme par hachage, lié à l’UID anonyme et au mois UTC. Ce marqueur ne conserve pas l’IP en clair et n’est pas utilisé à des fins publicitaires.",
            "Données de facturation via Stripe ou Google Play (nous ne conservons aucun numéro de carte)."
          ]
        },
        {
          "h": "Finalités et base légale"
        },
        {
          "p": "Fourniture du service (contrat), sécurité et prévention des abus du mode invité au moyen d’identifiants pseudonymes limités au mois, et intérêt légitime à protéger la capacité du service. Les mesures d’audience du produit ne sont activées qu’avec votre consentement."
        },
        {
          "h": "Localisation"
        },
        {
          "p": "Nous ne suivons pas votre position en continu ni en arrière-plan. La géolocalisation de la carte ou du GPS pendant une activité nécessite votre autorisation explicite (navigateur ou Android) et sert, sur votre appareil, à centrer la carte et à enregistrer la sortie que vous lancez."
        },
        {
          "h": "Application Android"
        },
        {
          "p": "L’application PedalMap pour Android traite les mêmes données que le site. Elle demande l’autorisation de localisation (uniquement pendant l’utilisation) et de notifications (alertes de vent et de votre compte). Vous pouvez retirer ces autorisations à tout moment dans les paramètres d’Android. Elle ne contient pas de publicité et ne partage pas de données avec des tiers à des fins publicitaires."
        },
        {
          "h": "Sous-traitants"
        },
        {
          "ul": [
            "Firebase (Google) — Auth, Firestore, Hosting.",
            "Cloudflare Workers — proxy d’itinéraires et webhooks Stripe.",
            "OpenRouteService / HeiGIT — calcul d’itinéraires (coordonnées du trajet).",
            "MET Norway (Institut météorologique norvégien), via notre serveur — vent et météo par point du parcours (coordonnées approximatives uniquement, sans données du compte).",
            "Stripe — paiements Premium sur le site (abonnement mensuel/annuel).",
            "Google Play — paiements Premium dans l’application Android (Google traite le paiement ; nous ne recevons que l’état de l’abonnement)."
          ]
        },
        {
          "h": "Conservation et droits"
        },
        {
          "p": "Nous conservons le compte et les itinéraires tant que vous utilisez le service. Vous pouvez supprimer vous-même votre compte et toutes ses données depuis Profil → Supprimer le compte (site ou application), ou suivre les étapes de [/eliminar-cuenta](/eliminar-cuenta). Vous pouvez aussi demander l’accès, la rectification ou l’effacement en écrivant à {contact}. Les factures émises par Stripe sont conservées pendant la durée exigée par la réglementation fiscale."
        },
        {
          "p": "Plus de détails sur les cookies sur [/cookies](/cookies) et sur les conditions sur [/terminos](/terminos)."
        }
      ],
      "notice": "Traduction fournie à titre informatif. En cas de divergence, la version espagnole prévaut."
    },
    "cookies": {
      "title": "Cookies",
      "metaTitle": "Cookies | PedalMap",
      "description": "Informations sur les cookies et le stockage local de PedalMap.",
      "updated": "Dernière mise à jour : 10 août 2026",
      "blocks": [
        {
          "p": "Nous utilisons le stockage technique nécessaire au fonctionnement de l’application (session Firebase Auth, préférences d’interface). Il ne requiert pas de consentement."
        },
        {
          "p": "La mesure d’audience facultative (événements agrégés comme `route_created`) n’est activée que si vous l’acceptez dans le bandeau de consentement. Vous pouvez changer d’avis en supprimant la clé `pedalmap_consent` du stockage local du navigateur ou en revenant sur cette page après avoir effacé les données du site."
        },
        {
          "p": "Nous n’utilisons pas de cookies publicitaires tiers. Voir aussi [confidentialité](/privacidad)."
        }
      ],
      "notice": "Traduction fournie à titre informatif. En cas de divergence, la version espagnole prévaut."
    },
    "terms": {
      "title": "Conditions d’utilisation",
      "metaTitle": "Conditions | PedalMap",
      "description": "Conditions d’utilisation de PedalMap.",
      "updated": "Dernière mise à jour : 10 août 2026",
      "blocks": [
        {
          "p": "PedalMap est un outil de planification pour cyclistes. En l’utilisant, vous acceptez ces conditions."
        },
        {
          "h": "Service"
        },
        {
          "p": "PedalMap peut évoluer avec de nouvelles fonctions. Premium est facturé selon la formule choisie (mensuelle ou annuelle) : sur le site via Stripe, résiliable depuis le portail client ; dans l’application Android via Google Play, résiliable dans Play Store → Paiements et abonnements."
        },
        {
          "h": "Usage responsable"
        },
        {
          "p": "Les itinéraires, le vent et le GPS sont des aides. Ils ne remplacent ni le bon sens, ni la signalisation, ni le code de la route. Vous êtes responsable de votre sécurité sur la route ou les sentiers."
        },
        {
          "h": "Comptes et limites"
        },
        {
          "p": "La formule Free comporte des limites d’itinéraires enregistrés, de créations mensuelles et de filtres. Le mode invité offre un essai plus réduit, avec des contrôles empêchant de réinitialiser ce quota à répétition : une fenêtre de navigation privée ne le réinitialise pas. Pour continuer avec les limites du compte Free, inscrivez-vous gratuitement. L’abus de l’API d’itinéraires peut entraîner une limitation temporaire (HTTP 429)."
        },
        {
          "h": "Contenu"
        },
        {
          "p": "Les itinéraires publics que vous partagez peuvent apparaître dans Explorer. Ne publiez ni données personnelles de tiers ni contenu illégal. Nous ne tolérons ni spam, ni harcèlement, ni haine, ni contenu sexuel, ni usurpation d’identité."
        },
        {
          "p": "Vous pouvez signaler tout profil, itinéraire ou activité avec le lien « Signaler » et bloquer un utilisateur pour ne plus voir son contenu. Nous examinons les signalements sous 48 heures maximum et retirons le contenu ou suspendons les comptes qui enfreignent ces règles."
        },
        {
          "h": "Contact"
        },
        {
          "p": "Questions générales : {hello}. Assistance et confidentialité : {contact}. Plus d’informations sur [/privacidad](/privacidad)."
        }
      ],
      "notice": "Traduction fournie à titre informatif. En cas de divergence, la version espagnole prévaut."
    },
    "deleteAccount": {
      "title": "Supprimer votre compte PedalMap",
      "metaTitle": "Supprimer votre compte | PedalMap",
      "description": "Comment supprimer votre compte PedalMap et toutes vos données, depuis le site ou l’application Android.",
      "blocks": [
        {
          "p": "Vous pouvez supprimer votre compte PedalMap et toutes ses données à tout moment, gratuitement."
        },
        {
          "h": "Depuis l’application ou le site"
        },
        {
          "ol": [
            "Connectez-vous à PedalMap (application Android ou pedalmap.es).",
            "Allez dans [Profil](/perfil) et descendez jusqu’à « Supprimer le compte ».",
            "Appuyez sur « Supprimer mon compte », saisissez ELIMINAR et confirmez."
          ]
        },
        {
          "h": "Si vous ne pouvez pas vous connecter"
        },
        {
          "p": "Écrivez à {contact} depuis l’adresse e-mail de votre compte pour demander la suppression. Nous la réalisons sous 30 jours maximum et vous la confirmons par e-mail."
        },
        {
          "h": "Ce qui est supprimé"
        },
        {
          "ul": [
            "Votre compte (e-mail, nom et photo).",
            "Itinéraires enregistrés et partagés, activités, favoris, abonnés et notifications.",
            "Profil public, préférences et connexions GPS ou Strava.",
            "Fichiers GPX que vous avez importés.",
            "Si vous avez Premium, l’abonnement est résilié immédiatement et ne sera plus facturé (si vous l’avez souscrit sur Google Play, vérifiez aussi dans Play Store → Abonnements)."
          ]
        },
        {
          "h": "Ce qui est conservé"
        },
        {
          "p": "Uniquement les factures des paiements déjà effectués, que Stripe conserve pendant la durée exigée par la réglementation fiscale, et des statistiques agrégées qui ne vous identifient pas."
        }
      ],
      "notice": "Traduction fournie à titre informatif. En cas de divergence, la version espagnole prévaut."
    }
  },
  "en": {
    "privacy": {
      "title": "Privacy",
      "metaTitle": "Privacy | PedalMap",
      "description": "PedalMap privacy policy and data minimisation (GDPR).",
      "updated": "Last updated: 8 December 2026",
      "blocks": [
        {
          "p": "PedalMap (controller: contact {contact}) keeps personal data to a minimum. We only process what is needed for sign-in, saved routes, cycling preferences, service security and, if you subscribe to Premium, managing your subscription."
        },
        {
          "h": "Data we process"
        },
        {
          "ul": [
            "Account: email, name/photo if you use Google, Firebase Auth UID.",
            "Routes and activities you save (geometry, stats, metadata).",
            "Bike preferences and planner filters.",
            "Security and abuse prevention: to limit repeated guest trials, the routing service uses the IP address it receives to generate a hashed pseudonymous identifier linked to the anonymous UID and the UTC month. The marker does not store the IP in clear text and is not used for advertising.",
            "Billing data via Stripe or Google Play (we do not store card numbers)."
          ]
        },
        {
          "h": "Purposes and legal basis"
        },
        {
          "p": "Providing the service (contract), security and preventing abuse of guest mode through month-limited pseudonymous identifiers, and our legitimate interest in protecting the service’s capacity. Product analytics are only enabled if you give your consent."
        },
        {
          "h": "Location"
        },
        {
          "p": "We do not track your location continuously or in the background. Map or GPS geolocation during an activity requires your explicit permission (browser or Android) and is used on your device to centre the map and record the ride you start."
        },
        {
          "h": "Android app"
        },
        {
          "p": "The PedalMap Android app processes the same data as the website. It asks for location permission (only while you use the app) and notifications (wind and account alerts). You can withdraw both permissions in Android settings at any time. It contains no advertising and does not share data with third parties for advertising."
        },
        {
          "h": "Processors"
        },
        {
          "ul": [
            "Firebase (Google) — Auth, Firestore, Hosting.",
            "Cloudflare Workers — routing proxy and Stripe webhooks.",
            "OpenRouteService / HeiGIT — route calculation (route coordinates).",
            "MET Norway (Norwegian Meteorological Institute), through our server — wind and weather per route point (approximate coordinates only, no account data).",
            "Stripe — Premium payments on the website (monthly/yearly subscription).",
            "Google Play — Premium payments in the Android app (Google processes the payment; we only receive the subscription status)."
          ]
        },
        {
          "h": "Retention and your rights"
        },
        {
          "p": "We keep your account and routes while you use the service. You can delete your account and all its data yourself from Profile → Delete account (website or app), or follow the steps at [/eliminar-cuenta](/eliminar-cuenta). You can also request access, rectification or erasure by writing to {contact}. Invoices issued by Stripe are kept for the period required by tax law."
        },
        {
          "p": "More on cookies at [/cookies](/cookies) and terms at [/terminos](/terminos)."
        }
      ],
      "notice": "This translation is for information only. In case of discrepancy, the Spanish version prevails."
    },
    "cookies": {
      "title": "Cookies",
      "metaTitle": "Cookies | PedalMap",
      "description": "Information about cookies and local storage in PedalMap.",
      "updated": "Last updated: 10 August 2026",
      "blocks": [
        {
          "p": "We use technical storage that the app needs to work (Firebase Auth session, interface preferences). It does not require consent."
        },
        {
          "p": "Optional analytics (aggregate events such as `route_created`) are only enabled if you accept them in the consent banner. You can change your mind by deleting the `pedalmap_consent` key from your browser’s local storage, or by coming back to this page after clearing the site’s data."
        },
        {
          "p": "We do not use third-party advertising cookies. See also [privacy](/privacidad)."
        }
      ],
      "notice": "This translation is for information only. In case of discrepancy, the Spanish version prevails."
    },
    "terms": {
      "title": "Terms of use",
      "metaTitle": "Terms | PedalMap",
      "description": "PedalMap terms of use.",
      "updated": "Last updated: 10 August 2026",
      "blocks": [
        {
          "p": "PedalMap is a route planning tool for cyclists. By using it you accept these terms."
        },
        {
          "h": "Service"
        },
        {
          "p": "PedalMap may evolve with new features. Premium is charged according to the plan you choose (monthly or yearly): on the website via Stripe, cancellable from the customer portal; in the Android app via Google Play, cancellable in Play Store → Payments & subscriptions."
        },
        {
          "h": "Responsible use"
        },
        {
          "p": "Routes, wind and GPS are aids. They do not replace common sense, road signs or traffic rules. You are responsible for your own safety on the road or trail."
        },
        {
          "h": "Accounts and limits"
        },
        {
          "p": "The Free plan includes limits on saved routes, monthly creations and filters. Guest mode has a smaller trial and controls that prevent repeatedly resetting that quota: a private window does not reset it. To continue with the Free account limits, you can sign up for free. Abuse of the routing API may lead to temporary throttling (HTTP 429)."
        },
        {
          "h": "Content"
        },
        {
          "p": "Public routes you share may appear in Explore. Do not publish other people’s personal data or illegal content. We do not tolerate spam, harassment, hate, sexual content or impersonation."
        },
        {
          "p": "You can report any profile, route or activity with the «Report» link and block a user to stop seeing their content. We review reports within 48 hours at most and remove content or suspend accounts that break these rules."
        },
        {
          "h": "Contact"
        },
        {
          "p": "General questions: {hello}. Support and privacy: {contact}. More at [/privacidad](/privacidad)."
        }
      ],
      "notice": "This translation is for information only. In case of discrepancy, the Spanish version prevails."
    },
    "deleteAccount": {
      "title": "Delete your PedalMap account",
      "metaTitle": "Delete your account | PedalMap",
      "description": "How to delete your PedalMap account and all your data, from the website or the Android app.",
      "blocks": [
        {
          "p": "You can delete your PedalMap account and all its data whenever you want, free of charge."
        },
        {
          "h": "From the app or the website"
        },
        {
          "ol": [
            "Sign in to PedalMap (Android app or pedalmap.es).",
            "Go to [Profile](/perfil) and scroll down to «Delete account».",
            "Tap «Delete my account», type ELIMINAR and confirm."
          ]
        },
        {
          "h": "If you can’t sign in"
        },
        {
          "p": "Write to {contact} from your account’s email address asking for deletion. We do it within 30 days at most and confirm by email."
        },
        {
          "h": "What is deleted"
        },
        {
          "ul": [
            "Your account (email, name and photo).",
            "Saved and shared routes, activities, favourites, followers and notifications.",
            "Public profile, preferences and GPS or Strava connections.",
            "GPX files you have uploaded.",
            "If you have Premium, the subscription is cancelled immediately and you won’t be charged again (if you subscribed on Google Play, also check Play Store → Subscriptions)."
          ]
        },
        {
          "h": "What is kept"
        },
        {
          "p": "Only invoices for payments already made, which Stripe keeps for the period required by tax law, and aggregate statistics that do not identify you."
        }
      ],
      "notice": "This translation is for information only. In case of discrepancy, the Spanish version prevails."
    }
  }
}
