// Debe coincidir con el CHECK de `parcelas.variedad` en supabase/schema.sql
export const VARIEDADES = [
  'Moscatel de Alejandría',
  'Tannat',
  'Cabernet Sauvignon',
  'Syrah',
  'Otra',
]

export const ZONAS_SUGERIDAS = [
  'Uriondo',
  'Calamuchita',
  'San Lorenzo',
  'Santa Ana',
  'El Portillo',
]

// Vista inicial de todos los mapas: Valle Central de Tarija / Uriondo
export const CENTRO_TARIJA = [-21.6939, -64.6514]
export const ZOOM_INICIAL = 13

// `maxNativeZoom` amplía la última imagen disponible en vez de pedir niveles
// que en zonas rurales pueden no existir.
export const CAPAS_MAPA = {
  satelite: {
    // Híbrido: imagen satelital con calles y nombres de zonas y comunidades
    nombre: 'Satélite + Calles',
    url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    attribution: 'Imágenes y datos del mapa &copy; Google',
    maxNativeZoom: 20,
    maxZoom: 20,
  },
  calles: {
    nombre: 'Mapa',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxNativeZoom: 19,
    maxZoom: 20,
  },
}

const formato = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 })

export const formatearNumero = (valor) => formato.format(Number(valor) || 0)

export const contarParcelas = (total) =>
  `${total} ${total === 1 ? 'parcela' : 'parcelas'}`
