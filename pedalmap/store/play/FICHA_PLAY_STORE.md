# PedalMap · Google Play — ficha y formularios

Todo lo que pide Play Console, listo para copiar. Paquete: `com.pedalmap.app`.

## 0. Alta de la cuenta de desarrollador (personal)

https://play.google.com/console/signup — con tu cuenta de Google personal.

| Campo | Qué poner |
|---|---|
| Tipo de cuenta | **Personal** («Para ti») |
| Nombre de desarrollador (público) | **PedalMap** |
| Perfil de pagos: nombre y dirección legal | Los tuyos reales (se verifican con tu DNI). **Ojo:** al tener suscripciones, Google muestra en la ficha tu nombre legal y tu **dirección completa** |
| Email de contacto (privado, Google → tú) | Tu Gmail personal |
| Email de desarrollador (público) | soporte@pedalmap.es si recibes ese correo (lo verifican con un código); si no, tu Gmail |
| Teléfono (privado, verificado por SMS) | Tu móvil |
| Web | https://pedalmap.es |
| ¿Experiencia con Android / cuántas apps? | Poca / 1 |
| ¿Vas a ganar dinero? | Sí, con suscripciones en la app |

Después: pagar los 25 $, verificar identidad (foto del DNI) y, si lo pide, verificar un
móvil Android con la app «Google Play Console».

### Crear la app
Inicio → **Crear app**: nombre `PedalMap: rutas en bici`, idioma Español (España), **App**,
**Gratis**, aceptar las declaraciones. Luego rellenar las secciones 1–3 de este documento.

### Cuenta para los revisores de Google
Crea en la app una cuenta con email y contraseña usando un alias de tu Gmail, p. ej.
`tugmail+revisionplay@gmail.com`, y ponla en Contenido de la app → **Acceso a la app**.

## 1. Ficha principal (es-ES)

**Nombre de la app** (máx. 30): `PedalMap: rutas en bici`

**Descripción breve** (máx. 80):
`Crea rutas en bici con desnivel, viento y superficie. Exporta el GPX a tu GPS.`

**Descripción completa** (máx. 4000):

```
PedalMap es el planificador de rutas en bici pensado para quien sale a rodar de verdad: carretera, gravel o montaña.

CREA TU RUTA EN SEGUNDOS
• Marca inicio y destino o pide una ruta circular de los kilómetros que quieras.
• Elige tu bici (carretera, gravel, MTB, urbana) y PedalMap prioriza el tipo de vía que te conviene.
• Ve el desnivel, el perfil de altimetría y el tipo de superficie tramo a tramo.

EL VIENTO, DE TU LADO
• Consulta el viento previsto a lo largo de la ruta y la mejor hora para salir.
• Activa avisos de viento en tus rutas favoritas.

OBJETIVO
• Dile a PedalMap cuántos metros de desnivel quieres subir y te propone la ruta.

GPX A TU GPS
• Exporta la ruta en GPX para Garmin, Wahoo, iGPSport o cualquier app.
• Importa y abre GPX desde otras apps.

FUEL: QUÉ COMER Y BEBER
• Plan de comida e hidratación adaptado a cada salida.

COMUNIDAD
• Explora rutas públicas de otros ciclistas, guárdalas y compártelas con tu grupeta.
• Registra tus salidas y sigue tu progreso semanal y anual.

Gratis para empezar: guarda tus rutas, exporta GPX cada semana y prueba Objetivo cada mes.

Hecho en España por ciclistas. Web: pedalmap.es
```

**Categoría:** Deportes · **Etiquetas:** Ciclismo, Mapas, Fitness
**Email de contacto:** soporte@pedalmap.es · **Web:** https://pedalmap.es
**Política de privacidad:** https://pedalmap.es/privacidad

**Gráficos** (en esta carpeta):
- Icono 512×512: `icon-512.png`
- Gráfico destacado 1024×500: `feature-graphic-1024x500.png`
- Capturas de teléfono (mín. 2, 1080×1920): las genera el workflow «PedalMap · capturas para Google Play».

## 2. Contenido de la app (Política → Contenido de la app)

| Apartado | Respuesta |
|---|---|
| Política de privacidad | https://pedalmap.es/privacidad |
| Anuncios | No, la app no contiene anuncios |
| Acceso a la app | Algunas funciones requieren cuenta → dar una cuenta de prueba (email + contraseña) creada para revisión |
| Clasificación de contenido | Cuestionario IARC: categoría «Utilidades/Productividad/Otros»; sin violencia, sexo, lenguaje, drogas ni apuestas; hay contenido generado por usuarios (rutas públicas con título) y compartir ubicación de rutas → resultado esperado PEGI 3 / Todos |
| Público objetivo | 18 años o más (evita los requisitos de la política de Familias) |
| App de noticias | No |
| Apps de salud | No es app de salud (planificación deportiva sin datos médicos) |
| App financiera | No |
| Gobierno | No |
| Eliminación de cuenta | URL: https://pedalmap.es/eliminar-cuenta · en la app: Perfil → Eliminar cuenta |

## 3. Seguridad de los datos (Data safety)

- ¿Recoge o comparte datos? **Sí recoge. No comparte** con terceros (los proveedores — Firebase, Cloudflare, Stripe, enrutado y meteo — actúan como encargados del tratamiento).
- ¿Datos cifrados en tránsito? **Sí** (HTTPS).
- ¿El usuario puede pedir que se borren? **Sí** (en la app y en /eliminar-cuenta).

| Tipo de dato | Recogido | Obligatorio | Finalidad |
|---|---|---|---|
| Información personal · Nombre | Sí | Opcional (Google) | Funcionalidad, gestión de cuenta |
| Información personal · Email | Sí | Obligatorio para cuenta | Gestión de cuenta, comunicaciones |
| Información personal · ID de usuario | Sí | Obligatorio | Gestión de cuenta, seguridad |
| Fotos · foto de perfil (Google) | Sí | Opcional | Funcionalidad |
| Ubicación · aproximada y precisa | Sí | Opcional | Funcionalidad (centrar el mapa, registrar la salida que inicias, rutas guardadas) |
| Archivos · GPX | Sí | Opcional | Funcionalidad |
| Actividad en la app · interacciones | Sí | Opcional (solo con consentimiento) | Analíticas |
| Info de la app · registros de fallos | No | — | — |
| Historial de compras | Sí (estado de la suscripción de Google Play) | Opcional | Funcionalidad (activar Premium) |

## 4. Precio, países y suscripción

- App **gratuita con compras en la app** (solo España):
  - `pedalmap_premium`: planes `mensual` 4,99 € y `anual` 39,99 € (oferta `prueba-7-dias`).
  - `pedalmap_grupeta`: planes `mensual` 14,99 € y `anual` 119,99 € (oferta `prueba-7-dias`), 4 plazas.
  - `pedalmap_regalo_anual`: compra única de 39,99 € que emite un código de 1 año.
- Los crea el workflow «PedalMap · crear la suscripción en Google Play» (ver sección 8).
- En Android no se usa Stripe (`src/lib/storePolicy.ts`).
- Países: España (y si quieres, resto de la UE).

## 5. Prueba cerrada (obligatoria en cuentas personales nuevas)

Google exige **12 testers con la prueba aceptada durante 14 días seguidos** antes de pedir acceso a producción.

1. Pruebas → Prueba cerrada → crear canal (el workflow sube al canal `alpha`).
2. Testers: lista de emails (Gmail) de al menos 12-15 personas.
3. Comparte el enlace de participación. Mensaje sugerido:

> ¡Hola! Estoy a punto de publicar PedalMap, mi app de rutas en bici, en Google Play y necesito testers 14 días. Solo tienes que entrar en este enlace con tu Gmail, pulsar «Convertirse en tester» e instalarla: [ENLACE]. No la desinstales en dos semanas y, si puedes, crea alguna ruta. ¡Gracias! 🚴

4. A los 14 días: Panel → «Solicitar acceso a producción».

## 6. Notas de la versión

```
<es-ES>
Primera versión de PedalMap para Android: rutas en bici con desnivel, viento y superficie, exportación GPX, Fuel y comunidad.
</es-ES>
```

## 7. Pendientes tras la primera subida

- **App Links**: copiar el SHA-256 de «Certificado de la clave de firma de apps» (Play Console → Integridad de la app) a `public/.well-known/assetlinks.json` para que los enlaces `pedalmap.es/ruta/...` abran la app.
- **Subida automática**: crear una cuenta de servicio con acceso a Play Console y guardarla en el secreto `PLAY_SERVICE_ACCOUNT_JSON`; a partir de ahí el workflow «PedalMap · app Android» sube cada versión solo.

## 8. Pagos con Google Play (una vez creada la app)

1. **Perfil de pagos**: Play Console → Configuración → Perfil de pagos (cuenta de comerciante).
2. **API**: «Google Play Android Developer API» ya activada en Google Cloud (proyecto `pedalmap-79b3a`).
3. **Cuenta de servicio**: Play Console → Usuarios y permisos → Invitar al email de la cuenta de
   servicio de Firebase (`firebase-adminsdk-fbsvc@pedalmap-79b3a.iam.gserviceaccount.com`) con permisos
   «Ver datos financieros», «Gestionar pedidos y suscripciones» y «Publicar en canales de prueba».
4. Ejecutar en GitHub Actions «PedalMap · crear la suscripción en Google Play».
5. **Testers de pago**: Play Console → Configuración → Pruebas de licencias → añadir tu Gmail
   (las compras de prueba no se cobran).
6. (Opcional) **Notificaciones en tiempo real**: tema de Pub/Sub con suscripción push a
   `https://pedalmap-api.broken-dietician.workers.dev/play/rtdn?token=<PLAY_RTDN_TOKEN>` y el
   secreto `PLAY_RTDN_TOKEN` en el Worker. Sin esto también funciona: la app re-sincroniza al
   abrirse y el cron diario refresca las renovaciones.
