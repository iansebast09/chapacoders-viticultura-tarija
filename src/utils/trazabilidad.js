// Trazabilidad hacia atrás: se recorre el libro de movimientos en orden y se
// lleva la composición de cada tanque. Al sacar vino, cada recepción sale en la
// misma proporción en que está mezclada. Sin React ni red.

// Volumen cuyo origen no se puede reconstruir (por ejemplo, recepción borrada)
export const SIN_ORIGEN = 'sin-origen'
const RESIDUO = 0.01

const nuevoRecipiente = () => ({ partes: new Map(), cadena: new Set() })

const total = ({ partes }) =>
  [...partes.values()].reduce((suma, litros) => suma + litros, 0)

const agregar = (recipiente, clave, litros) =>
  recipiente.partes.set(clave, (recipiente.partes.get(clave) ?? 0) + litros)

const enOrden = (a, b) =>
  a.created_at.localeCompare(b.created_at) ||
  a.codigo_mov.localeCompare(b.codigo_mov, 'es', { numeric: true })

// Composición de cada tanque y de cada lote embotellado
export function reconstruir(movimientos) {
  const tanques = new Map()
  const lotes = new Map()
  const de = (mapa, id) => {
    if (!mapa.has(id)) mapa.set(id, nuevoRecipiente())
    return mapa.get(id)
  }

  for (const mov of [...movimientos].sort(enOrden)) {
    const cantidad = Number(mov.cantidad_litros)

    if (mov.tipo === 'Entrada') {
      if (!mov.tanque_destino_id) continue
      const destino = de(tanques, mov.tanque_destino_id)
      agregar(destino, mov.recepcion_id ?? SIN_ORIGEN, cantidad)
      destino.cadena.add(mov.id)
      continue
    }

    const salida = cantidad + Number(mov.merma_litros ?? 0)
    const origen = mov.tanque_origen_id
      ? de(tanques, mov.tanque_origen_id)
      : nuevoRecipiente()
    const habia = total(origen)
    // Fracción del contenido que sale y parte de ella que llega al destino
    const fraccion = habia > 0 ? Math.min(1, salida / habia) : 0
    const aprovechado = salida > 0 ? cantidad / salida : 0
    const registrado = habia * fraccion
    const faltante = Math.max(0, salida - registrado)

    let destino = null
    if (mov.tipo === 'Embotellado') destino = de(lotes, mov.lote_final_codigo)
    else if (mov.tanque_destino_id) destino = de(tanques, mov.tanque_destino_id)

    origen.cadena.add(mov.id)
    if (destino) {
      for (const [clave, litros] of origen.partes) {
        agregar(destino, clave, litros * fraccion * aprovechado)
      }
      if (faltante > RESIDUO) {
        agregar(destino, SIN_ORIGEN, faltante * aprovechado)
      }
      for (const id of origen.cadena) destino.cadena.add(id)
    }

    for (const [clave, litros] of origen.partes) {
      const queda = litros * (1 - fraccion)
      if (queda > RESIDUO) origen.partes.set(clave, queda)
      else origen.partes.delete(clave)
    }
    // Un tanque vaciado no arrastra historia a lo que reciba después
    if (origen.partes.size === 0) origen.cadena.clear()
  }

  return { tanques, lotes }
}

// Resumen de un tanque o lote: litros, recepciones ordenadas por participación,
// viñedos, parcelas, comunidades y la cadena de movimientos que lo formó
export function trazar(recipiente, datos) {
  const { movimientos, recepciones, parcelas, terrenos, perfiles } = datos
  const litros = recipiente ? total(recipiente) : 0
  const partes = recipiente ? [...recipiente.partes] : []

  const origen = []
  let sinOrigen = 0
  for (const [clave, volumen] of partes) {
    const recepcion = recepciones.find((r) => r.id === clave)
    if (!recepcion) {
      sinOrigen += volumen
      continue
    }
    const parcela = parcelas.find((p) => p.id === recepcion.parcela_id)
    const perfil = perfiles.find((p) => p.id === recepcion.productor_id)
    origen.push({
      recepcion,
      litros: volumen,
      participacion: litros > 0 ? (volumen / litros) * 100 : 0,
      vinedo: perfil?.organizacion ?? 'Viñedo',
      productor: perfil?.nombre ?? '',
      parcela: parcela?.nombre ?? 'Parcela',
      variedad: parcela?.variedad ?? '',
      zona: terrenos.find((t) => t.id === parcela?.terreno_id)?.zona || '',
    })
  }
  origen.sort((a, b) => b.litros - a.litros)

  const distintos = (valores) => [...new Set(valores.filter(Boolean))]

  return {
    litros,
    sinOrigen,
    origen,
    vinedos: distintos(origen.map((o) => o.recepcion.productor_id)).length,
    parcelas: distintos(origen.map((o) => o.recepcion.parcela_id)).length,
    comunidades: distintos(origen.map((o) => o.zona)).sort(),
    cadena: movimientos
      .filter((m) => recipiente?.cadena.has(m.id))
      .sort(enOrden),
  }
}
