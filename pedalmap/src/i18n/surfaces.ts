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
}

export function surfaceLabel(name: string): string {
  const locale = getLocale()
  if (locale === 'es') return name
  return SURFACES[name]?.[locale] ?? name
}
