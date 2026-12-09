# Catálogo de puntos de interés de PedalMap

- Cobertura: España (17 comunidades y 2 ciudades autónomas, Baleares y Canarias), Portugal, Andorra, Francia metropolitana (22 regiones) y Latinoamérica: México, Argentina, Chile, Colombia, Perú, Uruguay, Costa Rica y Brasil (5 regiones)
- Regiones: 55
- Registros de POI: 1.067.444
- Fuente: extractos regionales GeoPackage de Geofabrik derivados de OpenStreetMap
- Fecha de publicación de cada extracto: consultar `manifest.json` (UTC)
- Atribución: © OpenStreetMap contributors
- Licencia de la base de datos: Open Database License 1.0 (ODbL-1.0)
- Texto de licencia: https://opendatacommons.org/licenses/odbl/1-0/
- Índice de extractos peninsulares y Baleares: https://download.geofabrik.de/europe/spain.html
- Fuente de Canarias: https://download.geofabrik.de/africa/canary-islands.html
- Resto de extractos: https://download.geofabrik.de/ (europe/portugal, europe/andorra, europe/france/<región>, north-america/mexico, south-america/<país>, south-america/brazil/<región>, central-america/costa-rica)
- Regenerar fuera de España: `python3 scripts/build-route-poi-intl-catalog.py --only portugal,andorra,france,latam`

Los catálogos JSON son bases de datos derivadas de OSM y se distribuyen bajo ODbL-1.0. Se pueden copiar y reutilizar respetando las condiciones de esa licencia. Esta nota no cambia la licencia de la aplicación PedalMap ni de sus recursos independientes.

Los puntos son datos cartográficos comunitarios. No son negocios ni servicios verificados individualmente. El catálogo no certifica horarios, apertura, disponibilidad, seguridad, potabilidad del agua ni que un establecimiento sea específicamente adecuado para ciclistas.

El catálogo incluye intencionadamente entidades de tipo punto presentes en el extracto GIS gratuito de Geofabrik. No incluye todas las entidades representadas como polígonos; por tanto, los recuentos no son un censo completo de los objetos OSM.

Categorías incluidas:
- Agua: etiquetas OSM de agua potable, fuentes, pozos y manantiales
- Comer y beber: cafeterías, restaurantes, comida rápida, pubs, bares, panaderías y zonas de restauración
- Bicicleta: tiendas y puntos de alquiler
- Paisaje: miradores y cimas
- Transporte: estaciones y apeaderos ferroviarios

El extracto no ofrece atributos suficientes para certificar talleres de reparación ni puntos de carga de bicicletas eléctricas. Esas categorías no se infieren a partir de tiendas no equivalentes o cargadores de vehículos.

Recuento por categoría: comida/bebida 548.750; agua 241.617; miradores/cimas 241.956; tiendas/alquiler 24.710; estaciones/apeaderos 10.411.
