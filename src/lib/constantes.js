// Estas listas deben coincidir con los CHECK de supabase/schema.sql
export const VARIEDADES = [
  'Moscatel de Alejandría',
  'Malbec',
  'Cabernet Sauvignon',
  'Tannat',
  'Syrah',
  'Marselan',
  'Otra',
]

export const TIPOS_VINEDO = [
  { valor: 'nuevo', etiqueta: 'Viñedo nuevo (0-32 meses)', corto: 'Viñedo nuevo' },
  { valor: 'viejo', etiqueta: 'Viñedo viejo (en producción)', corto: 'Viñedo viejo' },
]

export const SISTEMAS_CONDUCCION = ['Parral', 'Espaldera']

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

// Debe coincidir con el cálculo de supabase/schema.sql
export const KG_POR_QUINTAL = 46

// Rendimiento estándar; debe coincidir con supabase/schema.sql
export const LITROS_POR_QUINTAL = 32

export const ESTADOS_TANQUE = ['Vacío', 'Recibiendo', 'Fermentando', 'Reposo']

export const TANQUES_INICIALES = [
  { codigo: 'T-01', variedad: 'Moscatel de Alejandría' },
  { codigo: 'T-02', variedad: 'Tannat' },
  { codigo: 'T-03', variedad: 'Malbec' },
  { codigo: 'T-04', variedad: 'Cabernet Sauvignon' },
].map((t) => ({ ...t, capacidad_litros: 5000 }))

export const ESTADOS_TURNO = [
  'Entregado',
  'En báscula',
  'En espera',
  'Pendiente',
  'No se presentó',
]

const ESTILOS_DE_TURNO = {
  Entregado: 'bg-emerald-100 text-emerald-800',
  'En báscula': 'bg-violet-100 text-violet-800',
  'En espera': 'bg-sky-100 text-sky-800',
  Pendiente: 'bg-amber-100 text-amber-900',
  'No se presentó': 'bg-red-100 text-red-800',
}

export const estiloDeTurno = (estado) =>
  ESTILOS_DE_TURNO[estado] ?? 'bg-stone-200'

export const REQUISITOS_TURNO = [
  'Uva cosechada con higiene',
  'Carpa limpia sobre la carga',
  'Cédula de identidad (CI) del productor o transportista',
]

export const REQUISITOS_RECEPCION = [
  { clave: 'higiene', texto: 'Uva cosechada con higiene' },
  { clave: 'carpa_limpia', texto: 'Carpa limpia sobre la carga' },
  { clave: 'vehiculo_autorizado', texto: 'Vehículo autorizado' },
  { clave: 'uva_limpia', texto: 'Uva sin hojas ni tierra' },
]

const formato = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 })

export const formatearNumero = (valor) => formato.format(Number(valor) || 0)

export const contarParcelas = (total) =>
  `${total} ${total === 1 ? 'parcela' : 'parcelas'}`
