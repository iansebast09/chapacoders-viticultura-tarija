// Registro de actividades: mismo camino con señal o al sincronizar después.
import { nuevoId } from '../utils/offlineQueue.js'
import { supabase } from './supabase.js'

export function crearRegistro({
  productorId,
  parcelaId,
  categoria,
  fecha,
  detalles,
  observaciones,
}) {
  return {
    id: nuevoId(),
    productor_id: productorId,
    parcela_id: parcelaId,
    categoria,
    fecha,
    detalles,
    observaciones: observaciones.trim() || null,
    created_at: new Date().toISOString(),
  }
}

const COLUMNAS = [
  'id',
  'productor_id',
  'parcela_id',
  'categoria',
  'fecha',
  'detalles',
  'observaciones',
  'created_at',
]

// El identificador lo pone el dispositivo: si un intento anterior ya llegó al
// servidor, se devuelve la fila guardada en vez de duplicarla.
export async function guardarActividad(registro) {
  const fila = Object.fromEntries(COLUMNAS.map((c) => [c, registro[c]]))
  const tabla = () => supabase.from('bitacora_actividades')

  const { data, error } = await tabla().insert(fila).select().single()
  if (!error) return data
  if (error.code !== '23505') throw error

  const previa = await tabla().select('*').eq('id', fila.id).single()
  if (previa.error) throw previa.error
  return previa.data
}
