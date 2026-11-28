// Reglas del viñedo: etapas del ciclo y actividades. Sin React ni red.
import { prepararFumigacion } from './fumigacion.js'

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

const numeroONulo = (texto) =>
  texto === undefined || texto === '' ? null : Number(texto)

// Valida el formulario de una actividad. Devuelve { error } o { detalles }.
export function prepararDetalles(categoria, campos) {
  const texto = (clave) => (campos[clave] ?? '').trim()
  const numero = (clave) => numeroONulo(campos[clave])
  const falta = (error) => ({ error })

  switch (categoria) {
    case 'fumigacion':
      return prepararFumigacion(campos)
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

// Resumen de una línea para la bitácora (la fumigación tiene su propia vista)
export function resumirActividad({ categoria, detalles: d = {} }) {
  const partes = {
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
