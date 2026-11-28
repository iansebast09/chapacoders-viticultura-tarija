import { supabase } from './supabase.js'

// Devuelve los datos de una consulta de Supabase o lanza su error.
export async function pedir(consulta) {
  const { data, error } = await consulta
  if (error) throw error
  return data
}

const tabla = (nombre, columnas) =>
  supabase
    .from(nombre)
    .select(columnas)
    .order('created_at', { ascending: false })

// ---------- Bodega ----------
// Privacidad por diseño: estas consultas solo piden columnas comerciales.
// La bitácora se consulta únicamente al analizar una postulación autorizada.

export async function cargarOferta() {
  const [perfiles, terrenos, parcelas] = await Promise.all([
    pedir(supabase.from('perfiles').select('id, nombre, rol, organizacion')),
    pedir(
      tabla(
        'terrenos',
        'id, productor_id, poligono, hectareas_totales',
      ),
    ),
    pedir(
      tabla(
        'parcelas',
        'id, productor_id, terreno_id, nombre, variedad, hectareas, lat, lng, poligono, color',
      ),
    ),
  ])
  return { perfiles, terrenos, parcelas }
}

export async function cargarMercado() {
  const [convocatorias, postulaciones, recepciones] = await Promise.all([
    pedir(tabla('convocatorias', '*')),
    pedir(tabla('postulaciones', '*')),
    pedir(tabla('recepciones', '*')),
  ])
  return { convocatorias, postulaciones, recepciones }
}

// Tanques y movimientos de la bodega (se cargan aparte: el resto funciona
// aunque estas tablas aún no existan)
export async function cargarDeposito(bodegaId) {
  const propios = (nombre) => tabla(nombre, '*').eq('bodega_id', bodegaId)
  const [tanques, movimientos] = await Promise.all([
    pedir(propios('tanques')),
    pedir(propios('movimientos_tanque')),
  ])
  tanques.sort((a, b) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true }))
  return { tanques, movimientos }
}

// Historial de una parcela: lo propio y las actividades de todo el viñedo.
// Solo se pide si el productor autorizó esa postulación.
export async function cargarBitacoraAutorizada(postulacion) {
  if (!postulacion.consentimiento_bitacora) {
    throw new Error('El productor no autorizó ver la bitácora.')
  }
  return pedir(
    supabase
      .from('bitacora_actividades')
      .select('*')
      .eq('productor_id', postulacion.productor_id)
      .or(`parcela_id.eq.${postulacion.parcela_id},parcela_id.is.null`)
      .order('fecha', { ascending: false }),
  )
}

// ---------- Productor ----------

export async function cargarEntregas(productorId) {
  const propias = (nombre) => tabla(nombre, '*').eq('productor_id', productorId)
  const [convocatorias, postulaciones, recepciones, bodegas] = await Promise.all([
    pedir(tabla('convocatorias', '*')),
    pedir(propias('postulaciones')),
    pedir(propias('recepciones')),
    pedir(
      supabase
        .from('perfiles')
        .select('id, nombre, organizacion')
        .eq('rol', 'bodega'),
    ),
  ])
  return { convocatorias, postulaciones, recepciones, bodegas }
}
