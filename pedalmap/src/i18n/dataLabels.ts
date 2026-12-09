import { getLocale } from './i18n'
import type { Locale } from './locales'

type T = Record<Exclude<Locale, 'es'>, string>

/**
 * Textos que generan los datos (notas del viento, valoraciones de ventanas…). Se guardan en
 * español y se traducen al mostrarlos.
 */
const LABELS: Record<string, T> = {
  // Valoración de ventanas de salida
  excelente: { ca: 'excel·lent', pt: 'excelente', fr: 'excellent', en: 'excellent' },
  buena: { ca: 'bona', pt: 'boa', fr: 'bonne', en: 'good' },
  aceptable: { ca: 'acceptable', pt: 'aceitável', fr: 'correcte', en: 'fair' },
  evitar: { ca: 'evitar', pt: 'evitar', fr: 'à éviter', en: 'avoid' },
  // Viento relativo al rumbo
  'de cara': { ca: 'de cara', pt: 'de frente', fr: 'de face', en: 'headwind' },
  'a favor': { ca: 'a favor', pt: 'a favor', fr: 'dans le dos', en: 'tailwind' },
  lateral: { ca: 'lateral', pt: 'lateral', fr: 'latéral', en: 'crosswind' },
  // Notas de la ventana
  'Cola suave': { ca: 'Vent a favor suau', pt: 'Vento a favor suave', fr: 'Léger vent arrière', en: 'Light tailwind' },
  'Viento a favor': { ca: 'Vent a favor', pt: 'Vento a favor', fr: 'Vent favorable', en: 'Tailwind' },
  'Viento de cola': { ca: 'Vent de cua', pt: 'Vento de cauda', fr: 'Vent arrière', en: 'Tailwind' },
  'Cara suave': { ca: 'Vent de cara suau', pt: 'Vento de frente suave', fr: 'Léger vent de face', en: 'Light headwind' },
  'Viento de cara relevante': { ca: 'Vent de cara notable', pt: 'Vento de frente relevante', fr: 'Vent de face notable', en: 'Strong headwind' },
  'Viento de cara': { ca: 'Vent de cara', pt: 'Vento de frente', fr: 'Vent de face', en: 'Headwind' },
  'Viento flojo': { ca: 'Vent fluix', pt: 'Vento fraco', fr: 'Vent faible', en: 'Light wind' },
  'Viento lateral': { ca: 'Vent lateral', pt: 'Vento lateral', fr: 'Vent latéral', en: 'Crosswind' },
  'Viento muy fuerte': { ca: 'Vent molt fort', pt: 'Vento muito forte', fr: 'Vent très fort', en: 'Very strong wind' },
  'Viento fuerte': { ca: 'Vent fort', pt: 'Vento forte', fr: 'Vent fort', en: 'Strong wind' },
  'Rachas fuertes': { ca: 'Ràfegues fortes', pt: 'Rajadas fortes', fr: 'Fortes rafales', en: 'Strong gusts' },
  'Rachas moderadas': { ca: 'Ràfegues moderades', pt: 'Rajadas moderadas', fr: 'Rafales modérées', en: 'Moderate gusts' },
  'Lluvia prevista': { ca: 'Pluja prevista', pt: 'Chuva prevista', fr: 'Pluie prévue', en: 'Rain expected' },
  'Chubascos posibles': { ca: 'Possibles ruixats', pt: 'Possíveis aguaceiros', fr: 'Averses possibles', en: 'Showers possible' },
  Frío: { ca: 'Fred', pt: 'Frio', fr: 'Froid', en: 'Cold' },
  'Calor intenso': { ca: 'Calor intensa', pt: 'Calor intenso', fr: 'Forte chaleur', en: 'Very hot' },
  // Motivos de la mejor hora de salida
  'Viento de cara significativo': { ca: 'Vent de cara important', pt: 'Vento de frente significativo', fr: 'Vent de face important', en: 'Significant headwind' },
  'Temperatura alta': { ca: 'Temperatura alta', pt: 'Temperatura alta', fr: 'Température élevée', en: 'High temperature' },
  'Temperatura baja': { ca: 'Temperatura baixa', pt: 'Temperatura baixa', fr: 'Température basse', en: 'Low temperature' },
  'Lluvia probable': { ca: 'Pluja probable', pt: 'Chuva provável', fr: 'Pluie probable', en: 'Rain likely' },
  'Buen equilibrio de condiciones': { ca: 'Bon equilibri de condicions', pt: 'Bom equilíbrio de condições', fr: 'Bon équilibre des conditions', en: 'Good balance of conditions' },
  // Puntos de interés (catálogo OSM)
  Cafetería: { ca: 'Cafeteria', pt: 'Café', fr: 'Café', en: 'Café' },
  Restaurante: { ca: 'Restaurant', pt: 'Restaurante', fr: 'Restaurant', en: 'Restaurant' },
  'Comida rápida': { ca: 'Menjar ràpid', pt: 'Comida rápida', fr: 'Restauration rapide', en: 'Fast food' },
  Pub: { ca: 'Pub', pt: 'Pub', fr: 'Pub', en: 'Pub' },
  Bar: { ca: 'Bar', pt: 'Bar', fr: 'Bar', en: 'Bar' },
  'Terraza / cervecería': { ca: 'Terrassa / cerveseria', pt: 'Esplanada / cervejaria', fr: 'Terrasse / brasserie', en: 'Beer garden' },
  Panadería: { ca: 'Forn de pa', pt: 'Padaria', fr: 'Boulangerie', en: 'Bakery' },
  'Zona de restauración': { ca: 'Zona de restauració', pt: 'Zona de restauração', fr: 'Aire de restauration', en: 'Food court' },
  'Tienda de bicicletas': { ca: 'Botiga de bicicletes', pt: 'Loja de bicicletas', fr: 'Magasin de vélos', en: 'Bike shop' },
  'Alquiler de bicicletas': { ca: 'Lloguer de bicicletes', pt: 'Aluguer de bicicletas', fr: 'Location de vélos', en: 'Bike rental' },
  'Agua etiquetada como potable en OSM': { ca: 'Aigua etiquetada com a potable a OSM', pt: 'Água marcada como potável no OSM', fr: 'Eau indiquée potable dans OSM', en: 'Water tagged as drinkable in OSM' },
  Fuente: { ca: 'Font', pt: 'Fonte', fr: 'Fontaine', en: 'Fountain' },
  'Fuente de agua': { ca: "Font d'aigua", pt: 'Fonte de água', fr: "Point d'eau", en: 'Water source' },
  Pozo: { ca: 'Pou', pt: 'Poço', fr: 'Puits', en: 'Well' },
  Mirador: { ca: 'Mirador', pt: 'Miradouro', fr: 'Point de vue', en: 'Viewpoint' },
  Cima: { ca: 'Cim', pt: 'Cume', fr: 'Sommet', en: 'Peak' },
  Manantial: { ca: 'Deu', pt: 'Nascente', fr: 'Source', en: 'Spring' },
  'Estación ferroviaria': { ca: 'Estació de tren', pt: 'Estação ferroviária', fr: 'Gare', en: 'Railway station' },
  Apeadero: { ca: 'Baixador', pt: 'Apeadeiro', fr: 'Halte ferroviaire', en: 'Railway halt' },
  'Temperatura agradable': { ca: 'Temperatura agradable', pt: 'Temperatura agradável', fr: 'Température agréable', en: 'Pleasant temperature' },
  'Tiendas y alquiler': { ca: "Botigues i lloguer", pt: "Lojas e aluguer", fr: "Magasins et location", en: "Shops and rental" },
  'Comer y beber': { ca: "Menjar i beure", pt: "Comer e beber", fr: "Manger et boire", en: "Food and drink" },
  'Estaciones': { ca: "Estacions", pt: "Estações", fr: "Gares", en: "Stations" },
  'Miradores y cimas': { ca: "Miradors i cims", pt: "Miradouros e cumes", fr: "Belvédères et sommets", en: "Viewpoints and summits" },
  'Fuentes': { ca: "Fonts", pt: "Fontes", fr: "Fontaines", en: "Water points" },
  'Sin clasificar': { ca: "Sense classificar", pt: "Sem classificação", fr: "Non classé", en: "Unclassified" },
  'Sin pavimentar': { ca: "Sense pavimentar", pt: "Sem pavimento", fr: "Non revêtu", en: "Unpaved" },
  'Pavimento': { ca: "Paviment", pt: "Pavimento", fr: "Revêtement", en: "Paving" },
  'Mezcla': { ca: "Barreja", pt: "Misto", fr: "Mixte", en: "Mixed" },
  'Carretera': { ca: "Carretera", pt: "Estrada", fr: "Route", en: "Road" },
  'Vía principal': { ca: "Via principal", pt: "Via principal", fr: "Route principale", en: "Main road" },
  'Peatonal': { ca: "Per a vianants", pt: "Pedonal", fr: "Piéton", en: "Pedestrian" },
  'Calle': { ca: "Carrer", pt: "Rua", fr: "Rue", en: "Street" },
}

/** Rosa de los vientos: solo el inglés cambia las letras del oeste. */
const EN_BEARING: Record<string, string> = { SO: 'SW', O: 'W', NO: 'NW' }

export function dataLabel(text: string): string {
  const locale = getLocale()
  if (locale === 'es') return text
  if (locale === 'en' && EN_BEARING[text]) return EN_BEARING[text]
  return LABELS[text]?.[locale] ?? text
}
