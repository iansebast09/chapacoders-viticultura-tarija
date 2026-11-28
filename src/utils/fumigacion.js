// Mezcla de una fumigación: dosis, costos, validación y lectura de registros.
// Funciones puras, sin React ni red.

export const OBJETIVOS = ['Oídio', 'Peronóspora', 'Botritis', 'Plaga', 'Otro']
export const UNIDADES = ['g', 'kg', 'mL', 'L']

// `litros`: capacidad que se sugiere; `paso`: cuánto suman los botones − y +
export const PREPARACIONES = {
  'Mochila 20 L': { litros: 20, pasoCaldo: 20, pasoAplicado: 5 },
  'Turril 200 L': { litros: 200, pasoCaldo: 200, pasoAplicado: 10 },
  'Bomba a motor': { litros: null, pasoCaldo: 50, pasoAplicado: 10 },
}
export const PASOS_POR_DEFECTO = { pasoCaldo: 10, pasoAplicado: 10 }

export const REMEDIO_VACIO = { nombre: '', cantidad: '', unidad: '', costo: '' }

const redondear = (n) => Math.round(n * 100) / 100
// Número no negativo escrito en un campo, o null si está vacío o no sirve
const numero = (texto) => {
  if (texto === undefined || texto === null || texto === '') return null
  const n = Number(texto)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export const dosisPor100L = (cantidad, preparados) =>
  cantidad > 0 && preparados > 0
    ? redondear((cantidad * 100) / preparados)
    : null

// Cuánto del remedio terminó en la parcela, según el caldo aplicado
export const cantidadEnParcela = (cantidad, preparados, aplicados) =>
  cantidad > 0 && preparados > 0 && aplicados > 0
    ? redondear((cantidad * aplicados) / preparados)
    : null

export const porHectarea = (valor, hectareas) =>
  valor > 0 && hectareas > 0 ? redondear(valor / hectareas) : null

export function calcularCostos(remedios, asesoria, manoDeObra) {
  const deRemedios = redondear(
    remedios.reduce((suma, r) => suma + (numero(r.costo) ?? 0), 0),
  )
  return {
    remedios: deRemedios,
    total: redondear(
      deRemedios + (numero(asesoria) ?? 0) + (numero(manoDeObra) ?? 0),
    ),
  }
}

const estaVacio = (r) => !r.nombre.trim() && !r.cantidad && !r.costo

// Valida el formulario. Devuelve { error } o { detalles } para la bitácora.
export function prepararFumigacion(campos) {
  const falta = (error) => ({ error })
  const contraQue = campos.contra_que ?? []
  const preparados = numero(campos.litros_preparados)
  const aplicados = numero(campos.litros_aplicados)
  // Las tarjetas añadidas y dejadas en blanco se ignoran
  const todos = campos.remedios ?? [REMEDIO_VACIO]
  const remedios = todos.filter((r) => !estaVacio(r))

  if (contraQue.length === 0) return falta('Elige contra qué fumigaste.')
  if (!(preparados > 0)) return falta('Indica los litros de agua preparados.')
  if (remedios.length === 0) return falta('Agrega al menos un remedio.')

  for (const r of remedios) {
    const nombre = r.nombre.trim()
    if (!nombre) return falta('Escribe el nombre de cada remedio.')
    if (!(numero(r.cantidad) > 0))
      return falta(`Escribe qué cantidad de ${nombre} echaste al caldo.`)
    if (!UNIDADES.includes(r.unidad))
      return falta(`Elige la unidad de ${nombre} (g, kg, mL o L).`)
    if (r.costo !== '' && numero(r.costo) === null)
      return falta(`Revisa el costo de ${nombre}.`)
  }

  if (!(aplicados > 0)) return falta('Indica los litros de caldo aplicados.')
  if (aplicados > preparados)
    return falta('No puedes aplicar más caldo del que preparaste.')
  for (const clave of ['asesoria', 'mano_obra']) {
    if (campos[clave] && numero(campos[clave]) === null)
      return falta('Los costos no pueden ser negativos.')
  }

  const costos = calcularCostos(remedios, campos.asesoria, campos.mano_obra)
  return {
    detalles: {
      agronomo: campos.agronomo?.trim() || null,
      foto_receta: campos.foto ?? null,
      foto_receta_nombre: campos.foto_nombre ?? null,
      contra_que: OBJETIVOS.filter((o) => contraQue.includes(o)),
      preparacion: campos.preparacion ?? null,
      litros_preparados: preparados,
      litros_aplicados: aplicados,
      remedios: remedios.map((r) => ({
        nombre: r.nombre.trim(),
        cantidad: numero(r.cantidad),
        unidad: r.unidad,
        costo_bs: numero(r.costo) ?? 0,
      })),
      costo_remedios_bs: costos.remedios,
      asesoria_bs: numero(campos.asesoria) ?? 0,
      mano_obra_bs: numero(campos.mano_obra) ?? 0,
      costo_total_bs: costos.total,
    },
  }
}

// Interpreta un registro guardado, actual o del formato anterior (un producto,
// un objetivo, mochilas y dosis en texto).
export function leerFumigacion(d = {}) {
  const preparados = d.litros_preparados ?? null
  const aplicados = d.litros_aplicados ?? null
  const remedios = Array.isArray(d.remedios)
    ? d.remedios
    : d.producto
      ? [{ nombre: d.producto }]
      : []

  return {
    contraQue: Array.isArray(d.contra_que)
      ? d.contra_que
      : [d.objetivo].filter(Boolean),
    agronomo: d.agronomo || null,
    preparacion: d.preparacion || null,
    preparados,
    aplicados,
    remedios: remedios.map((r) => ({
      nombre: r.nombre,
      cantidad: r.cantidad ?? null,
      unidad: r.unidad ?? '',
      costoBs: r.costo_bs ?? 0,
      por100L: dosisPor100L(r.cantidad, preparados),
      enParcela: cantidadEnParcela(r.cantidad, preparados, aplicados),
    })),
    costoTotalBs: d.costo_total_bs ?? null,
    // Solo en registros antiguos
    mochilas: d.mochilas ?? null,
    dosis: d.dosis ?? null,
    foto: d.foto_receta || null,
    nombreFoto: d.foto_receta_nombre || null,
  }
}
