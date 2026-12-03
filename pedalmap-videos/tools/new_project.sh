#!/bin/bash
# Uso: tools/new_project.sh <slug>   -> crea work/<slug>/ con el motor listo (rutas absolutas resueltas)
set -e
# Dependencias de Python (cada ejecución programada arranca en un contenedor limpio)
python3 -c "import soundfile, numpy, PIL, scipy" 2>/dev/null || pip install -q --break-system-packages soundfile numpy pillow scipy
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="$1"; [ -z "$SLUG" ] && { echo "falta slug"; exit 1; }
P="$ROOT/work/$SLUG"
mkdir -p "$P"/{assets,vo,el,out,final}
cp "$ROOT"/engine/*.py "$P"/
sed -i "s#__PROJ__#$P#g" "$P"/*.py
echo "$P"
