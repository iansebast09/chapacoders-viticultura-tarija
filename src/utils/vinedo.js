// Reglas del viñedo: etapas del ciclo, carencia y actividades. Sin React ni red.
import { diasEntre, fechaLarga, sumarDias } from './fechas.js'

export const ETAPAS = {
  nuevo: [
    'Germinación y trasplante',
    'Desarrollo vegetativo',
    'Floración',
    'Formación de uvas',
    'Maduración / cosecha',
  ],
  viejo: ['Brotación', 'Floración', 'Cuajado', 'Envero', 'Madurez', 'Cosecha'],
}

export const etapasDe = (tipo) => ETAPAS[tipo] ?? ETAPAS.viejo

// Conserva la etapa si existe en ese tipo de viñedo; si no, la primera
export function etapaValida(tipo, etapa) {
  const etapas = etapasDe(tipo)
  return etapas.includes(etapa) ? etapa : etapas[0]
}

// Fumigaciones que afectan a una parcela. Las generales afectan a todas, y una
// consulta sin parcela (todo el viñedo) abarca las de cualquiera.
const fumigacionesDe = (parcelaId, actividades) =>
  actividades.filter(
    (a) =>
      a.categoria === 'fumigacion' &&
      a.detalles?.fecha_fin_carencia &&
      (parcelaId === null ||
        a.parcela_id === null ||
        a.parcela_id === parcelaId),
  )

// Carencia que sigue vigente en `fecha`, o null. El día en que termina ya se
// puede cosechar. Si hay varias, manda la que termina más tarde.
export function carenciaEnFecha(parcelaId, actividades, fecha) {
  let vigente = null
  for (const actividad of fumigacionesDe(parcelaId, actividades)) {
    const hasta = actividad.detalles.fecha_fin_carencia
    if (actividad.fecha <= fecha && fecha < hasta && hasta > (vigente?.hasta ?? '')) {
      vigente = {
        hasta,
        dias: diasEntre(fecha, hasta),
        producto: actividad.detalles.producto,
      }
    }
  }
  return vigente
}

// Alertas activas: una por parcela en carencia. Sin parcelas registradas, una
// fumigación general se muestra como alerta de todo el viñedo.
export function alertasDeCarencia(parcelas, actividades, hoy) {
  const objetivos = parcelas.length ? parcelas.map((p) => p.id) : [null]
  return objetivos
    .map((parcelaId) => {
      const carencia = carenciaEnFecha(parcelaId, actividades, hoy)
      return carencia && { parcelaId, ...carencia }
    })
    .filter(Boolean)
    .sort((a, b) => a.hasta.localeCompare(b.hasta))
}

// Los recordatorios de carencia se muestran como alertas, no como tareas
export const esTareaPendiente = (tarea) =>
  tarea.tipo !== 'carencia' && !tarea.completada

const numeroONulo = (texto) =>
  texto === undefined || texto === '' ? null : Number(texto)

// Valida el formulario de una actividad. Devuelve { error } o { detalles }.
export function prepararDetalles(categoria, campos, fecha) {
  const texto = (clave) => (campos[clave] ?? '').trim()
  const numero = (clave) => numeroONulo(campos[clave])
  const falta = (error) => ({ error })

  switch (categoria) {
    case 'fumigacion': {
      const dias = numero('carencia_dias')
      if (!texto('producto')) return falta('Escribe el producto que usaste.')
      if (!campos.objetivo) return falta('Elige contra qué fumigaste.')
      if (!Number.isInteger(dias) || dias < 0 || dias > 365)
        return falta('Escribe los días de carencia (0 a 365, sin decimales).')
      return {
        detalles: {
          producto: texto('producto'),
          objetivo: campos.objetivo,
          mochilas: numero('mochilas'),
          dosis: texto('dosis') || null,
          carencia_dias: dias,
          fecha_fin_carencia: sumarDias(fecha, dias),
        },
      }
    }
    case 'riego': {
      if (!campos.metodo) return falta('Elige el método de riego.')
      if (!campos.fuente) return falta('Elige la fuente de agua.')
      if (!(numero('horas') > 0)) return falta('Escribe cuántas horas regaste.')
      return {
        detalles: {
          metodo: campos.metodo,
          fuente: campos.fuente,
          horas: numero('horas'),
        },
      }
    }
    case 'fertilizacion': {
      if (!texto('producto')) return falta('Escribe el producto o abono.')
      if (!(numero('cantidad_kg') > 0)) return falta('Escribe la cantidad en kg.')
      return {
        detalles: {
          producto: texto('producto'),
          cantidad_kg: numero('cantidad_kg'),
        },
      }
    }
    case 'poda': {
      if (!campos.labor) return falta('Elige el tipo de labor.')
      return { detalles: { labor: campos.labor } }
    }
    case 'clima': {
      if (!campos.evento) return falta('Elige el tipo de evento.')
      if (!campos.intensidad) return falta('Elige la intensidad.')
      if (!campos.dano) return falta('Elige el daño estimado.')
      return {
        detalles: {
          evento: campos.evento,
          intensidad: campos.intensidad,
          dano: campos.dano,
        },
      }
    }
    case 'cosecha': {
      const quintales = numero('quintales')
      const cajas = numero('cajas')
      const brix = numero('brix')
      if (!campos.estado) return falta('Elige el estado de maduración.')
      if (quintales === null && cajas === null && brix === null)
        return falta('Anota los quintales, las cajas o el grado de azúcar.')
      if ([quintales, cajas, brix].some((n) => n !== null && !(n >= 0)))
        return falta('Las cantidades no pueden ser negativas.')
      if (brix > 40) return falta('Revisa el grado °Brix: lo normal es 0 a 40.')
      return {
        detalles: { quintales, cajas, brix, estado_maduracion: campos.estado },
      }
    }
    default:
      return falta('Elige una actividad.')
  }
}

const decimal = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 })
const con = (valor, sufijo) =>
  valor === null || valor === undefined ? null : `${decimal.format(valor)} ${sufijo}`

// Resumen de una línea para la bitácora
export function resumirActividad({ categoria, detalles: d = {} }) {
  const partes = {
    fumigacion: () => [
      d.producto,
      d.objetivo && `contra ${d.objetivo}`,
      con(d.mochilas, 'mochilas'),
      d.dosis,
      con(d.carencia_dias, 'días de carencia'),
      d.carencia_dias > 0 && `cosechar desde ${fechaLarga(d.fecha_fin_carencia)}`,
    ],
    riego: () => [d.metodo, d.fuente, con(d.horas, 'h')],
    fertilizacion: () => [d.producto, con(d.cantidad_kg, 'kg')],
    poda: () => [d.labor],
    clima: () => [
      d.evento,
      d.intensidad && `intensidad ${d.intensidad.toLowerCase()}`,
      d.dano && `daño ${d.dano}`,
    ],
    cosecha: () => [
      [con(d.quintales, 'qq'), con(d.cajas, 'cajas')].filter(Boolean).join(' / '),
      con(d.brix, '°Brix'),
      d.estado_maduracion,
    ],
  }
  return (partes[categoria]?.() ?? []).filter(Boolean).join(' • ')
}
