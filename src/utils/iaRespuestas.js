// La IA puede responder mal: aquí se comprueba y limpia su respuesta antes de
// mostrarla. Funciones puras, sin red.
export const VEREDICTOS = [
  'Recomendado',
  'Revisar con precaución',
  'Alto riesgo',
]
export const CARGAS_QUIMICAS = ['Baja', 'Moderada', 'Alta']

const texto = (valor, maximo = 900) =>
  typeof valor === 'string' ? valor.trim().slice(0, maximo) : ''

const lista = (valor, maximo = 8) =>
  Array.isArray(valor)
    ? valor.map((v) => texto(v, 300)).filter(Boolean).slice(0, maximo)
    : []

const sinTildes = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

// Devuelve la opción oficial que corresponde a lo que escribió la IA, o ''
const opcion = (valor, opciones) =>
  opciones.find((o) => sinTildes(o) === sinTildes(valor ?? '')) ?? ''

export function extraerJSON(contenido) {
  const limpio = String(contenido)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
  const dato = JSON.parse(limpio)
  if (!dato || typeof dato !== 'object' || Array.isArray(dato)) {
    throw new Error('La respuesta no es un objeto')
  }
  return dato
}

export function normalizarEvaluacion(r) {
  const resumen = texto(r.resumen_ejecutivo)
  const puntaje = r.puntaje_calidad === null ? NaN : Number(r.puntaje_calidad)
  const carga = opcion(r.carga_quimica, CARGAS_QUIMICAS)
  if (!resumen || !Number.isFinite(puntaje) || !carga) {
    throw new Error('Respuesta incompleta')
  }

  return {
    puntaje_calidad: Math.round(Math.min(100, Math.max(0, puntaje))),
    // Un veredicto irreconocible nunca se toma como favorable
    veredicto: opcion(r.veredicto, VEREDICTOS) || 'Revisar con precaución',
    carga_quimica: carga,
    resumen_ejecutivo: resumen,
    puntos_fuertes: lista(r.puntos_fuertes),
    alertas_riesgo: lista(r.alertas_riesgo),
    recomendacion_bodega: texto(r.recomendacion_bodega),
  }
}
