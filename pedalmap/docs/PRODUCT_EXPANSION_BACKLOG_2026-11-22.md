# PedalMap — Hoja de ruta de expansión de producto
**Fecha:** 22/11/2026  
**Base de partida:** código local de la rama `work/mandatory-auth-20261120`, HEAD `a57f85c`, y reconciliación de producción 22/11/2026.

## Decisiones de alcance

- Coste incremental objetivo: **0 €**. No activar Firebase Blaze, no contratar APIs, no crear recursos Cloudflare facturables ni introducir servicios externos de pago.
- Alcance actual: **web/PWA**. La app móvil nativa, mapas offline Android/iOS, Health Connect y Apple Health quedan aparcados hasta reabrir expresamente ese alcance.
- No desplegar funcionalidades nuevas directamente en PRD. Cada bloque debe pasar pruebas, revisión de seguridad, accesibilidad y build; después se hará release controlada.
- No crear mapas de calor falsos ni presentar datos OSM como si fueran actividades reales de ciclistas.
- No afirmar que una vía es legal o segura por una inferencia cartográfica. Las advertencias serán orientativas y mostrarán fuente, fecha y nivel de confianza.
- Mantener los cambios actuales del árbol Git. No hacer reset, clean, commit o push global.

## Lectura de producto

La lista describe un producto muy amplio. Intentar construirlo todo a la vez sería un error: multiplica dependencias y mantenimiento antes de probar qué hace que PedalMap sea mejor para el ciclista. El núcleo competitivo debería ser:

1. **Planificar mejor:** perfil de terreno, pendientes, superficie, viento, meteorología, logística y seguridad.
2. **Llevar la ruta al GPS sin fricción:** exportación estructurada y conexiones oficiales.
3. **Conocer el territorio y la comunidad:** servicios, incidencias y rutas compartidas con datos verificables.
4. **Cerrar el ciclo de la salida:** comparar plan vs. actividad, nutrición, mantenimiento y progreso.

La restricción de 0 € obliga a diferenciar entre software que podemos construir y derechos/datos/infraestructura que no controlamos. Un API gratuito no equivale a un SLA gratuito ni a permiso de explotación comercial.

## Inventario confirmado del código actual

| Área | Estado encontrado | Implicación |
|---|---|---|
| Routing y perfiles | ORS/Valhalla, carretera, gravel, MTB, urbana y e-bike; preferencias de carril bici, secundarias, menos desnivel y superficie | Mejorar el scoring y explicar por qué se elige cada trazado |
| Superficie e infraestructura | Datos de superficie, tipo de vía, red ciclista y porcentaje de infraestructura en la ruta | No confundir compatibilidad OSM con tráfico real o seguridad garantizada |
| Tiempo y viento | Open-Meteo horario, rachas, precipitación, mejor ventana, viento relativo y timeline sobre el recorrido | Funcionalidad avanzada existente, bloqueada por revisión de licencia comercial |
| Fuentes de agua | Overpass/OSM, caché, deduplicación y puntos distribuidos a lo largo de la ruta; el panel ahora muestra atribución ODbL y distingue etiquetas OSM de potabilidad verificada | Ampliar categorías sin inventar lugares ni convertir OSM en reseñas verificadas |
| Perfil de elevación | Perfil, desnivel, gráfico y análisis local de subidas con pendientes medias por km | Falta validar con perfiles reales de alta montaña y catálogo geográfico para nombrar puertos |
| Navegación web | Seguimiento GPS, voz del navegador, aviso fuera de ruta y recálculo online | Ya existe en la PWA; no es navegación offline ni sustituye una app nativa |
| Actividades | Grabación e historial, importación de GPX, modelo de track con frecuencia cardiaca/cadencia/potencia | Habilita comparación plan/real y análisis de esfuerzo |
| Integraciones GPS | Código de Wahoo, Strava, Garmin e iGPSPORT con distinto grado de completitud | Importar actividades no equivale a enviar cursos al ciclocomputador |
| Comunidad | Perfiles públicos, follows, cheers, rutas compartidas, grupeta, segmentos/retos | La capa social básica existe; la validación de contribuciones y rankings sigue siendo un problema |
| Fuel | SportFuel integrado en web | Falta plan de ingesta vinculado a km, desnivel, duración y condiciones |
| Editor | Trazado automático, mapa-trace, waypoints, reordenar, editar draft e importar GPX | Añadir edición híbrida y operaciones de tracks sin romper el flujo actual |
| E-bike | Perfil de routing e-bike | No existe un modelo validado de Wh consumidos ni autonomía restante |
| Exportación | GPX con track completo, elevación y maniobras etiquetadas a partir de posiciones reales de Valhalla; importación conserva el track | TCX/FIT y sincronización oficial aún pendientes de validación/compatibilidad |

La heatmap que ya existe en el perfil del ciclista es un calendario de actividad personal por días; **no** es un mapa de tráfico/uso de carreteras.

## P0 — Cumplimiento y fuentes de datos (antes de ampliar meteorología)

### P0.1 Open-Meteo: resolver permiso comercial
El código actual consulta `api.open-meteo.com` desde Worker y como fallback del navegador. Sus términos del nivel gratuito excluyen expresamente usos comerciales y citan como comerciales las aplicaciones con suscripciones o publicidad. PedalMap tiene suscripción Premium; por tanto, hay que aclarar el derecho de uso antes de añadir UV, hielo, lluvia histórica, radar o más peticiones.

Acciones:
- Solicitar por escrito una autorización comercial sin coste (no asumir que existe).
- Si no se concede, inventariar las variables actuales y migrar a una fuente cuyo uso comercial gratuito esté expresamente permitido, o retirar temporalmente las consultas afectadas.
- Conservar atribución y fecha de actualización; establecer límites, caché y degradación elegante.
- No self-host de un modelo meteorológico: descargar y mantener modelos añade CPU, almacenamiento y operación, y no es coste cero real.

Criterio de salida: permiso comercial documentado o proveedor alternativo aprobado por términos, límites, calidad y coste 0 €.

### P0.2 No usar datos privados de Strava para una heatmap comunitaria
La API de Strava está orientada a acceso a datos de usuario con autorización, tiene límites y condiciones que restringen la reutilización/visualización de datos de otros atletas y los usos competidores. PedalMap no debe construir un heatmap comunitario con datos obtenidos de esa API. Mantener, sujeto a aprobación y términos, una integración de importación y análisis de las actividades del propio usuario.

### P0.3 Separar datos abiertos de servicios públicos
OpenStreetMap permite reutilizar datos bajo ODbL con atribución y obligaciones de licencia, pero no concede por ello una garantía de disponibilidad de Overpass, tiles u otros servidores públicos. Mantener caché, atribución y proveedores sustituibles; no depender de un endpoint comunitario como infraestructura crítica sin límites de uso claros.

## Secuencia de implementación propuesta

### Fase 1 — Inteligencia de terreno y puertos
**Estado:** implementada localmente y validada; no desplegada en PRD.

Alcance realizado:
- Detección de subidas sostenidas con perfil de elevación existente.
- Distancia inicial/final, longitud, ganancia, pendiente media y máxima en ventana móvil de 200 m.
- Segmentación por kilómetros y bandas de dificultad de pendiente.
- Exclusión de perfiles con resolución demasiado baja y nota explícita de que se trata de detección de subidas, no de identificar puertos oficiales.

Archivos:
- `src/domain/climbAnalysis.ts`
- `src/domain/climbAnalysis.test.ts`
- `src/components/route/ClimbAnalysisPanel.tsx`
- Integración en `src/pages/ReadyRoutePage.tsx`

Validación final: 5/5 pruebas focalizadas; suite web completa 408/408 en 71 ficheros; `npx tsc -b` correcto; Oxlint de los archivos afectados sin errores ni advertencias; build web de producción con 83 páginas prerenderizadas correcto. La detección no asigna nombres oficiales a puertos y comunica la resolución insuficiente del perfil.

Siguientes mejoras dentro de esta fase:
- Probar perfiles reales de puertos, perfiles de alta montaña, repechos enlazados, falsos llanos y datos DEM irregulares.
- Mejorar el gráfico para colorear por pendiente sin duplicar el análisis.
- Añadir potencia/tiempo como estimaciones con supuestos visibles; no llamar “precisión” a un modelo que no tenga FTP, masa total, CdA, Crr, viento y superficie medidos.
- No asignar nombres de puertos sin catálogo geográfico y cruce espacial fiable.

### Fase 2 — GPX enriquecido y exportación para ciclocomputador
**Prioridad alta; coste de desarrollo local, sin garantía de sync automático.**

**Estado:** núcleo implementado localmente; no desplegado y pendiente de prueba en dispositivos Garmin/Wahoo reales.

Implementado:
1. El Worker conserva las maniobras de Valhalla usando `begin_shape_index` real, las traduce a coordenadas y distancia acumulada sobre la geometría combinada; descarta índices ausentes o fuera de rango.
2. El modelo las conserva al construir la ruta, escoger alternativas, guardar/recuperar rutas y publicar enlaces compartidos. El Worker valida coordenadas y limita los campos recibidos.
3. El handoff de navegación usa distancias reales en vez de distribuir textos equidistantemente cuando hay maniobras del proveedor. Para proveedores sin posiciones sigue el fallback anterior, explícitamente menos preciso.
4. El GPX 1.1 contiene el track y una ruta con la geometría completa; los giros aparecen como nombres/descripciones en los puntos de geometría correspondientes. El importador prioriza `trkpt` para no duplicar/deformar la geometría cuando el archivo incluye también `rtept`.
5. La interfaz explica que cada GPS decide cómo representar las indicaciones y no promete avisos nativos de Course Point.

Pruebas focalizadas frontend: 33/33 en 6 suites; Worker: 310/310 en 40 ficheros; reglas Firestore emulator: 21/21; TypeScript frontend/Worker correcto; Oxlint frontend/Worker de los ficheros tocados: 0 avisos y 0 errores; `git diff --check` correcto. Suite web global: 408/408 en 71 ficheros; build producción local con 83 páginas prerenderizadas correcto.

E2E con Valhalla real: **cerrado**. La ruta Madrid–Colmenar Viejo devuelve maniobras reales con `instruction`, `position.lat/lng` y `distanceMeters`; el flujo de routing E2E completo pasa 23/23. Pendiente únicamente la importación física en dispositivos/modelos concretos. TCX y FIT no están implementados aún. El GPX enriquecido no equivale a FIT ni garantiza alertas giro a giro en todos los ciclocomputadores.

### Fase 3 — Viento útil para decidir el trazado y la hora
**Condicionada al cierre de P0.1.**
- Evaluar sentido horario y antihorario de rutas circulares con geometría y previsión segmentada, no con rumbo promedio del loop completo.
- Optimizar viento en la vuelta para modo Objetivo y trayectos A→B cuando el horario de salida sea conocido.
- Identificar viento lateral con ángulo relativo de 70°–110° y rachas; mostrar riesgo y explicar umbral, sin recomendar material específico de rueda como certeza.
- Añadir lluvia, temperatura, sensación térmica, UV, frío y riesgo de hielo solo cuando el proveedor entregue esas variables con licencia aceptable.
- Calcular luz solar/ocaso con coordenadas y hora; mostrar kilómetro/ETA estimado del ocaso, distinguiendo cálculo astronómico de pronóstico nuboso.
- Radar de precipitación en vivo queda fuera hasta confirmar fuente, cobertura, licencia y límites.

### Fase 4 — POI ciclistas y logística
**Catálogo nacional desplegado en PRD el 22/11/2026 mediante Firebase Hosting; smoke test de producción completado. OSM derivado bajo ODbL.**

- Se ha descartado ampliar consultas a instancias públicas de Overpass para PedalMap comercial: sus políticas limitan el uso de sus instancias comunitarias; no equivale a tener un API comercial gratuito.
- No se extraen POI de las teselas de OpenFreeMap: sus términos permiten mostrar el mapa comercialmente, pero prohíben recolectar datos automáticamente de los servicios de tiles.
- Fuente elegida: extractos regionales gratuitos GeoPackage de Geofabrik derivados de OpenStreetMap. No hay API externa en runtime ni servicio nuevo de pago.
- **Cobertura nacional:** 19 regiones (17 comunidades autónomas y 2 ciudades autónomas), incluidas Islas Baleares y Canarias.
- **322.582 POI** en cinco categorías: 141.677 de comida/bebida, 72.595 de agua, 100.286 de miradores/cimas, 5.702 de tiendas/alquiler de bicicletas y 2.322 de estaciones/apeaderos.
- Los 19 JSON regionales suman 73,78 MiB sin comprimir, aproximadamente 9,18 MiB gzip y 6,55 MiB con Brotli medido en PRD. Una ruta descarga solo las regiones que intersecta; no descarga el catálogo nacional completo.
- Ficheros: scripts/build-route-poi-catalog.py, scripts/build-route-poi-national-catalog.py, public/data/route-pois/manifest.json, los 19 JSON regionales y public/data/route-pois/README.md. El dataset derivado se distribuye bajo ODbL-1.0 con atribución visible.
- El manifiesto incluye ID, etiqueta, bbox ampliada, fecha de publicación del extracto, URL y recuentos por región. La fecha es la publicación del fichero de Geofabrik, no certifica la actualización de cada negocio.
- Frontend: src/domain/routePoiCatalog.ts, src/services/RoutePoiService.ts, src/lib/routePoiOverlay.ts, src/components/route/RoutePoiPanel.tsx; integrado en la ficha de ruta y los marcadores del mapa.
- La selección regional usa intersección real de los segmentos de la ruta con los bbox, no solo el rectángulo envolvente de la geometría. Los POI compartidos entre regiones se deduplican por ID OSM.
- Filtros: agua, comida/bebida, tiendas/alquiler de bicis, miradores/cimas y estaciones. Distancia lineal al recorrido y km desde el inicio; filtros y detalles abren el objeto OSM original.
- El modo Trazar también consume el catálogo estático. La interfaz web ya no llama a /osm/water-sources; esa ruta se ha retirado del enrutador del Worker. El módulo anterior queda sin exposición pública hasta su eliminación definitiva.
- Cobertura nacional limitada a puntos presentes en los extractos GIS gratuitos de Geofabrik. El catálogo no incluye todas las entidades OSM poligonales; los recuentos no son un censo exhaustivo.
- Revisión de clases: solo se incluyen bicycle_shop y bicycle_rental; no se infieren talleres de reparación ni cargadores de e-bike a partir de categorías no equivalentes.
- Tampoco se certifican horarios, apertura, potabilidad, seguridad ni carácter cycling-friendly. La categoría “tienda de bicicletas” no equivale a “taller”; cafés y restaurantes son locales cartografiados, no establecimientos validados para ciclistas.
- Hosting conserva el manifiesto 1 hora y los catálogos regionales 1 día. La verificación de producción confirma Cache-Control public,max-age=3600 en el manifiesto y public,max-age=86400 en los JSON regionales; Hosting sirve estos recursos con Brotli (Content-Encoding: br).
- Rendimiento: el test sintético anterior con 23.374 POI y geometría de 861 vértices proyectaba puntos en 37 ms con índice espacial. La selección de regiones añade un recorrido lineal sobre los segmentos de la geometría y las 19 cajas regionales.
- Validación de datos nacional: 19/19 regiones; 322.582 registros; IDs OSM únicos por región; categoría permitida, IDs/tipos/URLs coherentes, coordenadas válidas, recuentos regionales y agregados coincidentes; 0 errores. Tamaño 73,78 MiB JSON / 9,18 MiB gzip.
- Validación histórica de release POI: frontend 429/429 pruebas en 75 ficheros; TypeScript limpio; E2E routing 23/23; pruebas POI focalizadas RoutePoiService / RoutePoiPanel 12/12; build de producción correcto con 83 páginas prerenderizadas. Smoke de build: 19/19 catálogos HTTP 200, JSON válido y total 322.582; smoke de PRD: manifiesto, 19 endpoints regionales, cinco muestras completas y README comprobados en pedalmap.es y pedalmap-79b3a.web.app.
- **Desplegado en PRD mediante firebase deploy --only hosting --project pedalmap-79b3a.** Solo se publicó Firebase Hosting; no se desplegaron Worker, Firestore ni Storage. No se cambió el plan de facturación ni se introdujeron servicios de pago. Sin commits ni push.
- Pendiente: preparar actualización periódica de extractos, monitorizar cuota de Hosting y evaluar inclusión separada de POI poligonales si mejora la cobertura sin agrandar excesivamente los JSON.

### Fase 5 — Seguridad vial y estado del terreno
**Piloto regional primero; evitar vender seguridad como una puntuación absoluta.**
- Incorporar carriles bici, vías verdes y redes ciclistas OSM con explicación de su procedencia.
- Pilotar una capa de IMD en Comunidad de Madrid con datos oficiales y fecha de referencia. IMD es promedio anual de vehículos/día: no representa tráfico horario en directo ni frecuencia de adelantamientos.
- DGT no ofrece actualmente una API pública general para los datos históricos de tráfico solicitados; no prometer cobertura nacional en tiempo real.
- Cruzar superficie OSM con precipitación reciente y temperatura para un índice orientativo de barro/nieve. La humedad del suelo, drenaje, sombra y mantenimiento no se observan directamente: mostrar incertidumbre.
- Añadir capas de espacios protegidos desde MITECO y datasets autonómicos, pero solo como aviso de intersección espacial. La geometría protegida no demuestra por sí sola una prohibición específica a bicicletas.
- Las restricciones de anchura, temporada, uso recreativo y normativa local requieren resolución/plan/reglamento concreto por zona y fecha. Sin esa fuente, el producto dirá “comprueba la normativa vigente”, no “circular permitido/prohibido”.
- Incidencias efímeras: reporte geolocalizado, tipo, evidencia, caducidad, votos, moderación y protección anti-spam. Caza, mastines, obras, árboles y gravilla; no mostrar autor o datos privados.

### Fase 6 — Editor avanzado, historial y roadbooks
**Roadbook v1 y primera versión de historial de edición implementados y validados en local; no desplegados.**

- La ficha de ruta incluye “Preparar roadbook” con documento A4 imprimible / Guardar como PDF desde el diálogo nativo del navegador. No requiere librería PDF, backend, almacenamiento ni servicio adicional.
- Resumen de distancia, desnivel, duración estimada, modalidad, tipo de ruta y superficies cuando hay datos.
- Waypoints de salida, paso y llegada ordenados por progresiva.
- Maniobras reales del proveedor con kilómetro acumulado, calle y salida de rotonda cuando existe. Si solo hay instrucciones textuales, conserva el orden sin inventar progresivas.
- Subidas calculadas con el análisis existente de perfil; indica resolución insuficiente y no atribuye nombres oficiales a puertos.
- Hasta 50 POI cercanos ordenados por kilómetro, con distancia lineal al trazado, objeto OpenStreetMap, cobertura, fecha de extracto y atribución ODbL. Informa del total si hay más de 50.
- Avisos de limitaciones: POI OSM no certifican apertura, potabilidad, acceso de bicicletas, legalidad o seguridad; no se calculan escapatorias de emergencia ni tiempos de corte.
- Validación de la entrega: 6/6 pruebas focalizadas nuevas (4 de modelo y 2 de componente); suite frontend 438/438 en 77 ficheros; npx tsc -b correcto; Oxlint de los cuatro ficheros TS/TSX afectados con 0 avisos/errores; git diff --check correcto; build de producción correcto con 83 páginas prerenderizadas. Sigue vigente el aviso anterior del chunk MapView (~1,08 MB); no lo introduce este cambio.
- Estado de release: código y estilos solo locales. Sin commit, push ni despliegue PRD.

Entregado localmente en esta iteración:
- Historial de deshacer/rehacer del borrador de edición con hasta 50 snapshots, rama de rehacer invalidada al crear una edición nueva y coalescencia de los movimientos seguidos del mismo marcador.
- Botones accesibles de Deshacer/Rehacer en las vistas de formulario y Trazar; atajos Ctrl/Cmd+Z y Ctrl/Cmd+Shift+Z (Ctrl+Y también en Windows). Los atajos no interceptan escritura dentro de inputs, textareas, selects ni campos editables.
- Undo/redo restaura el borrador y los waypoints visibles del mapa. Añadir puntos desde el mapa actualiza el borrador y reutiliza el mismo ID entre el planificador y el editor.
- Validación: suite frontend 447/447 en 79 ficheros; 6/6 pruebas del reductor de historial y 4/4 pruebas de PlannerFormView incluidas; TypeScript correcto; Oxlint de los seis ficheros afectados con 0 errores y un aviso preexistente de exportación del contexto; vite build correcto. No se ha realizado prueba manual E2E del gesto de edición en navegador.
- Estado de release: cambios solo locales. Sin commit, push ni despliegue PRD.

Entregado localmente en esta iteración:
- Editor híbrido por segmentos: al editar una ruta se divide en tramos consecutivos según los waypoints existentes. Cada tramo puede seguir el motor de routing o conservar la geometría exacta dibujada por el usuario.
- Los tramos automáticos se recalculan de forma independiente con el motor existente. Los manuales no se envían al proveedor ni se sustituyen; se conectan por sus waypoints de origen/destino. El recálculo se cancela si cambian los waypoints, modo, bici, preferencias o se reinicia/importa otra ruta para no aplicar resultados obsoletos.
- En el mapa, los tramos manuales se distinguen con línea naranja discontinua y el dibujo en curso tiene una previsualización separada. El usuario puede deshacer el último punto, terminar o cancelar el trazado y volver a modo automático.
- El dibujo admite hasta 500 puntos intermedios por tramo. Los extremos se anclan a los waypoints. Si se mueve un extremo y deja de coincidir con la geometría manual, el tramo vuelve a automático para no conservar una línea desconectada.
- Guardar, duplicar y compartir conserva los segmentos y su geometría. El Worker limita a ocho segmentos, mil coordenadas por segmento y valida modo, coordenadas y límites geográficos. Firestore acepta el nuevo campo únicamente bajo las reglas de propiedad ya existentes.
- Ficha de ruta lista y roadbook imprimible avisan de qué tramos son manuales y no están validados por routing. En la edición híbrida se ocultan las métricas antiguas de superficie, aptitud, variantes y comparador hasta recalcular; los POI y el encuadre usan la geometría compuesta.
- Límites deliberados: un tramo dibujado no tiene altitud, firme, legalidad ni maniobras verificadas. El desnivel final es parcial y la duración de esos tramos es una estimación básica sin pendiente; la dificultad puede quedar infravalorada. No se presenta el resultado como una validación de seguridad.
- GPX continúa exportando la línea completa como track y no conserva todavía el marcado automático/manual en una extensión propia. El estado híbrido sí se conserva en rutas guardadas y compartidas dentro de PedalMap; queda pendiente el round-trip GPX con metadatos de segmentos.
- Validación: suite frontend 455/455 en 80 ficheros; 5 pruebas del modelo híbrido; 5 de RouteRepository; 5 del modelo roadbook; Worker 312/312 en 40 ficheros y typecheck correcto; reglas Firestore emulator 21/21, incluida escritura de segmentos híbridos por el titular y rechazo de escritura por otro usuario; TypeScript correcto; build Vite correcto. Oxlint: 0 errores y avisos de Fast Refresh en exports auxiliares de PlannerContext/MapView.
- Estado de release: código solo local; sin commit, push ni despliegue PRD.

Pendiente en esta fase:
- Prueba manual en navegador móvil y escritorio: deshacer/rehacer, arrastre de waypoints, trazado manual, recálculo mixto, guardado y reapertura.
- Round-trip GPX de metadatos híbridos. El GPX actual conserva la geometría como track, pero aplana la clasificación automática/manual.
- Invertir, dividir, fusionar y superponer tracks; evitar pérdida de metadatos/elevación y detectar tracks incompatibles.
- Versiones de ruta con fecha, autor y diff; preservar rutas guardadas y rollback del draft.
- Plan/actividad real: asociar por usuario, fecha y geometría; comparar distancia, desnivel, tiempo y desvíos sin modificar la actividad importada.
- Ampliar Roadbook con escapatorias y tiempos de corte solo cuando haya una fuente oficial/organizador; mejorar roadbook de evento, varios días y puntos de apoyo verificados.
- Compartición pública embebible con límites y privacidad; lectura sin registro, edición colaborativa con permisos, historial y prevención de vandalismo.
- Bikepacking: partir en etapas según duración, desnivel, perfil y POI abiertos. Alojamiento/avituallamiento deben ser datos actuales verificados.

### Fase 7 — Nutrición, e-bike, mantenimiento y presión
- Nutrición: cálculo por duración/intensidad y perfil personal, plan por intervalos de tiempo/km, bidones y puntos de agua. El gasto energético estimado no debe presentarse como medición real.
- Garaje: bicicletas, componentes, fecha/km de montaje, contadores de uso y umbrales configurables. Desgaste ponderado por lluvia/superficie es un modelo heurístico y debe ajustarse con experiencia del usuario.
- E-bike: estimación Wh basada en masa total, batería, desnivel, superficie, asistencia, velocidad, temperatura y viento. Empezar con modelo transparente y rango de incertidumbre; no prometer porcentaje exacto sin telemetría del motor/batería.
- Presión: asistente con peso total, ancho/medida real, tipo de carcasa, tubeless/cámara, llanta, superficie y recomendación del fabricante. No dar una presión única sin datos de compatibilidad ni exceder límites del neumático/llanta.

### Fase 8 — Integraciones oficiales y sincronización a GPS
**Depende de aprobación, contratos, credenciales y soporte real del fabricante.**
- Wahoo: el código actual usa OAuth y sincroniza actividades. La API Cloud documenta `POST Routes` con archivo FIT y señala que las rutas importadas pueden sincronizar directamente a ciclocomputadores ELEMNT; la aplicación de PedalMap deberá solicitar/confirmar permisos de producción y probar el flujo con cuenta/dispositivo reales.
- Garmin: el código actual es OAuth/webhook de actividades. El Developer Program ofrece Courses API, pero la documentación específica dice que Courses API con Course Points solo está soportada con Enterprise Access. No presupuestar que Starter resuelve Course Points.
- COROS: hay API Partner documentada con OAuth multiusuario y `route/push` GPX/KML; requiere plataforma establecida, empresa registrada, cumplimiento y aceptación de términos.
- iGPSPORT: el código ya reconoce el proveedor, pero la implementación depende de API oficial/credenciales de partner.
- Hammerhead/Karoo: no asumir que existe API pública de terceros para route push. Investigar acceso oficial/partners y rechazar métodos privados/no soportados.
- No scrapear webs ni reutilizar endpoints privados de apps. Sin aprobación o permiso documentado, conservar exportación GPX/TCX manual.

### Fase 9 — Comunidad, descubrimiento y gamificación
- Ruta recomendada por usos agregados solo con datos que PedalMap pueda obtener legalmente y con consentimiento. Nada de construir una Strava heatmap a partir de sus APIs.
- Highlights y reportes comunitarios con reputación, evidencias, fecha de caducidad y moderación.
- Mapa personal de exploración a partir de tracks del propio usuario; no necesita una red de actividad pública. Normalizar segmentos/cartografía y evitar incentivar velocidad o comportamientos peligrosos.
- Pasaporte de puertos: catálogo curado de puertos y regla de validación de actividad cruzando track y geometría.
- Retos de constancia/exploración, no KOMs ni competición de velocidad en carretera.
- Grupetas: editor colaborativo con permisos, comentarios, propuestas y aceptación del dueño; dividir rutas de varios días y añadir roadbook.

## Funcionalidades aparcadas por alcance o coste

| Petición | Estado / motivo | Condición para reabrir |
|---|---|---|
| App iOS/Android nativa, mapas offline y recálculo offline | Fuera del alcance web acordado | Reabrir móvil; mapas, almacenamiento, batería, voz y QA de dispositivos |
| Health Connect / Apple Health | Depende de permisos nativos y app móvil | Reabrir móvil y revisar políticas de salud/datos sensibles |
| LiveTrack con posición y batería | Requiere app/cliente activo, ubicación continua, backend y controles de privacidad | Diseño móvil y estimación de coste/abuso |
| Heatmap de actividades reales multiusuario | No hay dataset propio suficiente; Strava API no es fuente permitida para crear mapa social de competidor | Datos propios agregados con consentimiento, protección de reidentificación y asesoría legal |
| Tráfico de radar Varia/Bryton | No hay integración directa ni dataset compartido confirmado en el repo | Acuerdo/documentación y consentimiento; no tratar como disponible |
| Tráfico horario y velocidad nacional | Sin API pública general de DGT para la petición descrita | Acuerdos o datasets regionales compatibles; comenzar por IMD regional estático |
| Sync universal Garmin/Wahoo/Hammerhead/COROS | APIs y programas no equivalentes, partner approvals y diferentes formatos | Aprobación y credenciales válidas por fabricante |
| Asistente IA con lenguaje natural | Un LLM/API externo rompería la política de coste 0; parser local puede cubrir intenciones acotadas | Empezar con parser determinista; modelo remoto solo con aprobación de coste |
| Legalidad automática de cualquier ruta en España | Normativa autonómica/municipal y temporal muy heterogénea | Dataset legal por autoridad, fecha y trazabilidad; asesoría |
| Radar meteorológico tiempo real | Servicio/datos y SLA no confirmados | Fuente y licencia de uso comercial verificadas |

## Criterios de calidad comunes

- Cada cifra tiene fuente, fecha, unidad, supuestos y confianza.
- La app distingue **dato observado**, **dato oficial agregado**, **etiqueta OSM**, **estimación del algoritmo** y **reporte de usuario**.
- Nunca presentar una estimación de calorías, autonomía, estado del barro, tráfico o peligro como medición real.
- Caché y límites para cualquier API abierta; timeout, fallback y estados degradados.
- Validación de entradas externas, mitigación de spam, privacidad por defecto y control de retención.
- Pruebas unitarias y de integración; fixtures sintéticos para servicios externos; E2E de las rutas críticas.
- Accesibilidad del mapa y controles; teclado no debe sustituir la interacción táctil/ratón.
- Actualizar documentación y criterios de release; release separada y verificación HTTP posterior.
- Coste incremental de infraestructura y APIs igual a 0 €; si un bloque no cumple, queda en espera, no se introduce un coste oculto.

## Siguiente orden de ejecución

1. Validar el GPX enriquecido en Garmin/Wahoo/OsmAnd reales y documentar diferencias por dispositivo; no afirmar compatibilidad universal.
2. Resolver la licencia de la meteorología de Open-Meteo antes de ampliar viento, UV, lluvia o hielo.
3. Implementar viento a favor/en contra en el sentido horario/antihorario solo con datos meteorológicos autorizados.
4. Mantener actualizado el catálogo ODbL nacional con un proceso periódico de extractos regionales, respetando licencia, fechas, cuota Hosting y caché; evaluar aparte la inclusión de entidades poligonales.
5. Pilotar datos regionales de infraestructura/IMD y después incidencias comunitarias con expiración/moderación.
6. Continuar por editor/roadbooks, nutrición/mantenimiento/e-bike y conectividad oficial solo con pruebas, permisos y coste 0 €.

## Fuentes y documentación externa consultada

- Open-Meteo Terms: https://open-meteo.com/en/terms
- Open-Meteo Pricing / licencias comerciales: https://open-meteo.com/en/pricing
- Strava API Agreement: https://www.strava.com/legal/api
- Strava API Policy: https://www.strava.com/legal/api_policy
- Wahoo Cloud API reference: https://cloud-api.wahooligan.com/
- Wahoo Cloud API approval: https://developers.wahooligan.com/cloud
- Garmin Developer Program: https://developerportal.garmin.com/developer-programs/connect-developer-api
- Garmin Courses API / Course Points: https://developer.garmin.com/gc-developer-program/enterprise/courses-api/
- COROS Partner API: https://support.coros.com/hc/en-us/articles/53181766856724-Partner-API-Access
- DGT / ausencia de API pública general para datos históricos solicitados: https://datos.gob.es/en/solicitud-de-datos/spain-road-traffic-data
- IMD Comunidad de Madrid (CC BY 4.0): https://datos.gob.es/es/catalogo/a13002908-intensidad-media-diaria-de-vehiculos-en-las-carreteras
- Estudio oficial IMD Comunidad de Madrid: https://www.comunidad.madrid/transporte/estudio-intensidad-media-diaria-vehiculos-imd
- MITECO Natura 2000 y espacios protegidos: https://www.miteco.gob.es/es/biodiversidad/servicios/banco-datos-naturaleza/informacion-disponible/red-natura-2000.html
- OpenStreetMap copyright / ODbL: https://www.openstreetmap.org/copyright/es

---
**Estado actual del documento:** hoja de ruta de trabajo, no autorización para activar costes ni desplegar todos los bloques. Fase 1 está validada localmente. La Fase 2 tiene su núcleo implementado, suite automatizada y E2E real con Valhalla en verde; falta validación en dispositivos GPS reales. Fase 4 (catálogo POI nacional) sí está desplegada en Firebase Hosting. Roadbook v1, historial de deshacer/rehacer y editor híbrido por tramos están implementados y validados automáticamente en local, pero no publicados en PRD. Sigue pendiente la prueba manual en navegador, el round-trip GPX de metadatos híbridos y las operaciones avanzadas de tracks. Open-Meteo se mantiene sin cambios.
