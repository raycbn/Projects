# Avituallamiento por provincia (S14)

Ficheros derivados del catálogo POI de PedalMap (`../route-pois/`) que alimentan `/avituallamiento/<provincia>`.

- Puntos: © colaboradores de OpenStreetMap. Base de datos derivada bajo Open Database License 1.0 (ODbL-1.0): https://opendatacommons.org/licenses/odbl/1-0/
- Asignación a provincias y municipios con los límites del Instituto Geográfico Nacional (paquete `es-atlas`), CC BY 4.0.
- Regenerar tras actualizar el catálogo: `npx vite-node scripts/build-supply-pages.ts` (reescribe también `src/content/supplyIndex.generated.ts`).

Son datos comunitarios: no certifican que un sitio esté abierto ni que el agua sea apta para beber.
