import { getLocale } from './i18n'
import type { Locale } from './locales'

type T = Record<Exclude<Locale, 'es'>, string>

/** Nombres de superficie (los datos internos están en español). */
const SURFACES: Record<string, T> = {
  Asfalto: { ca: 'Asfalt', pt: 'Alcatrão', fr: 'Asphalte', en: 'Tarmac' },
  Hormigón: { ca: 'Formigó', pt: 'Betão', fr: 'Béton', en: 'Concrete' },
  Pavimentado: { ca: 'Pavimentat', pt: 'Pavimentado', fr: 'Revêtu', en: 'Paved' },
  'Carril bici': { ca: 'Carril bici', pt: 'Ciclovia', fr: 'Piste cyclable', en: 'Bike lane' },
  Tierra: { ca: 'Terra', pt: 'Terra', fr: 'Terre', en: 'Dirt' },
  Grava: { ca: 'Grava', pt: 'Gravilha', fr: 'Gravier', en: 'Gravel' },
  'Grava compacta': { ca: 'Grava compacta', pt: 'Gravilha compacta', fr: 'Gravier compact', en: 'Hardpack gravel' },
  'Grava fina': { ca: 'Grava fina', pt: 'Gravilha fina', fr: 'Gravier fin', en: 'Fine gravel' },
  'Asfalto ligero': { ca: 'Asfalt lleuger', pt: 'Algum alcatrão', fr: 'Un peu d’asphalte', en: 'Some tarmac' },
  Arena: { ca: 'Sorra', pt: 'Areia', fr: 'Sable', en: 'Sand' },
  Hierba: { ca: 'Herba', pt: 'Relva', fr: 'Herbe', en: 'Grass' },
  Sendero: { ca: 'Corriol', pt: 'Trilho', fr: 'Sentier', en: 'Trail' },
  'Sendero muy estrecho': { ca: 'Corriol molt estret', pt: 'Trilho muito estreito', fr: 'Sentier très étroit', en: 'Very narrow trail' },
  'Sendero técnico': { ca: 'Corriol tècnic', pt: 'Trilho técnico', fr: 'Sentier technique', en: 'Technical trail' },
  Pista: { ca: 'Pista', pt: 'Estradão', fr: 'Piste', en: 'Track' },
  Escaleras: { ca: 'Escales', pt: 'Escadas', fr: 'Escaliers', en: 'Stairs' },
  Suelo: { ca: 'Terreny', pt: 'Terreno', fr: 'Sol naturel', en: 'Ground' },
  'Solo asfalto urbano': { ca: 'Només asfalt urbà', pt: 'Só alcatrão urbano', fr: 'Uniquement asphalte urbain', en: 'Urban tarmac only' },
  Ferry: { ca: 'Ferri', pt: 'Ferry', fr: 'Ferry', en: 'Ferry' },
  Calle: { ca: 'Carrer', pt: 'Rua', fr: 'Rue', en: 'Street' },
  Barro: { ca: 'Fang', pt: 'Lama', fr: 'Boue', en: 'Mud' },
  'Pavimento irregular': { ca: 'Paviment irregular', pt: 'Pavimento irregular', fr: 'Revêtement irrégulier', en: 'Rough paving' },
  Intransitable: { ca: 'Intransitable', pt: 'Intransitável', fr: 'Impraticable', en: 'Impassable' },
  'Asfalto liso': { ca: 'Asfalt llis', pt: 'Alcatrão liso', fr: 'Asphalte lisse', en: 'Smooth tarmac' },
  'Sin clasificar': { ca: 'Sense classificar', pt: 'Sem classificação', fr: 'Non classé', en: 'Unclassified' },
  'Hielo / nieve': { ca: 'Gel / neu', pt: 'Gelo / neve', fr: 'Glace / neige', en: 'Ice / snow' },
  'Hierba con adoquín': { ca: 'Gespa amb llamborda', pt: 'Relva com paralelos', fr: 'Pavés enherbés', en: 'Grass pavers' },
  'Sin pavimentar': { ca: 'Sense pavimentar', pt: 'Sem pavimento', fr: 'Non revêtu', en: 'Unpaved' },
  Adoquines: { ca: 'Llambordes', pt: 'Paralelepípedos', fr: 'Pavés', en: 'Cobblestones' },
  Losas: { ca: 'Lloses', pt: 'Lajes', fr: 'Dalles', en: 'Slabs' },
  Desconocido: { ca: 'Desconegut', pt: 'Desconhecido', fr: 'Inconnu', en: 'Unknown' },
  Astillas: { ca: 'Estelles', pt: 'Aparas de madeira', fr: 'Copeaux', en: 'Wood chips' },
  Peatonal: { ca: 'Per a vianants', pt: 'Pedonal', fr: 'Piéton', en: 'Pedestrian' },
  Metal: { ca: 'Metall', pt: 'Metal', fr: 'Métal', en: 'Metal' },
  Carretera: { ca: 'Carretera', pt: 'Estrada', fr: 'Route', en: 'Road' },
  'Vía principal': { ca: 'Via principal', pt: 'Via principal', fr: 'Route principale', en: 'Main road' },
  Obras: { ca: 'Obres', pt: 'Obras', fr: 'Travaux', en: 'Roadworks' },
  'Suelo / barro': { ca: 'Terreny / fang', pt: 'Terreno / lama', fr: 'Sol / boue', en: 'Ground / mud' },
  Madera: { ca: 'Fusta', pt: 'Madeira', fr: 'Bois', en: 'Wood' },
  Pavimento: { ca: 'Paviment', pt: 'Pavimento', fr: 'Revêtement', en: 'Paving' },
  Mezcla: { ca: 'Barreja', pt: 'Misto', fr: 'Mixte', en: 'Mixed' },
  'Tiendas y alquiler': { ca: 'Botigues i lloguer', pt: 'Lojas e aluguer', fr: 'Magasins et location', en: 'Shops and rental' },
  'Comer y beber': { ca: 'Menjar i beure', pt: 'Comer e beber', fr: 'Manger et boire', en: 'Food and drink' },
  Estaciones: { ca: 'Estacions', pt: 'Estações', fr: 'Gares', en: 'Stations' },
  'Miradores y cimas': { ca: 'Miradors i cims', pt: 'Miradouros e cumes', fr: 'Belvédères et sommets', en: 'Viewpoints and summits' },
  Fuentes: { ca: 'Fonts', pt: 'Fontes', fr: 'Fontaines', en: 'Water points' },
}

export function surfaceLabel(name: string): string {
  const locale = getLocale()
  if (locale === 'es') return name
  return SURFACES[name]?.[locale] ?? name
}
