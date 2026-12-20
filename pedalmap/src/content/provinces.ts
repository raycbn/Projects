/**
 * S14 · Las 50 provincias y las 2 ciudades autónomas de España, con el código INE que usan
 * los límites del IGN (es-atlas), un slug estable para la URL y su comunidad autónoma.
 * `region` coincide con el nombre del extracto regional del catálogo POI
 * (`public/data/route-pois/<region>.json`).
 */
export type Province = {
  /** Código INE de dos cifras. */
  ine: string
  slug: string
  name: string
  community: string
  region: string
}

export const PROVINCES: readonly Province[] = [
  { ine: '01', slug: 'alava', name: 'Álava', community: 'País Vasco', region: 'pais-vasco' },
  { ine: '02', slug: 'albacete', name: 'Albacete', community: 'Castilla-La Mancha', region: 'castilla-la-mancha' },
  { ine: '03', slug: 'alicante', name: 'Alicante', community: 'Comunitat Valenciana', region: 'valencia' },
  { ine: '04', slug: 'almeria', name: 'Almería', community: 'Andalucía', region: 'andalucia' },
  { ine: '05', slug: 'avila', name: 'Ávila', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '06', slug: 'badajoz', name: 'Badajoz', community: 'Extremadura', region: 'extremadura' },
  { ine: '07', slug: 'baleares', name: 'Illes Balears', community: 'Illes Balears', region: 'islas-baleares' },
  { ine: '08', slug: 'barcelona', name: 'Barcelona', community: 'Cataluña', region: 'cataluna' },
  { ine: '09', slug: 'burgos', name: 'Burgos', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '10', slug: 'caceres', name: 'Cáceres', community: 'Extremadura', region: 'extremadura' },
  { ine: '11', slug: 'cadiz', name: 'Cádiz', community: 'Andalucía', region: 'andalucia' },
  { ine: '12', slug: 'castellon', name: 'Castellón', community: 'Comunitat Valenciana', region: 'valencia' },
  { ine: '13', slug: 'ciudad-real', name: 'Ciudad Real', community: 'Castilla-La Mancha', region: 'castilla-la-mancha' },
  { ine: '14', slug: 'cordoba', name: 'Córdoba', community: 'Andalucía', region: 'andalucia' },
  { ine: '15', slug: 'a-coruna', name: 'A Coruña', community: 'Galicia', region: 'galicia' },
  { ine: '16', slug: 'cuenca', name: 'Cuenca', community: 'Castilla-La Mancha', region: 'castilla-la-mancha' },
  { ine: '17', slug: 'girona', name: 'Girona', community: 'Cataluña', region: 'cataluna' },
  { ine: '18', slug: 'granada', name: 'Granada', community: 'Andalucía', region: 'andalucia' },
  { ine: '19', slug: 'guadalajara', name: 'Guadalajara', community: 'Castilla-La Mancha', region: 'castilla-la-mancha' },
  { ine: '20', slug: 'gipuzkoa', name: 'Gipuzkoa', community: 'País Vasco', region: 'pais-vasco' },
  { ine: '21', slug: 'huelva', name: 'Huelva', community: 'Andalucía', region: 'andalucia' },
  { ine: '22', slug: 'huesca', name: 'Huesca', community: 'Aragón', region: 'aragon' },
  { ine: '23', slug: 'jaen', name: 'Jaén', community: 'Andalucía', region: 'andalucia' },
  { ine: '24', slug: 'leon', name: 'León', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '25', slug: 'lleida', name: 'Lleida', community: 'Cataluña', region: 'cataluna' },
  { ine: '26', slug: 'la-rioja', name: 'La Rioja', community: 'La Rioja', region: 'la-rioja' },
  { ine: '27', slug: 'lugo', name: 'Lugo', community: 'Galicia', region: 'galicia' },
  { ine: '28', slug: 'madrid', name: 'Madrid', community: 'Comunidad de Madrid', region: 'madrid' },
  { ine: '29', slug: 'malaga', name: 'Málaga', community: 'Andalucía', region: 'andalucia' },
  { ine: '30', slug: 'murcia', name: 'Murcia', community: 'Región de Murcia', region: 'murcia' },
  { ine: '31', slug: 'navarra', name: 'Navarra', community: 'Navarra', region: 'navarra' },
  { ine: '32', slug: 'ourense', name: 'Ourense', community: 'Galicia', region: 'galicia' },
  { ine: '33', slug: 'asturias', name: 'Asturias', community: 'Asturias', region: 'asturias' },
  { ine: '34', slug: 'palencia', name: 'Palencia', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '35', slug: 'las-palmas', name: 'Las Palmas', community: 'Canarias', region: 'canary-islands' },
  { ine: '36', slug: 'pontevedra', name: 'Pontevedra', community: 'Galicia', region: 'galicia' },
  { ine: '37', slug: 'salamanca', name: 'Salamanca', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '38', slug: 'santa-cruz-de-tenerife', name: 'Santa Cruz de Tenerife', community: 'Canarias', region: 'canary-islands' },
  { ine: '39', slug: 'cantabria', name: 'Cantabria', community: 'Cantabria', region: 'cantabria' },
  { ine: '40', slug: 'segovia', name: 'Segovia', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '41', slug: 'sevilla', name: 'Sevilla', community: 'Andalucía', region: 'andalucia' },
  { ine: '42', slug: 'soria', name: 'Soria', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '43', slug: 'tarragona', name: 'Tarragona', community: 'Cataluña', region: 'cataluna' },
  { ine: '44', slug: 'teruel', name: 'Teruel', community: 'Aragón', region: 'aragon' },
  { ine: '45', slug: 'toledo', name: 'Toledo', community: 'Castilla-La Mancha', region: 'castilla-la-mancha' },
  { ine: '46', slug: 'valencia', name: 'Valencia', community: 'Comunitat Valenciana', region: 'valencia' },
  { ine: '47', slug: 'valladolid', name: 'Valladolid', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '48', slug: 'bizkaia', name: 'Bizkaia', community: 'País Vasco', region: 'pais-vasco' },
  { ine: '49', slug: 'zamora', name: 'Zamora', community: 'Castilla y León', region: 'castilla-y-leon' },
  { ine: '50', slug: 'zaragoza', name: 'Zaragoza', community: 'Aragón', region: 'aragon' },
  { ine: '51', slug: 'ceuta', name: 'Ceuta', community: 'Ceuta', region: 'ceuta' },
  { ine: '52', slug: 'melilla', name: 'Melilla', community: 'Melilla', region: 'melilla' },
]

export function provinceBySlug(slug: string | undefined): Province | undefined {
  if (!slug) return undefined
  return PROVINCES.find((p) => p.slug === slug)
}
