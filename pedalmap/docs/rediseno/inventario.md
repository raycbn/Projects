# Inventario: lo que existe hoy y no se puede perder

Lista de comprobación del rediseño (inicio K y nuevos estilos de mapa). Cada punto se marca en
pre-producción, en web y en la app Android de prueba, antes de pasar nada a producción.

## Navegación de la app Android (barra inferior)
- [ ] Inicio (`/`)
- [ ] Rutas (`/my-routes`)
- [ ] Grabar, botón central (`/actividad`)
- [ ] Salidas (`/actividades`)
- [ ] Perfil (`/perfil`)
- [ ] Crear (`/route-planner`): desde Inicio («+» y salidas rápidas) y desde Rutas
- [ ] Fuel (`/fuel`): tarjeta en Inicio y botón en la pantalla de ruta
- Barra K nueva: Inicio · Rutas · REC (grabar) · Salidas · Perfil. Crear sigue en el inicio y en Rutas;
  Fuel, en la tarjeta del inicio. Comprobar que ambos se alcanzan.

- [ ] Ajustes de cookies: en la app, desde Perfil (ya no hay botón flotante)

## Navegación de la web en móvil (barra inferior)
- [ ] Inicio, Crear, Explorar, Mis rutas, Salidas (`/actividades`), Nutrición (fuel.pedalmap.es) y Perfil
- [ ] Cabecera con logo y «Entrar» / cuenta
- [ ] Banner «¿Tienes Android?» de la beta, con cierre

## Inicio actual (`/`, web y app)
- Nota: en la app el inicio es el K; las secciones de marketing (cómo funciona, planes, guías, FAQ) quedan solo en la web. Planes: en Premium. El pie de la app (legal, contacto, idioma) pasa a Perfil.
- [ ] Portada: marca PEDALMAP, titular, texto, claims de marca
- [ ] Botones: Crear ruta, Ver Premium (solo si no es Premium), Explorar
- [ ] «Cómo funciona» en 3 pasos
- [ ] Comparativa «Antes / Con PedalMap»
- [ ] Guías (crear ruta, GPX, desnivel, alternativa a Komoot, Madrid, Barcelona, Garmin, Wahoo, blog)
- [ ] Planes: Free, Premium individual y Grupeta, con precios y prueba anual
- [ ] Mensaje «ya eres Premium» cuando corresponde
- [ ] Funciones destacadas (4)
- [ ] Preguntas frecuentes
- [ ] Llamada final a crear ruta
- [ ] SEO: título, descripción, datos estructurados (organización, web, app, FAQ), prerender e idiomas
- [ ] Banner de la beta Android y recompensa de la beta

## Mapa (`MapView`, en todas las pantallas que lo usan)
- [ ] Ruta principal con borde
- [ ] Tramos manuales (naranja) y tramo manual en curso
- [ ] Rutas alternativas atenuadas
- [ ] Punto de hover sincronizado con el perfil
- [ ] Viento: tramos coloreados cola / cara / lateral, barbas, puntas de flecha, flechas, etiquetas, leyenda, título y pie («windCaption»)
- [ ] Mostrar / ocultar flechas de viento (en la pantalla de ruta, dentro de la capa «Viento»)
- [ ] Selector Pendiente / Firme / Viento en la pantalla de ruta (nuevo); pendiente por tramos con leyenda y marcas de km
- [ ] Firme: asfalto / tierra / desconocido, con leyenda
- [ ] Puntos de interés en ruta: agua, comida, taller, miradores, estaciones; ficha con «Cómo llegar» y nota OSM
- [ ] Red ciclista señalizada (EuroVelo, vías verdes), opcional
- [ ] Ubicación del usuario y seguimiento (navegación y grabación)
- [ ] Botón Plano / 3D, con preferencia guardada, relieve Mapterhorn y sombreado
- [ ] Clic en el mapa para añadir puntos y arrastrar puntos
- [ ] Encuadre automático de la ruta (fitKey)
- [ ] Modo no interactivo (miniaturas y vistas compartidas)
- [ ] Estilo configurable por `VITE_MAP_STYLE_URL` y arreglo de tipografías
- [ ] (Nuevo, app) Guardar el mapa de una ruta para usarlo sin conexión; rutas y salidas guardadas se abren sin conexión (caché de Firestore)

## Pantalla de ruta lista (`/ruta`)
- [ ] Resumen (km, desnivel, tiempo…) y opciones de ruta (hasta 3 variantes)
- [ ] Perfil de desnivel y análisis de puertos
- [ ] Viento y mejor salida: panel de mejor salida, línea de tiempo del tiempo, dirección del viento en circulares, contexto meteorológico
- [ ] Vigilancia de viento (activar aviso)
- [ ] Puntos de interés en ruta y roadbook
- [ ] Composición del firme e idoneidad
- [ ] Guardar / actualizar, hacer pública o privada (Explorar), compartir (enlace, WhatsApp, Story)
- [ ] Exportar GPX y apps GPS
- [ ] Salir a rodar / navegación, elegir tipo de salida
- [ ] Preparar nutrición con Fuel
- [ ] Editar en el planificador, empezar otra ruta
- [ ] Aviso de ruta híbrida (tramos manuales)
- [ ] Tarjeta Premium donde aplica y captura de cuenta

## Otras pantallas que usan el mapa
- [ ] Planificador (`/route-planner`)
- [ ] Navegación (`/navegacion`)
- [ ] Grabación de actividad (`/actividad`); en la app sigue grabando con la pantalla bloqueada (notificación fija con km y tiempo)
- [ ] Ruta compartida (`/route/:slug`)
- [ ] Detalle de actividad, Explorar y Perfil (miniaturas)

## Nuevo en la app (fases 2 y 3)
- [ ] Avisos push nativos: seguidores y Cheers (activar en Perfil → avisos push); al tocar, abre la pantalla. Requiere el PR de la API en master.
- [ ] Inicio, Rutas y Salidas se pintan al instante con lo guardado en el móvil y luego se actualizan
- [ ] Idiomas distintos del español se cargan al usarse (arranque más ligero)
