// Cálculos de la vendimia para una bodega. Sin React ni red.
import { recepcionValida } from './comercio.js'
import { hoyISO, sumarDias } from './fechas.js'

const redondear = (n) => Math.round(n * 100) / 100
const sumar = (lista, valor) =>
  redondear(lista.reduce((total, x) => total + Number(valor(x) ?? 0), 0))

// Fecha local en la que se registró algo
export const diaDe = (fila) => hoyISO(new Date(fila.created_at))

export const porcentaje = (parte, total) =>
  total > 0 ? Math.round((parte / total) * 100) : 0

export const ocupacion = (tanque) =>
  porcentaje(Number(tanque.litros_actuales), Number(tanque.capacidad_litros))

export const litrosLibres = (tanque) =>
  redondear(Number(tanque.capacidad_litros) - Number(tanque.litros_actuales))

export const porTurno = (a, b) =>
  `${a.fecha_turno} ${a.hora_turno}`.localeCompare(
    `${b.fecha_turno} ${b.hora_turno}`,
  )

// Añade a cada postulación los nombres que se muestran en pantalla
export function describirLote(postulacion, { perfiles, parcelas }) {
  const parcela = parcelas.find((p) => p.id === postulacion.parcela_id)
  const perfil = perfiles.find((p) => p.id === postulacion.productor_id)
  return {
    ...postulacion,
    vinedo: perfil?.organizacion ?? 'Viñedo',
    productor: perfil?.nombre ?? '',
    parcela: parcela?.nombre ?? 'Parcela',
    variedad: parcela?.variedad ?? '',
  }
}

// Lo que pertenece a una bodega: sus convocatorias, lotes y recepciones
export function datosDeBodega(bodegaId, { convocatorias, postulaciones, recepciones }) {
  const propias = convocatorias.filter((c) => c.bodega_id === bodegaId)
  const ids = new Set(propias.map((c) => c.id))
  return {
    convocatorias: propias,
    // Lotes con turno: aceptados (por llegar) y entregados
    turnos: postulaciones.filter(
      (p) =>
        ids.has(p.convocatoria_id) &&
        (p.estado === 'aceptado' || p.estado === 'entregado'),
    ),
    recepciones: recepciones.filter((r) => r.bodega_id === bodegaId),
  }
}

// Un lote entregado siempre figura como tal, aunque falte su estado de turno
export const estadoDeTurno = (lote) =>
  lote.estado === 'entregado' ? 'Entregado' : lote.estado_turno || 'Pendiente'

export function resumenDelPanel(propios, postulaciones, hoy) {
  const { convocatorias, turnos, recepciones } = propios
  const deHoy = turnos.filter((t) => t.fecha_turno === hoy)
  const validas = recepciones.filter(recepcionValida)
  const convocatoriaDe = new Map(
    postulaciones.map((p) => [p.id, p.convocatoria_id]),
  )
  const variedadDe = new Map(convocatorias.map((c) => [c.id, c.variedad]))

  const variedades = [...new Set(convocatorias.map((c) => c.variedad))].sort()

  return {
    turnosDeHoy: deHoy.length,
    entregadosHoy: deHoy.filter((t) => t.estado === 'entregado').length,
    qqHoy: sumar(
      validas.filter((r) => diaDe(r) === hoy),
      (r) => r.quintales_netos,
    ),
    qqCampania: sumar(validas, (r) => r.quintales_netos),
    qqRequeridos: sumar(convocatorias, (c) => c.cantidad_requerida_qq),
    proximos: turnos
      .filter((t) => t.estado === 'aceptado' && t.fecha_turno >= hoy)
      .sort(porTurno),
    porVariedad: variedades.map((variedad) => ({
      variedad,
      requeridos: sumar(
        convocatorias.filter((c) => c.variedad === variedad),
        (c) => c.cantidad_requerida_qq,
      ),
      recibidos: sumar(
        validas.filter(
          (r) =>
            variedadDe.get(convocatoriaDe.get(r.postulacion_id)) === variedad,
        ),
        (r) => r.quintales_netos,
      ),
    })),
  }
}

export const FRANJAS = Array.from(
  { length: 10 },
  (_, i) => `${String(i + 8).padStart(2, '0')}:00`,
)

// Agenda de un día por franjas; lo que caiga fuera del horario va aparte
export function agendaDelDia(turnos, fecha) {
  const delDia = turnos.filter((t) => t.fecha_turno === fecha).sort(porTurno)
  const franjaDe = (t) => `${String(t.hora_turno ?? '').slice(0, 2)}:00`
  return {
    delDia,
    franjas: FRANJAS.map((hora) => ({
      hora,
      turnos: delDia.filter((t) => franjaDe(t) === hora),
    })),
    fuera: delDia.filter((t) => !FRANJAS.includes(franjaDe(t))),
  }
}

// Los 7 días, de lunes a domingo, de la semana que contiene `fecha`
export function semanaDe(fecha) {
  const desdeLunes = (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7
  const lunes = sumarDias(fecha, -desdeLunes)
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
}

// Siguiente código libre con el formato PREFIJO-001
export function siguienteCodigo(prefijo, existentes, cifras = 3) {
  const mayor = existentes.reduce((max, codigo) => {
    const n = codigo?.startsWith(prefijo)
      ? Number(codigo.slice(prefijo.length))
      : NaN
    return Number.isInteger(n) && n > max ? n : max
  }, 0)
  return prefijo + String(mayor + 1).padStart(cifras, '0')
}
