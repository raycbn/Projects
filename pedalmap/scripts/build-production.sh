#!/usr/bin/env bash
# Build PedalMap for Firebase Hosting (Spark) + Cloudflare Worker API.
# Never embeds ORS / Stripe secret keys in the browser bundle.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -f .env.local ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.local
  set +a
fi

# Fail closed before a production bundle is built without working Firebase Auth.
# These are public Firebase Web config values, not server-side secrets.
for var in VITE_FIREBASE_API_KEY VITE_FIREBASE_PROJECT_ID VITE_FIREBASE_APP_ID; do
  if [[ -z "${!var:-}" ]]; then
    echo "ERROR: ${var} is required for a working PedalMap production login." >&2
    echo "Load the production Firebase Web config before building; no deploy was run." >&2
    exit 1
  fi
done

# Production must never inherit localhost URLs from .env.local.
# Optional production-only overrides are explicit and intentionally separate.
export VITE_PEDALMAP_API_URL="${PEDALMAP_PRODUCTION_API_URL:-https://pedalmap-api.broken-dietician.workers.dev}"
export VITE_ROUTING_PROXY_URL="${PEDALMAP_PRODUCTION_ROUTING_PROXY_URL:-$VITE_PEDALMAP_API_URL}"
export VITE_USE_ROUTING_PROXY=true
export VITE_STRIPE_ENABLED=true
export VITE_ALLOW_DIRECT_ORS=false
unset VITE_ORS_API_KEY VITE_ROUTING_API_KEY || true

# Checkout is hosted by Stripe via the Worker API; the browser does not use Stripe.js
# and must not require a publishable key merely to enable the hosted checkout redirect.
unset VITE_STRIPE_PUBLISHABLE_KEY || true

# S05 · ruta de ejemplo del planner de demostración, precalculada una vez por build (0 € en runtime).
if ! npx vite-node scripts/build-demo-route.ts; then
  echo "::warning::Ruta de demo no generada: /planificador-demo se publica sin mapa."
fi

# S15 · perfiles de los 30 puertos (BRouter, una vez por versión del catálogo; caché en el CI).
if ! npx vite-node scripts/build-climb-profiles.ts; then
  echo "::warning::Perfiles de puertos no generados: /puertos se publica con las cifras de referencia."
fi

echo "Building with API=$VITE_PEDALMAP_API_URL stripe=$VITE_STRIPE_ENABLED"
npm run build

# Refuse to publish a bundle if Vite dropped the Firebase Web API key.
# Never print the value: it is public client configuration, but still avoid log noise.
if ! grep -R -F -q -- "$VITE_FIREBASE_API_KEY" dist/; then
  echo "ERROR: Firebase API key missing from dist; refusing a broken production bundle." >&2
  exit 1
fi

# Guardrails: secrets must not ship
if [[ -n "${ORS_API_KEY:-}" ]] && grep -R -F -q -- "$ORS_API_KEY" dist/; then
  echo "LEAK: ORS_API_KEY found in dist/" >&2
  exit 1
fi
if [[ -n "${STRIPE_SECRET_KEY:-}" ]] && grep -R -F -q -- "$STRIPE_SECRET_KEY" dist/; then
  echo "LEAK: STRIPE_SECRET_KEY found in dist/" >&2
  exit 1
fi
if ! grep -R -F -q -- 'pedalmap-api.broken-dietician.workers.dev' dist/; then
  echo "WARN: Worker URL not found in dist (check VITE_PEDALMAP_API_URL)" >&2
fi

# Personal inboxes must never ship in the client bundle.
if grep -R -E -q -- 'rayvf2002@gmail\.com|raymel\.vb@gmail\.com' dist/; then
  echo "LEAK: personal Gmail found in dist/" >&2
  exit 1
fi

echo "OK → dist/ ready for: npx firebase-tools deploy --only hosting --project pedalmap-79b3a"
