/**
 * Versiones en catalán, portugués, francés e inglés de los correos de ciclo de vida.
 * El español vive en lifecycleEmails.ts (sin cambios) y es el idioma por defecto.
 */
import type { LifecycleKind, LifecycleVars } from './lifecycleEmails'
import type { MailMessage } from './mail'
import { formatEmailAmount, formatEmailDate, type EmailLocale } from './emailLocale'

type Lang = Exclude<EmailLocale, 'es'>

type Copy = {
  hello: string
  sign: string
  optOut: (app: string) => string
  welcome: { subject: string; intro: string; s1: string; s2: string; s3: string; gpx: string }
  firstRoute: { subject: string; p1: string; open: string; how: string; demo: string }
  trial: { subjectWhen: string; subject: string; bodyWhen: string; body: string; perks: string; manage: string }
  winback: { subject: string; p1: string; back: string; ask: string }
  beta: { subject: string; p1: string; gift: string; steps: string; s1: string; s2: string; s3: string; ask: string; limited: string }
  payment: { subject: string; withAmount: string; without: string; retry: string; ignore: string }
}

const COPY: Record<Lang, Copy> = {
  ca: {
    hello: 'Hola,',
    sign: '— L’equip de PedalMap',
    optOut: (app) => `Si no vols rebre aquests correus, desactiva’ls al teu perfil: ${app}/perfil`,
    welcome: {
      subject: 'Benvingut a PedalMap 🚴',
      intro: 'Ja tens compte a PedalMap. Tres coses per començar:',
      s1: 'Traça la teva primera ruta al planificador',
      s2: 'Mira rutes d’altres ciclistes a Explorar',
      s3: 'Calcula què menjar i beure a la sortida amb Fuel',
      gpx: 'Les rutes s’exporten a GPX per al teu Garmin, Wahoo o el mòbil.',
    },
    firstRoute: {
      subject: 'La teva primera ruta a PedalMap, en 5 minuts',
      p1: 'Fa un parell de dies que vas crear el compte i encara no has traçat cap ruta.',
      open: 'Obre el planificador',
      how: 'Tria sortida i destinació (o una ruta circular per distància), revisa el desnivell i el vent previst i desa-la o exporta-la a GPX.',
      demo: 'Prefereixes veure-ho abans? Prova la demo sense tocar res',
    },
    trial: {
      subjectWhen: 'La teva prova de PedalMap Premium acaba el {when}',
      subject: 'La teva prova de PedalMap Premium acaba aviat',
      bodyWhen: 'La teva prova gratuïta de Premium acaba el {when}. A partir d’aquell dia es cobrarà el pla que vas triar, tret que el cancel·lis abans.',
      body: 'La teva prova gratuïta de Premium acaba d’aquí a uns dies. Després es cobrarà el pla que vas triar, tret que el cancel·lis abans.',
      perks: 'Amb Premium continues tenint rutes il·limitades, avisos de vent a totes les teves rutes i Fuel inclòs.',
      manage: 'Pots revisar o cancel·lar la subscripció quan vulguis a',
    },
    winback: {
      subject: 'Les teves rutes continuen a PedalMap',
      p1: 'La teva subscripció Premium s’ha cancel·lat. Les rutes desades continuen al teu compte i pots continuar fent servir PedalMap gratis.',
      back: 'Si et ve de gust tornar a Premium, els plans són a',
      ask: 'Alguna cosa no et va convèncer? Respon a aquest correu i explica-ho: ho llegim tot.',
    },
    beta: {
      subject: 'Tens Android? Prova l’app de PedalMap i emporta’t 3 mesos de Premium',
      p1: 'L’app de PedalMap per a Android és gairebé a punt. Abans de publicar-la a Google Play, Google ens demana que un grup de ciclistes la provi durant 14 dies, i ens encantaria que en fossis un.',
      gift: 'Com a agraïment, et regalem 3 mesos de PedalMap Premium: rutes i GPX il·limitats, avisos de vent a totes les teves rutes i Fuel inclòs.',
      steps: 'Apuntar-t’hi porta 2 minuts:',
      s1: 'Entra a {url} des del teu mòbil Android.',
      s2: 'Uneix-te al grup de provadors i accepta la invitació de Google Play.',
      s3: 'Instal·la PedalMap i entra amb el teu compte: els 3 mesos de Premium s’activen sols.',
      ask: 'Només et demanem que la facis servir com sempre i que no la desinstal·lis durant 14 dies. Si veus alguna cosa estranya, respon a aquest correu.',
      limited: 'Les places amb premi són limitades. Fas servir iPhone? Ignora aquest correu: t’avisarem quan arribi la versió per a iOS.',
    },
    payment: {
      subject: 'No hem pogut cobrar la teva subscripció de PedalMap',
      withAmount: 'L’últim cobrament de la teva subscripció Premium ({amount}) no s’ha pogut completar.',
      without: 'L’últim cobrament de la teva subscripció Premium no s’ha pogut completar.',
      retry: 'Stripe el tornarà a intentar els propers dies. Per no perdre Premium, revisa el mètode de pagament:',
      ignore: 'Si ja l’has actualitzat, ignora aquest correu.',
    },
  },
  pt: {
    hello: 'Olá,',
    sign: '— A equipa PedalMap',
    optOut: (app) => `Se não quiseres receber estes emails, desativa-os no teu perfil: ${app}/perfil`,
    welcome: {
      subject: 'Bem-vindo ao PedalMap 🚴',
      intro: 'Já tens conta no PedalMap. Três coisas para começar:',
      s1: 'Traça o teu primeiro percurso no planeador',
      s2: 'Vê percursos de outros ciclistas em Explorar',
      s3: 'Calcula o que comer e beber na saída com o Fuel',
      gpx: 'Os percursos exportam-se em GPX para o teu Garmin, Wahoo ou telemóvel.',
    },
    firstRoute: {
      subject: 'O teu primeiro percurso no PedalMap, em 5 minutos',
      p1: 'Criaste a tua conta há uns dias e ainda não traçaste nenhum percurso.',
      open: 'Abre o planeador',
      how: 'Escolhe partida e destino (ou um percurso circular por distância), revê o desnível e o vento previsto e guarda-o ou exporta-o em GPX.',
      demo: 'Preferes ver primeiro? Experimenta a demo sem mexer em nada',
    },
    trial: {
      subjectWhen: 'O teu teste do PedalMap Premium termina a {when}',
      subject: 'O teu teste do PedalMap Premium termina em breve',
      bodyWhen: 'O teu teste gratuito do Premium termina a {when}. A partir desse dia será cobrado o plano que escolheste, a não ser que o canceles antes.',
      body: 'O teu teste gratuito do Premium termina dentro de alguns dias. Depois será cobrado o plano que escolheste, a não ser que o canceles antes.',
      perks: 'Com o Premium continuas a ter percursos ilimitados, avisos de vento em todos os teus percursos e o Fuel incluído.',
      manage: 'Podes rever ou cancelar a tua subscrição quando quiseres em',
    },
    winback: {
      subject: 'Os teus percursos continuam no PedalMap',
      p1: 'A tua subscrição Premium foi cancelada. Os teus percursos guardados continuam na tua conta e podes continuar a usar o PedalMap grátis.',
      back: 'Se quiseres voltar ao Premium, os planos estão em',
      ask: 'Alguma coisa não te convenceu? Responde a este email e conta-nos: lemos tudo.',
    },
    beta: {
      subject: 'Tens Android? Experimenta a app PedalMap e ganha 3 meses de Premium',
      p1: 'A app PedalMap para Android está quase pronta. Antes de a publicar no Google Play, a Google pede-nos que um grupo de ciclistas a teste durante 14 dias, e adorávamos que fosses um deles.',
      gift: 'Como agradecimento, oferecemos-te 3 meses de PedalMap Premium: percursos e GPX ilimitados, avisos de vento em todos os teus percursos e o Fuel incluído.',
      steps: 'Inscrever-te leva 2 minutos:',
      s1: 'Entra em {url} no teu telemóvel Android.',
      s2: 'Junta-te ao grupo de testadores e aceita o convite do Google Play.',
      s3: 'Instala o PedalMap e entra com a tua conta: os 3 meses de Premium ativam-se sozinhos.',
      ask: 'Só te pedimos que a uses como sempre e que não a desinstales durante 14 dias. Se vires algo estranho, responde a este email.',
      limited: 'Os lugares com prémio são limitados. Usas iPhone? Ignora este email: avisamos-te quando chegar a versão para iOS.',
    },
    payment: {
      subject: 'Não conseguimos cobrar a tua subscrição PedalMap',
      withAmount: 'A última cobrança da tua subscrição Premium ({amount}) não foi concluída.',
      without: 'A última cobrança da tua subscrição Premium não foi concluída.',
      retry: 'O Stripe vai tentar de novo nos próximos dias. Para não perderes o Premium, verifica o teu método de pagamento:',
      ignore: 'Se já o atualizaste, ignora este email.',
    },
  },
  fr: {
    hello: 'Bonjour,',
    sign: '— L’équipe PedalMap',
    optOut: (app) => `Pour ne plus recevoir ces e-mails, désactivez-les dans votre profil : ${app}/perfil`,
    welcome: {
      subject: 'Bienvenue sur PedalMap 🚴',
      intro: 'Votre compte PedalMap est prêt. Trois choses pour commencer :',
      s1: 'Tracez votre premier itinéraire dans le planificateur',
      s2: 'Découvrez les itinéraires d’autres cyclistes dans Explorer',
      s3: 'Calculez quoi manger et boire pendant la sortie avec Fuel',
      gpx: 'Les itinéraires s’exportent en GPX pour votre Garmin, Wahoo ou mobile.',
    },
    firstRoute: {
      subject: 'Votre premier itinéraire PedalMap, en 5 minutes',
      p1: 'Vous avez créé votre compte il y a quelques jours et n’avez pas encore tracé d’itinéraire.',
      open: 'Ouvrez le planificateur',
      how: 'Choisissez départ et arrivée (ou une boucle par distance), vérifiez le dénivelé et le vent prévu, puis enregistrez ou exportez en GPX.',
      demo: 'Vous préférez voir d’abord ? Essayez la démo sans rien toucher',
    },
    trial: {
      subjectWhen: 'Votre essai PedalMap Premium se termine le {when}',
      subject: 'Votre essai PedalMap Premium se termine bientôt',
      bodyWhen: 'Votre essai gratuit de Premium se termine le {when}. À partir de cette date, la formule choisie sera facturée, sauf résiliation avant.',
      body: 'Votre essai gratuit de Premium se termine dans quelques jours. La formule choisie sera ensuite facturée, sauf résiliation avant.',
      perks: 'Avec Premium, vous gardez les itinéraires illimités, les alertes vent sur tous vos itinéraires et Fuel inclus.',
      manage: 'Vous pouvez consulter ou résilier votre abonnement à tout moment sur',
    },
    winback: {
      subject: 'Vos itinéraires sont toujours sur PedalMap',
      p1: 'Votre abonnement Premium a été résilié. Vos itinéraires enregistrés restent sur votre compte et vous pouvez continuer à utiliser PedalMap gratuitement.',
      back: 'Envie de revenir à Premium ? Les formules sont sur',
      ask: 'Quelque chose ne vous a pas convaincu ? Répondez à cet e-mail : nous lisons tout.',
    },
    beta: {
      subject: 'Vous avez Android ? Testez l’appli PedalMap et gagnez 3 mois de Premium',
      p1: 'L’appli PedalMap pour Android est presque prête. Avant sa publication sur Google Play, Google demande qu’un groupe de cyclistes la teste pendant 14 jours, et nous aimerions beaucoup que vous en fassiez partie.',
      gift: 'Pour vous remercier, nous vous offrons 3 mois de PedalMap Premium : itinéraires et GPX illimités, alertes vent sur tous vos itinéraires et Fuel inclus.',
      steps: 'L’inscription prend 2 minutes :',
      s1: 'Ouvrez {url} depuis votre mobile Android.',
      s2: 'Rejoignez le groupe de testeurs et acceptez l’invitation Google Play.',
      s3: 'Installez PedalMap et connectez-vous : les 3 mois de Premium s’activent automatiquement.',
      ask: 'Nous vous demandons seulement de l’utiliser normalement et de ne pas la désinstaller pendant 14 jours. Un souci ? Répondez à cet e-mail.',
      limited: 'Les places avec récompense sont limitées. Vous êtes sur iPhone ? Ignorez cet e-mail : nous vous préviendrons à l’arrivée de la version iOS.',
    },
    payment: {
      subject: 'Nous n’avons pas pu prélever votre abonnement PedalMap',
      withAmount: 'Le dernier prélèvement de votre abonnement Premium ({amount}) n’a pas abouti.',
      without: 'Le dernier prélèvement de votre abonnement Premium n’a pas abouti.',
      retry: 'Stripe réessaiera dans les prochains jours. Pour ne pas perdre Premium, vérifiez votre moyen de paiement :',
      ignore: 'Si vous l’avez déjà mis à jour, ignorez cet e-mail.',
    },
  },
  en: {
    hello: 'Hi,',
    sign: '— The PedalMap team',
    optOut: (app) => `If you'd rather not get these emails, turn them off in your profile: ${app}/perfil`,
    welcome: {
      subject: 'Welcome to PedalMap 🚴',
      intro: 'Your PedalMap account is ready. Three things to get started:',
      s1: 'Plan your first route in the planner',
      s2: 'See other cyclists’ routes in Explore',
      s3: 'Work out what to eat and drink on the ride with Fuel',
      gpx: 'Routes export to GPX for your Garmin, Wahoo or phone.',
    },
    firstRoute: {
      subject: 'Your first PedalMap route, in 5 minutes',
      p1: 'You created your account a couple of days ago and haven’t planned a route yet.',
      open: 'Open the planner',
      how: 'Pick a start and destination (or a loop by distance), check the climbing and forecast wind, then save it or export it to GPX.',
      demo: 'Rather see it first? Try the demo without touching anything',
    },
    trial: {
      subjectWhen: 'Your PedalMap Premium trial ends on {when}',
      subject: 'Your PedalMap Premium trial ends soon',
      bodyWhen: 'Your free Premium trial ends on {when}. From that day you’ll be charged for the plan you chose, unless you cancel before then.',
      body: 'Your free Premium trial ends in a few days. After that you’ll be charged for the plan you chose, unless you cancel before then.',
      perks: 'With Premium you keep unlimited routes, wind alerts on all your routes and Fuel included.',
      manage: 'You can review or cancel your subscription anytime at',
    },
    winback: {
      subject: 'Your routes are still on PedalMap',
      p1: 'Your Premium subscription has been cancelled. Your saved routes are still in your account and you can keep using PedalMap for free.',
      back: 'If you fancy coming back to Premium, the plans are at',
      ask: 'Something didn’t work for you? Reply to this email and tell us: we read everything.',
    },
    beta: {
      subject: 'On Android? Try the PedalMap app and get 3 months of Premium',
      p1: 'The PedalMap Android app is almost ready. Before we publish it on Google Play, Google asks for a group of cyclists to test it for 14 days, and we’d love you to be one of them.',
      gift: 'As a thank-you, we’ll give you 3 months of PedalMap Premium: unlimited routes and GPX, wind alerts on all your routes and Fuel included.',
      steps: 'Signing up takes 2 minutes:',
      s1: 'Open {url} on your Android phone.',
      s2: 'Join the testers group and accept the Google Play invitation.',
      s3: 'Install PedalMap and sign in: your 3 months of Premium activate automatically.',
      ask: 'All we ask is that you use it as usual and don’t uninstall it for 14 days. Spot something odd? Reply to this email.',
      limited: 'Rewarded places are limited. On iPhone? Ignore this email: we’ll let you know when the iOS version arrives.',
    },
    payment: {
      subject: 'We couldn’t charge your PedalMap subscription',
      withAmount: 'The latest payment for your Premium subscription ({amount}) didn’t go through.',
      without: 'The latest payment for your Premium subscription didn’t go through.',
      retry: 'Stripe will retry over the next few days. To keep Premium, check your payment method:',
      ignore: 'If you’ve already updated it, ignore this email.',
    },
  },
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`)
}

export function lifecycleEmailTranslated(
  locale: Lang,
  kind: LifecycleKind,
  vars: LifecycleVars,
): Pick<MailMessage, 'subject' | 'text'> {
  const c = COPY[locale]
  const app = vars.appUrl.replace(/\/+$/, '')
  const sign = ['', c.sign]
  const footer = ['', c.optOut(app)]
  switch (kind) {
    case 'welcome':
      return {
        subject: c.welcome.subject,
        text: [
          c.hello,
          '',
          c.welcome.intro,
          '',
          `1. ${c.welcome.s1}: ${app}/route-planner`,
          `2. ${c.welcome.s2}: ${app}/explorar`,
          `3. ${c.welcome.s3}: ${app}/fuel`,
          '',
          c.welcome.gpx,
          ...sign,
          ...footer,
        ].join('\n'),
      }
    case 'first_route':
      return {
        subject: c.firstRoute.subject,
        text: [
          c.hello,
          '',
          c.firstRoute.p1,
          '',
          `${c.firstRoute.open}: ${app}/route-planner`,
          c.firstRoute.how,
          '',
          `${c.firstRoute.demo}: ${app}/planificador-demo`,
          ...sign,
          ...footer,
        ].join('\n'),
      }
    case 'trial_ending': {
      const when =
        typeof vars.trialEnd === 'number' && Number.isFinite(vars.trialEnd) && vars.trialEnd > 0
          ? formatEmailDate(vars.trialEnd, locale)
          : null
      return {
        subject: when ? fill(c.trial.subjectWhen, { when }) : c.trial.subject,
        text: [
          c.hello,
          '',
          when ? fill(c.trial.bodyWhen, { when }) : c.trial.body,
          '',
          c.trial.perks,
          '',
          `${c.trial.manage} ${app}/premium`,
          ...sign,
          ...footer,
        ].join('\n'),
      }
    }
    case 'winback':
      return {
        subject: c.winback.subject,
        text: [
          c.hello,
          '',
          c.winback.p1,
          '',
          `${c.winback.back} ${app}/premium`,
          '',
          c.winback.ask,
          ...sign,
          ...footer,
        ].join('\n'),
      }
    case 'android_beta':
      return {
        subject: c.beta.subject,
        text: [
          c.hello,
          '',
          c.beta.p1,
          '',
          c.beta.gift,
          '',
          c.beta.steps,
          `1. ${fill(c.beta.s1, { url: `${app}/android-beta` })}`,
          `2. ${c.beta.s2}`,
          `3. ${c.beta.s3}`,
          '',
          c.beta.ask,
          '',
          c.beta.limited,
          ...sign,
          ...footer,
        ].join('\n'),
      }
    case 'payment_failed': {
      const amount =
        typeof vars.amountCents === 'number' && Number.isFinite(vars.amountCents) && vars.amountCents > 0
          ? formatEmailAmount(vars.amountCents, vars.currency || 'eur', locale)
          : null
      return {
        subject: c.payment.subject,
        text: [
          c.hello,
          '',
          amount ? fill(c.payment.withAmount, { amount }) : c.payment.without,
          c.payment.retry,
          '',
          `${app}/premium`,
          '',
          c.payment.ignore,
          ...sign,
        ].join('\n'),
      }
    }
  }
}
