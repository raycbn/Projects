/** Textos de los correos de avisos (viento, te siguen, Cheers, ruta guardada) por idioma. */
import type { EmailLocale } from './emailLocale'

export type AlertCopy = {
  hello: (name?: string | null) => string
  yourRoute: string
  aCyclist: string
  windSubject: (title: string) => string
  windBody: (title: string, scoreBit: string) => string
  windWhen: (caption: string) => string
  openRoute: (url: string) => string
  windFooter: string
  followSubject: (name: string) => string
  followBody: (name: string) => string
  followCommunity: (url: string) => string
  followPwa: string
  communityFooter: string
  pwaSteps: (appUrl: string) => string[]
  cheersSubject: (name: string) => string
  cheersBody: (name: string, title: string) => string
  viewRoute: (url: string) => string
  savedSubject: (title: string) => string
  savedBody: (title: string, stats: string) => string
  openIt: (url: string) => string
  savedNext: string
  createAnother: (url: string) => string
  savedSign: string
}

const ES: AlertCopy = {
  hello: (name) => `Hola${name ? ` ${name}` : ''},`,
  yourRoute: 'Tu ruta',
  aCyclist: 'Un ciclista',
  windSubject: (title) => `PedalMap · mejor ventana para ${title}`,
  windBody: (title, scoreBit) => `Hay una ventana excelente para «${title}»${scoreBit}.`,
  windWhen: (caption) => `Cuándo: ${caption}`,
  openRoute: (url) => `Abrir ruta: ${url}`,
  windFooter: 'Puedes desactivar avisos en Perfil.',
  followSubject: (name) => `PedalMap · ${name} te sigue`,
  followBody: (name) => `${name} ha empezado a seguirte en PedalMap.`,
  followCommunity: (url) => `Mira tu comunidad: ${url}`,
  followPwa: 'También puedes ver el aviso en la app PedalMap (PWA) si la tienes instalada.',
  communityFooter: 'Puedes desactivar estos correos en Perfil → Avisos de comunidad.',
  pwaSteps: (appUrl) => [
    `Para recibir avisos al instante en el móvil (como una app):`,
    ``,
    `1) Abre ${appUrl} en el navegador (Safari en iPhone, Chrome en Android).`,
    `2) iPhone (Safari): toca Compartir → «Añadir a pantalla de inicio».`,
    `3) Android (Chrome): menú ⋮ → «Instalar app» o «Añadir a la pantalla de inicio».`,
    `4) Abre PedalMap desde el icono, inicia sesión y acepta notificaciones en Perfil.`,
    ``,
    `Así te llegarán los «te siguen» aunque no tengas el correo a mano.`,
  ],
  cheersSubject: (name) => `PedalMap · ${name} te dio Cheers 🙌`,
  cheersBody: (name, title) => `${name} te dio Cheers 🙌 en tu ruta «${title}».`,
  viewRoute: (url) => `Ver ruta: ${url}`,
  savedSubject: (title) => `PedalMap · ruta lista: ${title}`,
  savedBody: (title, stats) => `Tu ruta «${title}» ya está guardada${stats ? ` (${stats})` : ''}.`,
  openIt: (url) => `Ábrela: ${url}`,
  savedNext: 'Siguiente paso: exporta GPX, mira el viento o compártela con la grupeta.',
  createAnother: (url) => `Crear otra gratis: ${url}`,
  savedSign: '— PedalMap · Hecho en España',
}

const CA: AlertCopy = {
  hello: (name) => `Hola${name ? ` ${name}` : ''},`,
  yourRoute: 'La teva ruta',
  aCyclist: 'Un ciclista',
  windSubject: (title) => `PedalMap · millor finestra per a ${title}`,
  windBody: (title, scoreBit) => `Hi ha una finestra excel·lent per a «${title}»${scoreBit}.`,
  windWhen: (caption) => `Quan: ${caption}`,
  openRoute: (url) => `Obrir la ruta: ${url}`,
  windFooter: 'Pots desactivar els avisos al Perfil.',
  followSubject: (name) => `PedalMap · ${name} et segueix`,
  followBody: (name) => `${name} ha començat a seguir-te a PedalMap.`,
  followCommunity: (url) => `Mira la teva comunitat: ${url}`,
  followPwa: 'També pots veure l’avís a l’app PedalMap (PWA) si la tens instal·lada.',
  communityFooter: 'Pots desactivar aquests correus a Perfil → Avisos de comunitat.',
  pwaSteps: (appUrl) => [
    `Per rebre avisos a l’instant al mòbil (com una app):`,
    ``,
    `1) Obre ${appUrl} al navegador (Safari a l’iPhone, Chrome a l’Android).`,
    `2) iPhone (Safari): toca Compartir → «Afegeix a la pantalla d’inici».`,
    `3) Android (Chrome): menú ⋮ → «Instal·la l’app» o «Afegeix a la pantalla d’inici».`,
    `4) Obre PedalMap des de la icona, inicia la sessió i accepta les notificacions al Perfil.`,
  ],
  cheersSubject: (name) => `PedalMap · ${name} t’ha donat Cheers 🙌`,
  cheersBody: (name, title) => `${name} t’ha donat Cheers 🙌 a la teva ruta «${title}».`,
  viewRoute: (url) => `Veure la ruta: ${url}`,
  savedSubject: (title) => `PedalMap · ruta a punt: ${title}`,
  savedBody: (title, stats) => `La teva ruta «${title}» ja està desada${stats ? ` (${stats})` : ''}.`,
  openIt: (url) => `Obre-la: ${url}`,
  savedNext: 'Següent pas: exporta el GPX, mira el vent o comparteix-la amb la colla.',
  createAnother: (url) => `Crear-ne una altra gratis: ${url}`,
  savedSign: '— PedalMap',
}

const PT: AlertCopy = {
  hello: (name) => `Olá${name ? ` ${name}` : ''},`,
  yourRoute: 'O teu percurso',
  aCyclist: 'Um ciclista',
  windSubject: (title) => `PedalMap · melhor janela para ${title}`,
  windBody: (title, scoreBit) => `Há uma janela excelente para «${title}»${scoreBit}.`,
  windWhen: (caption) => `Quando: ${caption}`,
  openRoute: (url) => `Abrir percurso: ${url}`,
  windFooter: 'Podes desativar os avisos no Perfil.',
  followSubject: (name) => `PedalMap · ${name} segue-te`,
  followBody: (name) => `${name} começou a seguir-te no PedalMap.`,
  followCommunity: (url) => `Vê a tua comunidade: ${url}`,
  followPwa: 'Também podes ver o aviso na app PedalMap (PWA) se a tiveres instalada.',
  communityFooter: 'Podes desativar estes emails em Perfil → Avisos da comunidade.',
  pwaSteps: (appUrl) => [
    `Para receberes avisos no momento no telemóvel (como uma app):`,
    ``,
    `1) Abre ${appUrl} no navegador (Safari no iPhone, Chrome no Android).`,
    `2) iPhone (Safari): toca em Partilhar → «Adicionar ao ecrã principal».`,
    `3) Android (Chrome): menu ⋮ → «Instalar app» ou «Adicionar ao ecrã principal».`,
    `4) Abre o PedalMap a partir do ícone, inicia sessão e aceita as notificações no Perfil.`,
  ],
  cheersSubject: (name) => `PedalMap · ${name} deu-te Cheers 🙌`,
  cheersBody: (name, title) => `${name} deu-te Cheers 🙌 no teu percurso «${title}».`,
  viewRoute: (url) => `Ver percurso: ${url}`,
  savedSubject: (title) => `PedalMap · percurso pronto: ${title}`,
  savedBody: (title, stats) => `O teu percurso «${title}» já está guardado${stats ? ` (${stats})` : ''}.`,
  openIt: (url) => `Abre-o: ${url}`,
  savedNext: 'Próximo passo: exporta o GPX, vê o vento ou partilha-o com o grupo.',
  createAnother: (url) => `Criar outro grátis: ${url}`,
  savedSign: '— PedalMap',
}

const FR: AlertCopy = {
  hello: (name) => `Bonjour${name ? ` ${name}` : ''},`,
  yourRoute: 'Votre itinéraire',
  aCyclist: 'Un cycliste',
  windSubject: (title) => `PedalMap · meilleur créneau pour ${title}`,
  windBody: (title, scoreBit) => `Un excellent créneau s’ouvre pour « ${title} »${scoreBit}.`,
  windWhen: (caption) => `Quand : ${caption}`,
  openRoute: (url) => `Ouvrir l’itinéraire : ${url}`,
  windFooter: 'Vous pouvez désactiver les alertes dans Profil.',
  followSubject: (name) => `PedalMap · ${name} vous suit`,
  followBody: (name) => `${name} a commencé à vous suivre sur PedalMap.`,
  followCommunity: (url) => `Voir votre communauté : ${url}`,
  followPwa: 'Vous pouvez aussi voir l’alerte dans l’appli PedalMap (PWA) si elle est installée.',
  communityFooter: 'Vous pouvez désactiver ces e-mails dans Profil → Alertes communauté.',
  pwaSteps: (appUrl) => [
    `Pour recevoir les alertes instantanément sur votre mobile (comme une appli) :`,
    ``,
    `1) Ouvrez ${appUrl} dans le navigateur (Safari sur iPhone, Chrome sur Android).`,
    `2) iPhone (Safari) : Partager → « Sur l’écran d’accueil ».`,
    `3) Android (Chrome) : menu ⋮ → « Installer l’appli » ou « Ajouter à l’écran d’accueil ».`,
    `4) Ouvrez PedalMap depuis l’icône, connectez-vous et acceptez les notifications dans Profil.`,
  ],
  cheersSubject: (name) => `PedalMap · ${name} vous a envoyé un Cheers 🙌`,
  cheersBody: (name, title) => `${name} vous a envoyé un Cheers 🙌 sur votre itinéraire « ${title} ».`,
  viewRoute: (url) => `Voir l’itinéraire : ${url}`,
  savedSubject: (title) => `PedalMap · itinéraire prêt : ${title}`,
  savedBody: (title, stats) => `Votre itinéraire « ${title} » est enregistré${stats ? ` (${stats})` : ''}.`,
  openIt: (url) => `Ouvrez-le : ${url}`,
  savedNext: 'Étape suivante : exportez le GPX, regardez le vent ou partagez-le avec votre groupe.',
  createAnother: (url) => `En créer un autre gratuitement : ${url}`,
  savedSign: '— PedalMap',
}

const EN: AlertCopy = {
  hello: (name) => `Hi${name ? ` ${name}` : ''},`,
  yourRoute: 'Your route',
  aCyclist: 'A cyclist',
  windSubject: (title) => `PedalMap · best window for ${title}`,
  windBody: (title, scoreBit) => `There's a great riding window for "${title}"${scoreBit}.`,
  windWhen: (caption) => `When: ${caption}`,
  openRoute: (url) => `Open route: ${url}`,
  windFooter: 'You can turn alerts off in Profile.',
  followSubject: (name) => `PedalMap · ${name} is following you`,
  followBody: (name) => `${name} started following you on PedalMap.`,
  followCommunity: (url) => `See your community: ${url}`,
  followPwa: 'You can also see the alert in the PedalMap app (PWA) if you have it installed.',
  communityFooter: 'You can turn these emails off in Profile → Community alerts.',
  pwaSteps: (appUrl) => [
    `To get alerts instantly on your phone (like an app):`,
    ``,
    `1) Open ${appUrl} in your browser (Safari on iPhone, Chrome on Android).`,
    `2) iPhone (Safari): tap Share → "Add to Home Screen".`,
    `3) Android (Chrome): menu ⋮ → "Install app" or "Add to Home screen".`,
    `4) Open PedalMap from the icon, sign in and allow notifications in Profile.`,
  ],
  cheersSubject: (name) => `PedalMap · ${name} gave you Cheers 🙌`,
  cheersBody: (name, title) => `${name} gave you Cheers 🙌 on your route "${title}".`,
  viewRoute: (url) => `View route: ${url}`,
  savedSubject: (title) => `PedalMap · route ready: ${title}`,
  savedBody: (title, stats) => `Your route "${title}" is saved${stats ? ` (${stats})` : ''}.`,
  openIt: (url) => `Open it: ${url}`,
  savedNext: 'Next: export the GPX, check the wind or share it with your group.',
  createAnother: (url) => `Create another for free: ${url}`,
  savedSign: '— PedalMap',
}

const COPY: Record<EmailLocale, AlertCopy> = { es: ES, ca: CA, pt: PT, fr: FR, en: EN }

export function alertCopy(locale: EmailLocale): AlertCopy {
  return COPY[locale] ?? ES
}
