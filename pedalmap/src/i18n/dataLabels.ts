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
  'Temperatura agradable': { ca: 'Temperatura agradable', pt: 'Temperatura agradável', fr: 'Température agréable', en: 'Pleasant temperature' },
}

/** Rosa de los vientos: solo el inglés cambia las letras del oeste. */
const EN_BEARING: Record<string, string> = { SO: 'SW', O: 'W', NO: 'NW' }

export function dataLabel(text: string): string {
  const locale = getLocale()
  if (locale === 'es') return text
  if (locale === 'en' && EN_BEARING[text]) return EN_BEARING[text]
  return LABELS[text]?.[locale] ?? text
}
