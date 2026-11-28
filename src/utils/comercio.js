// Reglas comerciales entre bodega y productor. Sin React ni red.
import { KG_POR_QUINTAL } from '../lib/constantes.js'
import { calcularCentroide, esPoligonoValido } from './geoUtils.js'

const redondear = (n) => Math.round(n * 100) / 100
const sumar = (lista, valor) =>
  redondear(lista.reduce((total, x) => total + Number(valor(x)), 0))

export const aQuintales = (kg) => redondear(Number(kg) / KG_POR_QUINTAL)

export const convocatoriaVigente = (convocatoria, hoy) =>
  convocatoria.estado === 'abierta' &&
  (!convocatoria.fecha_limite || convocatoria.fecha_limite >= hoy)

// La uva rechazada en báscula tiene papeleta, pero no cuenta como entregada
export const recepcionValida = (r) => r.estado_sanitario !== 'Rechazado'

export function qqRecibidos(convocatoriaId, postulaciones, recepciones) {
  const propias = new Set(
    postulaciones
      .filter((p) => p.convocatoria_id === convocatoriaId)
      .map((p) => p.id),
  )
  return sumar(
    recepciones.filter((r) => propias.has(r.postulacion_id) && recepcionValida(r)),
    (r) => r.quintales_netos,
  )
}

// Directorio de viñedos: solo datos comerciales agregados por productor.
export function resumirVinedos({
  perfiles,
  terrenos,
  parcelas,
  postulaciones,
  recepciones,
}) {
  const porId = new Map(perfiles.map((p) => [p.id, p]))
  const productores = new Set(
    [...terrenos, ...parcelas].map((x) => x.productor_id),
  )

  return [...productores]
    .map((id) => {
      const perfil = porId.get(id)
      const suyos = terrenos.filter((t) => t.productor_id === id)
      const suyas = parcelas.filter((p) => p.productor_id === id)
      const entregas = recepciones.filter(
        (r) => r.productor_id === id && recepcionValida(r),
      )
      const puntos = [
        ...suyos.flatMap((t) => (esPoligonoValido(t.poligono) ? t.poligono : [])),
        ...suyas.flatMap((p) =>
          esPoligonoValido(p.poligono) ? p.poligono : [[p.lat, p.lng]],
        ),
      ]
      const kg = sumar(suyas, (p) => p.produccion_estimada_kg)

      return {
        id,
        organizacion: perfil?.organizacion ?? 'Viñedo sin nombre',
        productor: perfil?.nombre ?? '',
        // Terrenos completos más las parcelas antiguas sin terreno
        hectareas: redondear(
          sumar(suyos, (t) => t.hectareas_totales) +
            sumar(
              suyas.filter((p) => !p.terreno_id),
              (p) => p.hectareas,
            ),
        ),
        variedades: [...new Set(suyas.map((p) => p.variedad))].sort(),
        kg,
        qq: aQuintales(kg),
        postulaciones: postulaciones.filter((p) => p.productor_id === id).length,
        bodegas: [...new Set(entregas.map((r) => r.bodega_id))]
          .map((bodegaId) => porId.get(bodegaId)?.organizacion)
          .filter(Boolean)
          .sort(),
        qqEntregados: sumar(entregas, (r) => r.quintales_netos),
        puntos,
        posicion: calcularCentroide(puntos),
      }
    })
    .sort((a, b) => a.organizacion.localeCompare(b.organizacion))
}

// Neto y quintales a partir de lo escrito en la báscula; null si aún no cuadra
export function calcularPesaje(bruto, tara) {
  if (bruto === '' || tara === '') return null
  const b = Number(bruto)
  const t = Number(tara)
  if (!(b > 0) || !(t >= 0) || !(b > t)) return null
  const neto = redondear(b - t)
  return { bruto: b, tara: t, neto, quintales: aQuintales(neto) }
}

// Valida el formulario de recepción. Devuelve { error } o { datos }.
export function prepararRecepcion(campos) {
  const falta = (error) => ({ error })
  const placa = campos.placa.trim().toUpperCase()
  const pesaje = calcularPesaje(campos.bruto, campos.tara)
  const brix = Number(campos.brix)
  const tanque = campos.tanque.trim()

  if (!placa) return falta('Escribe la placa del vehículo.')
  if (!pesaje)
    return falta('Revisa los pesos: el bruto debe ser mayor que la tara.')
  if (campos.brix === '' || !(brix >= 0 && brix <= 40))
    return falta('Escribe el °Brix medido (0 a 40).')
  if (!campos.sanitario) return falta('Elige el estado sanitario.')
  if (!tanque && campos.sanitario !== 'Rechazado')
    return falta('Indica el tanque de destino.')

  return {
    datos: {
      requisitos: campos.requisitos,
      placa_vehiculo: placa,
      peso_bruto_kg: pesaje.bruto,
      peso_tara_kg: pesaje.tara,
      peso_neto_kg: pesaje.neto,
      quintales_netos: pesaje.quintales,
      brix_medido: brix,
      estado_sanitario: campos.sanitario,
      tanque_destino: tanque || null,
    },
  }
}
