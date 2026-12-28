# Métricas del embudo

Un fichero por semana ISO, generado cada lunes por el workflow «PedalMap · métricas semanales»
a partir de `businessEvents` (webhook de Stripe + registro). Ver `docs/GROWTH_PLAN.md` (S06).

Qué se cuenta (hechos de servidor, sin uids ni emails en el resumen):

- `signup`: cuenta nueva (solo perfiles creados en las últimas 48 h), con método, acción de origen y `utm_campaign`.
- `checkout_completed`, `trial_started`, `subscription_started`, `trial_converted`, `subscription_canceled`.
- `payment_succeeded` (una fila por factura con importe > 0) y `payment_failed` (una por intento).

`paywall_shown` lleva `reason` y `surface` en Plausible/GA4 (solo con consentimiento de analítica).

La primera semana con datos es la 2026-W49/W50 (S06 desplegada el 5/12/2026).

## Semanas

<!-- semanas -->

- [2026-W52](./2026-W52.md)
- [2026-W51](./2026-W51.md)
- [2026-W50](./2026-W50.md)
- [2026-W49](./2026-W49.md)
