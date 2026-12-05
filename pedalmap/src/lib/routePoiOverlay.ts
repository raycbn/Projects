import type { Feature, FeatureCollection, Point } from 'geojson'
import type { RoutePoi } from '@/domain/routePoiCatalog'

export function buildRoutePoiOverlay(
  pois: RoutePoi[],
  maxVisible = 100,
): FeatureCollection {
  const features: Feature<Point>[] = pois
    .slice()
    .sort((a, b) => a.distanceAlongRouteMeters - b.distanceAlongRouteMeters)
    .slice(0, Math.max(0, maxVisible))
    .map((poi, index) => ({
      type: 'Feature',
      properties: {
        kind: 'route_poi',
        id: poi.id,
        name: poi.name,
        label: poi.label,
        category: poi.category,
        order: index + 1,
        distanceAlongRouteMeters: poi.distanceAlongRouteMeters,
        distanceFromRouteMeters: poi.distanceFromRouteMeters,
        osmUrl: poi.osmUrl,
      },
      geometry: {
        type: 'Point',
        coordinates: [
          Number(poi.position.lng.toFixed(7)),
          Number(poi.position.lat.toFixed(7)),
        ],
      },
    }))

  return { type: 'FeatureCollection', features }
}
