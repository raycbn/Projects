# DEPLOY — PedalMap (0 €)

Ver `docs/DEPLOY.md`.

Resumen: **Firebase Spark + Cloudflare Workers free + Stripe Live (intencionado)**. Mantener Live; utilizar un entorno Stripe Test separado para QA, sin ejecutar transacciones financieras reales en producción.
No Blaze. No Cloud Functions. ORS key y secretos privados solo en el Worker.
