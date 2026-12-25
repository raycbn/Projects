# Pagos de Google Play de punta a punta (A05)

Cómo comprobar las compras de la app Android con **testers de licencia** (sin cargos reales) y cómo
encender las **notificaciones en tiempo real (RTDN)** de Play hacia el Worker. Coste: 0 € (Pub/Sub
gratis hasta 10 GiB/mes; Play manda unos pocos KB al día).

## 1. Qué hace el Worker

| Vía | Cuándo | Qué hace |
| --- | --- | --- |
| `POST /play/verify` | La app tras comprar y al abrirse | Comprueba el token en Play, lo liga a la cuenta (`obfuscatedAccountId = sha256(uid)`), lo reconoce y da Premium hasta `expiryTime`. |
| `POST /play/gift` | Compra de la tarjeta regalo | Verifica, consume y emite el código (idempotente). |
| Cron diario | 08:00 UTC | Refresca las suscripciones que vencen en ±48 h. |
| `POST /play/rtdn?token=…` | Push de Pub/Sub (si está configurado) | Renovación, cancelación, recuperación, pausa, anulación… refrescan la compra al momento. |
| Cron cada 30 min | 08–20 UTC, solo si RTDN está configurado | Si Play cobró una compra y **en 30 min nadie la ha ligado** a una cuenta, o no se pudo consultar a Play, o se **anuló un regalo**, manda **un email** a `PLAY_ALERT_EMAIL` (por defecto `soporte@pedalmap.es`). |

Las compras pendientes de ligar se guardan en Firestore en `playUnverified/<sha256(token)>` (solo el
Worker; sin el purchaseToken). Estados: `pending` → `alerted` o `resolved`. La notificación de prueba
de Play Console deja `playUnverified/_rtdn_test.lastTestAt`.

## 2. Encender RTDN (una vez, ~5 min, desde el navegador)

1. **Google Cloud Shell** (proyecto de la cuenta de servicio de Play / Firebase `pedalmap-79b3a`):

   ```bash
   gcloud config set project pedalmap-79b3a
   gcloud services enable pubsub.googleapis.com
   gcloud pubsub topics create play-rtdn
   gcloud pubsub topics add-iam-policy-binding play-rtdn \
     --member=serviceAccount:google-play-developer-notifications@system.gserviceaccount.com \
     --role=roles/pubsub.publisher
   TOKEN=$(openssl rand -hex 24); echo "Guarda este token: $TOKEN"
   gcloud pubsub subscriptions create play-rtdn-worker --topic=play-rtdn \
     --push-endpoint="https://pedalmap-api.broken-dietician.workers.dev/play/rtdn?token=$TOKEN" \
     --ack-deadline=30 --message-retention-duration=1d
   ```

2. **Cloudflare** → Workers → `pedalmap-api` → Settings → Variables and Secrets → añadir el secreto
   `PLAY_RTDN_TOKEN` con el mismo token.
3. **Play Console** → PedalMap → Monetizar → Configuración de monetización → Notificaciones en tiempo
   real para desarrolladores: tema `projects/pedalmap-79b3a/topics/play-rtdn`, tipo «Suscripciones,
   compras anuladas y todos los productos únicos» → **Enviar notificación de prueba** → Guardar.
4. Comprobar: en Firestore aparece `playUnverified/_rtdn_test` con `lastTestAt` de ahora mismo (y en
   los logs del Worker, `[play rtdn] test`).

Sin el secreto `PLAY_RTDN_TOKEN`, `/play/rtdn` responde 403 y el cron de alertas no hace nada.

## 3. Compras de prueba con testers de licencia

Play Console → Configuración → **Pruebas de licencias**: añadir la cuenta de Google del móvil de
prueba (respuesta «RESPOND_NORMALLY»). Esa cuenta paga con «Tarjeta de prueba, siempre se aprueba»: no
hay cargo real y las suscripciones renuevan acelerado (mensual = cada 5 min, anual = cada 30 min; hasta
6 renovaciones).

Instalar la app desde la prueba cerrada «Alpha» con esa cuenta y repetir con una cuenta de PedalMap
de prueba:

| # | Prueba | Resultado esperado |
| --- | --- | --- |
| 1 | Comprar **Premium mensual** | Premium al momento; `subscriptions/{uid}.playState = ACTIVE`; en Play el pedido aparece «Reconocido». |
| 2 | Esperar 5 min (renovación de prueba) | Con RTDN: `playPremiumUntil` avanza sin abrir la app. Sin RTDN: avanza al abrir la app. |
| 3 | Cancelar desde Play Store → Suscripciones | Sigue Premium hasta fin de periodo (`playState = CANCELED`), luego vuelve a Free. |
| 4 | Comprar **Pack Grupeta** | Premium + 3 plazas para invitar por email en Perfil. |
| 5 | Comprar la **tarjeta regalo** | Código `PM-…` en pantalla y por email; se puede volver a comprar. |
| 6 | Reembolsar el regalo en Play Console → Gestión de pedidos | Con RTDN: en ≤ 30 min llega el email «Tarjeta regalo reembolsada o anulada». |
| 7 | Comprar con la app sin red tras pagar (modo avión justo al confirmar) | En ≤ 30 min (con RTDN) llega el email de compra sin verificar; al volver la red y abrir la app se liga y la siguiente pasada la marca `resolved`. |
| 8 | Restaurar en otro móvil con la misma cuenta de Google | La app re-sincroniza y vuelve Premium; con otra cuenta de PedalMap responde «Esta compra pertenece a otra cuenta». |

Apunta en el plan (`GROWTH_PLAN.md`, «Pendiente del usuario») si alguna falla.
