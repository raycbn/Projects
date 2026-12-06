# DEPLOY — PedalMap (0 €)

Ver `docs/DEPLOY.md` (actualizado el 6/12/2026).

Resumen: **producción = `master` de GitHub**. Cada merge despliega solo la web (Firebase Hosting, con preview y smoke), el Worker (Cloudflare) y las Firestore Rules mediante GitHub Actions. Fuel sale de `raycbn/SportFuel` (`main`) por Netlify.
Firebase Spark + Cloudflare Workers free + Resend free + Stripe Live. Sin Blaze ni Cloud Functions. Los secretos solo viven en el Worker y en GitHub.
